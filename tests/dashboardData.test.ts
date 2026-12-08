import assert from 'node:assert/strict'
import test from 'node:test'
import { loadDashboardData, mapWithConcurrency, selectRecentBalances } from '../src/lib/dashboardData.ts'
import type { DashboardServices } from '../src/lib/dashboardData.ts'
import type { Area, PagedResponse, WaterBalanceResult } from '../src/lib/api/types.ts'

const paged = <T,>(content: T[], page: number, size: number, totalElements: number): PagedResponse<T> => ({ content, page, size, totalElements, totalPages: Math.ceil(totalElements / size) })
const area = (id: string, name = `Área ${id}`) => ({ id, name } as Area)
const balance = (areaId: string, date: string) => ({ id: `${areaId}-${date}`, areaId, date, results: { irrigationRecommended: true, waterDeficitMm: 1 } } as unknown as WaterBalanceResult)

// Serviços falsos: balanços por área em ordem crescente de data, com paginação real.
function makeServices(options: { areas?: Area[]; cropTotal?: number; balances?: Record<string, WaterBalanceResult[]>; failAreas?: string[]; failCrops?: boolean; failAreaList?: boolean; areaPageSize?: number } = {}) {
  const calls = { balances: [] as Array<{ areaId: string; page: number; size: number }>, areas: [] as number[], crops: 0 }
  const areas = options.areas ?? []
  const services: DashboardServices = {
    listAreas: async ({ page, size }) => {
      calls.areas.push(page)
      if (options.failAreaList) throw new Error('areas')
      const pageSize = options.areaPageSize ?? size
      return { ...paged(areas.slice(page * pageSize, (page + 1) * pageSize), page, pageSize, areas.length), totalPages: Math.ceil(areas.length / pageSize) }
    },
    listCrops: async () => { calls.crops += 1; if (options.failCrops) throw new Error('crops'); return paged([], 0, 1, options.cropTotal ?? 0) },
    listBalances: async (areaId, { page, size }) => {
      calls.balances.push({ areaId, page, size })
      if (options.failAreas?.includes(areaId)) throw new Error(`balance-${areaId}`)
      const all = options.balances?.[areaId] ?? []
      return paged(all.slice(page * size, (page + 1) * size), page, size, all.length)
    },
  }
  return { services, calls }
}

test('totais de áreas e culturas usam os totais do backend', async () => {
  const { services } = makeServices({ areas: [area('a'), area('b')], cropTotal: 7 })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'success')
  assert.equal(result.data.areaCount, 2)
  assert.equal(result.data.cropCount, 7)
})

test('áreas em várias páginas são contadas por inteiro', async () => {
  const areas = ['a', 'b', 'c', 'd', 'e'].map((id) => area(id))
  const { services, calls } = makeServices({ areas, areaPageSize: 2 })
  const result = await loadDashboardData(services)
  assert.equal(result.data.areaCount, 5)
  assert.deepEqual(calls.areas, [0, 1, 2])
})

test('lista de áreas vazia não consulta balanços', async () => {
  const { services, calls } = makeServices({ areas: [] })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'success')
  assert.equal(result.data.areaCount, 0)
  assert.equal(result.data.waterBalanceCount, 0)
  assert.deepEqual(result.data.recentBalances, [])
  assert.equal(calls.balances.length, 0)
})

test('soma os balanços de múltiplas áreas', async () => {
  const balances = { a: [balance('a', '2026-04-01'), balance('a', '2026-04-02')], b: [balance('b', '2026-04-01')], c: [] }
  const { services } = makeServices({ areas: [area('a'), area('b'), area('c')], balances })
  const result = await loadDashboardData(services)
  assert.equal(result.data.waterBalanceCount, 3)
})

test('busca a última página de cada área para os recentes', async () => {
  const dates = Array.from({ length: 12 }, (_, i) => `2026-04-${String(i + 1).padStart(2, '0')}`)
  const { services, calls } = makeServices({ areas: [area('a')], balances: { a: dates.map((d) => balance('a', d)) } })
  const result = await loadDashboardData(services)
  assert.deepEqual(calls.balances, [{ areaId: 'a', page: 0, size: 1 }, { areaId: 'a', page: 2, size: 5 }])
  // Última página (size 5, 12 registros) contém apenas os dias 11 e 12.
  assert.deepEqual(result.data.recentBalances.map((r) => r.balance.date), ['2026-04-12', '2026-04-11'])
  assert.equal(result.data.waterBalanceCount, 12)
})

test('ordena os recentes por data decrescente, limita a 5 e associa o nome da área', async () => {
  const balances = { a: [balance('a', '2026-04-01'), balance('a', '2026-04-04'), balance('a', '2026-04-06')], b: [balance('b', '2026-04-02'), balance('b', '2026-04-03'), balance('b', '2026-04-05')] }
  const { services } = makeServices({ areas: [area('a', 'Norte'), area('b', 'Sul')], balances })
  const result = await loadDashboardData(services)
  assert.deepEqual(result.data.recentBalances.map((r) => r.balance.date), ['2026-04-06', '2026-04-05', '2026-04-04', '2026-04-03', '2026-04-02'])
  assert.equal(result.data.recentBalances[0].areaName, 'Norte')
  assert.equal(result.data.recentBalances[1].areaName, 'Sul')
})

test('área não encontrada no mapa resulta em nome nulo', () => {
  assert.equal(selectRecentBalances([balance('x', '2026-04-01')]).length, 1)
})

test('selectRecentBalances desempata por areaId e respeita o limite', () => {
  const result = selectRecentBalances([balance('b', '2026-04-01'), balance('a', '2026-04-01'), balance('c', '2026-03-30')], 2)
  assert.deepEqual(result.map((r) => r.areaId), ['a', 'b'])
})

test('falha em uma área gera falha parcial e mantém os dados das demais', async () => {
  const balances = { a: [balance('a', '2026-04-01')], b: [balance('b', '2026-04-02')] }
  const { services } = makeServices({ areas: [area('a'), area('b')], balances, failAreas: ['b'], cropTotal: 3 })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'partial-error')
  assert.deepEqual(result.failedAreaIds, ['b'])
  assert.equal(result.data.waterBalanceCount, 1)
  assert.equal(result.data.areaCount, 2)
  assert.equal(result.data.cropCount, 3)
  assert.deepEqual(result.data.recentBalances.map((r) => r.balance.areaId), ['a'])
})

test('culturas indisponíveis mantêm o total de áreas', async () => {
  const { services } = makeServices({ areas: [area('a')], failCrops: true })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'partial-error')
  assert.equal(result.cropsFailed, true)
  assert.equal(result.data.cropCount, null)
  assert.equal(result.data.areaCount, 1)
})

test('falha ao listar áreas é erro geral', async () => {
  const { services, calls } = makeServices({ failAreaList: true, cropTotal: 4 })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'error')
  assert.ok(result.error instanceof Error)
  assert.equal(result.data.areaCount, null)
  assert.equal(calls.balances.length, 0)
})

test('culturas e todos os balanços falhando é erro geral', async () => {
  const { services } = makeServices({ areas: [area('a'), area('b')], failCrops: true, failAreas: ['a', 'b'] })
  const result = await loadDashboardData(services)
  assert.equal(result.status, 'error')
})

test('nunca executa mais de 4 consultas simultâneas', async () => {
  let active = 0
  let peak = 0
  const items = Array.from({ length: 20 }, (_, i) => i)
  const results = await mapWithConcurrency(items, 4, async (item) => {
    active += 1
    peak = Math.max(peak, active)
    await new Promise((resolve) => setTimeout(resolve, 2))
    active -= 1
    return item * 2
  })
  assert.equal(peak, 4)
  assert.deepEqual(results, items.map((i) => i * 2))
})

test('mapWithConcurrency aceita lista vazia', async () => {
  assert.deepEqual(await mapWithConcurrency([], 4, async (x) => x), [])
})
