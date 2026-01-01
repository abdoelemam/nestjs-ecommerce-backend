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

export interface PaginationOptions {
    page: number;
    limit: number;
}

export interface PaginationResult<T> {
    data: T[];
    pagination: {
        currentPage: number;
        totalPages: number;
        totalItems: number;
        itemsPerPage: number;
        hasNextPage: boolean;
        hasPreviousPage: boolean;
    };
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

    async find(params: FindOneOptions<TDocument> | FilterQuery<TDocument>): Promise<HydratedDocument<TDocument>[]> {
        const hasFilterProperty = params && typeof params === 'object' && 'filter' in params;

        const filter = hasFilterProperty ? (params as FindOneOptions<TDocument>).filter : params as FilterQuery<TDocument>;
        const options = hasFilterProperty ? (params as FindOneOptions<TDocument>).options : undefined;

        let query = this.model.find(filter);

        if (options?.populate) {
            const populateOptions = typeof options.populate === 'string'
                ? options.populate.split(' ')
                : options.populate;
            query = query.populate(populateOptions as string[] | PopulateOptions[]);
        }

        if (options?.sort) {
            query = query.sort(options.sort);
        }

        if (options?.skip !== undefined) {
            query = query.skip(options.skip);
        }

        if (options?.limit !== undefined) {
            query = query.limit(options.limit);
        }

        return query.exec();
    }

    async findWithPagination(
        filter: FilterQuery<TDocument>,
        options: PaginationOptions,
        searchFields?: { fields: string[], query?: string }
    ): Promise<PaginationResult<HydratedDocument<TDocument>>> {
        const { page, limit } = options;
        const skip = (page - 1) * limit;

        let finalFilter = filter;
        if (searchFields?.query && searchFields.fields.length > 0) {
            const searchConditions = searchFields.fields.map(field => ({
                [field]: { $regex: searchFields.query, $options: 'i' }
            }));

            finalFilter = {
                $and: [
                    filter,
                    { $or: searchConditions }
                ]
            } as FilterQuery<TDocument>;
        }

        const [data, total] = await Promise.all([
            this.model.find(finalFilter).skip(skip).limit(limit).exec(),
            this.model.countDocuments(finalFilter).exec()
        ]);

        const totalPages = Math.ceil(total / limit);

        return {
            data,
            pagination: {
                currentPage: page,
                totalPages,
                totalItems: total,
                itemsPerPage: limit,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1
            }
        };
    }
}