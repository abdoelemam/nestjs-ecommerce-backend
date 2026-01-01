import { Type } from "class-transformer";
import { IsString, IsOptional, IsNumber, Min, Max } from "class-validator";
import { Types } from "mongoose";

export class CreateProductDto {
    @IsString()
    name: string;

    @IsString()
    description: string;

    @IsNumber()
    @Type(() => Number)
    @Min(0)
    price: number;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(0)
    @Max(100)
    discount?: number;

    @IsString()
    category: Types.ObjectId;

    @IsString()
    subcategory: Types.ObjectId;

    @IsString()
    brand: Types.ObjectId;

    @IsNumber()
    @Type(() => Number)
    @Min(0)
    stock: number;
}

export class UpdateProductDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(0)
    price?: number;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(0)
    @Max(100)
    discount?: number;

    @IsOptional()
    @IsString()
    category?: Types.ObjectId;

    @IsOptional()
    @IsString()
    subcategory?: Types.ObjectId;

    @IsOptional()
    @IsString()
    brand?: Types.ObjectId;

    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(0)
    stock?: number;
}

export class idDto {
    @IsString()
    id: Types.ObjectId;
}
