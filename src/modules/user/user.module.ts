import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserModel, OtpModel } from 'src/DB/models';
import { UserRepo, OtpRepo } from 'src/DB';
import { TokenService } from 'src/common/token';
import { S3Service } from 'src/common/service/s3.service';
import { ProductModule } from '../product/product.module';

@Module({
  imports: [UserModel, OtpModel, ProductModule],
  controllers: [UserController],
  providers: [UserService, UserRepo, OtpRepo, TokenService, S3Service],
})
export class UserModule {
  // configure(consumer: MiddlewareConsumer): MiddlewareConsumer {
  //   consumer.apply(AuthenticationMiddleware)
  //     .forRoutes({ path: 'users/profile', method: RequestMethod.GET });
  //   return consumer;
  // }
}
