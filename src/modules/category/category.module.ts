import { Module } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { CategoryModel, UserModel } from 'src/DB';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { TokenService } from 'src/common/token';
import { S3Service } from 'src/common/service/s3.service';
import { UserRepo } from 'src/DB';

@Module({
  imports: [CategoryModel, UserModel],
  controllers: [CategoryController],
  providers: [CategoryService, CategoryRepo, UserRepo, TokenService, S3Service]
})
export class CategoryModule { }
