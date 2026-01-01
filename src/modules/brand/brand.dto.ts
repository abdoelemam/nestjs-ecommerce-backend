import { IsString, IsOptional } from "class-validator";
import { Types } from "mongoose";

export class CreateBrandDto {
    @IsString()
    name: string;

    @IsString()
    description: string;

}

export class UpdateBrandDto {
    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

}

export class idDto {
    @IsString()
    id: Types.ObjectId;
}