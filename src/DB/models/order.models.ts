import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";

@Schema({ _id: false })
export class OrderItem {
    @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
    product: Types.ObjectId;

    @Prop({ type: Number, required: true, min: 1 })
    quantity: number;

    @Prop({ type: Number, required: true, min: 0 })
    price: number;

    @Prop({ type: Number, min: 0, max: 100, default: 0 })
    discount: number;
}

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class ShippingAddress {
    @Prop({ type: String, required: true })
    street: string;

    @Prop({ type: String, required: true })
    city: string;

    @Prop({ type: String })
    state?: string;

    @Prop({ type: String, required: true })
    zipCode: string;

    @Prop({ type: String, required: true })
    country: string;

    @Prop({ type: String, required: true })
    phone: string;
}

export const ShippingAddressSchema = SchemaFactory.createForClass(ShippingAddress);

export type OrderDocument = HydratedDocument<Order>;

export enum PaymentMethod {
    STRIPE = 'stripe',
    CASH = 'cash'
}

export enum PaymentStatus {
    PENDING = 'pending',
    PAID = 'paid',
    FAILED = 'failed',
    REFUNDED = 'refunded'
}

export enum OrderStatus {
    PENDING = 'pending',
    CONFIRMED = 'confirmed',
    PROCESSING = 'processing',
    SHIPPED = 'shipped',
    DELIVERED = 'delivered',
    CANCELLED = 'cancelled'
}

@Schema({ timestamps: true })
export class Order {

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user: Types.ObjectId;

    @Prop({ type: [OrderItemSchema], required: true })
    items: OrderItem[];

    @Prop({ type: Number, required: true, min: 0 })
    subtotal: number;

    @Prop({ type: Number, default: 0, min: 0 })
    totalDiscount: number;

    @Prop({ type: Number, default: 0, min: 0 })
    couponDiscount: number;

    @Prop({ type: Number, required: true, min: 0 })
    totalPrice: number;

    @Prop({ type: Types.ObjectId, ref: 'Coupon' })
    coupon?: Types.ObjectId;

    @Prop({ type: String, enum: Object.values(PaymentMethod), required: true })
    paymentMethod: PaymentMethod;

    @Prop({ type: String })
    paymentIntentId?: string;

    @Prop({ type: String, enum: Object.values(PaymentStatus), default: PaymentStatus.PENDING })
    paymentStatus: PaymentStatus;

    @Prop({ type: String, enum: Object.values(OrderStatus), default: OrderStatus.PENDING })
    orderStatus: OrderStatus;

    @Prop({ type: ShippingAddressSchema, required: true })
    shippingAddress: ShippingAddress;

    @Prop({ type: Boolean, default: false })
    isDeleted: boolean;

    @Prop({ type: Date })
    deletedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);

OrderSchema.index({ user: 1 });
OrderSchema.index({ orderStatus: 1 });
OrderSchema.index({ paymentStatus: 1 });
OrderSchema.index({ isDeleted: 1 });
OrderSchema.index({ createdAt: -1 });

export const OrderModel = MongooseModule.forFeature([{ name: Order.name, schema: OrderSchema }]);
