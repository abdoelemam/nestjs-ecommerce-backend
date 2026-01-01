import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OrderController } from './order.controller';
import { StripeService } from './stripe.service';
import { OrderService } from './order.service';
import { OrderModel, UserModel } from 'src/DB/models';
import { OrderRepo, UserRepo } from 'src/DB/repositories';
import { CartRepo } from 'src/DB/repositories/cart.repo';
import { CouponRepo } from 'src/DB/repositories';
import { CartModel } from 'src/DB/models/cart.models';
import { CouponModel } from 'src/DB/models';
import { TokenService } from 'src/common/token';

@Module({
    imports: [ConfigModule, OrderModel, CartModel, CouponModel, UserModel],
    controllers: [OrderController],
    providers: [StripeService, OrderService, OrderRepo, CartRepo, CouponRepo, TokenService, UserRepo],
    exports: [StripeService, OrderService],
})
export class OrderModule { }
