import { GetObjectCommand, ObjectCannedACL, S3Client } from "@aws-sdk/client-s3";
import { Injectable } from "@nestjs/common";
import { StorageEnum } from "../enums/multer.enum";
import { v4 as uuidv4 } from 'uuid';
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { createReadStream } from "fs";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Upload } from "@aws-sdk/lib-storage";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { DeleteObjectsCommand } from "@aws-sdk/client-s3";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";

interface UploadFileParams {
    storageType?: StorageEnum;
    file: Express.Multer.File;
    Bucket?: string;
    path?: string;
    ACL?: ObjectCannedACL;
}

interface UploadFilesParams {
    storageType?: StorageEnum;
    files: Express.Multer.File[];
    Bucket?: string;
    path?: string;
    ACL?: ObjectCannedACL;
}


@Injectable()
export class S3Service {
    private readonly s3Client: S3Client;
    constructor() {
        this.s3Client = new S3Client({
            region: process.env.AWS_REGION!,
            credentials: {
                accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
            },
        });
    }



    uploadFile = async ({
        storageType = StorageEnum.cloud,
        file,
        Bucket = process.env.BUCKET_NAME!,
        path = "general",
        ACL = 'private',
    }: UploadFileParams) => {

        const fileName = randomUUID() + "-" + file.originalname.replace(/\s/g, '_');

        const Key = `${path}/${fileName}`;

        await this.s3Client.send(new PutObjectCommand({
            Bucket: Bucket,
            Key: Key,
            Body: storageType == StorageEnum.cloud ? file.buffer : createReadStream(file.path),
            ACL: ACL,
            ContentType: file.mimetype,
        }));

        const fileUrl = `https://${Bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${Key}`;

        return { Key, url: fileUrl };
    }


    largefileUpload = async ({
        storageType = StorageEnum.cloud,
        file,
        Bucket = process.env.BUCKET_NAME!,
        path = "general",
        ACL = 'private',
    }: UploadFileParams) => {
        const fileName = randomUUID() + "-" + file.originalname.replace(/\s/g, '_');

        const Key = `${path}/${fileName}`;

        const upload = new Upload({
            client: this.s3Client || new S3Client({}),
            params: {
                Bucket: Bucket,
                Key: Key,
                Body: storageType == StorageEnum.cloud ? file.buffer : createReadStream(file.path),
                ACL: ACL,
                ContentType: file.mimetype,
            },
        })


        upload.on("httpUploadProgress", (progress) => {
            console.log(progress);
        });

        const result = await upload.done();
        return result;
    }


    uploadFiles = async ({
        storageType = StorageEnum.cloud,
        files,
        Bucket = process.env.BUCKET_NAME!,
        path = "general",
        ACL = 'private'
    }: UploadFilesParams) => {

        const Urls: string[] = [];
        await Promise.all(files.map(async (file) => {
            const key = await this.uploadFile({ storageType, file, Bucket, path: path, ACL });
            Urls.push(key.url);
        }));
        return Urls;
    }


    getFile = async ({
        Bucket = process.env.BUCKET_NAME!,
        key,
    }: { Bucket?: string, key: string, }

    ) => {
        const command = new GetObjectCommand({
            Bucket,
            Key: key,
        });

        const response = await this.s3Client.send(command);
        return response;
    }

    deletefile = async ({
        Bucket = process.env.BUCKET_NAME!,
        key,
    }: { Bucket?: string, key: string, }

    ) => {
        const command = new DeleteObjectCommand({
            Bucket,
            Key: key,
        });

        const response = await this.s3Client.send(command);
        return response;
    }

    deletefiles = async ({
        Bucket = process.env.BUCKET_NAME!,
        urls,
        Quiet = false,
    }: { Bucket?: string, urls: string[], Quiet?: boolean, }

    ) => {
        const command = new DeleteObjectsCommand({
            Bucket,
            Delete: {
                Objects: urls.map((url) => ({ Key: url })),
                Quiet
            },
        });

        const response = await this.s3Client.send(command);
        return response;
    }

    listfiles = async ({
        Bucket = process.env.BUCKET_NAME!,
        path,
    }: { Bucket?: string, path?: string, }

    ) => {
        const command = new ListObjectsV2Command({
            Bucket,
            Prefix: path,
        });

        const response = await this.s3Client.send(command);
        return response;
    }

    createuploadPresignedUrl = async ({
        Bucket = process.env.BUCKET_NAME!,
        path = "allfiles",
        originalname,
        ContentType,
        expiresIn = 3600
    }: { Bucket?: string, originalname: string, path?: string, ContentType?: string, expiresIn?: number, }

    ) => {



        const command = new PutObjectCommand({
            Bucket,
            Key: `${path}/${randomUUID()}_${originalname}`,
            ContentType,
        });

        const url = await getSignedUrl(this.s3Client, command, { expiresIn });
        return url;
    }
}