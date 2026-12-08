import { loadAllPages } from './pagination.ts'
import type { Area, PagedResponse, WaterBalanceResult } from './api/types'

// Não existe endpoint agregado de Dashboard no backend.
// Os dados são compostos no frontend a partir dos endpoints existentes de áreas, culturas e balanços.

export const DASHBOARD_PAGE_SIZE = 100
export const RECENT_LIMIT = 5
export const BALANCE_CONCURRENCY = 4

export type DashboardServices = {
  listAreas: (params: { page: number; size: number }) => Promise<PagedResponse<Area>>
  listCrops: (params: { page: number; size: number }) => Promise<PagedResponse<unknown>>
  listBalances: (areaId: string, params: { page: number; size: number }) => Promise<PagedResponse<WaterBalanceResult>>
}

export type RecentBalance = { balance: WaterBalanceResult; areaName: string | null }

export type DashboardData = {
  areaCount: number | null
  cropCount: number | null
  waterBalanceCount: number
  recentBalances: RecentBalance[]
}

export type DashboardStatus = 'success' | 'partial-error' | 'error'

export type DashboardResult = {
  status: DashboardStatus
  data: DashboardData
  // Erro original, convertido em mensagem pela página (getApiErrorMessage).
  error: unknown | null
  failedAreaIds: string[]
  cropsFailed: boolean
}

type AreaBalances = { areaId: string; total: number; recent: WaterBalanceResult[]; failed: boolean; error: unknown | null }

// Executa a função sobre os itens com no máximo `limit` execuções simultâneas, preservando a ordem dos resultados.
export async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const index = next
      next += 1
      results[index] = await fn(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(Math.max(limit, 1), items.length) }, worker))
  return results
}

// Ordena por data decrescente, com desempate por areaId, e limita a quantidade.
export function selectRecentBalances(balances: WaterBalanceResult[], limit = RECENT_LIMIT) {
  return [...balances]
    .sort((a, b) => (a.date === b.date ? (a.areaId < b.areaId ? -1 : a.areaId > b.areaId ? 1 : 0) : a.date < b.date ? 1 : -1))
    .slice(0, limit)
}

async function loadAreaBalances(areaId: string, services: DashboardServices): Promise<AreaBalances> {
  try {
    const summary = await services.listBalances(areaId, { page: 0, size: 1 })
    if (summary.totalElements === 0) return { areaId, total: 0, recent: [], failed: false, error: null }
    try {
      // O backend ordena por data crescente: os registros mais recentes ficam na última página.
      const last = await services.listBalances(areaId, { page: Math.ceil(summary.totalElements / RECENT_LIMIT) - 1, size: RECENT_LIMIT })
      return { areaId, total: summary.totalElements, recent: last.content, failed: false, error: null }
    } catch (error) {
      return { areaId, total: summary.totalElements, recent: [], failed: true, error }
    }
  } catch (error) {
    return { areaId, total: 0, recent: [], failed: true, error }
  }
}

export async function loadDashboardData(services: DashboardServices): Promise<DashboardResult> {
  const emptyData: DashboardData = { areaCount: null, cropCount: null, waterBalanceCount: 0, recentBalances: [] }
  const [areasOutcome, cropsOutcome] = await Promise.allSettled([
    loadAllPages((page) => services.listAreas({ page, size: DASHBOARD_PAGE_SIZE })),
    services.listCrops({ page: 0, size: 1 }),
  ])
  const cropCount = cropsOutcome.status === 'fulfilled' ? cropsOutcome.value.totalElements : null
  const cropsFailed = cropsOutcome.status === 'rejected'

  if (areasOutcome.status === 'rejected') {
    return { status: 'error', data: { ...emptyData, cropCount }, error: areasOutcome.reason, failedAreaIds: [], cropsFailed }
  }

  const areas = areasOutcome.value
  const areaNames = new Map(areas.map((area) => [area.id, area.name]))
  const balances = await mapWithConcurrency(areas, BALANCE_CONCURRENCY, (area) => loadAreaBalances(area.id, services))

  const failed = balances.filter((entry) => entry.failed)
  const data: DashboardData = {
    areaCount: areas.length,
    cropCount,
    waterBalanceCount: balances.reduce((sum, entry) => sum + entry.total, 0),
    recentBalances: selectRecentBalances(balances.flatMap((entry) => entry.recent)).map((balance) => ({ balance, areaName: areaNames.get(balance.areaId) ?? null })),
  }
  const failedAreaIds = failed.map((entry) => entry.areaId)

  // Falha geral: culturas e todas as consultas de balanço falharam.
  if (cropsFailed && areas.length > 0 && failed.length === areas.length) {
    return { status: 'error', data, error: (cropsOutcome as PromiseRejectedResult).reason, failedAreaIds, cropsFailed }
  }
  if (cropsFailed || failed.length > 0) {
    return { status: 'partial-error', data, error: failed[0]?.error ?? (cropsOutcome as PromiseRejectedResult).reason, failedAreaIds, cropsFailed }
  }
  return { status: 'success', data, error: null, failedAreaIds, cropsFailed }
}
