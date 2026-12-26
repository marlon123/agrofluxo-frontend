import assert from 'node:assert/strict'
import test from 'node:test'

import {
  HISTORY_ITEMS_PER_PAGE,
  applyHistoryFilters,
  buildFilterOptions,
  countActive,
  defaultHistoryFilters,
  hasActiveFilters,
  normalizeSearchText,
  paginateItems,
  sortHistoryItems,
  validateHistoryFilters,
} from '../src/lib/historyFilters.ts'

import type { HistoryFilters } from '../src/lib/historyFilters.ts'
import type { HistoryItem } from '../src/lib/historyData.ts'

type ItemOverrides = {
  id?: string
  areaId?: string
  cropId?: string
  soilProfileId?: string
  startDate?: string
  endDate?: string
  active?: boolean
  areaName?: string
  cropName?: string | null
  soilName?: string | null
}

function makeItem(overrides: ItemOverrides = {}): HistoryItem {
  const endDate = overrides.endDate ?? '2024-06-30'
  return {
    plan: {
      id: overrides.id ?? 'plan-1',
      areaId: overrides.areaId ?? 'area-1',
      cropId: overrides.cropId ?? 'crop-1',
      soilProfileId: overrides.soilProfileId ?? 'soil-1',
      startDate: overrides.startDate ?? '2024-01-01',
      endDate,
      active: overrides.active ?? false,
      fFactor: 0.5,
      sprinklerRateMmPerHour: 10, irrigationSystem: 'SPRINKLER',
      minIrrigationIntervalDays: 2,
    },
    areaName: overrides.areaName ?? 'Área Norte',
    cropName: overrides.cropName === undefined ? 'Milho' : overrides.cropName,
    soilName: overrides.soilName === undefined ? 'Argiloso' : overrides.soilName,
    active: overrides.active ?? false,
  }
}

function makeFilters(overrides: Partial<HistoryFilters> = {}): HistoryFilters {
  return { ...defaultHistoryFilters, ...overrides }
}

function ids(items: HistoryItem[]): string[] {
  return items.map((item) => item.plan.id)
}

test('applyHistoryFilters retorna todos os itens com filtros padrão', () => {
  const items = [makeItem({ id: 'a' }), makeItem({ id: 'b', active: true })]
  assert.deepEqual(ids(applyHistoryFilters(items, defaultHistoryFilters)), ['a', 'b'])
})

test('applyHistoryFilters retorna lista vazia para entrada vazia', () => {
  assert.deepEqual(applyHistoryFilters([], makeFilters({ status: 'active' })), [])
})

test('applyHistoryFilters filtra apenas planos ativos', () => {
  const items = [makeItem({ id: 'a', active: true }), makeItem({ id: 'b' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ status: 'active' }))), ['a'])
})

test('applyHistoryFilters filtra apenas planos inativos', () => {
  const items = [makeItem({ id: 'a', active: true }), makeItem({ id: 'b' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ status: 'inactive' }))), ['b'])
})

test('applyHistoryFilters filtra por área', () => {
  const items = [makeItem({ id: 'a', areaId: 'area-1' }), makeItem({ id: 'b', areaId: 'area-2' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ areaId: 'area-2' }))), ['b'])
})

test('applyHistoryFilters filtra por cultura', () => {
  const items = [makeItem({ id: 'a', cropId: 'crop-1' }), makeItem({ id: 'b', cropId: 'crop-2' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ cropId: 'crop-1' }))), ['a'])
})

test('applyHistoryFilters filtra por perfil de solo', () => {
  const items = [
    makeItem({ id: 'a', soilProfileId: 'soil-1' }),
    makeItem({ id: 'b', soilProfileId: 'soil-2' }),
  ]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ soilProfileId: 'soil-2' }))), ['b'])
})

test('applyHistoryFilters inclui plano que termina exatamente na data inicial do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2024-01-01', endDate: '2024-03-10' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ periodFrom: '2024-03-10' }))), ['a'])
})

test('applyHistoryFilters exclui plano que termina antes da data inicial do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2024-01-01', endDate: '2024-03-09' })]
  assert.deepEqual(applyHistoryFilters(items, makeFilters({ periodFrom: '2024-03-10' })), [])
})

test('applyHistoryFilters inclui plano que começa exatamente na data final do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2024-05-01', endDate: '2024-08-01' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ periodTo: '2024-05-01' }))), ['a'])
})

test('applyHistoryFilters exclui plano que começa depois da data final do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2024-05-02', endDate: '2024-08-01' })]
  assert.deepEqual(applyHistoryFilters(items, makeFilters({ periodTo: '2024-05-01' })), [])
})

test('applyHistoryFilters inclui plano ativo com data final dentro do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2024-01-01', endDate: '2030-06-30', active: true })]
  const filters = makeFilters({ periodFrom: '2030-01-01', periodTo: '2030-12-31' })
  assert.deepEqual(ids(applyHistoryFilters(items, filters)), ['a'])
})

test('applyHistoryFilters exclui plano ativo que começa depois do fim do período', () => {
  const items = [makeItem({ id: 'a', startDate: '2025-01-01', endDate: '2025-12-31', active: true })]
  assert.deepEqual(applyHistoryFilters(items, makeFilters({ periodTo: '2024-12-31' })), [])
})

test('applyHistoryFilters ignora o período quando a data inicial é posterior à final', () => {
  const items = [makeItem({ id: 'a' }), makeItem({ id: 'b', startDate: '2020-01-01', endDate: '2020-02-01' })]
  const filters = makeFilters({ periodFrom: '2024-12-31', periodTo: '2024-01-01' })
  assert.deepEqual(ids(applyHistoryFilters(items, filters)), ['a', 'b'])
})

test('validateHistoryFilters retorna erro em periodTo quando início é posterior ao fim', () => {
  const errors = validateHistoryFilters(makeFilters({ periodFrom: '2024-05-02', periodTo: '2024-05-01' }))
  assert.ok(errors.periodTo)
})

test('validateHistoryFilters não retorna erro para datas iguais, parciais ou vazias', () => {
  assert.deepEqual(validateHistoryFilters(makeFilters({ periodFrom: '2024-05-01', periodTo: '2024-05-01' })), {})
  assert.deepEqual(validateHistoryFilters(makeFilters({ periodFrom: '2024-05-01' })), {})
  assert.deepEqual(validateHistoryFilters(makeFilters({ periodTo: '2024-05-01' })), {})
  assert.deepEqual(validateHistoryFilters(defaultHistoryFilters), {})
})

test('applyHistoryFilters busca sem diferenciar maiúsculas na área', () => {
  const items = [makeItem({ id: 'a', areaName: 'Talhão Sul' }), makeItem({ id: 'b', areaName: 'Outra' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: 'TALHÃO' }))), ['a'])
})

test('applyHistoryFilters busca sem diferenciar acentos', () => {
  const items = [makeItem({ id: 'a', areaName: 'Área Café' }), makeItem({ id: 'b', areaName: 'Outra' })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: 'cafe' }))), ['a'])
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: 'ÁREA' }))), ['a'])
})

test('applyHistoryFilters busca no nome da cultura e do solo', () => {
  const items = [
    makeItem({ id: 'a', cropName: 'Feijão' }),
    makeItem({ id: 'b', soilName: 'Arenoso' }),
    makeItem({ id: 'c', cropName: 'Soja', soilName: 'Argiloso' }),
  ]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: 'feijao' }))), ['a'])
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: 'arenoso' }))), ['b'])
})

test('applyHistoryFilters ignora espaços nas pontas da busca e nomes nulos', () => {
  const items = [makeItem({ id: 'a', cropName: null, soilName: null })]
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: '   ' }))), ['a'])
  assert.deepEqual(ids(applyHistoryFilters(items, makeFilters({ search: ' norte ' }))), ['a'])
  assert.deepEqual(applyHistoryFilters(items, makeFilters({ search: 'null' })), [])
})

test('applyHistoryFilters combina filtros com E lógico', () => {
  const items = [
    makeItem({ id: 'a', areaId: 'area-1', cropId: 'crop-1', active: true }),
    makeItem({ id: 'b', areaId: 'area-1', cropId: 'crop-2', active: true }),
    makeItem({ id: 'c', areaId: 'area-2', cropId: 'crop-1', active: true }),
    makeItem({ id: 'd', areaId: 'area-1', cropId: 'crop-1' }),
  ]
  const filters = makeFilters({ status: 'active', areaId: 'area-1', cropId: 'crop-1' })
  assert.deepEqual(ids(applyHistoryFilters(items, filters)), ['a'])
})

test('applyHistoryFilters não altera a lista de entrada', () => {
  const items = [makeItem({ id: 'a' }), makeItem({ id: 'b', active: true })]
  const copy = [...items]
  applyHistoryFilters(items, makeFilters({ status: 'active' }))
  assert.deepEqual(items, copy)
})

test('hasActiveFilters retorna false para os filtros padrão', () => {
  assert.equal(hasActiveFilters(defaultHistoryFilters), false)
})

test('hasActiveFilters retorna true quando qualquer filtro difere do padrão', () => {
  assert.equal(hasActiveFilters(makeFilters({ status: 'active' })), true)
  assert.equal(hasActiveFilters(makeFilters({ areaId: 'x' })), true)
  assert.equal(hasActiveFilters(makeFilters({ cropId: 'x' })), true)
  assert.equal(hasActiveFilters(makeFilters({ soilProfileId: 'x' })), true)
  assert.equal(hasActiveFilters(makeFilters({ periodFrom: '2024-01-01' })), true)
  assert.equal(hasActiveFilters(makeFilters({ periodTo: '2024-01-01' })), true)
  assert.equal(hasActiveFilters(makeFilters({ search: 'milho' })), true)
})

test('hasActiveFilters ignora busca composta apenas de espaços', () => {
  assert.equal(hasActiveFilters(makeFilters({ search: '   ' })), false)
})

test('normalizeSearchText remove acentos e converte para minúsculas', () => {
  assert.equal(normalizeSearchText('ÁÇaí Não'), 'acai nao')
})

test('sortHistoryItems ordena por início decrescente', () => {
  const items = [
    makeItem({ id: 'a', startDate: '2023-01-01' }),
    makeItem({ id: 'b', startDate: '2024-06-01' }),
    makeItem({ id: 'c', startDate: '2024-01-01' }),
  ]
  assert.deepEqual(ids(sortHistoryItems(items)), ['b', 'c', 'a'])
})

test('sortHistoryItems desempata pelo nome da área em ordem crescente', () => {
  const items = [
    makeItem({ id: 'a', startDate: '2024-01-01', areaName: 'Zeta' }),
    makeItem({ id: 'b', startDate: '2024-01-01', areaName: 'Álamo' }),
    makeItem({ id: 'c', startDate: '2024-01-01', areaName: 'Beta' }),
  ]
  assert.deepEqual(ids(sortHistoryItems(items)), ['b', 'c', 'a'])
})

test('sortHistoryItems não altera o array de entrada', () => {
  const items = [makeItem({ id: 'a', startDate: '2023-01-01' }), makeItem({ id: 'b', startDate: '2024-01-01' })]
  const sorted = sortHistoryItems(items)
  assert.deepEqual(ids(items), ['a', 'b'])
  assert.notEqual(sorted, items)
})

test('countActive conta apenas planos ativos', () => {
  const items = [makeItem({ active: true }), makeItem(), makeItem({ active: true })]
  assert.equal(countActive(items), 2)
})

test('countActive retorna 0 para lista vazia', () => {
  assert.equal(countActive([]), 0)
})

test('buildFilterOptions gera opções únicas por id e ordenadas por nome', () => {
  const items = [
    makeItem({ areaId: 'a2', areaName: 'Zeta', cropId: 'c2', cropName: 'Soja', soilProfileId: 's2', soilName: 'Siltoso' }),
    makeItem({ areaId: 'a1', areaName: 'Alfa', cropId: 'c1', cropName: 'Milho', soilProfileId: 's1', soilName: 'Arenoso' }),
    makeItem({ areaId: 'a2', areaName: 'Zeta', cropId: 'c2', cropName: 'Soja', soilProfileId: 's2', soilName: 'Siltoso' }),
  ]
  const options = buildFilterOptions(items)
  assert.deepEqual(options.areas, [
    { value: 'a1', label: 'Alfa' },
    { value: 'a2', label: 'Zeta' },
  ])
  assert.deepEqual(options.crops, [
    { value: 'c1', label: 'Milho' },
    { value: 'c2', label: 'Soja' },
  ])
  assert.deepEqual(options.soils, [
    { value: 's1', label: 'Arenoso' },
    { value: 's2', label: 'Siltoso' },
  ])
})

test('buildFilterOptions não gera opção para cultura ou solo não encontrados', () => {
  const items = [makeItem({ cropId: 'c1', cropName: null, soilProfileId: 's1', soilName: null })]
  const options = buildFilterOptions(items)
  assert.deepEqual(options.crops, [])
  assert.deepEqual(options.soils, [])
  assert.equal(options.areas.length, 1)
})

test('buildFilterOptions retorna listas vazias para entrada vazia', () => {
  assert.deepEqual(buildFilterOptions([]), { areas: [], crops: [], soils: [] })
})

test('paginateItems retorna a primeira página com o tamanho padrão', () => {
  const list = Array.from({ length: 25 }, (_, i) => i)
  const result = paginateItems(list, 0)
  assert.equal(HISTORY_ITEMS_PER_PAGE, 10)
  assert.deepEqual(result.content, list.slice(0, 10))
  assert.equal(result.page, 0)
  assert.equal(result.totalPages, 3)
  assert.equal(result.totalElements, 25)
})

test('paginateItems retorna a última página parcial', () => {
  const list = Array.from({ length: 25 }, (_, i) => i)
  const result = paginateItems(list, 2)
  assert.deepEqual(result.content, [20, 21, 22, 23, 24])
  assert.equal(result.page, 2)
})

test('paginateItems usa uma única página quando o total é exatamente o tamanho da página', () => {
  const list = Array.from({ length: 10 }, (_, i) => i)
  const result = paginateItems(list, 0)
  assert.equal(result.totalPages, 1)
  assert.equal(result.content.length, 10)
})

test('paginateItems ajusta página acima do limite para a última página', () => {
  const list = Array.from({ length: 25 }, (_, i) => i)
  const result = paginateItems(list, 99)
  assert.equal(result.page, 2)
  assert.deepEqual(result.content, [20, 21, 22, 23, 24])
})

test('paginateItems ajusta página negativa ou inválida para a primeira página', () => {
  const list = Array.from({ length: 25 }, (_, i) => i)
  assert.equal(paginateItems(list, -3).page, 0)
  assert.equal(paginateItems(list, Number.NaN).page, 0)
})

test('paginateItems retorna página 0 e totalPages 0 para lista vazia', () => {
  const result = paginateItems([], 5)
  assert.deepEqual(result, { content: [], page: 0, totalPages: 0, totalElements: 0 })
})

test('paginateItems respeita um tamanho de página customizado', () => {
  const result = paginateItems([1, 2, 3, 4, 5], 1, 2)
  assert.deepEqual(result.content, [3, 4])
  assert.equal(result.totalPages, 3)
})
