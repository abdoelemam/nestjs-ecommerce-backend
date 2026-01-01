import multer from "multer";
import { BadRequestException } from "@nestjs/common";
import { Request } from "express";


export const multerLocal = (fileTypes: string[]) => {
    return {
        storage: multer.diskStorage({
            destination: (req: Request, file: Express.Multer.File, cb: Function) => {
                cb(null, './uploads');
            },
            filename: (req: Request, file: Express.Multer.File, cb: Function) => {
                const filename = `${Date.now()}-${file.originalname}`;
                cb(null, filename);
            },
        }),
        fileFilter: (req: Request, file: Express.Multer.File, cb: Function) => {
            if (fileTypes.includes(file.mimetype)) {
                cb(null, true);
            } else {
                cb(new BadRequestException('Invalid file type'));
            }
        },
        limits: {
            fileSize: 1024 * 1024 * 5,
        },
    }
}