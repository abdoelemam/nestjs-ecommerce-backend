import { IsString, IsNumber, Min, IsEnum, IsDateString, IsBoolean, IsOptional, Max } from "class-validator";
import { DiscountType } from "src/DB/models";

export class CreateCouponDto {
    @IsString()
    code: string;

    @IsEnum(DiscountType)
    discountType: DiscountType;

    @IsNumber()
    @Min(0)
    discountValue: number;

    @IsDateString()
    startDate: string;

    @IsDateString()
    endDate: string;

    @IsOptional()
    @IsNumber()
    @Min(1)
    maxUsageCount?: number;


    @IsOptional()
    @IsNumber()
    @Min(0)
    maxDiscount?: number;
}

export class UpdateCouponDto {
    @IsOptional()
    @IsEnum(DiscountType)
    discountType?: DiscountType;

    @IsOptional()
    @IsNumber()
    @Min(0)
    discountValue?: number;

    @IsOptional()
    @IsDateString()
    startDate?: string;

    @IsOptional()
    @IsDateString()
    endDate?: string;

    @IsOptional()
    @IsNumber()
    @Min(1)
    maxUsageCount?: number;

    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @IsOptional()
    @IsNumber()
    @Min(0)
    maxDiscount?: number;
}

export class ValidateCouponDto {
    @IsString()
    code: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    cartTotal?: number;
}
