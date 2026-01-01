import multer from "multer";
import { BadRequestException } from "@nestjs/common";
import { Request } from "express";
import os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { filevalidation } from "./multerFvalidation";
import { StorageEnum } from "src/common/enums/multer.enum";



export const multerCloud = ({ fileTypes = filevalidation.image, storageType = StorageEnum.cloud }: { fileTypes?: string[], storageType?: StorageEnum }) => {
    return {
        storage: storageType === StorageEnum.cloud ? multer.memoryStorage() : multer.diskStorage({
            destination: os.tmpdir(),
            filename: (req: Request, file: Express.Multer.File, cb) => {
                cb(null, uuidv4() + file.originalname);
            }
        }),

        fileFilter(req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) {
            // The function should call `cb` with a boolean
            // to indicate if the file should be accepted
            console.log(fileTypes)
            if (fileTypes.includes(file.mimetype)) {
                return cb(null, true)
            }
            else {
                return cb(new BadRequestException('file type is not allowed') as any, false);
            }
        }
    }
}