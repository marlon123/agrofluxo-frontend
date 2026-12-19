import { loadAllPages } from './pagination.ts'
import { mapWithConcurrency } from './dashboardData.ts'
import type { Area, Crop, ManagementPlan, PagedResponse, SoilProfile } from './api/types'

// Não existe endpoint global de planos de manejo no backend: só há
// GET /api/v1/areas/{areaId}/management-plans, sem paginação nem filtros.
// A composição do histórico é feita no frontend, a partir de áreas, culturas,
// perfis de solo e dos planos consultados área a área.

// Tamanho de página usado nas listagens auxiliares (áreas, culturas e solos).
export const HISTORY_PAGE_SIZE = 100
// Máximo de consultas de planos simultâneas.
export const PLAN_CONCURRENCY = 4

export type HistoryServices = {
  listAreas: (params: { page: number; size: number }) => Promise<PagedResponse<Area>>
  listCrops: (params: { page: number; size: number }) => Promise<PagedResponse<Crop>>
  listSoilProfiles: (params: { page: number; size: number }) => Promise<PagedResponse<SoilProfile>>
  listPlans: (areaId: string) => Promise<ManagementPlan[]>
}

export type HistoryItem = {
  plan: ManagementPlan
  areaName: string
  // null quando a cultura não foi encontrada.
  cropName: string | null
  // soilType do perfil de solo; null quando o perfil não foi encontrado.
  soilName: string | null
  // Plano ativo é o que não tem data final.
  active: boolean
}

export type HistoryResult = {
  status: 'success' | 'partial-error' | 'error'
  items: HistoryItem[]
  areaCount: number
  failedAreaIds: string[]
  // Culturas ou solos não carregados.
  lookupsFailed: boolean
  // Erro original, convertido em mensagem pela página (getApiErrorMessage).
  error: unknown | null
}

// Compõe os itens do histórico resolvendo nomes de área, cultura e solo. Preserva a ordem dos planos.
export function buildHistoryItems(plans: ManagementPlan[], areas: Area[], crops: Crop[], soils: SoilProfile[]): HistoryItem[] {
  const areaNames = new Map(areas.map((area) => [area.id, area.name]))
  const cropNames = new Map(crops.map((crop) => [crop.id, crop.name]))
  const soilNames = new Map(soils.map((soil) => [soil.id, soil.soilType]))
  return plans.map((plan) => ({
    plan,
    areaName: areaNames.get(plan.areaId) ?? '',
    cropName: cropNames.get(plan.cropId) ?? null,
    soilName: soilNames.get(plan.soilProfileId) ?? null,
    active: plan.endDate === null,
  }))
}

type AreaPlans = { areaId: string; plans: ManagementPlan[]; failed: boolean; error: unknown | null }

async function loadAreaPlans(areaId: string, services: HistoryServices): Promise<AreaPlans> {
  try {
    return { areaId, plans: await services.listPlans(areaId), failed: false, error: null }
  } catch (error) {
    return { areaId, plans: [], failed: true, error }
  }
}

// Carrega áreas, culturas e solos, consulta os planos de cada área e compõe o histórico.
export async function loadHistoryData(services: HistoryServices): Promise<HistoryResult> {
  const [areasOutcome, cropsOutcome, soilsOutcome] = await Promise.allSettled([
    loadAllPages((page) => services.listAreas({ page, size: HISTORY_PAGE_SIZE })),
    loadAllPages((page) => services.listCrops({ page, size: HISTORY_PAGE_SIZE })),
    loadAllPages((page) => services.listSoilProfiles({ page, size: HISTORY_PAGE_SIZE })),
  ])

  if (areasOutcome.status === 'rejected') {
    return { status: 'error', items: [], areaCount: 0, failedAreaIds: [], lookupsFailed: false, error: areasOutcome.reason }
  }

  const areas = areasOutcome.value
  const crops = cropsOutcome.status === 'fulfilled' ? cropsOutcome.value : []
  const soils = soilsOutcome.status === 'fulfilled' ? soilsOutcome.value : []
  const lookupsFailed = cropsOutcome.status === 'rejected' || soilsOutcome.status === 'rejected'
  const lookupError = cropsOutcome.status === 'rejected' ? cropsOutcome.reason : soilsOutcome.status === 'rejected' ? soilsOutcome.reason : null

  const results = await mapWithConcurrency(areas, PLAN_CONCURRENCY, (area) => loadAreaPlans(area.id, services))
  const failed = results.filter((entry) => entry.failed)
  const failedAreaIds = failed.map((entry) => entry.areaId)
  const items = buildHistoryItems(results.flatMap((entry) => entry.plans), areas, crops, soils)
  const base = { items, areaCount: areas.length, failedAreaIds, lookupsFailed }

  // Falha geral: todas as áreas existentes falharam na consulta de planos.
  if (areas.length > 0 && failed.length === areas.length) {
    return { ...base, status: 'error', error: failed[0].error }
  }
  if (failed.length > 0 || lookupsFailed) {
    return { ...base, status: 'partial-error', error: failed[0]?.error ?? lookupError }
  }
  return { ...base, status: 'success', error: null }
}
