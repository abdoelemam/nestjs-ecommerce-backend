import { IsString, IsNumber, Min, IsEnum, IsArray, ValidateNested, IsOptional, Matches } from "class-validator";
import { Type } from "class-transformer";
import { PaymentMethod, OrderStatus, PaymentStatus } from "src/DB/models";


export class ShippingAddressDto {
    @IsString()
    street: string;

    @IsString()
    city: string;

    @IsOptional()
    @IsString()
    state?: string;

    @IsString()
    zipCode: string;

    @IsString()
    country: string;

    @IsString()
    @Matches(/^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,9}$/, {
        message: 'Invalid phone number format'
    })
    phone: string;
}

// Create Order DTO
export class CreateOrderDto {
    @ValidateNested()
    @Type(() => ShippingAddressDto)
    shippingAddress: ShippingAddressDto;

    @IsEnum(PaymentMethod)
    paymentMethod: PaymentMethod;

    @IsOptional()
    @IsString()
    couponCode?: string;
}

// Update Order Status DTO
export class UpdateOrderStatusDto {
    @IsEnum(OrderStatus)
    orderStatus: OrderStatus;
}

// Update Payment Status DTO
export class UpdatePaymentStatusDto {
    @IsEnum(PaymentStatus)
    paymentStatus: PaymentStatus;
}
