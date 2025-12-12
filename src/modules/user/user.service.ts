import { Injectable, ConflictException, InternalServerErrorException, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfirmEmailDto, CreateUserDto, loginDto, ResendOtpDto, signupDto, UpdateUserDto } from './dto/userdto';
import { UserRepo, OtpRepo } from 'src/DB/repositories';
import { OtpDocument, UserDocument } from 'src/DB';
import { generateOTP } from 'src/common/service';
import { hashh, comparee } from 'src/common/hash';
import { createToken, UserType } from 'src/common/token';
import { Role } from 'src/common/enums';

@Injectable()
export class UserService {
  constructor(
    private readonly UserRepo: UserRepo,
    private readonly OtpRepo: OtpRepo
  ) { }

  private async sendOtp(user: UserDocument) {
    const otpnum = generateOTP(6);

    await this.OtpRepo.create({
      code: otpnum,
      userId: user._id,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 60 * 1000),
    });
  }

  async signup(body: signupDto) {
    const { fname, lname, email, password, role, gender } = body;

    const userexists = await this.UserRepo.findOne({ filter: { email } });
    if (userexists) {
      throw new ConflictException('User already exists');
    }

    const hashedPassword = await hashh(password);
    const user = await this.UserRepo.create({
      fname,
      lname,
      email,
      password: hashedPassword,
      role,
      gender,
    });

    if (!user) {
      throw new InternalServerErrorException('User not created');
    }

    await this.sendOtp(user);

    return user;
  }

  async ResendOtp(body: ResendOtpDto) {
    const { email } = body;

    const user = await this.UserRepo.findOne({
      filter: { email, confirmed: false },
      options: { populate: 'otp' }
    });

    if (!user) {
      throw new NotFoundException('User not found or already confirmed');
    }

    if (user.otp && Array.isArray(user.otp) && user.otp.length > 0) {
      throw new BadRequestException('OTP already sent, please wait for it to expire');
    }

    await this.sendOtp(user);

    return { message: 'OTP resent successfully' };
  }

  async ConfirmEmail(body: ConfirmEmailDto) {
    const { email, OTP } = body;
    const user = await this.UserRepo.findOne({
      filter: { email, confirmed: false },
      options: { populate: 'otp' }
    });

    if (!user) {
      throw new NotFoundException('User not found or already confirmed');
    }

    if (!user.otp || !Array.isArray(user.otp) || user.otp.length === 0) {
      throw new BadRequestException('No OTP found, please request a new one');
    }

    if (!(await comparee(OTP, user.otp[0].code as string))) {
      throw new BadRequestException('Invalid OTP');
    }

    user.confirmed = true;
    user.changecredintialsAt = new Date();
    await user.save();

    await this.OtpRepo.deleteOne({ userId: user._id });

    return { message: 'Email confirmed successfully' };
  }

  async Login(body: loginDto) {
    const { email, password } = body;
    const user = await this.UserRepo.findOne({ filter: { email, confirmed: true } });

    if (!user) {
      throw new NotFoundException('User not found or email not confirmed');
    }

    if (!(await comparee(password, user.password))) {
      throw new BadRequestException('Invalid password');
    }

    const userType = user.role === Role.ADMIN ? UserType.admin : UserType.user;
    const tokens = createToken(user._id, userType);

    return {
      message: 'Login successful',
      user: {
        _id: user._id,
        fname: user.fname,
        lname: user.lname,
        email: user.email,
        role: user.role,
      },
      ...tokens
    };
  }

  create(body: CreateUserDto) {
    return this.UserRepo.create(body);
  }

  findAll() {
    return `This action returns all user`;
  }

  findOne(id: number) {
    return `This action returns a #${id} user`;
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return `This action updates a #${id} user`;
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}