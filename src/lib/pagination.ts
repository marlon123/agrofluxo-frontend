import type { PagedResponse } from './api/types'

// Carrega todas as páginas de uma consulta paginada, começando na página 0.
export async function loadAllPages<T>(loadPage: (page: number) => Promise<PagedResponse<T>>) {
  const records: T[] = []
  let page = 0
  let result: PagedResponse<T>
  do {
    result = await loadPage(page)
    records.push(...result.content)
    page += 1
  } while (page < result.totalPages)
  return records
}
