import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";

@Schema({ _id: false })
export class CouponUsage {
    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    user: Types.ObjectId;

    @Prop({ type: Date, default: Date.now })
    usedAt: Date;

    @Prop({ type: Number, default: 1, min: 1 })
    count: number;
}

export const CouponUsageSchema = SchemaFactory.createForClass(CouponUsage);

export type CouponDocument = HydratedDocument<Coupon>;

export enum DiscountType {
    PERCENTAGE = 'percentage',
    FIXED = 'fixed'
}

@Schema({ timestamps: true })
export class Coupon {

    @Prop({ type: String, required: true, unique: true, uppercase: true, trim: true })
    code: string;

    @Prop({ type: String, enum: Object.values(DiscountType), required: true })
    discountType: DiscountType;

    @Prop({ type: Number, required: true, min: 0 })
    discountValue: number;

    @Prop({ type: Number, default: 0, min: 0 })
    usageCount: number;

    @Prop({ type: Number, min: 1 })
    maxUsageCount?: number;

    @Prop({ type: [CouponUsageSchema], default: [] })
    usedBy: CouponUsage[];

    @Prop({ type: Date, required: true })
    startDate: Date;

    @Prop({ type: Date, required: true })
    endDate: Date;

    @Prop({ type: Boolean, default: true })
    isActive: boolean;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdBy: Types.ObjectId;

    @Prop({ type: Boolean, default: false })
    isDeleted: boolean;

    @Prop({ type: Date })
    deletedAt?: Date;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);

CouponSchema.index({ code: 1 }, { unique: true });
CouponSchema.index({ isDeleted: 1 });
CouponSchema.index({ startDate: 1, endDate: 1 });

export const CouponModel = MongooseModule.forFeature([{ name: Coupon.name, schema: CouponSchema }]);
