import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CreateCouponDto, UpdateCouponDto, ValidateCouponDto } from './coupon.dto';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('coupon')
export class CouponController {
    constructor(private readonly couponService: CouponService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    async create(@Body() createCouponDto: CreateCouponDto, @User() user: UserDocument) {
        return this.couponService.create(createCouponDto, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get()
    async findAll(
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 10,
        @Query('search') search?: string
    ) {
        return this.couponService.findAll({ page: +page, limit: +limit }, search);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get(':code')
    async findOne(@Param('code') code: string) {
        return this.couponService.findOne(code);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch(':code')
    async update(
        @Param('code') code: string,
        @Body() updateCouponDto: UpdateCouponDto,
        @User() user: UserDocument
    ) {
        return this.couponService.update(code, updateCouponDto, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('soft/:code')
    async softDelete(@Param('code') code: string, @User() user: UserDocument) {
        return this.couponService.softDelete(code, user);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Delete('hard/:code')
    async hardDelete(@Param('code') code: string) {
        return this.couponService.hardDelete(code);
    }

    @Auth([Role.ADMIN], Tokentype.access)
    @Patch('restore/:code')
    async restore(@Param('code') code: string) {
        return this.couponService.restore(code);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post('validate')
    async validate(@Body() validateCouponDto: ValidateCouponDto, @User() user: UserDocument) {
        return this.couponService.validateCoupon(validateCouponDto, user._id.toString());
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post('apply/:code')
    async apply(@Param('code') code: string, @User() user: UserDocument) {
        return this.couponService.applyCoupon(code, user._id.toString());
    }
}
