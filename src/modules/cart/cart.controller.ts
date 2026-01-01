import { Controller, Post, Body, Patch, Get, Delete } from '@nestjs/common';
import { CartService } from './cart.service';
import { AddToCartDto, UpdateCartItemDto, RemoveFromCartDto } from './cart.dto';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Auth } from 'src/common/decorators/auth.decorator';
import { Role } from 'src/common/enums/user.enum';
import { Tokentype } from 'src/common/enums/token.enum';

@Controller('cart')
export class CartController {

    constructor(private readonly cartService: CartService) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post('add')
    addToCart(@Body() AddToCartDto: AddToCartDto, @User() user: UserDocument) {
        return this.cartService.addToCart(AddToCartDto, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch('update')
    updateCartItem(@Body() UpdateCartItemDto: UpdateCartItemDto, @User() user: UserDocument) {
        return this.cartService.updateCartItem(UpdateCartItemDto, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('remove')
    removeFromCart(@Body() RemoveFromCartDto: RemoveFromCartDto, @User() user: UserDocument) {
        return this.cartService.removeFromCart(RemoveFromCartDto, user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete('clear')
    clearCart(@User() user: UserDocument) {
        return this.cartService.clearCart(user);
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get()
    getCart(@User() user: UserDocument) {
        return this.cartService.getCart(user);
    }
}
