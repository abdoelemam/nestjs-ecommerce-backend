import { Gender, Role, UserProvider } from "src/common/enums";


export class ConfirmEmailDto {
    email: string;
    OTP: string;
}


export class ResendOtpDto {
    email: string;
}

export class loginDto {
    email: string;
    password: string;
}


export class CreateUserDto extends loginDto {
    fname: string;
    lname: string;
    age: number;
    gender: Gender;
    role: Role;
    provider: UserProvider;
    confirmed: boolean;
    changecredintialsAt: Date;
}

export class signupDto {
    fname: string;
    lname: string;
    email: string;
    password: string;
    age: number;
    gender: Gender;
    role: Role;
    provider: UserProvider;
    confirmed: boolean;
    changecredintialsAt: Date;
}


export class UpdateUserDto {
    fname: string;
    lname: string;
    email: string;
    password: string;
    age: number;
    gender: Gender;
    role: Role;
    provider: UserProvider;
    confirmed: boolean;
    changecredintialsAt: Date;
}
