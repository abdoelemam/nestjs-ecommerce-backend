import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { UserService } from './user.service';
import { CreateUserDto, ResendOtpDto, signupDto, ConfirmEmailDto, loginDto } from './dto/userdto';
import { UpdateUserDto } from './dto/userdto';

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


  @Post()
  create(@Body() body: CreateUserDto) {
    return this.userService.create(body);
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.userService.findOne(+id);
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
