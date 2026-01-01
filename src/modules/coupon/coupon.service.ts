import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateCouponDto, UpdateCouponDto, ValidateCouponDto } from './coupon.dto';
import { UserDocument } from 'src/DB';
import { CouponRepo } from 'src/DB/repositories';
import { PaginationOptions } from 'src/DB/repositories/db.repo';

@Injectable()
export class CouponService {
    constructor(
        private readonly couponRepo: CouponRepo
    ) { }

    async create(createCouponDto: CreateCouponDto, user: UserDocument) {
        const { code, discountType, discountValue, startDate, endDate, maxUsageCount } = createCouponDto;

        const existingCoupon = await this.couponRepo.findOne({
            filter: { code: code.toUpperCase() }
        });

        if (existingCoupon) {
            throw new BadRequestException('Coupon code already exists');
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (start >= end) {
            throw new BadRequestException('End date must be after start date');
        }

        const coupon = await this.couponRepo.create({
            code: code.toUpperCase(),
            discountType,
            discountValue,
            startDate: start,
            endDate: end,
            maxUsageCount,
            createdBy: user._id,
            usageCount: 0,
            usedBy: [],
            isActive: true,
            isDeleted: false
        });

        return {
            message: 'Coupon created successfully',
            coupon
        };
    }

    async findAll(paginationOptions: PaginationOptions, search?: string) {
        const filter = { isDeleted: false };

        const searchFields = search ? {
            fields: ['code'],
            query: search
        } : undefined;

        const result = await this.couponRepo.findWithPagination(
            filter,
            paginationOptions,
            searchFields
        );

        return result;
    }

    async findOne(code: string) {
        const coupon = await this.couponRepo.findOne({
            filter: { code: code.toUpperCase(), isDeleted: false },
            options: { populate: 'createdBy' }
        });

        if (!coupon) {
            throw new NotFoundException('Coupon not found');
        }

        return coupon;
    }

    async update(code: string, updateCouponDto: UpdateCouponDto, user: UserDocument) {
        const coupon = await this.findOne(code);

        if (updateCouponDto.startDate || updateCouponDto.endDate) {
            const start = updateCouponDto.startDate ? new Date(updateCouponDto.startDate) : coupon.startDate;
            const end = updateCouponDto.endDate ? new Date(updateCouponDto.endDate) : coupon.endDate;

            if (start >= end) {
                throw new BadRequestException('End date must be after start date');
            }

            updateCouponDto.startDate = start.toISOString();
            updateCouponDto.endDate = end.toISOString();
        }

        const updatedCoupon = await this.couponRepo.findOneAndUpdate(
            { code: code.toUpperCase(), isDeleted: false },
            { $set: updateCouponDto },
            { new: true }
        );

        return {
            message: 'Coupon updated successfully',
            coupon: updatedCoupon
        };
    }

    async softDelete(code: string, user: UserDocument) {
        const coupon = await this.findOne(code);

        await this.couponRepo.findOneAndUpdate(
            { code: code.toUpperCase() },
            { $set: { isDeleted: true, deletedAt: new Date() } },
            { new: true }
        );

        return {
            message: 'Coupon deleted successfully'
        };
    }

    async hardDelete(code: string) {
        const result = await this.couponRepo.deleteOne({ code: code.toUpperCase() });

        if (result.deletedCount === 0) {
            throw new NotFoundException('Coupon not found');
        }

        return {
            message: 'Coupon permanently deleted'
        };
    }

    async restore(code: string) {
        const coupon = await this.couponRepo.findOne({
            filter: { code: code.toUpperCase(), isDeleted: true }
        });

        if (!coupon) {
            throw new NotFoundException('Deleted coupon not found');
        }

        const restoredCoupon = await this.couponRepo.findOneAndUpdate(
            { code: code.toUpperCase() },
            { $set: { isDeleted: false, deletedAt: null } },
            { new: true }
        );

        return {
            message: 'Coupon restored successfully',
            coupon: restoredCoupon
        };
    }

    async validateCoupon(validateCouponDto: ValidateCouponDto, userId: string) {
        const { code, cartTotal } = validateCouponDto;

        const coupon = await this.couponRepo.findOne({
            filter: { code: code.toUpperCase() }
        });

        if (!coupon || coupon.isDeleted) {
            throw new NotFoundException('Coupon not found');
        }

        if (!coupon.isActive) {
            throw new BadRequestException('Coupon is not active');
        }

        const now = new Date();
        if (now < coupon.startDate) {
            throw new BadRequestException('Coupon is not valid yet');
        }
        if (now > coupon.endDate) {
            throw new BadRequestException('Coupon has expired');
        }

        if (coupon.maxUsageCount && coupon.usageCount >= coupon.maxUsageCount) {
            throw new BadRequestException('Coupon usage limit reached');
        }

        const userUsage = coupon.usedBy.find(usage => usage.user.toString() === userId);
        if (userUsage && userUsage.count >= 1) {
            throw new BadRequestException('You have already used this coupon');
        }

        let discount = 0;
        if (cartTotal !== undefined) {
            if (coupon.discountType === 'percentage') {
                discount = (cartTotal * coupon.discountValue) / 100;
            } else {
                discount = coupon.discountValue;
            }
        }

        return {
            valid: true,
            message: 'Coupon is valid',
            discount,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            couponId: coupon._id
        };
    }

    async applyCoupon(code: string, userId: string) {
        const coupon = await this.findOne(code);

        const userUsageIndex = coupon.usedBy.findIndex(usage => usage.user.toString() === userId);

        if (userUsageIndex !== -1) {
            await this.couponRepo.findOneAndUpdate(
                { code: code.toUpperCase(), 'usedBy.user': userId },
                {
                    $inc: {
                        usageCount: 1,
                        'usedBy.$.count': 1
                    },
                    $set: {
                        'usedBy.$.usedAt': new Date()
                    }
                },
                { new: true }
            );
        } else {
            await this.couponRepo.findOneAndUpdate(
                { code: code.toUpperCase() },
                {
                    $inc: { usageCount: 1 },
                    $push: {
                        usedBy: {
                            user: userId,
                            usedAt: new Date(),
                            count: 1
                        }
                    }
                },
                { new: true }
            );
        }

        return {
            message: 'Coupon applied successfully'
        };
    }
}
