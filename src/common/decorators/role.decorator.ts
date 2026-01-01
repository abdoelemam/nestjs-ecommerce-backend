import { SetMetadata } from "@nestjs/common";


export const Rolefunc = (role: string[]) => {
    return SetMetadata('role', role);
};