import { Product, ProductDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class ProductRepo extends DBRepo<ProductDocument> {
    constructor(@InjectModel(Product.name) protected override readonly model: Model<ProductDocument>) {
        super(model)
    }
}
