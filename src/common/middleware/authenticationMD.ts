
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TokenService } from 'src/common/token';
import { UnauthorizedException } from '@nestjs/common';
import { Tokentype } from 'src/common/enums/token.enum';
import { UserRequest } from '../interfaces';
import { UserRepo } from 'src/DB';

@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
    constructor(private readonly tokenService: TokenService, private readonly UserRepo: UserRepo) { }
    async use(req: UserRequest, res: Response, next: NextFunction) {
        const authHeader = req.headers['authorization'];

        const [prefix, token] = authHeader?.split(' ') || [];

        if (prefix !== 'Bearer' || !token) {
            throw new UnauthorizedException('Invalid token prefix');
        }

        const signature = this.tokenService.getSignature(Tokentype.access, prefix);

        if (signature == null || signature == undefined) {
            throw new UnauthorizedException('Invalid token signature');
        }

        const decoded = this.tokenService.getDecoded(token, signature!);

        const user = await this.UserRepo.findOne({ filter: { _id: decoded.userId } });

        if (!user) {
            throw new UnauthorizedException('User not found');
        }

        req.user = user;
        req.decodedToken = decoded;

        next();
    }
}
