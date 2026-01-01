import { Category, CategoryDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class CategoryRepo extends DBRepo<CategoryDocument> {
    constructor(@InjectModel(Category.name) protected override readonly model: Model<CategoryDocument>) {
        super(model)
    }
}