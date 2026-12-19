import type { HistoryItem } from './historyData.ts'

// Situação do plano usada no filtro: todos, apenas ativos ou apenas encerrados.
export type HistoryStatusFilter = 'all' | 'active' | 'closed'

export type HistoryFilters = {
  status: HistoryStatusFilter
  areaId: string // '' = todas as áreas
  cropId: string // '' = todas as culturas
  soilProfileId: string // '' = todos os solos
  periodFrom: string // 'YYYY-MM-DD' ou ''
  periodTo: string // 'YYYY-MM-DD' ou ''
  search: string
}

export const defaultHistoryFilters: HistoryFilters = {
  status: 'all',
  areaId: '',
  cropId: '',
  soilProfileId: '',
  periodFrom: '',
  periodTo: '',
  search: '',
}

// Indica se algum filtro difere do valor padrão (texto de busca só com espaços é ignorado).
export function hasActiveFilters(filters: HistoryFilters): boolean {
  return (
    filters.status !== defaultHistoryFilters.status ||
    filters.areaId !== defaultHistoryFilters.areaId ||
    filters.cropId !== defaultHistoryFilters.cropId ||
    filters.soilProfileId !== defaultHistoryFilters.soilProfileId ||
    filters.periodFrom !== defaultHistoryFilters.periodFrom ||
    filters.periodTo !== defaultHistoryFilters.periodTo ||
    filters.search.trim() !== defaultHistoryFilters.search
  )
}

function isPeriodInvalid(filters: HistoryFilters): boolean {
  return Boolean(filters.periodFrom) && Boolean(filters.periodTo) && filters.periodFrom > filters.periodTo
}

// Valida os filtros e retorna as mensagens de erro por campo.
export function validateHistoryFilters(filters: HistoryFilters): { periodTo?: string } {
  if (isPeriodInvalid(filters)) {
    return { periodTo: 'A data final deve ser igual ou posterior à data inicial.' }
  }
  return {}
}

// Converte para minúsculas e remove acentos (NFD) para comparação de texto.
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

// Aplica todos os filtros com E lógico, sem alterar a lista de entrada.
export function applyHistoryFilters(items: HistoryItem[], filters: HistoryFilters): HistoryItem[] {
  const search = normalizeSearchText(filters.search.trim())
  // Período inválido (início > fim) é ignorado por completo.
  const usePeriod = !isPeriodInvalid(filters)
  const periodFrom = usePeriod ? filters.periodFrom : ''
  const periodTo = usePeriod ? filters.periodTo : ''

  return items.filter((item) => {
    const { plan } = item

    if (filters.status === 'active' && !item.active) return false
    if (filters.status === 'closed' && item.active) return false
    if (filters.areaId && plan.areaId !== filters.areaId) return false
    if (filters.cropId && plan.cropId !== filters.cropId) return false
    if (filters.soilProfileId && plan.soilProfileId !== filters.soilProfileId) return false

    // Interseção de intervalos; plano sem data final não tem limite superior.
    if (periodTo && plan.startDate > periodTo) return false
    if (periodFrom && plan.endDate !== null && plan.endDate < periodFrom) return false

    if (search) {
      const text = normalizeSearchText(
        [item.areaName, item.cropName ?? '', item.soilName ?? ''].join('\n'),
      )
      if (!text.includes(search)) return false
    }

    return true
  })
}

// Quantidade de itens por página na listagem do histórico.
export const HISTORY_ITEMS_PER_PAGE = 10

// Opção de filtro: valor = id, rótulo = nome.
export type HistoryFilterOption = { value: string; label: string }

function compareText(a: string, b: string): number {
  return a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })
}

// Ordena por data de início decrescente, com desempate pelo nome da área crescente.
// Retorna uma nova lista, sem alterar a entrada.
export function sortHistoryItems(items: HistoryItem[]): HistoryItem[] {
  return [...items].sort((a, b) => {
    if (a.plan.startDate !== b.plan.startDate) return a.plan.startDate < b.plan.startDate ? 1 : -1
    return compareText(a.areaName, b.areaName)
  })
}

// Conta os itens ativos (plano sem data final).
export function countActive(items: HistoryItem[]): number {
  return items.filter((item) => item.active).length
}

function addOption(map: Map<string, string>, id: string, name: string | null) {
  if (!id || !name || map.has(id)) return
  map.set(id, name)
}

function toSortedOptions(map: Map<string, string>): HistoryFilterOption[] {
  return [...map.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => compareText(a.label, b.label) || (a.value < b.value ? -1 : a.value > b.value ? 1 : 0))
}

// Monta opções únicas (por id) de área, cultura e solo, ordenadas por nome.
// Itens com nome não encontrado (null ou vazio) não geram opção.
export function buildFilterOptions(items: HistoryItem[]): {
  areas: HistoryFilterOption[]
  crops: HistoryFilterOption[]
  soils: HistoryFilterOption[]
} {
  const areas = new Map<string, string>()
  const crops = new Map<string, string>()
  const soils = new Map<string, string>()
  for (const item of items) {
    addOption(areas, item.plan.areaId, item.areaName)
    addOption(crops, item.plan.cropId, item.cropName)
    addOption(soils, item.plan.soilProfileId, item.soilName)
  }
  return { areas: toSortedOptions(areas), crops: toSortedOptions(crops), soils: toSortedOptions(soils) }
}

// Pagina a lista em memória. A página (base 0) é limitada ao intervalo válido.
// Lista vazia retorna page 0 e totalPages 0.
export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number = HISTORY_ITEMS_PER_PAGE,
): { content: T[]; page: number; totalPages: number; totalElements: number } {
  const totalElements = items.length
  const totalPages = totalElements === 0 ? 0 : Math.ceil(totalElements / pageSize)
  const requested = Number.isFinite(page) ? Math.trunc(page) : 0
  const current = totalPages === 0 ? 0 : Math.min(Math.max(requested, 0), totalPages - 1)
  const start = current * pageSize
  return { content: items.slice(start, start + pageSize), page: current, totalPages, totalElements }
}
