import { Order, OrderDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class OrderRepo extends DBRepo<OrderDocument> {
    constructor(@InjectModel(Order.name) protected override readonly model: Model<OrderDocument>) {
        super(model)
    }
}
