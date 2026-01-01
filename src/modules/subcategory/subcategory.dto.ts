import { IsString, IsOptional } from "class-validator";
import { Types } from "mongoose";

export class CreateSubCategoryDto {
    @IsString()
    name: string;

    @IsString()
    description: string;

    @IsString()
    category: Types.ObjectId;
}

export class UpdateSubCategoryDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsString()
    category?: Types.ObjectId;
}

export class idDto {
    @IsString()
    id: Types.ObjectId;
}
