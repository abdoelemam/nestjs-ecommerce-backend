import { JwtPayload } from "jsonwebtoken";
import { UserDocument } from "src/DB";

export interface UserRequest extends Request {
    user: UserDocument;
    decodedToken: JwtPayload;
}   