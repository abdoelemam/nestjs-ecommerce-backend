import { Injectable, ConflictException, InternalServerErrorException, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfirmEmailDto, CreateUserDto, loginDto, ResendOtpDto, signupDto, UpdateUserDto, AddToWishlistDto } from './dto/userdto';
import { UserRepo, OtpRepo, ProductRepo } from 'src/DB/repositories';
import { OtpDocument, UserDocument } from 'src/DB';
import { generateOTP } from 'src/common/service';
import { hashh, comparee } from 'src/common/hash';
import { TokenService } from 'src/common/token';
import { Role } from 'src/common/enums';
import { UserType } from 'src/common/enums/token.enum';
import { StorageEnum } from 'src/common/enums/multer.enum';
import { S3Service } from 'src/common/service/s3.service';

@Injectable()
export class UserService {
  constructor(
    private readonly UserRepo: UserRepo,
    private readonly OtpRepo: OtpRepo,
    private readonly tokenService: TokenService,
    private readonly s3Service: S3Service,
    private readonly ProductRepo: ProductRepo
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
    const tokens = this.tokenService.createToken(user._id, userType);

    return {
      message: 'Login successful',
      ...tokens
    };
  }

  async uploadFile(file: Express.Multer.File, decodedToken: any) {
    console.log(decodedToken);
    const url = await this.s3Service.uploadFile({
      file,
      storageType: StorageEnum.cloud,
      path: `userss/${decodedToken.userId}/profileImage/`,
      ACL: 'private',
    });
    return url;
  }


  create(body: CreateUserDto) {
    return this.UserRepo.create(body);
  }

  findAll() {
    return this.UserRepo.find({});
  }

  findOne(id: number) {
    return this.UserRepo.findOne({ filter: { _id: id } });
  }

  update(id: number, updateUserDto: UpdateUserDto) {
    return this.UserRepo.updateOne({ filter: { _id: id } }, updateUserDto);
  }

  remove(id: number) {
    return this.UserRepo.deleteOne({ filter: { _id: id } });
  }


  async addToWishlist(userId: string, productId: string) {
    const product = await this.ProductRepo.findOne({ filter: { _id: productId } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const user = await this.UserRepo.findOne({ filter: { _id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.wishlist.some(id => id.toString() === productId)) {
      throw new BadRequestException('Product already in wishlist');
    }

    user.wishlist.push(productId as any);
    await user.save();

    return { message: 'Product added to wishlist successfully' };
  }

  async removeFromWishlist(userId: string, productId: string) {
    const user = await this.UserRepo.findOne({ filter: { _id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const productIndex = user.wishlist.findIndex(id => id.toString() === productId);
    if (productIndex === -1) {
      throw new NotFoundException('Product not found in wishlist');
    }

    user.wishlist.splice(productIndex, 1);
    await user.save();

    return { message: 'Product removed from wishlist successfully' };
  }

  async getWishlist(userId: string) {
    const user = await this.UserRepo.findOne({
      filter: { _id: userId },
      options: { populate: 'wishlist' }
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      wishlist: user.wishlist,
      count: user.wishlist.length
    };
  }

  async clearWishlist(userId: string) {
    const user = await this.UserRepo.findOne({ filter: { _id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.wishlist = [];
    await user.save();

    return { message: 'Wishlist cleared successfully' };
  }
}