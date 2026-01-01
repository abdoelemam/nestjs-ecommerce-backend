import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { CreateOrderDto, UpdateOrderStatusDto, UpdatePaymentStatusDto } from './order.dto';
import { OrderRepo } from 'src/DB/repositories';
import { CartRepo } from 'src/DB/repositories/cart.repo';
import { CouponRepo } from 'src/DB/repositories';
import { UserDocument } from 'src/DB';
import { Types } from 'mongoose';
import { OrderStatus, PaymentStatus, PaymentMethod } from 'src/DB/models';

@Injectable()
export class OrderService {
    constructor(
        private readonly orderRepo: OrderRepo,
        private readonly cartRepo: CartRepo,
        private readonly couponRepo: CouponRepo,
    ) { }

    async createOrder(createOrderDto: CreateOrderDto, user: UserDocument) {
        try {
            const { shippingAddress, paymentMethod, couponCode } = createOrderDto;

            console.log('Creating order for user:', user._id);

            const userId = typeof user._id === 'string' ? new Types.ObjectId(user._id) : user._id;

            const cart = await this.cartRepo.findOne({
                filter: { user: userId },
                options: { populate: 'items.product' }
            });

            console.log('Found cart:', cart ? `${cart.items?.length} items` : 'null');

            if (!cart || cart.items.length === 0) {
                throw new BadRequestException('Cart is empty');
            }

            for (const item of cart.items) {
                const product: any = item.product;
                if (product.stock < item.quantity) {
                    throw new BadRequestException(
                        `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}`
                    );
                }
            }

            let subtotal = cart.subtotal;
            let totalDiscount = cart.totalDiscount;
            let couponDiscount = 0;
            let couponId: Types.ObjectId | undefined = undefined;

            if (couponCode) {
                const coupon = await this.couponRepo.findOne({
                    filter: { code: couponCode, isDeleted: false }
                });

                if (!coupon) {
                    throw new BadRequestException('Invalid coupon code');
                }

                const now = new Date();
                if (now < coupon.startDate || now > coupon.endDate) {
                    throw new BadRequestException('Coupon has expired or not yet valid');
                }

                if (coupon.maxUsageCount && coupon.usageCount >= coupon.maxUsageCount) {
                    throw new BadRequestException('Coupon usage limit reached');
                }

                if (coupon.discountType === 'percentage') {
                    couponDiscount = (subtotal * coupon.discountValue) / 100;
                } else {
                    couponDiscount = coupon.discountValue;
                }

                couponId = coupon._id;

                const userId = user._id.toString();
                const userUsage = coupon.usedBy?.find(usage => usage.user.toString() === userId);

                if (userUsage && userUsage.count >= 1) {
                    throw new BadRequestException('You have already used this coupon');
                }

                if (userUsage) {
                    // Increment existing user's usage count
                    await this.couponRepo.updateOne(
                        { _id: coupon._id, 'usedBy.user': userId },
                        {
                            $inc: { usageCount: 1, 'usedBy.$.count': 1 },
                            $set: { 'usedBy.$.usedAt': new Date() }
                        }
                    );
                } else {
                    await this.couponRepo.updateOne(
                        { _id: coupon._id },
                        {
                            $inc: { usageCount: 1 },
                            $push: {
                                usedBy: {
                                    user: user._id,
                                    usedAt: new Date(),
                                    count: 1
                                }
                            }
                        }
                    );
                }
            }

            const totalPrice = subtotal - totalDiscount - couponDiscount;

            const userIdForOrder = typeof user._id === 'string'
                ? new Types.ObjectId(user._id)
                : user._id;

            const order = await this.orderRepo.create({
                user: userIdForOrder,
                items: cart.items.map(item => ({
                    product: item.product,
                    quantity: item.quantity,
                    price: item.price,
                    discount: item.discount || 0
                })),
                subtotal,
                totalDiscount,
                couponDiscount,
                totalPrice,
                coupon: couponId,
                paymentMethod,
                paymentStatus: paymentMethod === PaymentMethod.CASH ? PaymentStatus.PENDING : PaymentStatus.PENDING,
                orderStatus: OrderStatus.PENDING,
                shippingAddress
            });

            await this.cartRepo.updateOne(
                { user: user._id },
                {
                    items: [],
                    subtotal: 0,
                    totalDiscount: 0,
                    totalPrice: 0
                }
            );

            return order;
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async getUserOrders(user: UserDocument) {
        try {
            const userIdString = user._id.toString();
            const userIdObjectId = typeof user._id === 'string'
                ? new Types.ObjectId(user._id)
                : user._id;

            const orders = await this.orderRepo.find({
                filter: {
                    $or: [
                        { user: userIdString },
                        { user: userIdObjectId }
                    ],
                    isDeleted: false
                },
                options: {
                    populate: 'items.product coupon',
                    sort: { createdAt: -1 }
                }
            });

            return orders;
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async getAllOrders(page: number = 1, limit: number = 10) {
        try {
            const skip = (page - 1) * limit;

            const orders = await this.orderRepo.find({
                filter: { isDeleted: false },
                options: {
                    populate: 'user items.product coupon',
                    sort: { createdAt: -1 },
                    skip,
                    limit
                }
            });

            const total = await this.orderRepo.find({ filter: { isDeleted: false } }).then(orders => orders.length);

            return {
                orders,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            throw new BadRequestException(error.message);
        }
    }

    async getOrderById(orderId: string, user?: UserDocument) {
        try {
            const filter: any = { _id: orderId, isDeleted: false };

            if (user) {
                const userIdString = user._id.toString();
                const userIdObjectId = typeof user._id === 'string'
                    ? new Types.ObjectId(user._id)
                    : user._id;

                filter.$or = [
                    { user: userIdString },
                    { user: userIdObjectId }
                ];
            }

            const order = await this.orderRepo.findOne({
                filter,
                options: { populate: 'items.product coupon user' }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            return order;
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException(error.message);
        }
    }

    async updateOrderStatus(orderId: string, updateDto: UpdateOrderStatusDto) {
        try {
            const order = await this.orderRepo.findOne({
                filter: { _id: orderId, isDeleted: false }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            await this.orderRepo.updateOne(
                { _id: orderId },
                { orderStatus: updateDto.orderStatus }
            );

            return this.getOrderById(orderId);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException(error.message);
        }
    }

    async updatePaymentStatus(orderId: string, updateDto: UpdatePaymentStatusDto, stripeSessionId?: string) {
        try {
            const order = await this.orderRepo.findOne({
                filter: { _id: orderId, isDeleted: false }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            const updateData: any = { paymentStatus: updateDto.paymentStatus };

            if (updateDto.paymentStatus === PaymentStatus.PAID) {
                updateData.orderStatus = OrderStatus.CONFIRMED;
                if (stripeSessionId) {
                    updateData.paymentIntentId = stripeSessionId;
                }
            }

            await this.orderRepo.updateOne({ _id: orderId }, updateData);

            return this.getOrderById(orderId);
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException(error.message);
        }
    }

    async cancelOrder(orderId: string, user: UserDocument) {
        try {
            const userIdString = user._id.toString();
            const userIdObjectId = typeof user._id === 'string'
                ? new Types.ObjectId(user._id)
                : user._id;

            const order = await this.orderRepo.findOne({
                filter: {
                    _id: orderId,
                    $or: [
                        { user: userIdString },
                        { user: userIdObjectId }
                    ],
                    isDeleted: false
                }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            if (order.orderStatus !== OrderStatus.PENDING) {
                throw new BadRequestException('Only pending orders can be cancelled');
            }

            await this.orderRepo.updateOne(
                { _id: orderId },
                {
                    orderStatus: OrderStatus.CANCELLED,
                    isDeleted: true,
                    deletedAt: new Date()
                }
            );

            return { message: 'Order cancelled successfully' };
        } catch (error) {
            if (error instanceof NotFoundException || error instanceof BadRequestException) {
                throw error;
            }
            throw new BadRequestException(error.message);
        }
    }

    async deleteOrder(orderId: string) {
        try {
            const order = await this.orderRepo.findOne({
                filter: { _id: orderId }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            await this.orderRepo.updateOne(
                { _id: orderId },
                {
                    isDeleted: true,
                    deletedAt: new Date()
                }
            );

            return { message: 'Order deleted successfully' };
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException(error.message);
        }
    }
}
