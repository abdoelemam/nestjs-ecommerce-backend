import { Module } from '@nestjs/common';
import { BrandController } from './brand.controller';
import { BrandService } from './brand.service';
import { BrandModel, UserModel } from 'src/DB';
import { BrandRepo } from 'src/DB/repositories/brand.repo';
import { TokenService } from 'src/common/token';
import { S3Service } from 'src/common/service/s3.service';
import { UserRepo } from 'src/DB';

@Module({
  imports: [BrandModel, UserModel],
  controllers: [BrandController],
  providers: [BrandService, BrandRepo, UserRepo, TokenService, S3Service]
})
export class BrandModule { }
