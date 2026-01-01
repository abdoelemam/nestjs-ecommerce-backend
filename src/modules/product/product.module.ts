import { Module } from '@nestjs/common';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';
import { ProductModel, CategoryModel, SubCategoryModel, BrandModel, UserModel } from 'src/DB';
import { ProductRepo } from 'src/DB/repositories/product.repo';
import { CategoryRepo } from 'src/DB/repositories/category.repo';
import { SubCategoryRepo } from 'src/DB/repositories/subcategory.repo';
import { BrandRepo } from 'src/DB/repositories/brand.repo';
import { TokenService } from 'src/common/token';
import { S3Service } from 'src/common/service/s3.service';
import { UserRepo } from 'src/DB';

@Module({
    imports: [ProductModel, CategoryModel, SubCategoryModel, BrandModel, UserModel],
    controllers: [ProductController],
    providers: [ProductService, ProductRepo, CategoryRepo, SubCategoryRepo, BrandRepo, UserRepo, TokenService, S3Service],
    exports: [ProductService, ProductRepo]
})
export class ProductModule { }
