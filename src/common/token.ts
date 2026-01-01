import jwt, { JwtPayload } from "jsonwebtoken";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { Types } from "mongoose";
import { Tokentype, UserType } from "./enums/token.enum";

@Injectable()
export class TokenService {

    createToken(
        userId: Types.ObjectId,
        userType: UserType = UserType.user
    ): { accessToken: string; refreshToken: string } {

        const accessSignature = userType === UserType.admin
            ? (process.env.access_signiture_admin || 'default_admin_access_secret')
            : (process.env.access_signiture_user || 'default_user_access_secret');

        const refreshSignature = userType === UserType.admin
            ? (process.env.refresh_signiture_admin || 'default_admin_refresh_secret')
            : (process.env.refresh_signiture_user || 'default_user_refresh_secret');

        const accessToken = jwt.sign(
            { userId: userId.toString(), role: userType },
            accessSignature,
            { expiresIn: userType === UserType.admin ? '30m' : '1h' }
        );

        const refreshToken = jwt.sign(
            { userId: userId.toString(), role: userType },
            refreshSignature,
            { expiresIn: '7d' }
        );

        return { accessToken, refreshToken };
    }

    generateToken(payload: object, signature: string, options?: jwt.SignOptions): string {
        return jwt.sign(payload, signature, options);
    }

    verifyToken(token: string, signature: string): JwtPayload {
        return jwt.verify(token, signature) as JwtPayload;
    }

    getSignature(tokenType: Tokentype, prefix: string): string | null {
        if (tokenType === Tokentype.access) {
            if (prefix === "Bearer") {
                return process.env.access_signiture_user!;
            } else if (prefix === "Admin") {
                return process.env.access_signiture_admin!;
            }
            return null;
        }
        if (tokenType === Tokentype.refresh) {
            if (prefix === "Bearer") {
                return process.env.refresh_signiture_user!;
            } else if (prefix === "Admin") {
                return process.env.refresh_signiture_admin!;
            }
            return null;
        }
        return null;
    }

    getDecoded(token: string, signature: string): JwtPayload {
        try {

            return jwt.verify(token, signature) as JwtPayload;
        } catch (error) {
            throw new UnauthorizedException(`Invalid token: ${error}`);
        }
    }
}