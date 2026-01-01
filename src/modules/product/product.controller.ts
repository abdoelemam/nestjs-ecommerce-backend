import { Controller, Post, Body, UploadedFiles, ParseFilePipe, UseInterceptors, Param, Patch, Get, Delete, Query } from '@nestjs/common';
import { ProductService } from './product.service';
import { CreateProductDto, UpdateProductDto } from './product.dto';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { multerCloud } from 'src/common/utils/multer/multer.cloud';
import { filevalidation } from 'src/common/utils/multer/multerFvalidation';
import { StorageEnum } from 'src/common/enums/multer.enum';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('product')
export class ProductController {

    constructor(private readonly productService: ProductService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    @UseInterceptors(
        FileFieldsInterceptor([
            { name: 'coverImage', maxCount: 1 },
            { name: 'images', maxCount: 10 }
        ], multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud }))
    )
    createProduct(
        @Body() CreateProductDto: CreateProductDto,
        @UploadedFiles() files: { coverImage?: Express.Multer.File[], images?: Express.Multer.File[] },
        @User() user: UserDocument
    ) {
        return this.productService.createProduct(CreateProductDto, files, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('update/:id')
    @UseInterceptors(
        FileFieldsInterceptor([
            { name: 'coverImage', maxCount: 1 },
            { name: 'images', maxCount: 10 }
        ], multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud }))
    )
    updateProduct(
        @Body() UpdateProductDto: UpdateProductDto,
        @UploadedFiles() files: { coverImage?: Express.Multer.File[], images?: Express.Multer.File[] },
        @User() user: UserDocument,
        @Param('id') id: string
    ) {
        return this.productService.updateProduct(UpdateProductDto, files, user, id);
    }


    @Get()
    getAllProducts(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('search') search?: string
    ) {
        return this.productService.getAllProducts(
            parseInt(page),
            parseInt(limit),
            search
        );
    }

    @Get(':id')
    getProductById(@Param('id') id: string) {
        return this.productService.getProductById(id);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('soft/:id')
    softDeleteProduct(@Param('id') id: string, @User() user: UserDocument) {
        return this.productService.softDeleteProduct(id, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('hard/:id')
    hardDeleteProduct(@Param('id') id: string, @User() user: UserDocument) {
        return this.productService.hardDeleteProduct(id, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('restore/:id')
    restoreProduct(@Param('id') id: string, @User() user: UserDocument) {
        return this.productService.restoreProduct(id, user);
    }
}
