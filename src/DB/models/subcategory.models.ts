import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import slugify from "slugify";


export type SubCategoryDocument = HydratedDocument<SubCategory>;

@Schema({ timestamps: true })
export class SubCategory {

    @Prop({ type: String, required: true, trim: true, unique: true })
    name: string;

    @Prop({ type: String, default: function () { return slugify(this.name, { replacement: "-", lower: true, trim: true }) } })
    slug: string;

    @Prop({ type: String, required: true, trim: true })
    description: string;

    @Prop({ type: String, required: true, trim: true, unique: true })
    logo: string;

    @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
    category: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdby: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    updatedby: Types.ObjectId;

    @Prop({ type: Date })
    deletedAt?: Date;

    @Prop({ type: Date })
    restoredAt?: Date;
}

export const SubCategorySchema = SchemaFactory.createForClass(SubCategory);

SubCategorySchema.pre('findOneAndUpdate', function (next) {
    const update = this.getUpdate() as any;


    if (update?.name) {
        update.slug = slugify(update.name, { replacement: "-", lower: true, trim: true });
    }


    if (update?.$set?.name) {
        update.$set.slug = slugify(update.$set.name, { replacement: "-", lower: true, trim: true });
    }

    next();
})



export const SubCategoryModel = MongooseModule.forFeature([{ name: SubCategory.name, schema: SubCategorySchema }]);
