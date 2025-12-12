import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserModel, OtpModel } from 'src/DB/models';
import { UserRepo, OtpRepo } from 'src/DB';

@Module({
  imports: [UserModel, OtpModel],
  controllers: [UserController],
  providers: [UserService, UserRepo, OtpRepo],
})
export class UserModule { }
