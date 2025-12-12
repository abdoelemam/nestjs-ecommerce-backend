import { User, UserDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class UserRepo extends DBRepo<UserDocument> {
    constructor(@InjectModel(User.name) protected override readonly model: Model<UserDocument>) {
        super(model)
    }
}