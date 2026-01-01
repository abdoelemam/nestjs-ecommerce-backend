import { BadRequestException, Injectable } from '@nestjs/common';
import { AddToCartDto, UpdateCartItemDto, RemoveFromCartDto } from './cart.dto';
import { UserDocument } from 'src/DB';
import { CartRepo } from 'src/DB/repositories/cart.repo';
import { ProductRepo } from 'src/DB/repositories/product.repo';
import { Types } from 'mongoose';

@Injectable()
export class CartService {
    constructor(
        private readonly cartRepo: CartRepo,
        private readonly productRepo: ProductRepo
    ) { }

    async addToCart(AddToCartDto: AddToCartDto, user: UserDocument) {
        try {
            const { productId, quantity } = AddToCartDto;
            const { _id: userId } = user;

            const product = await this.productRepo.findOne({
                filter: { _id: new Types.ObjectId(productId as any), deletedAt: null }
            });

            if (!product) {
                throw new BadRequestException('Product not found or has been deleted');
            }

            if (product.stock < quantity) {
                throw new BadRequestException(`Only ${product.stock} items available in stock`);
            }

            let cart = await this.cartRepo.findOne({ filter: { user: userId } });

            if (!cart) {
                cart = await this.cartRepo.create({
                    user: userId,
                    items: [],
                    subtotal: 0,
                    totalDiscount: 0,
                    totalPrice: 0
                });
            }

            const existingItemIndex = cart.items.findIndex(
                item => item.product.toString() === productId.toString()
            );

            if (existingItemIndex > -1) {
                const newQuantity = cart.items[existingItemIndex].quantity + quantity;

                if (product.stock < newQuantity) {
                    throw new BadRequestException(`Only ${product.stock} items available in stock`);
                }

                cart.items[existingItemIndex].quantity = newQuantity;
            } else {
                cart.items.push({
                    product: new Types.ObjectId(productId as any),
                    quantity,
                    price: product.price,
                    discount: product.discount
                });
            }

            this.calculateTotals(cart);

            await this.cartRepo.updateOne(
                { user: userId },
                {
                    items: cart.items,
                    subtotal: cart.subtotal,
                    totalDiscount: cart.totalDiscount,
                    totalPrice: cart.totalPrice
                }
            );

            return this.getCart(user);
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async updateCartItem(UpdateCartItemDto: UpdateCartItemDto, user: UserDocument) {
        try {
            const { productId, quantity } = UpdateCartItemDto;
            const { _id: userId } = user;

            const cart = await this.cartRepo.findOne({ filter: { user: userId } });

            if (!cart) {
                throw new BadRequestException('Cart not found');
            }

            const itemIndex = cart.items.findIndex(
                item => item.product.toString() === productId.toString()
            );

            if (itemIndex === -1) {
                throw new BadRequestException('Product not found in cart');
            }

            const product = await this.productRepo.findOne({
                filter: { _id: new Types.ObjectId(productId as any), deletedAt: null }
            });

            if (!product) {
                throw new BadRequestException('Product not found or has been deleted');
            }

            if (product.stock < quantity) {
                throw new BadRequestException(`Only ${product.stock} items available in stock`);
            }

            cart.items[itemIndex].quantity = quantity;

            // Calculate totals
            this.calculateTotals(cart);

            // Save cart
            await this.cartRepo.updateOne(
                { user: userId },
                {
                    items: cart.items,
                    subtotal: cart.subtotal,
                    totalDiscount: cart.totalDiscount,
                    totalPrice: cart.totalPrice
                }
            );

            return this.getCart(user);
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async removeFromCart(RemoveFromCartDto: RemoveFromCartDto, user: UserDocument) {
        try {
            const { productId } = RemoveFromCartDto;
            const { _id: userId } = user;

            // Find cart
            const cart = await this.cartRepo.findOne({ filter: { user: userId } });

            if (!cart) {
                throw new BadRequestException('Cart not found');
            }

            cart.items = cart.items.filter(
                item => item.product.toString() !== productId.toString()
            );

            // Calculate totals
            this.calculateTotals(cart);

            // Save cart
            await this.cartRepo.updateOne(
                { user: userId },
                {
                    items: cart.items,
                    subtotal: cart.subtotal,
                    totalDiscount: cart.totalDiscount,
                    totalPrice: cart.totalPrice
                }
            );

            return this.getCart(user);
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async clearCart(user: UserDocument) {
        try {
            const { _id: userId } = user;

            // Find cart
            const cart = await this.cartRepo.findOne({ filter: { user: userId } });

            if (!cart) {
                throw new BadRequestException('Cart not found');
            }

            await this.cartRepo.updateOne(
                { user: userId },
                {
                    items: [],
                    subtotal: 0,
                    totalDiscount: 0,
                    totalPrice: 0
                }
            );

            return { message: 'Cart cleared successfully' };
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async getCart(user: UserDocument) {
        try {
            const { _id: userId } = user;

            let cart = await this.cartRepo.findOne({
                filter: { user: userId },
                options: { populate: 'items.product' }
            });

            if (!cart) {
                cart = await this.cartRepo.create({
                    user: userId,
                    items: [],
                    subtotal: 0,
                    totalDiscount: 0,
                    totalPrice: 0
                });
            }

            return cart;
        }
        catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    private calculateTotals(cart: any) {
        let subtotal = 0;
        let totalDiscount = 0;

        cart.items.forEach(item => {
            const itemSubtotal = item.price * item.quantity;
            subtotal += itemSubtotal;

            if (item.discount) {
                const itemDiscount = (itemSubtotal * item.discount) / 100;
                totalDiscount += itemDiscount;
            }
        });

        cart.subtotal = subtotal;
        cart.totalDiscount = totalDiscount;
        cart.totalPrice = subtotal - totalDiscount;
    }
}
