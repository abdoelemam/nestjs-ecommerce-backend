import { Otp, OtpDocument } from "../models";
import { DBRepo } from "./db.repo";
import { Model } from "mongoose";
import { InjectModel } from "@nestjs/mongoose";
import { Injectable } from "@nestjs/common";


@Injectable()
export class OtpRepo extends DBRepo<OtpDocument> {
    constructor(@InjectModel(Otp.name) protected override readonly model: Model<OtpDocument>) {
        super(model)
    }
}