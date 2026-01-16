import { vi } from "vitest";
import type { Knex } from "knex";

export interface MockQueryBuilder {
    select: ReturnType<typeof vi.fn>;
    where: ReturnType<typeof vi.fn>;
    join: ReturnType<typeof vi.fn>;
    leftJoin: ReturnType<typeof vi.fn>;
    groupBy: ReturnType<typeof vi.fn>;
    orderBy: ReturnType<typeof vi.fn>;
    limit: ReturnType<typeof vi.fn>;
    offset: ReturnType<typeof vi.fn>;
    first: ReturnType<typeof vi.fn>;
    clone: ReturnType<typeof vi.fn>;
    count: ReturnType<typeof vi.fn>;
    union: ReturnType<typeof vi.fn>;
    raw: ReturnType<typeof vi.fn>;
}

export function createMockQueryBuilder(result: any = []): MockQueryBuilder {
    const builder: MockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        where: vi.fn().mockReturnThis(),
        join: vi.fn().mockReturnThis(),
        leftJoin: vi.fn().mockReturnThis(),
        groupBy: vi.fn().mockReturnThis(),
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        offset: vi.fn().mockReturnThis(),
        first: vi.fn().mockResolvedValue(result),
        clone: vi.fn().mockReturnThis(),
        count: vi.fn().mockReturnThis(),
        union: vi.fn().mockReturnThis(),
        raw: vi.fn().mockReturnValue(result),
    };

    // Make methods chainable by returning the builder
    Object.keys(builder).forEach((key) => {
        const method = builder[key as keyof MockQueryBuilder];
        if (key !== "first" && key !== "raw") {
            method.mockReturnValue(builder);
        }
    });

    return builder;
}

export function createMockKnex(): Knex & { mockQuery: (tableName: string, result: any) => void } {
    const queryBuilders = new Map<string, MockQueryBuilder>();
    
    const mockKnex = vi.fn((tableName: string) => {
        if (!queryBuilders.has(tableName)) {
            queryBuilders.set(tableName, createMockQueryBuilder());
        }
        return queryBuilders.get(tableName);
    }) as unknown as Knex & { mockQuery: (tableName: string, result: any) => void };

    mockKnex.raw = vi.fn().mockImplementation((sql: string) => sql);

    mockKnex.mockQuery = (tableName: string, result: any) => {
        const builder = createMockQueryBuilder(result);
        // Override first to return the result
        builder.first.mockResolvedValue(Array.isArray(result) ? result[0] : result);
        // Make the builder itself resolve to the result when awaited
        Object.defineProperty(builder, "then", {
            value: (resolve: Function) => resolve(result),
        });
        queryBuilders.set(tableName, builder);
    };

    return mockKnex;
}

