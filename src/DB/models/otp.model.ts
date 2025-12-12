import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument, Schema as MongooseSchema, Types } from "mongoose";
import { hashh } from "src/common/hash";
import { sendmail, emailTemplate } from 'src/common/service';
import { User } from './user.model';

export type OtpDocument = HydratedDocument<Otp> & { plainCode: string };

@Schema({ timestamps: true })
export class Otp {

    @Prop({ required: true, type: String, trim: true })
    code: string;

    @Prop({ required: true, type: MongooseSchema.Types.ObjectId, ref: 'User' })
    userId: Types.ObjectId | User;

    @Prop({ required: true, type: Date })
    createdAt: Date;

    @Prop({ required: true, type: Date, expires: 0 })
    expiresAt: Date;
}

export const OtpSchema = SchemaFactory.createForClass(Otp);

OtpSchema.pre('save', async function (next) {
    if (this.isModified('code')) {
        this['plainCode'] = this.code;
        this.code = await hashh(this.code);
        await this.populate('userId');
    }
    next();
});

OtpSchema.post('save', async function (doc: OtpDocument, next) {
    if (doc.plainCode) {
        const user: any = doc.userId;

        if (user && user.email) {
            try {
                await sendmail({
                    to: user.email,
                    subject: 'Confirm your email',
                    text: 'Please confirm your email',
                    html: emailTemplate(doc.plainCode, 'Confirm your email'),
                });
                console.log(`Email sent successfully to ${user.email}`);
            } catch (error) {
                console.error('Error sending email:', error);
            }
        }
    }
});

export const OtpModel = MongooseModule.forFeature([{ name: Otp.name, schema: OtpSchema }]);