import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";
import { BrandDocument } from "../models/brand.models";
import { Brand } from "../models/brand.models";


@Injectable()
export class BrandRepo extends DBRepo<BrandDocument> {
    constructor(@InjectModel(Brand.name) protected override readonly model: Model<BrandDocument>) {
        super(model)
    }
}