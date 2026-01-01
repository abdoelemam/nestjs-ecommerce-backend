import { Controller, Post, Get, Patch, Delete, Req, Headers, Body, HttpCode, HttpStatus, BadRequestException, Logger, Param, Query } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { StripeService } from './stripe.service';
import { OrderService } from './order.service';
import { CreateOrderDto, UpdateOrderStatusDto, UpdatePaymentStatusDto } from './order.dto';
import { PaymentStatus, OrderStatus } from 'src/DB/models';
import Stripe from 'stripe';
import type { UserDocument } from 'src/DB';
import { User } from 'src/common/decorators/user.decorator';
import { Role } from 'src/common/enums';
import { Tokentype } from 'src/common/enums/token.enum';
import { Auth } from 'src/common/decorators/auth.decorator';


@Controller('order')
export class OrderController {
    private readonly logger = new Logger(OrderController.name);

    constructor(
        private readonly stripeService: StripeService,
        private readonly orderService: OrderService,
    ) { }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post()
    async createOrder(@Body() createOrderDto: CreateOrderDto, @User() user: UserDocument) {
        try {
            const order = await this.orderService.createOrder(createOrderDto, user);

            return {
                success: true,
                order,
                message: 'Order created successfully'
            };
        } catch (error) {
            this.logger.error(`Order creation failed: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get()
    async getUserOrders(@User() user: UserDocument) {
        try {
            const orders = await this.orderService.getUserOrders(user as any);

            return {
                success: true,
                orders,
                count: orders.length
            };
        } catch (error) {
            this.logger.error(`Failed to get orders: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get('all')
    async getAllOrders(
        @Query('page') page: string = '1',
        @Query('limit') limit: string = '10'
    ) {
        try {
            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);

            const result = await this.orderService.getAllOrders(pageNum, limitNum);

            return {
                success: true,
                ...result
            };
        } catch (error) {
            this.logger.error(`Failed to get all orders: ${error.message}`);
            throw error;
        }
    }

    @Get('success')
    async paymentSuccess(@Query('session_id') sessionId: string) {
        return `
        <html>
        <head><meta charset="UTF-8"></head>
        <body style="text-align: center; padding: 50px; font-family: sans-serif;">
          <h1 style="color: green;">✅ تم الدفع بنجاح</h1>
          <p>رقم العملية: ${sessionId}</p>
          <p>تم تحديث حالة الطلب إلى "مدفوع"</p>
        </body>
        </html>
      `;
    }

    @Get('cancel')
    async paymentCancel() {
        return `
        <html>
        <head><meta charset="UTF-8"></head>
        <body style="text-align: center; padding: 50px; font-family: sans-serif;">
          <h1 style="color: red;">❌ تم إلغاء العملية</h1>
          <p>لم يتم خصم أي مبلغ.</p>
        </body>
        </html>
      `;
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Get(':id')
    async getOrderById(@Param('id') orderId: string, @User() user: UserDocument) {
        try {
            const order = await this.orderService.getOrderById(orderId, user);

            return {
                success: true,
                order
            };
        } catch (error) {
            this.logger.error(`Failed to get order: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Patch(':id/status')
    async updateOrderStatus(
        @Param('id') orderId: string,
        @Body() updateDto: UpdateOrderStatusDto
    ) {
        try {
            const order = await this.orderService.updateOrderStatus(orderId, updateDto);

            return {
                success: true,
                order,
                message: 'Order status updated successfully'
            };
        } catch (error) {
            this.logger.error(`Failed to update order status: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete(':id/cancel')
    async cancelOrder(@Param('id') orderId: string, @User() user: UserDocument) {
        try {
            const result = await this.orderService.cancelOrder(orderId, user);

            return {
                success: true,
                ...result
            };
        } catch (error) {
            this.logger.error(`Failed to cancel order: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Delete(':id')
    async deleteOrder(@Param('id') orderId: string) {
        try {
            const result = await this.orderService.deleteOrder(orderId);

            return {
                success: true,
                ...result
            };
        } catch (error) {
            this.logger.error(`Failed to delete order: ${error.message}`);
            throw error;
        }
    }

    @Auth([Role.ADMIN, Role.USER], Tokentype.access)
    @Post(':id/checkout')
    async createCheckout(@Param('id') orderId: string) {
        try {
            const order = await this.orderService.getOrderById(orderId);

            if (!order) {
                throw new BadRequestException('Order not found');
            }

            if (order.paymentMethod !== 'stripe') {
                throw new BadRequestException('Checkout is only available for orders with Stripe payment method. This order uses cash on delivery.');
            }

            if (order.paymentStatus === 'paid') {
                throw new BadRequestException('This order has already been paid');
            }

            const { url, sessionId } = await this.stripeService.createCheckoutSession(orderId);

            return {
                success: true,
                url,
                sessionId,
                message: 'Checkout session created successfully',
            };
        } catch (error) {
            this.logger.error(`Checkout creation failed: ${error.message}`);
            throw error;
        }
    }

    @Post('webhook')
    @HttpCode(HttpStatus.OK)
    async handleWebhook(
        @Req() req: RawBodyRequest<Request>,
        @Headers('stripe-signature') signature: string,
    ) {
        if (!signature) {
            throw new BadRequestException('Missing stripe-signature header');
        }

        try {
            const payload = req.rawBody || req.body;

            const event = this.stripeService.verifyWebhookSignature(payload, signature);

            this.logger.log(`Received webhook event: ${event.type}`);

            switch (event.type) {
                case 'checkout.session.completed':
                    await this.handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
                    break;

                case 'checkout.session.expired':
                    await this.handleCheckoutSessionExpired(event.data.object as Stripe.Checkout.Session);
                    break;

                case 'payment_intent.succeeded':
                    this.logger.log(`Payment succeeded: ${event.data.object.id}`);
                    break;

                case 'payment_intent.payment_failed':
                    this.logger.log(`Payment failed: ${event.data.object.id}`);
                    break;

                default:
                    this.logger.log(`Unhandled event type: ${event.type}`);
            }

            return { received: true };
        } catch (error) {
            this.logger.error(`Webhook error: ${error.message}`);
            throw new BadRequestException(`Webhook Error: ${error.message}`);
        }
    }

    private async handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
        const orderId = session.metadata?.orderId;

        if (!orderId) {
            this.logger.error('Order ID not found in session metadata');
            return;
        }

        this.logger.log(`Payment successful for order: ${orderId}`);
        this.logger.log(`Session ID: ${session.id}`);
        this.logger.log(`Payment Status: ${session.payment_status}`);
        this.logger.log(`Amount Total: ${session.amount_total}`);

        try {
            await this.orderService.updatePaymentStatus(
                orderId,
                { paymentStatus: PaymentStatus.PAID },
                session.id
            );
            this.logger.log(`Order ${orderId} marked as PAID successfully`);
        } catch (error) {
            this.logger.error(`Failed to update order status: ${error.message}`);
        }
    }

    private async handleCheckoutSessionExpired(session: Stripe.Checkout.Session) {
        const orderId = session.metadata?.orderId;

        if (!orderId) {
            this.logger.error('Order ID not found in session metadata');
            return;
        }

        this.logger.log(`Checkout session expired for order: ${orderId}`);

        try {
            await this.orderService.updateOrderStatus(orderId, {
                orderStatus: OrderStatus.CANCELLED
            });
            this.logger.log(`Order ${orderId} marked as CANCELLED due to session expiry`);
        } catch (error) {
            this.logger.error(`Failed to update order status: ${error.message}`);
        }
    }
}
