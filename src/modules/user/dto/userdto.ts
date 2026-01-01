import { Gender, Role, UserProvider } from "src/common/enums";
import { IsEmail, IsString, IsNotEmpty, IsEnum, IsBoolean, IsDate, IsNumber, IsOptional } from "class-validator";


export class ConfirmEmailDto {
    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsNotEmpty()
    OTP: string;
}


export class ResendOtpDto {
    @IsEmail()
    @IsNotEmpty()
    email: string;
}

export class loginDto {
    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsNotEmpty()
    password: string;
}


export class CreateUserDto extends loginDto {
    @IsString()
    @IsNotEmpty()
    fname: string;

    @IsString()
    @IsNotEmpty()
    lname: string;

    @IsNumber()
    @IsOptional()
    age: number;

    @IsEnum(Gender)
    @IsNotEmpty()
    gender: Gender;

    @IsEnum(Role)
    @IsNotEmpty()
    role: Role;

    @IsEnum(UserProvider)
    @IsOptional()
    provider: UserProvider;

    @IsBoolean()
    @IsOptional()
    confirmed: boolean;

    @IsDate()
    @IsOptional()
    changecredintialsAt: Date;
}

export class signupDto {
    @IsString()
    @IsNotEmpty()
    fname: string;

    @IsString()
    @IsNotEmpty()
    lname: string;

    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsNotEmpty()
    password: string;

    @IsNumber()
    @IsOptional()
    age: number;

    @IsEnum(Gender)
    @IsNotEmpty()
    gender: Gender;

    @IsEnum(Role)
    @IsNotEmpty()
    role: Role;

    @IsEnum(UserProvider)
    @IsOptional()
    provider: UserProvider;

    @IsBoolean()
    @IsOptional()
    confirmed: boolean;

    @IsDate()
    @IsOptional()
    changecredintialsAt: Date;
}


export class UpdateUserDto {
    @IsString()
    @IsOptional()
    fname: string;

    @IsString()
    @IsOptional()
    lname: string;

    @IsEmail()
    @IsOptional()
    email: string;

    @IsString()
    @IsOptional()
    password: string;

    @IsNumber()
    @IsOptional()
    age: number;

    @IsEnum(Gender)
    @IsOptional()
    gender: Gender;

    @IsEnum(Role)
    @IsOptional()
    role: Role;

    @IsEnum(UserProvider)
    @IsOptional()
    provider: UserProvider;

    @IsBoolean()
    @IsOptional()
    confirmed: boolean;

    @IsDate()
    @IsOptional()
    changecredintialsAt: Date;
}


export class AddToWishlistDto {
    @IsString()
    @IsNotEmpty()
    productId: string;
}

export class RemoveFromWishlistDto {
    @IsString()
    @IsNotEmpty()
    productId: string;
}
