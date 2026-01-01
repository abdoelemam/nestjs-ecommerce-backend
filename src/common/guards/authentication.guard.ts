import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Observable } from 'rxjs';
import { Tokentype } from '../enums/token.enum';
import { UserRepo } from 'src/DB';
import { TokenService } from '../token';
import { UserRequest } from '../user.interface';
import { Reflector } from '@nestjs/core';


@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(private readonly tokenService: TokenService,
    private readonly UserRepo: UserRepo,
    private readonly reflector: Reflector
  ) { }
  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const typeToken = this.reflector.get<string>(
      'typeToken',
      context.getHandler(),
    );
    console.log(typeToken);
    let req: UserRequest
    let authorization: string = ""
    req = context.switchToHttp().getRequest();
    if (context.getType() == "http") {
      authorization = req.headers['authorization'] as string || "";
    }
    // else if(context.getType() == "ws"){
    //   autherization = req.headers.authorization;
    // }
    // else if(context.getType() == "rpc"){
    //   autherization = req.headers.authorization;
    // }

    try {
      if (!authorization) {
        throw new UnauthorizedException('Invalid token signature');
      }

      const [prefix, token] = authorization.split(' ');

      if (prefix !== 'Bearer' || !token) {
        throw new UnauthorizedException('Invalid token signature');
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

      return true;
    }
    catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }
}
