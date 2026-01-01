import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Types } from "mongoose";
import slugify from "slugify";


export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {

    @Prop({ type: String, required: true, trim: true, unique: true })
    name: string;

    @Prop({ type: String, default: function () { return slugify(this.name, { replacement: "-", lower: true, trim: true }) } })
    slug: string;

    @Prop({ type: String, required: true, trim: true })
    description: string;

    @Prop({ type: [String], required: true })
    images: string[];

    @Prop({ type: String, required: true })
    coverImage: string;

    @Prop({ type: Number, required: true, min: 0 })
    price: number;

    @Prop({ type: Number, min: 0, max: 100 })
    discount?: number;

    @Prop({ type: Types.ObjectId, ref: 'Category', required: true })
    category: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'SubCategory', required: true })
    subcategory: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Brand', required: true })
    brand: Types.ObjectId;

    @Prop({ type: Number, required: true, default: 0, min: 0 })
    stock: number;

    @Prop({ type: Number, default: 0, min: 0, max: 5 })
    averageRating: number;

    @Prop({ type: Number, default: 0, min: 0 })
    ratingNumber: number;

    @Prop({ type: Types.ObjectId, ref: 'User', required: true })
    createdby: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'User' })
    updatedby: Types.ObjectId;

    @Prop({ type: Date })
    deletedAt?: Date;

    @Prop({ type: Date })
    restoredAt?: Date;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

ProductSchema.pre('findOneAndUpdate', function (next) {
    const update = this.getUpdate() as any;


    if (update?.name) {
        update.slug = slugify(update.name, { replacement: "-", lower: true, trim: true });
    }


    if (update?.$set?.name) {
        update.$set.slug = slugify(update.$set.name, { replacement: "-", lower: true, trim: true });
    }

    next();
})



export const ProductModel = MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]);
