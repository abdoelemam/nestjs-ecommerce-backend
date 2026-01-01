import { Controller, Post, Body, UploadedFile, ParseFilePipe, UseInterceptors, Param, Patch, Get, Delete, Query } from '@nestjs/common';
import { CategoryService } from './category.service';
import { CreateCategoryDto, UpdateCategoryDto } from './category.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerCloud } from 'src/common/utils/multer/multer.cloud';
import { filevalidation } from 'src/common/utils/multer/multerFvalidation';
import { StorageEnum } from 'src/common/enums/multer.enum';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('category')
export class CategoryController {

    constructor(private readonly categoryService: CategoryService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    createCategory(@Body() CreateCategoryDto: CreateCategoryDto, @UploadedFile(ParseFilePipe) file: Express.Multer.File, @User() user: UserDocument) {
        return this.categoryService.createCategory(CreateCategoryDto, file, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('update/:id')
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    updateCategory(@Body() UpdateCategoryDto: UpdateCategoryDto, @UploadedFile() file: Express.Multer.File, @User() user: UserDocument, @Param('id') id: string) {
        return this.categoryService.updateCategory(UpdateCategoryDto, file, user, id);
    }


    @Get()
    getAllCategories(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('search') search?: string
    ) {
        return this.categoryService.getAllCategories(
            parseInt(page),
            parseInt(limit),
            search
        );
    }

    @Get(':id')
    getCategoryById(@Param('id') id: string) {
        return this.categoryService.getCategoryById(id);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('soft/:id')
    softDeleteCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.categoryService.softDeleteCategory(id, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('hard/:id')
    hardDeleteCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.categoryService.hardDeleteCategory(id, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('restore/:id')
    restoreCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.categoryService.restoreCategory(id, user);
    }
}
