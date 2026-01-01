import { Controller, Post, Body, UploadedFile, ParseFilePipe, UseInterceptors, Param, Patch, Get, Delete, Query } from '@nestjs/common';
import { SubCategoryService } from './subcategory.service';
import { CreateSubCategoryDto, UpdateSubCategoryDto } from './subcategory.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerCloud } from 'src/common/utils/multer/multer.cloud';
import { filevalidation } from 'src/common/utils/multer/multerFvalidation';
import { StorageEnum } from 'src/common/enums/multer.enum';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('subcategory')
export class SubCategoryController {

    constructor(private readonly subcategoryService: SubCategoryService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    createSubCategory(@Body() CreateSubCategoryDto: CreateSubCategoryDto, @UploadedFile(ParseFilePipe) file: Express.Multer.File, @User() user: UserDocument) {
        return this.subcategoryService.createSubCategory(CreateSubCategoryDto, file, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('update/:id')
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    updateSubCategory(@Body() UpdateSubCategoryDto: UpdateSubCategoryDto, @UploadedFile() file: Express.Multer.File, @User() user: UserDocument, @Param('id') id: string) {
        return this.subcategoryService.updateSubCategory(UpdateSubCategoryDto, file, user, id);
    }


    @Get()
    getAllSubCategories(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('search') search?: string
    ) {
        return this.subcategoryService.getAllSubCategories(
            parseInt(page),
            parseInt(limit),
            search
        );
    }

    @Get(':id')
    getSubCategoryById(@Param('id') id: string) {
        return this.subcategoryService.getSubCategoryById(id);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('soft/:id')
    softDeleteSubCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.subcategoryService.softDeleteSubCategory(id, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('hard/:id')
    hardDeleteSubCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.subcategoryService.hardDeleteSubCategory(id, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('restore/:id')
    restoreSubCategory(@Param('id') id: string, @User() user: UserDocument) {
        return this.subcategoryService.restoreSubCategory(id, user);
    }
}
