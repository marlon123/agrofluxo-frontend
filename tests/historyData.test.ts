import assert from 'node:assert/strict'
import test from 'node:test'
import { PLAN_CONCURRENCY, buildHistoryItems, loadHistoryData } from '../src/lib/historyData.ts'
import type { HistoryServices } from '../src/lib/historyData.ts'
import type { Area, Crop, ManagementPlan, PagedResponse, SoilProfile } from '../src/lib/api/types.ts'

const paged = <T,>(content: T[], page: number, size: number, totalElements: number): PagedResponse<T> => ({ content, page, size, totalElements, totalPages: Math.ceil(totalElements / size) })
const area = (id: string, name = `Área ${id}`) => ({ id, name } as Area)
const crop = (id: string, name = `Cultura ${id}`) => ({ id, name } as Crop)
const soil = (id: string, soilType = `Solo ${id}`) => ({ id, soilType } as SoilProfile)
const plan = (id: string, areaId: string, active = true, cropId = 'c1', soilProfileId = 's1'): ManagementPlan => ({
  id, areaId, cropId, soilProfileId, startDate: '2026-01-01', endDate: '2026-12-31', active, fFactor: 0.5, sprinklerRateMmPerHour: 10, irrigationSystem: 'SPRINKLER', minIrrigationIntervalDays: 1,
})

type Options = {
  areas?: Area[]
  crops?: Crop[]
  soils?: Soil[]
  plans?: Record<string, ManagementPlan[]>
  pageSize?: number
  failAreaList?: boolean
  failCrops?: boolean
  failSoils?: boolean
  failPlanAreas?: string[]
  onPlansStart?: () => Promise<void>
}
type Soil = SoilProfile

// Serviços falsos com paginação real, registrando as chamadas.
function makeServices(options: Options = {}) {
  const calls = { areas: [] as Array<{ page: number; size: number }>, crops: [] as number[], soils: [] as number[], plans: [] as string[] }
  const paginate = <T,>(all: T[], page: number, size: number) => {
    const pageSize = options.pageSize ?? size
    return paged(all.slice(page * pageSize, (page + 1) * pageSize), page, pageSize, all.length)
  }
  const services: HistoryServices = {
    listAreas: async ({ page, size }) => {
      calls.areas.push({ page, size })
      if (options.failAreaList) throw new Error('areas')
      return paginate(options.areas ?? [], page, size)
    },
    listCrops: async ({ page, size }) => {
      calls.crops.push(page)
      if (options.failCrops) throw new Error('crops')
      return paginate(options.crops ?? [], page, size)
    },
    listSoilProfiles: async ({ page, size }) => {
      calls.soils.push(page)
      if (options.failSoils) throw new Error('soils')
      return paginate(options.soils ?? [], page, size)
    },
    listPlans: async (areaId) => {
      calls.plans.push(areaId)
      if (options.onPlansStart) await options.onPlansStart()
      if (options.failPlanAreas?.includes(areaId)) throw new Error(`plans-${areaId}`)
      return options.plans?.[areaId] ?? []
    },
  }
  return { services, calls }
}

test('buildHistoryItems compõe nomes de área, cultura e solo e marca plano ativo', () => {
  const plans = [plan('p1', 'a1', true, 'c1', 's1'), plan('p2', 'a1', false, 'c1', 's1')]
  const items = buildHistoryItems(plans, [area('a1', 'Norte')], [crop('c1', 'Milho')], [soil('s1', 'Argiloso')])
  assert.equal(items.length, 2)
  assert.equal(items[0].areaName, 'Norte')
  assert.equal(items[0].cropName, 'Milho')
  assert.equal(items[0].soilName, 'Argiloso')
  assert.equal(items[0].active, true)
  assert.equal(items[1].active, false)
  assert.equal(items[0].plan, plans[0])
})

test('buildHistoryItems deixa cultura e solo nulos quando não são encontrados', () => {
  const items = buildHistoryItems([plan('p1', 'a1', true, 'x', 'y')], [area('a1', 'Norte')], [crop('c1')], [soil('s1')])
  assert.equal(items[0].cropName, null)
  assert.equal(items[0].soilName, null)
  assert.equal(items[0].areaName, 'Norte')
})

test('buildHistoryItems usa texto vazio quando a área não é encontrada', () => {
  const items = buildHistoryItems([plan('p1', 'zzz')], [area('a1')], [crop('c1')], [soil('s1')])
  assert.equal(items[0].areaName, '')
})

test('loadHistoryData percorre todas as páginas de áreas, culturas e solos', async () => {
  const { services, calls } = makeServices({
    areas: [area('a1'), area('a2'), area('a3')],
    crops: [crop('c1'), crop('c2troca'), crop('c3')],
    soils: [soil('s1'), soil('s2'), soil('s3')],
    pageSize: 2,
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'success')
  assert.equal(result.areaCount, 3)
  assert.deepEqual(calls.areas.map((c) => c.page), [0, 1])
  assert.deepEqual(calls.crops, [0, 1])
  assert.deepEqual(calls.soils, [0, 1])
  assert.equal(calls.plans.length, 3)
})

test('loadHistoryData junta os planos de várias áreas resolvendo os nomes', async () => {
  const { services } = makeServices({
    areas: [area('a1', 'Norte'), area('a2', 'Sul')],
    crops: [crop('c1', 'Milho')],
    soils: [soil('s1', 'Arenoso')],
    plans: { a1: [plan('p1', 'a1'), plan('p2', 'a1', false)], a2: [plan('p3', 'a2')] },
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'success')
  assert.equal(result.error, null)
  assert.deepEqual(result.items.map((item) => item.plan.id), ['p1', 'p2', 'p3'])
  assert.deepEqual(result.items.map((item) => item.areaName), ['Norte', 'Norte', 'Sul'])
  assert.equal(result.items[0].cropName, 'Milho')
  assert.equal(result.items[0].soilName, 'Arenoso')
  assert.deepEqual(result.failedAreaIds, [])
  assert.equal(result.lookupsFailed, false)
})

test('loadHistoryData respeita o limite de concorrência nas consultas de planos', async () => {
  const areas = Array.from({ length: 10 }, (_, i) => area(`a${i}`))
  let running = 0
  let maxRunning = 0
  const { services, calls } = makeServices({
    areas,
    onPlansStart: async () => {
      running += 1
      maxRunning = Math.max(maxRunning, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      running -= 1
    },
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'success')
  assert.equal(calls.plans.length, 10)
  assert.ok(maxRunning <= PLAN_CONCURRENCY)
  assert.ok(maxRunning > 1)
})

test('loadHistoryData retorna erro com o erro original quando as áreas falham', async () => {
  const { services, calls } = makeServices({ failAreaList: true, areas: [area('a1')] })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'error')
  assert.deepEqual(result.items, [])
  assert.equal(result.areaCount, 0)
  assert.ok(result.error instanceof Error)
  assert.equal((result.error as Error).message, 'areas')
  assert.equal(calls.plans.length, 0)
})

test('loadHistoryData retorna erro quando todas as áreas falham na consulta de planos', async () => {
  const { services } = makeServices({ areas: [area('a1'), area('a2')], failPlanAreas: ['a1', 'a2'] })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'error')
  assert.deepEqual(result.failedAreaIds, ['a1', 'a2'])
  assert.deepEqual(result.items, [])
  assert.ok(result.error instanceof Error)
})

test('loadHistoryData retorna falha parcial e mantém os planos das demais áreas', async () => {
  const { services } = makeServices({
    areas: [area('a1'), area('a2'), area('a3')],
    plans: { a1: [plan('p1', 'a1')], a3: [plan('p3', 'a3')] },
    failPlanAreas: ['a2'],
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'partial-error')
  assert.deepEqual(result.failedAreaIds, ['a2'])
  assert.deepEqual(result.items.map((item) => item.plan.id), ['p1', 'p3'])
  assert.equal(result.areaCount, 3)
  assert.equal(result.lookupsFailed, false)
  assert.equal((result.error as Error).message, 'plans-a2')
})

test('loadHistoryData retorna falha parcial quando as culturas falham e mantém os planos', async () => {
  const { services } = makeServices({
    areas: [area('a1', 'Norte')],
    soils: [soil('s1', 'Arenoso')],
    plans: { a1: [plan('p1', 'a1')] },
    failCrops: true,
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'partial-error')
  assert.equal(result.lookupsFailed, true)
  assert.deepEqual(result.failedAreaIds, [])
  assert.equal(result.items.length, 1)
  assert.equal(result.items[0].cropName, null)
  assert.equal(result.items[0].soilName, 'Arenoso')
  assert.equal((result.error as Error).message, 'crops')
})

test('loadHistoryData retorna falha parcial quando os solos falham e mantém os planos', async () => {
  const { services } = makeServices({
    areas: [area('a1')],
    crops: [crop('c1', 'Milho')],
    plans: { a1: [plan('p1', 'a1')] },
    failSoils: true,
  })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'partial-error')
  assert.equal(result.lookupsFailed, true)
  assert.equal(result.items[0].cropName, 'Milho')
  assert.equal(result.items[0].soilName, null)
  assert.equal((result.error as Error).message, 'soils')
})

test('loadHistoryData com zero áreas retorna sucesso sem itens e sem consultar planos', async () => {
  const { services, calls } = makeServices({ areas: [] })
  const result = await loadHistoryData(services)
  assert.equal(result.status, 'success')
  assert.deepEqual(result.items, [])
  assert.equal(result.areaCount, 0)
  assert.deepEqual(result.failedAreaIds, [])
  assert.equal(result.error, null)
  assert.equal(calls.plans.length, 0)
})
