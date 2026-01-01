import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRequest } from '../user.interface';
import { Reflector } from '@nestjs/core';


@Injectable()
export class AuthorizationGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) { }
    async canActivate(
        context: ExecutionContext,
    ): Promise<boolean> {
        const req = context.switchToHttp().getRequest<UserRequest>();
        const role = this.reflector.get<string[]>(
            'role',
            context.getHandler(),
        );
        console.log(req.user);
        console.log(role);
        try {

            if (!req.user.role) {
                throw new UnauthorizedException('Unauthorized');
            }

            if (!role.includes(req.user.role)) {
                throw new UnauthorizedException('Unauthorized');
            }

            return true;
        }
        catch (error) {
            throw new UnauthorizedException(error.message);
        }
    }
}




