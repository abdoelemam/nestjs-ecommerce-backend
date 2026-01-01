import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateProductDto, idDto, UpdateProductDto } from './product.dto';
import { UserDocument, UserRepo } from 'src/DB';
import { ProductRepo } from 'src/DB/repositories/product.repo';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { SubCategoryRepo } from 'src/DB/repositories/subcategory.repo';
import { BrandRepo } from 'src/DB/repositories/brand.repo';
import { S3Service } from 'src/common/service/s3.service';
import { StorageEnum } from 'src/common/enums/multer.enum';
import { Types } from 'mongoose';

@Injectable()
export class ProductService {
    constructor(
        private readonly productRepo: ProductRepo,
        private readonly categoryRepo: CategoryRepo,
        private readonly subcategoryRepo: SubCategoryRepo,
        private readonly brandRepo: BrandRepo,
        private readonly userRepo: UserRepo,
        private readonly s3Service: S3Service
    ) { }

    async createProduct(CreateProductDto: CreateProductDto, files: { coverImage?: Express.Multer.File[], images?: Express.Multer.File[] }, user: UserDocument) {
        try {
            const { name, description, price, discount, category, subcategory, brand, stock } = CreateProductDto;
            const { _id } = user;

            await this.validateReferences(category, subcategory, brand);

            if (!files?.coverImage || files.coverImage.length === 0) {
                throw new BadRequestException('Cover image is required');
            }

            if (!files?.images || files.images.length === 0) {
                throw new BadRequestException('At least one additional image is required');
            }

            const coverImageUrl = await this.uploadFile(files.coverImage[0], { userId: _id.toString() });

            const imageUrls = await Promise.all(
                files.images.map(file => this.uploadFile(file, { userId: _id.toString() }))
            );

            const product = await this.productRepo.create({
                name,
                description,
                price,
                discount,
                category,
                subcategory,
                brand,
                stock,
                coverImage: coverImageUrl.url,
                images: imageUrls.map(img => img.url),
                createdby: _id
            });

            return product;
        }
        catch (error) {
            if (error.code === 11000) {
                const field = Object.keys(error.keyPattern)[0];
                const value = error.keyValue[field];
                throw new BadRequestException(`${field} "${value}" already exists`);
            }
            throw new BadRequestException(error.message);
        }
    }

    async updateProduct(UpdateProductDto: UpdateProductDto, files: { coverImage?: Express.Multer.File[], images?: Express.Multer.File[] }, user: UserDocument, id: string) {
        try {
            const { name, description, price, discount, category, subcategory, brand, stock } = UpdateProductDto;
            const { _id } = user;

            if (!name && !description && price === undefined && discount === undefined &&
                !category && !subcategory && !brand && stock === undefined &&
                !files?.coverImage && !files?.images) {
                throw new BadRequestException('At least one field must be provided for update');
            }

            const productId = new Types.ObjectId(id);

            const product = await this.productRepo.findOne({ filter: { _id: productId } });
            if (!product) {
                throw new BadRequestException('Product not found');
            }

            if (category || subcategory || brand) {
                await this.validateReferences(
                    category || product.category,
                    subcategory || product.subcategory,
                    brand || product.brand
                );
            }

            const updateData: any = {};

            if (name !== undefined) updateData.name = name;
            if (description !== undefined) updateData.description = description;
            if (price !== undefined) updateData.price = price;
            if (discount !== undefined) updateData.discount = discount;
            if (category !== undefined) updateData.category = category;
            if (subcategory !== undefined) updateData.subcategory = subcategory;
            if (brand !== undefined) updateData.brand = brand;
            if (stock !== undefined) updateData.stock = stock;

            const oldCoverImage = product.coverImage;
            const oldImages = [...product.images];

            if (files?.coverImage && files.coverImage.length > 0) {
                const coverImageUrl = await this.uploadFile(files.coverImage[0], { userId: _id });
                updateData.coverImage = coverImageUrl.url;
            }

            if (files?.images && files.images.length > 0) {
                const imageUrls = await Promise.all(
                    files.images.map(file => this.uploadFile(file, { userId: _id }))
                );
                updateData.images = imageUrls.map(img => img.url);
            }

            updateData.updatedby = _id;

            const updatedProduct = await this.productRepo.findOneAndUpdate(
                { _id: productId },
                updateData,
                { new: true }
            );

            if (files?.coverImage && files.coverImage.length > 0) {
                await this.s3Service.deletefile({
                    key: oldCoverImage.split("amazonaws.com/")[1],
                });
            }

            if (files?.images && files.images.length > 0) {
                await Promise.all(
                    oldImages.map(imgUrl =>
                        this.s3Service.deletefile({
                            key: imgUrl.split("amazonaws.com/")[1],
                        })
                    )
                );
            }

            return updatedProduct;
        }
        catch (error) {
            if (error.code === 11000) {
                const field = Object.keys(error.keyPattern)[0];
                const value = error.keyValue[field];
                throw new BadRequestException(`${field} "${value}" already exists`);
            }
            throw new BadRequestException(error.message);
        }
    }

    async getAllProducts(page: number = 1, limit: number = 10, search?: string) {
        return await this.productRepo.findWithPagination(
            { deletedAt: null },
            { page, limit },
            search ? { fields: ['name', 'description'], query: search } : undefined
        );
    }

    async getProductById(id: string) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid product ID format');
            }

            const productId = new Types.ObjectId(id);
            const product = await this.productRepo.findOne({
                filter: { _id: productId, deletedAt: null },
                options: { populate: ['category', 'subcategory', 'brand'] }
            });

            if (!product) {
                throw new BadRequestException('Product not found');
            }
            return product;
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async softDeleteProduct(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid product ID format');
            }

            const productId = new Types.ObjectId(id);
            const product = await this.productRepo.findOne({ filter: { _id: productId, deletedAt: null } });

            if (!product) {
                throw new BadRequestException('Product not found or already deleted');
            }

            await this.productRepo.updateOne(
                { _id: productId },
                { deletedAt: new Date(), updatedby: user._id }
            );

            return { message: 'Product soft deleted successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async hardDeleteProduct(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid product ID format');
            }

            const productId = new Types.ObjectId(id);
            const product = await this.productRepo.findOne({ filter: { _id: productId } });

            if (!product) {
                throw new BadRequestException('Product not found');
            }

            if (product.coverImage) {
                await this.s3Service.deletefile({
                    key: product.coverImage.split("amazonaws.com/")[1],
                });
            }

            if (product.images && product.images.length > 0) {
                await Promise.all(
                    product.images.map(imgUrl =>
                        this.s3Service.deletefile({
                            key: imgUrl.split("amazonaws.com/")[1],
                        })
                    )
                );
            }

            await this.productRepo.deleteOne({ _id: productId, deletedAt: { $ne: null } });

            return { message: 'Product permanently deleted' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async restoreProduct(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid product ID format');
            }

            const productId = new Types.ObjectId(id);
            const product = await this.productRepo.findOne({ filter: { _id: productId, deletedAt: { $ne: null } } });

            if (!product) {
                throw new BadRequestException('Product not found');
            }

            await this.productRepo.updateOne({ _id: productId }, { deletedAt: null, restoredAt: new Date(), updatedby: user._id });
            return { message: 'Product restored successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    private async validateReferences(category: any, subcategory: any, brand: any) {
        const categoryExists = await this.categoryRepo.findOne({
            filter: { _id: new Types.ObjectId(category as any), deletedAt: null }
        });
        if (!categoryExists) {
            throw new BadRequestException('Category not found or has been deleted');
        }

        const subcategoryExists = await this.subcategoryRepo.findOne({
            filter: { _id: new Types.ObjectId(subcategory as any), deletedAt: null }
        });
        if (!subcategoryExists) {
            throw new BadRequestException('SubCategory not found or has been deleted');
        }

        const brandExists = await this.brandRepo.findOne({
            filter: { _id: new Types.ObjectId(brand as any), deletedAt: null }
        });
        if (!brandExists) {
            throw new BadRequestException('Brand not found or has been deleted');
        }
    }

    async uploadFile(file: Express.Multer.File, decodedToken: { userId: any }) {
        const url = await this.s3Service.uploadFile({
            file,
            storageType: StorageEnum.cloud,
            path: `userss/${decodedToken.userId}/products`,
            ACL: 'private',
        });
        return url;
    }
}
