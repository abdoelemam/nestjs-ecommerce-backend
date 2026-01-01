import { Module } from '@nestjs/common';
import { CouponService } from './coupon.service';
import { CouponController } from './coupon.controller';
import { CouponModel, UserModel } from 'src/DB/models';
import { CouponRepo, UserRepo } from 'src/DB/repositories';
import { TokenService } from 'src/common/token';

@Module({
    imports: [CouponModel, UserModel],
    controllers: [CouponController],
    providers: [CouponService, CouponRepo, TokenService, UserRepo],
    exports: [CouponService]
})
export class CouponModule { }
