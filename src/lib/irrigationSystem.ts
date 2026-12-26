import type { PivotTiming, PlanIrrigationSystem, WaterBalanceInputsSnapshot, WaterBalanceResults } from './api/types'

export const IRRIGATION_SYSTEM_OPTIONS: Array<{ value: PlanIrrigationSystem; label: string }> = [
  { value: 'SPRINKLER', label: 'Aspersor' },
  { value: 'CENTER_PIVOT', label: 'Pivô central' },
]

export const NOT_INFORMED_LABEL = 'Não informado'

export const REIRRIGATION_WARNING =
  'O pivô não consegue aplicar a lâmina necessária em uma única volta. Foi aplicada a lâmina máxima de 22,0 mm por volta. É necessário irrigar novamente.'

export function isPlanIrrigationSystem(value: unknown): value is PlanIrrigationSystem {
  return value === 'SPRINKLER' || value === 'CENTER_PIVOT'
}

export function getIrrigationSystemLabel(value: string | null | undefined): string {
  const option = IRRIGATION_SYSTEM_OPTIONS.find((item) => item.value === value)
  return option ? option.label : NOT_INFORMED_LABEL
}

const formatFixed = (value: number, digits: number) =>
  value.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits })

export type PivotTimingView = {
  speed: string
  depth: string
  lapTime: string
  reirrigationRequired: boolean
  warning: string | null
}

// Os valores vêm da API e são apenas formatados; nada é recalculado no frontend.
export function describePivotTiming(pivot: PivotTiming | null | undefined): PivotTimingView | null {
  if (!pivot) return null
  const reirrigationRequired = pivot.status === 'REIRRIGATION_REQUIRED'
  return {
    speed: `${formatFixed(pivot.speedPercent, 0)} %`,
    depth: `${formatFixed(pivot.depthMm, 1)} mm por volta`,
    lapTime: `${formatFixed(pivot.lapTimeHours, 2)} h`,
    reirrigationRequired,
    warning: reirrigationRequired ? REIRRIGATION_WARNING : null,
  }
}

export type OperatingTimeView = {
  label: string
  value: string
  pivot: PivotTimingView | null
}

type OperatingTimeResults = Pick<WaterBalanceResults, 'operatingTime'> & { pivotTiming?: PivotTiming | null }

// Decide só pelos dados do próprio balanço: balanços anteriores à metodologia 4.0 não têm pivotTiming.
export function describeOperatingTime(
  results: OperatingTimeResults,
  _inputs?: Partial<Pick<WaterBalanceInputsSnapshot, 'irrigationSystem'>> | null,
): OperatingTimeView {
  const pivot = describePivotTiming(results.pivotTiming)
  return {
    label: pivot ? 'Tempo de uma volta do pivô' : 'Tempo de aspersor',
    value: `${results.operatingTime.wholeHours}h ${results.operatingTime.minutes}min`,
    pivot,
  }
}

export function describeIrrigationSystemHint(system: string | null | undefined) {
  return {
    field: 'No pivô central, o tempo de irrigação vem da tabela do pivô. No aspersor, é o déficit hídrico dividido pela taxa do aspersor.',
    sprinklerRate: system === 'CENTER_PIVOT'
      ? 'Bloqueada: não é usada no tempo de irrigação do pivô.'
      : null,
  }
}
