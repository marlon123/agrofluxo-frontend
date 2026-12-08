import assert from 'node:assert/strict'
import test from 'node:test'
import { loadAllPages } from '../src/lib/pagination.ts'
import type { PagedResponse } from '../src/lib/api/types.ts'

const makePage = (content: number[], page: number, totalPages: number): PagedResponse<number> => ({ content, page, size: 2, totalElements: 0, totalPages })

test('loadAllPages percorre todas as páginas em ordem', async () => {
  const pages = [[1, 2], [3, 4], [5]]
  const requested: number[] = []
  const result = await loadAllPages(async (page) => { requested.push(page); return makePage(pages[page], page, pages.length) })
  assert.deepEqual(result, [1, 2, 3, 4, 5])
  assert.deepEqual(requested, [0, 1, 2])
})

test('loadAllPages faz uma única chamada quando há uma página', async () => {
  let calls = 0
  const result = await loadAllPages(async (page) => { calls += 1; return makePage([7], page, 1) })
  assert.deepEqual(result, [7])
  assert.equal(calls, 1)
})

test('loadAllPages retorna lista vazia quando não há registros', async () => {
  const result = await loadAllPages(async (page) => makePage([], page, 0))
  assert.deepEqual(result, [])
})
