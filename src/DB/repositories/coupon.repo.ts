import { Coupon, CouponDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class CouponRepo extends DBRepo<CouponDocument> {
    constructor(@InjectModel(Coupon.name) protected override readonly model: Model<CouponDocument>) {
        super(model)
    }
}
