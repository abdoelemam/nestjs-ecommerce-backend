import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateCategoryDto, idDto, UpdateCategoryDto } from './category.dto';
import { UserDocument, UserRepo } from 'src/DB';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { S3Service } from 'src/common/service/s3.service';
import { StorageEnum } from 'src/common/enums/multer.enum';
import { Types } from 'mongoose';

@Injectable()
export class CategoryService {
    constructor(private readonly categoryRepo: CategoryRepo,
        private readonly userRepo: UserRepo,
        private readonly s3Service: S3Service
    ) { }
    async createCategory(CreateCategoryDto: CreateCategoryDto, file: Express.Multer.File, user: UserDocument) {
        try {
            const { name, description } = CreateCategoryDto;
            const { _id } = user;

            const fileUrl = await this.uploadFile(file, { userId: _id.toString() });

            const category = await this.categoryRepo.create({ name, description, logo: fileUrl.url, createdby: _id });
            return category;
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

    async updateCategory(UpdateCategoryDto: UpdateCategoryDto, file: Express.Multer.File, user: UserDocument, id: string) {
        try {
            const { name, description } = UpdateCategoryDto;
            const { _id } = user;

            if (!name && !description && !file) {
                throw new BadRequestException('At least one field (name, description, or file) must be provided for update');
            }

            const categoryId = new Types.ObjectId(id);

            const category = await this.categoryRepo.findOne({ filter: { _id: categoryId } });
            if (!category) {
                throw new BadRequestException('Category not found');
            }

            const updateData: any = {};

            if (name !== undefined) {
                updateData.name = name;
            }

            if (description !== undefined) {
                updateData.description = description;
            }

            if (file) {
                const fileUrl = await this.uploadFile(file, { userId: _id });
                updateData.logo = fileUrl.url;
            }

            const updatedCategory = await this.categoryRepo.findOneAndUpdate(
                { _id: categoryId },
                updateData,
                { new: true }
            );

            await this.s3Service.deletefile({
                key: category.logo.split("amazonaws.com/")[1],
            });

            return updatedCategory;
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

    async getAllCategories(page: number = 1, limit: number = 10, search?: string) {
        return await this.categoryRepo.findWithPagination(
            { deletedAt: null },
            { page, limit },
            search ? { fields: ['name', 'description'], query: search } : undefined
        );
    }

    async getCategoryById(id: string) {
        try {

            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid category ID format');
            }

            const categoryId = new Types.ObjectId(id);
            const category = await this.categoryRepo.findOne({ filter: { _id: categoryId, deletedAt: null } });

            if (!category) {
                throw new BadRequestException('Category not found');
            }
            return category;
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async softDeleteCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid category ID format');
            }

            const categoryId = new Types.ObjectId(id);
            const category = await this.categoryRepo.findOne({ filter: { _id: categoryId, deletedAt: null } });

            if (!category) {
                throw new BadRequestException('Category not found or already deleted');
            }

            await this.categoryRepo.updateOne(
                { _id: categoryId },
                { deletedAt: new Date(), updatedby: user._id }
            );

            return { message: 'Category soft deleted successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async hardDeleteCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid category ID format');
            }

            const categoryId = new Types.ObjectId(id);
            const category = await this.categoryRepo.findOne({ filter: { _id: categoryId } });

            if (!category) {
                throw new BadRequestException('Category not found');
            }

            if (category.logo) {
                await this.s3Service.deletefile({
                    key: category.logo.split("amazonaws.com/")[1],
                });
            }

            await this.categoryRepo.deleteOne({ _id: categoryId, deletedAt: { $ne: null } });

            return { message: 'Category permanently deleted' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async restoreCategory(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid brand ID format');
            }

            const categoryId = new Types.ObjectId(id);
            const category = await this.categoryRepo.findOne({ filter: { _id: categoryId, deletedAt: { $ne: null } } });

            if (!category) {
                throw new BadRequestException('Category not found');
            }

            await this.categoryRepo.updateOne({ _id: categoryId }, { deletedAt: null, restoredAt: new Date(), updatedby: user._id });
            return { message: 'Category restored successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }


    async uploadFile(file: Express.Multer.File, decodedToken: { userId: any }) {
        const url = await this.s3Service.uploadFile({
            file,
            storageType: StorageEnum.cloud,
            path: `userss/${decodedToken.userId}/categories`,
            ACL: 'private',
        });
        return url;
    }
}
