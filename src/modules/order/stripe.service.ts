import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { OrderRepo } from 'src/DB/repositories';

@Injectable()
export class StripeService {
    private stripe: Stripe;

    constructor(
        private configService: ConfigService,
        private orderRepo: OrderRepo,
    ) {
        const secretKey = this.configService.get<string>('STRIPE_SECRET_KEY');

        if (!secretKey) {
            throw new Error('STRIPE_SECRET_KEY is not defined in environment variables');
        }

        this.stripe = new Stripe(secretKey, {
            apiVersion: '2025-12-15.clover',
        });
    }

    async createCheckoutSession(orderId: string): Promise<{ url: string; sessionId: string }> {
        try {
            const order = await this.orderRepo.findOne({
                filter: { _id: orderId, isDeleted: false },
                options: { populate: 'items.product' }
            });

            if (!order) {
                throw new NotFoundException('Order not found');
            }

            const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [{
                price_data: {
                    currency: 'egp',
                    product_data: {
                        name: `Order #${orderId.slice(-8)}`,
                        description: `${order.items.length} item(s)${order.couponDiscount > 0 ? ' - Coupon applied' : ''}`,
                    },
                    unit_amount: Math.round(order.totalPrice * 100),
                },
                quantity: 1,
            }];

            const session = await this.stripe.checkout.sessions.create({
                payment_method_types: ['card'],
                line_items: lineItems,
                mode: 'payment',
                success_url: 'http://localhost:3000/order/success?session_id={CHECKOUT_SESSION_ID}',
                cancel_url: 'http://localhost:3000/order/cancel',
                metadata: {
                    orderId: orderId,
                    userId: order.user.toString(),
                    subtotal: order.subtotal.toString(),
                    totalDiscount: order.totalDiscount.toString(),
                    couponDiscount: order.couponDiscount.toString(),
                    totalPrice: order.totalPrice.toString(),
                },
                client_reference_id: orderId,
            });

            if (!session.url) {
                throw new BadRequestException('Failed to generate checkout URL');
            }

            return {
                url: session.url,
                sessionId: session.id,
            };
        } catch (error) {
            if (error instanceof NotFoundException) {
                throw error;
            }
            throw new BadRequestException(`Stripe checkout session creation failed: ${error.message}`);
        }
    }

    async retrieveCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
        try {
            return await this.stripe.checkout.sessions.retrieve(sessionId);
        } catch (error) {
            throw new BadRequestException(`Failed to retrieve checkout session: ${error.message}`);
        }
    }

    verifyWebhookSignature(payload: string | Buffer, signature: string): Stripe.Event {
        const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

        if (!webhookSecret) {
            throw new Error('STRIPE_WEBHOOK_SECRET is not defined in environment variables');
        }

        try {
            return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
        } catch (error) {
            throw new BadRequestException(`Webhook signature verification failed: ${error.message}`);
        }
    }

    async createRefund(paymentIntentId: string, amount?: number): Promise<Stripe.Refund> {
        try {
            const refundData: Stripe.RefundCreateParams = {
                payment_intent: paymentIntentId,
            };

            if (amount) {
                refundData.amount = Math.round(amount * 100);
            }

            return await this.stripe.refunds.create(refundData);
        } catch (error) {
            throw new BadRequestException(`Failed to create refund: ${error.message}`);
        }
    }
}
