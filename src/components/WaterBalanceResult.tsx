import { BadgeCheck, CalendarDays, Clock, Droplets, FlaskConical, Gauge, Hash, Leaf, ThumbsDown, ThumbsUp } from 'lucide-react'
import { InfoDialogButton } from './InfoDialogButton'
import type { WaterBalanceResult as WaterBalanceResultType } from '../lib/api/types'

type Props = {
  result: WaterBalanceResultType
}

const fmtMm = (value: number) =>
  value.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mm'

const fmtDate = (value: string) =>
  new Intl.DateTimeFormat('pt-BR').format(new Date(`${value}T00:00:00`))

const fmtDateTime = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value))

export function WaterBalanceResult({ result }: Props) {
  const { results, control } = result

  return (
    <div className="water-balance-result">
      {/* Grade de indicadores */}
      <div className="wb-section">
        <div className="wb-section-title">
          <CalendarDays size={13} />
          Balanço de {fmtDate(result.date)}
        </div>
        <div className="wb-indicator-grid">
          <WbIndicator icon={Leaf} label="ETc" value={fmtMm(results.etcMm)} />
          <WbIndicator icon={FlaskConical} label="CAD" value={fmtMm(results.cadMm)} />
          <WbIndicator icon={Gauge} label="AFD inicial" value={fmtMm(results.afdInitialMm)} />
          <WbIndicator icon={Droplets} label="AFD final" value={fmtMm(results.afdFinalMm)} />
        </div>
      </div>

      {/* Seção de recomendação */}
      <div className="wb-section">
        <div className={`wb-recommendation ${results.irrigationRecommended ? 'wb-recommendation-yes' : 'wb-recommendation-no'}`}>
          <div className="wb-rec-header">
            {results.irrigationRecommended ? <ThumbsUp size={15} /> : <ThumbsDown size={15} />}
            <span>{results.irrigationRecommended ? 'Irrigação recomendada' : 'Sem recomendação de irrigação'}</span>
          </div>
          {!results.irrigationRecommended && results.noRecommendationReason && (
            <p className="wb-no-reason">{results.noRecommendationReason}</p>
          )}
          <div className="wb-rec-fields">
            <WbIndicator icon={Droplets} label="Déficit Hídrico" value={fmtMm(results.waterDeficitMm)} />
            {results.irrigationRecommended && (
              <WbIndicator
                icon={Clock}
                label="Tempo de aspersor"
                value={`${results.operatingTime.wholeHours}h ${results.operatingTime.minutes}min`}
              />
            )}
          </div>
          <InfoDialogButton
            label="Acionar irrigação automaticamente"
            title="Acionar irrigação automaticamente"
            message="Contate o administrador do sistema para habilitar o acionamento automático da irrigação"
            style={{ marginTop: 14 }}
          />
        </div>
      </div>

      {/* Seção de metadados — revisão e indicação de corrente */}
      <div className="wb-section wb-meta">
        <div className="wb-meta-row">
          <Hash size={13} />
          <span>Revisão</span>
          <strong>{control.revision}</strong>
          {control.current && (
            <span className="wb-current-badge" title="Revisão atual">
              <BadgeCheck size={13} />
              Atual
            </span>
          )}
        </div>
        <div className="wb-meta-row">
          <CalendarDays size={13} />
          <span>Calculado em</span>
          <strong>{fmtDateTime(control.calculatedAt)}</strong>
        </div>
      </div>
    </div>
  )
}

function WbIndicator({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Leaf
  label: string
  value: string
}) {
  return (
    <div className="wb-indicator">
      <Icon size={13} />
      <span>{label}</span>
      <b>{value}</b>
    </div>
  )
}
