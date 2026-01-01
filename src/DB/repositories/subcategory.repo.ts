import { SubCategory, SubCategoryDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class SubCategoryRepo extends DBRepo<SubCategoryDocument> {
    constructor(@InjectModel(SubCategory.name) protected override readonly model: Model<SubCategoryDocument>) {
        super(model)
    }
}
