import { AlertCircle, ArrowUpRight, CloudSun, Droplets, Leaf, Sprout } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { ResourceDialog } from '../components/ResourceDialog'
import { EmptyState } from '../components/EmptyState'
import { ErrorState, LoadingState } from '../components/ResourceFeedback'
import { getApiErrorMessage } from '../lib/api/client'
import { areasService, cropsService, waterBalanceService } from '../lib/api/services'
import { loadDashboardData } from '../lib/dashboardData'
import type { DashboardData, DashboardServices } from '../lib/dashboardData'
import { formatDate, formatMm } from '../lib/formatters'

type DashboardState = {
  status: 'loading' | 'success' | 'partial-error' | 'error'
  data: DashboardData
  error: string | null
  waterBalancePartial: boolean
}

const initialState: DashboardState = { status: 'loading', data: { areaCount: null, cropCount: null, waterBalanceCount: 0, recentBalances: [] }, error: null, waterBalancePartial: false }

const services: DashboardServices = {
  listAreas: (params) => areasService.list({ ...params, sortBy: 'name', direction: 'asc' }),
  listCrops: (params) => cropsService.list(params),
  listBalances: (areaId, params) => waterBalanceService.list(areaId, params),
}

export function Dashboard() {
  const navigate = useNavigate()
  const [state, setState] = useState<DashboardState>(initialState)
  const loadId = useRef(0)
  const [stationDialogOpen, setStationDialogOpen] = useState(false)

  const load = useCallback(async () => {
    loadId.current += 1
    const currentLoad = loadId.current
    setState(initialState)
    const result = await loadDashboardData(services)
    // Descarta respostas de cargas antigas ou de uma Dashboard desmontada.
    if (currentLoad !== loadId.current) return
    setState({ status: result.status, data: result.data, error: result.error ? getApiErrorMessage(result.error) : null, waterBalancePartial: result.failedAreaIds.length > 0 })
  }, [])

  useEffect(() => {
    void load()
    return () => { loadId.current += 1 }
  }, [load])

  const { status, data } = state
  const loading = status === 'loading'
  const failed = status === 'error'

  const areaMetric = loading ? loadingMetric : data.areaCount === null ? unavailableMetric : countMetric(data.areaCount, 'Nenhuma área cadastrada', 'Área cadastrada', 'Áreas cadastradas')
  const cropMetric = loading ? loadingMetric : data.cropCount === null ? unavailableMetric : countMetric(data.cropCount, 'Nenhuma cultura cadastrada', 'Cultura cadastrada', 'Culturas cadastradas')
  const balanceMetric = loading ? loadingMetric : data.areaCount === null ? unavailableMetric : countMetric(data.waterBalanceCount, 'Sem balanços executados', 'Balanço corrente', 'Balanços correntes', state.waterBalancePartial ? 'Total parcial' : undefined)

  return (
    <div>
      <PageHeader eyebrow="Visão geral" title="Bom dia, Marlon" description="Acompanhe a operação de irrigação da sua propriedade." />
      {status === 'partial-error' && (
        <div className="dashboard-warning" role="status">
          <AlertCircle size={16} />
          <span>Alguns dados não puderam ser carregados. Os valores exibidos podem estar incompletos.</span>
          <button className="button secondary" onClick={() => void load()}>Tentar novamente</button>
        </div>
      )}
      <section className="metric-grid">
        <Metric icon={Sprout} label="Áreas de cultivo" {...areaMetric} />
        <Metric icon={Leaf} label="Culturas" {...cropMetric} />
        <Metric icon={Droplets} label="Manejo hídrico" {...balanceMetric} />
      </section>
      <section className="dashboard-grid">
        <div className="panel feature-panel">
          <div className="panel-heading"><div><span className="panel-kicker">Próximo passo</span><h2>Prepare seu manejo hídrico</h2></div><span className="panel-number">01</span></div>
          <p>Cadastre uma área de cultivo para começar a organizar os dados da sua operação.</p>
          <button className="text-button" onClick={() => navigate('/areas', { state: { openCreate: true } })}>Cadastrar área <ArrowUpRight size={16} /></button>
          <div className="feature-illustration"><div className="sun"><CloudSun size={29} /></div><div className="field field-a" /><div className="field field-b" /><div className="field field-c" /></div>
        </div>
        <div className="side-stack">
          <div className="panel compact-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Clima</span><h2>Dados meteorológicos</h2></div><CloudSun size={21} className="muted-icon" /></div>
            <button className="button primary" style={{ marginTop: 24 }} onClick={() => setStationDialogOpen(true)}>Conectar a estação meteorológica</button>
          </div>
          <div className="panel compact-panel">
            <div className="panel-heading"><div><span className="panel-kicker">Atividade recente</span><h2>Histórico de manejo</h2></div></div>
            <div className="dashboard-feedback">
              {loading ? <LoadingState /> : failed ? <ErrorState message={state.error ?? 'Não foi possível carregar o histórico.'} onRetry={() => void load()} /> : data.recentBalances.length === 0 ? (
                <EmptyState icon={Droplets} title="Nada por aqui ainda" description="Os balanços realizados aparecerão neste espaço." />
              ) : (
                <ul className="recent-list">
                  {data.recentBalances.map(({ balance, areaName }) => (
                    <li key={balance.id} className="recent-item">
                      <div className="recent-main"><strong>{areaName ?? 'Área removida'}</strong><span>{formatDate(balance.date)}</span></div>
                      <div className="recent-side">
                        <span className={balance.results.irrigationRecommended ? 'recent-status recommended' : 'recent-status'}>{balance.results.irrigationRecommended ? 'Irrigar' : 'Sem irrigação'}</span>
                        <span className="recent-deficit">DH {formatMm(balance.results.waterDeficitMm)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
      {stationDialogOpen && <ResourceDialog title="Conectar a estação meteorológica" onClose={() => setStationDialogOpen(false)} footer={<button className="button primary" onClick={() => setStationDialogOpen(false)}>Entendi</button>}><p>Contate o administrador do sistema para conectar a estação meteorológica</p></ResourceDialog>}
    </div>
  )
}

type MetricContent = { value: string; note: string }

const loadingMetric: MetricContent = { value: '…', note: 'Carregando' }
const unavailableMetric: MetricContent = { value: '—', note: 'Indisponível' }

function countMetric(total: number, emptyNote: string, singularNote: string, pluralNote: string, noteOverride?: string): MetricContent {
  return { value: String(total), note: noteOverride ?? (total === 0 ? emptyNote : total === 1 ? singularNote : pluralNote) }
}

function Metric({ icon: Icon, label, value, note }: { icon: typeof Sprout; label: string } & MetricContent) {
  return <div className="metric-card"><div className="metric-icon"><Icon size={18} /></div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></div>
}
