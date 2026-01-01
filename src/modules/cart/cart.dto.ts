import { IsString, IsNumber, Min } from "class-validator";
import { Types } from "mongoose";

export class AddToCartDto {
    @IsString()
    productId: Types.ObjectId;

    @IsNumber()
    @Min(1)
    quantity: number;
}

export class UpdateCartItemDto {
    @IsString()
    productId: Types.ObjectId;

    @IsNumber()
    @Min(1)
    quantity: number;
}

export class RemoveFromCartDto {
    @IsString()
    productId: Types.ObjectId;
}
