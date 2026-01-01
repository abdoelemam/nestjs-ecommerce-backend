import { Module } from '@nestjs/common';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartModel, ProductModel, UserModel } from 'src/DB';
import { CartRepo } from 'src/DB/repositories/cart.repo';
import { ProductRepo } from 'src/DB/repositories/product.repo';
import { TokenService } from 'src/common/token';
import { UserRepo } from 'src/DB';

@Module({
    imports: [CartModel, ProductModel, UserModel],
    controllers: [CartController],
    providers: [CartService, CartRepo, ProductRepo, UserRepo, TokenService],
    exports: [CartService]
})
export class CartModule { }
