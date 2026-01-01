import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserRequest } from '../user.interface';

export const User = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest<UserRequest>();
        return request.user;
    },
);
