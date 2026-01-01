import { Module } from '@nestjs/common';
import { SubCategoryController } from './subcategory.controller';
import { SubCategoryService } from './subcategory.service';
import { SubCategoryModel, CategoryModel, UserModel } from 'src/DB';
import { SubCategoryRepo } from 'src/DB/repositories/subcategory.repo';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { TokenService } from 'src/common/token';
import { S3Service } from 'src/common/service/s3.service';
import { UserRepo } from 'src/DB';

@Module({
    imports: [SubCategoryModel, CategoryModel, UserModel],
    controllers: [SubCategoryController],
    providers: [SubCategoryService, SubCategoryRepo, CategoryRepo, UserRepo, TokenService, S3Service],
    exports: [SubCategoryService]
})
export class SubCategoryModule { }
