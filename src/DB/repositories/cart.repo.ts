import { Cart, CartDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class CartRepo extends DBRepo<CartDocument> {
    constructor(@InjectModel(Cart.name) protected override readonly model: Model<CartDocument>) {
        super(model)
    }
}
