import { AlertCircle, ClipboardList, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Pagination } from '../components/Pagination'
import { ResourceDialog } from '../components/ResourceDialog'
import { ErrorState, LoadingState } from '../components/ResourceFeedback'
import { getApiErrorMessage } from '../lib/api/client'
import { areasService, cropsService, managementPlansService, soilProfilesService } from '../lib/api/services'
import { loadHistoryData } from '../lib/historyData'
import type { HistoryItem, HistoryServices } from '../lib/historyData'
import { formatDate } from '../lib/formatters'
import { getIrrigationSystemLabel } from '../lib/irrigationSystem.ts'
import {
  applyHistoryFilters, buildFilterOptions, countActive, defaultHistoryFilters, hasActiveFilters,
  HISTORY_ITEMS_PER_PAGE, paginateItems, sortHistoryItems, validateHistoryFilters,
} from '../lib/historyFilters'
import type { HistoryFilters, HistoryStatusFilter } from '../lib/historyFilters'

const formatNumber = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })

type HistoryState = {
  status: 'loading' | 'success' | 'partial-error' | 'error'
  items: HistoryItem[]
  areaCount: number
  error: string | null
  // Falha em planos de alguma área.
  plansPartial: boolean
  // Falha ao carregar culturas ou solos (nomes ausentes).
  lookupsFailed: boolean
}

const initialState: HistoryState = { status: 'loading', items: [], areaCount: 0, error: null, plansPartial: false, lookupsFailed: false }

const services: HistoryServices = {
  listAreas: (params) => areasService.list({ ...params, sortBy: 'name', direction: 'asc' }),
  listCrops: (params) => cropsService.list(params),
  listSoilProfiles: (params) => soilProfilesService.list(params),
  listPlans: (areaId) => managementPlansService.list(areaId),
}

export function HistoricoPage() {
  const [state, setState] = useState<HistoryState>(initialState)
  const [filters, setFilters] = useState<HistoryFilters>(defaultHistoryFilters)
  const [page, setPage] = useState(0)
  // Plano aberto no diálogo de detalhes. Fechar não altera filtros nem página.
  const [detail, setDetail] = useState<HistoryItem | null>(null)
  const navigate = useNavigate()
  const loadId = useRef(0)

  const load = useCallback(async () => {
    loadId.current += 1
    const currentLoad = loadId.current
    setState(initialState)
    const result = await loadHistoryData(services)
    // Descarta respostas de cargas antigas ou de uma página desmontada.
    if (currentLoad !== loadId.current) return
    setState({
      status: result.status,
      items: result.items,
      areaCount: result.areaCount,
      error: result.error ? getApiErrorMessage(result.error) : null,
      plansPartial: result.failedAreaIds.length > 0,
      lookupsFailed: result.lookupsFailed,
    })
  }, [])

  useEffect(() => {
    void load()
    return () => { loadId.current += 1 }
  }, [load])

  const { status, items } = state

  const options = useMemo(() => buildFilterOptions(items), [items])
  const filtered = useMemo(() => sortHistoryItems(applyHistoryFilters(items, filters)), [items, filters])
  const paged = useMemo(() => paginateItems(filtered, page, HISTORY_ITEMS_PER_PAGE), [filtered, page])
  const filterErrors = validateHistoryFilters(filters)
  const activeCount = countActive(filtered)
  const noPlans = items.length === 0
  const noAreas = state.areaCount === 0

  // Qualquer alteração de filtro volta para a primeira página.
  const updateFilter = (patch: Partial<HistoryFilters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(0)
  }
  const clearFilters = () => {
    setFilters(defaultHistoryFilters)
    setPage(0)
  }

  let warning: string | null = null
  if (status === 'partial-error') {
    if (state.plansPartial) warning = 'Alguns planos não puderam ser carregados. A lista pode estar incompleta.'
    else if (state.lookupsFailed) warning = 'Não foi possível carregar nomes de culturas ou solos. Alguns nomes podem não ser exibidos.'
    else warning = 'Alguns dados não puderam ser carregados. A lista pode estar incompleta.'
  }

  return (
    <div>
      <PageHeader eyebrow="Consultas" title="Histórico" description="Consulte os planos de manejo de todas as áreas." />
      {warning && (
        <div className="dashboard-warning" role="status">
          <AlertCircle size={16} />
          <span>{warning}</span>
          <button className="button secondary" onClick={() => void load()}>Tentar novamente</button>
        </div>
      )}
      {status === 'loading' ? <LoadingState /> : status === 'error' ? (
        <ErrorState message={state.error ?? 'Não foi possível carregar o histórico.'} onRetry={() => void load()} />
      ) : (
        <section className="panel table-panel">
          {noPlans ? (
            <div className="table-empty">
              <EmptyState
                icon={ClipboardList}
                title="Nenhum plano de manejo cadastrado"
                description={noAreas ? 'Cadastre uma área para começar a criar planos de manejo.' : 'Crie um plano de manejo para uma área e ele aparecerá no histórico.'}
              />
              <button type="button" className="button primary" onClick={() => navigate(noAreas ? '/areas' : '/manejo')}>
                {noAreas ? 'Cadastrar área' : 'Criar plano de manejo'}
              </button>
            </div>
          ) : (<>
          <div className="toolbar areas-toolbar history-toolbar">
            <div className="history-filters">
              <label className="search-field search-input">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Buscar por área, cultura ou solo"
                  value={filters.search}
                  onChange={(event) => updateFilter({ search: event.target.value })}
                  placeholder="Buscar por área, cultura ou solo..."
                />
              </label>
              <label className="compact-select">
                <span>Situação</span>
                <select value={filters.status} onChange={(event) => updateFilter({ status: event.target.value as HistoryStatusFilter })}>
                  <option value="all">Todas</option>
                  <option value="active">Ativos</option>
                  <option value="inactive">Inativos</option>
                </select>
              </label>
              <label className="compact-select">
                <span>Área</span>
                <select value={filters.areaId} onChange={(event) => updateFilter({ areaId: event.target.value })}>
                  <option value="">Todas</option>
                  {options.areas.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="compact-select">
                <span>Cultura</span>
                <select value={filters.cropId} onChange={(event) => updateFilter({ cropId: event.target.value })}>
                  <option value="">Todas</option>
                  {options.crops.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="compact-select">
                <span>Solo</span>
                <select value={filters.soilProfileId} onChange={(event) => updateFilter({ soilProfileId: event.target.value })}>
                  <option value="">Todos</option>
                  {options.soils.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>

            </div>
            <div className="history-filters history-filters-secondary">
              <label className="compact-select history-period-field">
                <span>Período de</span>
                <input type="date" value={filters.periodFrom} onChange={(event) => updateFilter({ periodFrom: event.target.value })} />
              </label>
              <label className="compact-select history-period-field">
                <span>Período até</span>
                <input
                  type="date"
                  value={filters.periodTo}
                  aria-invalid={filterErrors.periodTo ? true : undefined}
                  aria-describedby={filterErrors.periodTo ? 'history-period-error' : undefined}
                  onChange={(event) => updateFilter({ periodTo: event.target.value })}
                />
              </label>
              {filterErrors.periodTo && <div id="history-period-error" className="form-error" role="alert">{filterErrors.periodTo}</div>}
              {hasActiveFilters(filters) && <button type="button" className="button secondary" onClick={clearFilters}>Limpar filtros</button>}
            </div>
          </div>
          <p className="toolbar-help" role="status">
            {filtered.length} {filtered.length === 1 ? 'plano' : 'planos'} · {activeCount} {activeCount === 1 ? 'ativo' : 'ativos'}
          </p>
          {filtered.length === 0 ? (
            <div className="table-empty">
              <EmptyState icon={Search} title="Nenhum plano encontrado" description="Nenhum plano corresponde aos filtros aplicados." />
              <button type="button" className="button secondary" onClick={clearFilters}>Limpar filtros</button>
            </div>
          ) : (<>
          <div className="table-scroll">
            <table className="data-table history-table">
              <thead>
                <tr>
                  <th>Área</th>
                  <th>Cultura</th>
                  <th>Perfil de solo</th>
                  <th>Início</th>
                  <th>Fim</th>
                  <th>Situação</th>
                  <th>Sistema de irrigação</th>
                  <th className="numeric-header">Fator F</th>
                  <th className="numeric-header">Taxa do aspersor (mm/h)</th>
                  <th className="numeric-header">Intervalo mínimo de rega (dias)</th>
                  <th className="actions-column">Detalhes</th>
                </tr>
              </thead>
              <tbody>
                {paged.content.map((item) => (
                  <tr key={item.plan.id}>
                    <td><strong>{item.areaName}</strong></td>
                    <td>{item.cropName ?? 'Cultura não encontrada'}</td>
                    <td>{item.soilName ?? 'Solo não encontrado'}</td>
                    <td>{formatDate(item.plan.startDate)}</td>
                    <td>{formatDate(item.plan.endDate)}</td>
                    <td>{item.active ? <span className="current-badge">Ativo</span> : <span className="status-badge closed">Inativo</span>}</td>
                    <td>{getIrrigationSystemLabel(item.plan.irrigationSystem)}</td>
                    <td className="numeric-cell">{formatNumber(item.plan.fFactor)}</td>
                    <td className="numeric-cell">{item.plan.sprinklerRateMmPerHour === null ? '—' : formatNumber(item.plan.sprinklerRateMmPerHour)}</td>
                    <td className="numeric-cell">{formatNumber(item.plan.minIrrigationIntervalDays)}</td>
                    <td><button type="button" className="text-action" onClick={() => setDetail(item)} aria-label={`Detalhes do plano de ${item.areaName}`}>Detalhes</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {paged.totalElements > 0 && (
            <Pagination page={paged.page} totalPages={paged.totalPages} totalElements={paged.totalElements} onChange={setPage} />
          )}
          </>)}
          </>)}
        </section>
      )}
      {detail && (
        <ResourceDialog
          title="Detalhes do plano de manejo"
          kicker="Detalhes"
          onClose={() => setDetail(null)}
          footer={<>
            <button type="button" className="button secondary" onClick={() => setDetail(null)}>Fechar</button>
            {detail.active && <button type="button" className="button primary" onClick={() => navigate('/manejo')}>Ir para manejo</button>}
          </>}
        >
          <div className="form-grid two-columns">
            <ReadOnlyField label="Área" value={detail.areaName} />
            <ReadOnlyField label="Cultura" value={detail.cropName ?? 'Cultura não encontrada'} />
            <ReadOnlyField label="Solo" value={detail.soilName ?? 'Solo não encontrado'} />
            <ReadOnlyField label="Situação" value={detail.active ? 'Ativo' : 'Inativo'} />
            <ReadOnlyField label="Período" value={`${formatDate(detail.plan.startDate)} a ${formatDate(detail.plan.endDate)}`} />
            <ReadOnlyField label="Sistema de irrigação" value={getIrrigationSystemLabel(detail.plan.irrigationSystem)} />
            <ReadOnlyField label="Fator F" value={formatNumber(detail.plan.fFactor)} />
            <ReadOnlyField label="Taxa do aspersor (mm/h)" value={detail.plan.sprinklerRateMmPerHour === null ? 'Não se aplica' : formatNumber(detail.plan.sprinklerRateMmPerHour)} />
            <ReadOnlyField label="Intervalo mínimo de rega (dias)" value={formatNumber(detail.plan.minIrrigationIntervalDays)} />
          </div>
        </ResourceDialog>
      )}
    </div>
  )
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <label className="form-field">
      <span className="field-label">{label}</span>
      <input value={value} readOnly />
    </label>
  )
}
