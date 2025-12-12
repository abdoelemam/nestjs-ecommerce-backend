import {
    FilterQuery,
    Model,
    QueryOptions,
    UpdateQuery,
    UpdateWriteOpResult,
    HydratedDocument,
    ProjectionType,
    PopulateOptions,
    DeleteResult
} from "mongoose";

export interface FindOneOptions<T> {
    filter: FilterQuery<T>;
    select?: ProjectionType<T>;
    options?: QueryOptions<T> & { populate?: string | string[] | PopulateOptions | PopulateOptions[] };
}

export class DBRepo<TDocument> {
    constructor(protected readonly model: Model<TDocument>) { }

    async create(data: Partial<TDocument>): Promise<HydratedDocument<TDocument>> {
        return this.model.create(data);
    }

    async findOne(params: FindOneOptions<TDocument>): Promise<HydratedDocument<TDocument> | null> {
        const { filter, select, options } = params;

        let query = this.model.findOne(filter);

        if (select) {
            query = query.select(select);
        }

        if (options?.populate) {
            const populateOptions = typeof options.populate === 'string'
                ? [options.populate]
                : options.populate;
            query = query.populate(populateOptions as string[] | PopulateOptions[]);
        }

        return query.exec();
    }

    async updateOne(filter: FilterQuery<TDocument>, data: UpdateQuery<TDocument>): Promise<UpdateWriteOpResult | null> {
        return this.model.updateOne(filter, data).exec();
    }

    async findOneAndUpdate(filter: FilterQuery<TDocument>, update: UpdateQuery<TDocument>, options: QueryOptions<TDocument> = { new: true }): Promise<HydratedDocument<TDocument> | null> {
        return this.model.findOneAndUpdate(filter, update, options).exec();
    }

    async deleteOne(filter: FilterQuery<TDocument>): Promise<DeleteResult> {
        return this.model.deleteOne(filter).exec();
    }

    async find(filter: FilterQuery<TDocument>): Promise<HydratedDocument<TDocument>[]> {
        return this.model.find(filter).exec();
    }
}