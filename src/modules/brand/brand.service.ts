import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateBrandDto, idDto, UpdateBrandDto } from './brand.dto';
import { BrandRepo, UserDocument, UserRepo } from 'src/DB';

import { S3Service } from 'src/common/service/s3.service';
import { StorageEnum } from 'src/common/enums/multer.enum';
import { Types } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import type { Cache } from 'cache-manager';

@Injectable()
export class BrandService {
    constructor(private readonly brandRepo: BrandRepo,
        private readonly userRepo: UserRepo,
        private readonly s3Service: S3Service,
        @Inject(CACHE_MANAGER) private cacheManager: Cache) { }
    async createBrand(CreateBrandDto: CreateBrandDto, file: Express.Multer.File, user: UserDocument) {
        try {
            const { name, description } = CreateBrandDto;
            const { _id } = user;

            const fileUrl = await this.uploadFile(file, { userId: _id.toString() });

            const brand = await this.brandRepo.create({ name, description, logo: fileUrl.url, createdby: _id });
            return brand;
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

    async updateBrand(UpdateBrandDto: UpdateBrandDto, file: Express.Multer.File, user: UserDocument, id: string) {
        try {
            const { name, description } = UpdateBrandDto;
            const { _id } = user;

            if (!name && !description && !file) {
                throw new BadRequestException('At least one field (name, description, or file) must be provided for update');
            }

            const brandId = new Types.ObjectId(id);

            const brand = await this.brandRepo.findOne({ filter: { _id: brandId } });
            if (!brand) {
                throw new BadRequestException('Brand not found');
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

            const updatedBrand = await this.brandRepo.findOneAndUpdate(
                { _id: brandId },
                updateData,
                { new: true }
            );

            await this.s3Service.deletefile({
                key: brand.logo.split("amazonaws.com/")[1],
            });

            return updatedBrand;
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

    async getAllBrands(page: number = 1, limit: number = 10, search?: string) {
        let cacheKey = `brands_${page}_${limit}_${search}`;
        let data = await this.cacheManager.get(cacheKey);
        if (!data) {
            data = await this.brandRepo.findWithPagination(
                { deletedAt: null },
                { page, limit },
                search ? { fields: ['name', 'description'], query: search } : undefined
            );
            await this.cacheManager.set(cacheKey, data);
            console.log('Data fetched from database');
            return data;
        }
        console.log('Data fetched from cache');
        return data;
    }


    async getBrandById(id: string) {
        try {

            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid brand ID format');
            }

            const brandId = new Types.ObjectId(id);
            const brand = await this.brandRepo.findOne({ filter: { _id: brandId, deletedAt: null } });

            if (!brand) {
                throw new BadRequestException('Brand not found');
            }
            return brand;
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async softDeleteBrand(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid brand ID format');
            }

            const brandId = new Types.ObjectId(id);
            const brand = await this.brandRepo.findOne({ filter: { _id: brandId, deletedAt: null } });

            if (!brand) {
                throw new BadRequestException('Brand not found or already deleted');
            }

            await this.brandRepo.updateOne(
                { _id: brandId },
                { deletedAt: new Date(), updatedby: user._id }
            );

            return { message: 'Brand soft deleted successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async hardDeleteBrand(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid brand ID format');
            }

            const brandId = new Types.ObjectId(id);
            const brand = await this.brandRepo.findOne({ filter: { _id: brandId } });

            if (!brand) {
                throw new BadRequestException('Brand not found');
            }

            if (brand.logo) {
                await this.s3Service.deletefile({
                    key: brand.logo.split("amazonaws.com/")[1],
                });
            }

            await this.brandRepo.deleteOne({ _id: brandId, deletedAt: { $ne: null } });

            return { message: 'Brand permanently deleted' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async restoreBrand(id: string, user: UserDocument) {
        try {
            if (!Types.ObjectId.isValid(id)) {
                throw new BadRequestException('Invalid brand ID format');
            }

            const brandId = new Types.ObjectId(id);
            const brand = await this.brandRepo.findOne({ filter: { _id: brandId, deletedAt: { $ne: null } } });

            if (!brand) {
                throw new BadRequestException('Brand not found');
            }

            await this.brandRepo.updateOne({ _id: brandId }, { deletedAt: null, restoredAt: new Date(), updatedby: user._id });
            return { message: 'Brand restored successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }


    async uploadFile(file: Express.Multer.File, decodedToken: { userId: any }) {
        const url = await this.s3Service.uploadFile({
            file,
            storageType: StorageEnum.cloud,
            path: `userss/${decodedToken.userId}/brands`,
            ACL: 'private',
        });
        return url;
    }
}
