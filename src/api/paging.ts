export const pageSizes = [20, 50, 100] as const
export type Paging = { page: number; size: number }
export const firstPage: Paging = { page: 1, size: pageSizes[0] }

/** The rows of one page, for a list that is already loaded. */
export const rowsOf = <T>(rows: readonly T[], { page, size }: Paging) =>
  rows.slice((page - 1) * size, page * size)

/** The page in an address such as "?page=2&size=50". Anything else is the first page. */
export function readPaging(params: URLSearchParams): Paging {
  const page = Number(params.get('page'))
  return {
    page: Number.isSafeInteger(page) && page >= 1 && page <= 1e6 ? page : 1,
    size:
      pageSizes.find((size) => String(size) === params.get('size')) ??
      firstPage.size,
  }
}
/** Only what differs from the first page is in the address. */
export const pagingParams = ({
  page,
  size,
}: Paging): Record<string, string> => ({
  ...(page > 1 && { page: String(page) }),
  ...(size !== firstPage.size && { size: String(size) }),
})
/** How the API names them. */
export const pagingQuery = ({ page, size }: Paging) => ({
  page: String(page),
  pageSize: String(size),
})
const count = (value: unknown, least: number) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= least
/** Checks what every page of the API has around its items. */
export const isPage = (value: unknown) => {
  const page = value as Record<string, unknown> | null
  return (
    Array.isArray(page?.items) &&
    count(page.page, 1) &&
    count(page.pageSize, 1) &&
    count(page.totalCount, 0)
  )
}
