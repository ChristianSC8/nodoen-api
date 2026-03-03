export type PaginationParams = {
    page: number
    per_page: number
}

export type PaginatedResponse<T> = {
    data: T[]
    pagination: {
        total: number
        page: number
        per_page: number
        total_pages: number
    }
}

export const DEFAULT_PAGE = 1
export const DEFAULT_PER_PAGE = 25
export const MAX_PER_PAGE = 100

export const parsePaginationParams = (query: {
    page?: string
    per_page?: string
}): PaginationParams => {
    const page = Math.max(1, Number(query.page) || DEFAULT_PAGE)
    const per_page = Math.min(MAX_PER_PAGE, Math.max(1, Number(query.per_page) || DEFAULT_PER_PAGE))

    return { page, per_page }
}

export const buildOffset = (params: PaginationParams): number => {
    return (params.page - 1) * params.per_page
}

export const buildPaginatedResponse = <T>(
    data: T[],
    total: number,
    params: PaginationParams
): PaginatedResponse<T> => {
    return {
        data,
        pagination: {
            total,
            page: params.page,
            per_page: params.per_page,
            total_pages: Math.ceil(total / params.per_page),
        },
    }
}
