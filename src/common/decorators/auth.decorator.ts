import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AuthenticationGuard } from '../guards/authentication.guard';
import { AuthorizationGuard } from '../guards/authorization';
import { Rolefunc } from './role.decorator';
import { Tokentype } from '../enums/token.enum';
import { Role } from '../enums/user.enum';

export function Auth(roles: Role[], tokenType: Tokentype = Tokentype.access) {
    return applyDecorators(
        SetMetadata('typeToken', tokenType),
        Rolefunc(roles),
        UseGuards(AuthenticationGuard, AuthorizationGuard)
    );
}
