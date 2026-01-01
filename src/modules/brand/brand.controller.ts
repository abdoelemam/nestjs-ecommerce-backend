import { Controller, Post, Body, UploadedFile, ParseFilePipe, UseInterceptors, Param, Patch, Get, Delete, Query } from '@nestjs/common';
import { BrandService } from './brand.service';
import { CreateBrandDto, idDto, UpdateBrandDto } from './brand.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { multerCloud } from 'src/common/utils/multer/multer.cloud';
import { filevalidation } from 'src/common/utils/multer/multerFvalidation';
import { StorageEnum } from 'src/common/enums/multer.enum';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('brand')
export class BrandController {

    constructor(private readonly brandService: BrandService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    createBrand(@Body() CreateBrandDto: CreateBrandDto, @UploadedFile(ParseFilePipe) file: Express.Multer.File, @User() user: UserDocument) {
        return this.brandService.createBrand(CreateBrandDto, file, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('update/:id')
    @UseInterceptors(FileInterceptor('attachment', multerCloud({ fileTypes: filevalidation.image, storageType: StorageEnum.cloud })))
    updateBrand(@Body() UpdateBrandDto: UpdateBrandDto, @UploadedFile() file: Express.Multer.File, @User() user: UserDocument, @Param('id') id: string) {
        return this.brandService.updateBrand(UpdateBrandDto, file, user, id);
    }


    @Get()
    getAllBrands(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10',
        @Query('search') search?: string
    ) {
        return this.brandService.getAllBrands(
            parseInt(page),
            parseInt(limit),
            search
        );
    }

    @Get(':id')
    getBrandById(@Param('id') id: string) {
        return this.brandService.getBrandById(id);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('soft/:id')
    softDeleteBrand(@Param('id') id: string, @User() user: UserDocument) {
        return this.brandService.softDeleteBrand(id, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('hard/:id')
    hardDeleteBrand(@Param('id') id: string, @User() user: UserDocument) {
        return this.brandService.hardDeleteBrand(id, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('restore/:id')
    restoreBrand(@Param('id') id: string, @User() user: UserDocument) {
        return this.brandService.restoreBrand(id, user);
    }
}
