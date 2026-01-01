import { Prop, Virtual, Schema, SchemaFactory, MongooseModule } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from "mongoose";
import { Gender, Role, UserProvider } from "src/common/enums";

export type UserDocument = HydratedDocument<User>;

@Schema({
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strictQuery: true
})
export class User {

    otp?: any[];

    @Prop({ required: true, trim: true })
    fname: string;

    @Prop({ required: true, trim: true })
    lname: string;

    @Virtual({
        get() { return `${this.fname} ${this.lname}` },
        set(value) {
            this.fname = value.split(' ')[0];
            this.lname = value.split(' ')[1];
        }
    })
    username: string;

    @Prop({ unique: true, required: true, lowercase: true, trim: true, index: true })
    email: string;

    @Prop({ required: true, trim: true })
    password: string;

    @Prop({ type: String, enum: Role, default: Role.USER })
    role: Role;

    @Prop({ default: 18 })
    age: number;

    @Prop({ default: Gender.MALE })
    gender: Gender;

    @Prop({ default: UserProvider.LOCAL })
    provider: UserProvider;

    @Prop({ default: false })
    confirmed: boolean;

    @Prop({ default: null })
    changecredintialsAt: Date;

    @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Product' }], default: [] })
    wishlist: MongooseSchema.Types.ObjectId[];
}

export const UserSchema = SchemaFactory.createForClass(User);


UserSchema.virtual("otp", {
    ref: 'Otp',
    localField: "_id",
    foreignField: "userId",
});

export const UserModel = MongooseModule.forFeature([{ name: User.name, schema: UserSchema }])