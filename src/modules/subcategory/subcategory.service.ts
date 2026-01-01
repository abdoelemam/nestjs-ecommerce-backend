import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateSubCategoryDto, idDto, UpdateSubCategoryDto } from './subcategory.dto';
import { UserDocument, UserRepo } from 'src/DB';
import { SubCategoryRepo } from 'src/DB/repositories/subcategory.repo';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { S3Service } from 'src/common/service/s3.service';
import { StorageEnum } from 'src/common/enums/multer.enum';
import { Types } from 'mongoose';

@Injectable()
export class SubCategoryService {
    constructor(
        private readonly subcategoryRepo: SubCategoryRepo,
        private readonly categoryRepo: CategoryRepo,
        private readonly userRepo: UserRepo,
        private readonly s3Service: S3Service
    ) { }

    async createSubCategory(CreateSubCategoryDto: CreateSubCategoryDto, file: Express.Multer.File, user: UserDocument) {
        try {
            const { name, description, category } = CreateSubCategoryDto;
            const { _id } = user;

            const categoryExists = await this.categoryRepo.findOne({ filter: { _id: new Types.ObjectId(category as any), deletedAt: null } });
            if (!categoryExists) {
                throw new BadRequestException('Category not found or has been deleted');
            }

            const fileUrl = await this.uploadFile(file, { userId: _id.toString() });

            const subcategory = await this.subcategoryRepo.create({
                name,
                description,
                category,
                logo: fileUrl.url,
                createdby: _id
            });

            return subcategory;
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

    async updateSubCategory(UpdateSubCategoryDto: UpdateSubCategoryDto, file: Express.Multer.File, user: UserDocument, id: string) {
        try {
            const { name, description, category } = UpdateSubCategoryDto;
            const { _id } = user;

            if (!name && !description && !category && !file) {
                throw new BadRequestException('At least one field (name, description, category, or file) must be provided for update');
            }

            const subcategoryId = new Types.ObjectId(id);

            const subcategory = await this.subcategoryRepo.findOne({ filter: { _id: subcategoryId } });
            if (!subcategory) {
                throw new BadRequestException('SubCategory not found');
            }

            if (category) {
                const categoryExists = await this.categoryRepo.findOne({ filter: { _id: new Types.ObjectId(category as any), deletedAt: null } });
                if (!categoryExists) {
                    throw new BadRequestException('Category not found or has been deleted');
                }
            }

            const updateData: any = {};

            if (name !== undefined) {
                updateData.name = name;
            }

            if (description !== undefined) {
                updateData.description = description;
            }

            if (category !== undefined) {
                updateData.category = category;
            }

            if (file) {
                const fileUrl = await this.uploadFile(file, { userId: _id });
                updateData.logo = fileUrl.url;
            }

            const updatedSubCategory = await this.subcategoryRepo.findOneAndUpdate(
                { _id: subcategoryId },
                updateData,
                { new: true }
            );

            if (file) {
                await this.s3Service.deletefile({
                    key: subcategory.logo.split("amazonaws.com/")[1],
                });
            }

            return updatedSubCategory;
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

    async getAllSubCategories(page: number = 1, limit: number = 10, search?: string) {
        return await this.subcategoryRepo.findWithPagination(
            { deletedAt: null },
            { page, limit },
            search ? { fields: ['name', 'description'], query: search } : undefined
        );
    }

    async getSubCategoryById(id: string) {
        try {

            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid subcategory ID format');
            }

            const subcategoryId = new Types.ObjectId(id);
            const subcategory = await this.subcategoryRepo.findOne({
                filter: { _id: subcategoryId, deletedAt: null },
                options: { populate: 'category' }
            });

            if (!subcategory) {
                throw new BadRequestException('SubCategory not found');
            }
            return subcategory;
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async softDeleteSubCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid subcategory ID format');
            }

            const subcategoryId = new Types.ObjectId(id);
            const subcategory = await this.subcategoryRepo.findOne({ filter: { _id: subcategoryId, deletedAt: null } });

            if (!subcategory) {
                throw new BadRequestException('SubCategory not found or already deleted');
            }

            await this.subcategoryRepo.updateOne(
                { _id: subcategoryId },
                { deletedAt: new Date(), updatedby: user._id }
            );

            return { message: 'SubCategory soft deleted successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async hardDeleteSubCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid subcategory ID format');
            }

            const subcategoryId = new Types.ObjectId(id);
            const subcategory = await this.subcategoryRepo.findOne({ filter: { _id: subcategoryId } });

            if (!subcategory) {
                throw new BadRequestException('SubCategory not found');
            }

            if (subcategory.logo) {
                await this.s3Service.deletefile({
                    key: subcategory.logo.split("amazonaws.com/")[1],
                });
            }

            await this.subcategoryRepo.deleteOne({ _id: subcategoryId, deletedAt: { $ne: null } });

            return { message: 'SubCategory permanently deleted' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async restoreSubCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid subcategory ID format');
            }

            const subcategoryId = new Types.ObjectId(id);
            const subcategory = await this.subcategoryRepo.findOne({ filter: { _id: subcategoryId, deletedAt: { $ne: null } } });

            if (!subcategory) {
                throw new BadRequestException('SubCategory not found');
            }

            await this.subcategoryRepo.updateOne({ _id: subcategoryId }, { deletedAt: null, restoredAt: new Date(), updatedby: user._id });
            return { message: 'SubCategory restored successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }


    async uploadFile(file: Express.Multer.File, decodedToken: { userId: any }) {
        const url = await this.s3Service.uploadFile({
            file,
            storageType: StorageEnum.cloud,
            path: `userss/${decodedToken.userId}/subcategories`,
            ACL: 'private',
        });
        return url;
    }
}
