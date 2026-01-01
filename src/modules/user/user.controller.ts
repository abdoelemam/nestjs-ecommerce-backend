import { Controller, Get, Post, Body, Patch, Param, Delete, UnauthorizedException, UseGuards, SetMetadata, UseInterceptors, UploadedFile, BadRequestException, ParseFilePipe, UploadedFiles, Request } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto, ResendOtpDto, signupDto, ConfirmEmailDto, loginDto, AddToWishlistDto } from './dto/userdto';
import { UpdateUserDto } from './dto/userdto';
import type { UserRequest } from '../../common/user.interface';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { AuthenticationGuard } from 'src/common/guards/authentication.guard';
import { Tokentype } from 'src/common/enums/token.enum';
import { Rolefunc } from 'src/common/decorators/role.decorator';
import { Role } from 'src/common/enums/user.enum';
import { AuthorizationGuard } from 'src/common/guards/authorization';
import { FileFieldsInterceptor, FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import multer from 'multer';
import { multerLocal } from 'src/common/utils/multer/multer.local';
import { multerCloud } from 'src/common/utils/multer/multer.cloud';
import { StorageEnum } from 'src/common/enums/multer.enum';






@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) { }

  @Post('signup')
  signup(@Body() body: signupDto) {
    return this.userService.signup(body);
  }

  @Post('ResendOtp')
  ResendOtp(@Body() body: ResendOtpDto) {
    return this.userService.ResendOtp(body);
  }

  @Patch('ConfirmEmail')
  ConfirmEmail(@Body() body: ConfirmEmailDto) {
    return this.userService.ConfirmEmail(body);
  }

  @Post('Login')
  Login(@Body() body: loginDto) {
    return this.userService.Login(body);
  }
  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Get('profile')
  findOne(@Request() req: UserRequest) {
    if (!req.decodedToken) {
      throw new UnauthorizedException('User not found');
    }
    return this.userService.findOne(req.decodedToken.userId);
  }

  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Post('upload')
  @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: ['image/jpeg', 'image/png'], storageType: StorageEnum.cloud })))
  async uploadFile(@UploadedFile(ParseFilePipe) file: Express.Multer.File, @Request() req: UserRequest) {
    const url = await this.userService.uploadFile(file, req.decodedToken);
    return { message: 'File uploaded successfully', url };
  }


  @Post('uploads')
  @UseInterceptors(FilesInterceptor('attachments', 2, multerLocal(['image/jpeg', 'image/png'])))
  uploadFiles(@UploadedFiles(ParseFilePipe) files: Express.Multer.File[]) {
    return { message: 'File uploaded successfully', files };
  }

  @Post('uploadFiles')
  @UseInterceptors(FileFieldsInterceptor(
    [
      { name: 'attachment', maxCount: 1 },
      { name: 'attachments', maxCount: 2 },
    ],
    multerLocal(['image/jpeg', 'image/png'])
  ))
  uploadMultipleFiles(@UploadedFiles() files: [Express.Multer.File[], Express.Multer.File[]]) {
    return { message: 'File uploaded successfully', files };
  }


  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Post('wishlist')
  addToWishlist(@Body() body: AddToWishlistDto, @User() user: UserDocument) {
    return this.userService.addToWishlist(user._id.toString(), body.productId);
  }

  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Get('wishlist')
  getWishlist(@User() user: UserDocument) {
    return this.userService.getWishlist(user._id.toString());
  }

  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Delete('wishlist/:productId')
  removeFromWishlist(@Param('productId') productId: string, @User() user: UserDocument) {
    return this.userService.removeFromWishlist(user._id.toString(), productId);
  }

  @SetMetadata('typeToken', Tokentype.access)
  @Rolefunc([Role.ADMIN, Role.USER])
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @Delete('wishlist')
  clearWishlist(@User() user: UserDocument) {
    return this.userService.clearWishlist(user._id.toString());
  }



  @Get()
  findAll() {
    return this.userService.findAll();
  }


  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.userService.update(+id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.userService.remove(+id);
  }
}
