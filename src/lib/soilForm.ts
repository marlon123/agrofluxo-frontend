import type { SoilProfile, SoilProfileInput } from './api/types'

export const SOIL_TYPE_OPTIONS = ['Arenoso', 'Argiloso', 'Siltoso', 'Humoso', 'Calcário'] as const

// Estado visual do formulário de Perfil de solo. Campos ocultados não fazem parte dele.
export type SoilFormState = {
  soilType: string
  fieldCapacityGravimetricPct: string
  permanentWiltingPointGravimetricPct: string
  bulkDensity: string
}

export type SoilFieldDefinition = { key: keyof SoilFormState; label: string; required: boolean }

export const soilFormFields: readonly SoilFieldDefinition[] = [
  { key: 'soilType', label: 'Tipo de solo', required: true },
  { key: 'bulkDensity', label: 'Densidade aparente', required: true },
  { key: 'fieldCapacityGravimetricPct', label: 'Capacidade de campo (%)', required: true },
  { key: 'permanentWiltingPointGravimetricPct', label: 'Ponto de murcha permanente (%)', required: true },
]

export const soilFieldProps = (key: keyof SoilFormState) => {
  const field = soilFormFields.find((item) => item.key === key)
  if (!field) throw new Error(`Campo de solo desconhecido: ${key}`)
  return { label: field.label, required: field.required }
}

export const soilTableColumns = ['Tipo de solo', 'Capacidade de campo (%)', 'PMP (%)', 'Densidade aparente', 'Ações'] as const

export const SOIL_DIALOG_DESCRIPTION = 'Informe o tipo de solo e as características de retenção de água.'
export const SOIL_PAGE_EYEBROW = 'Cadastro'
export const BULK_DENSITY_UNIT_LABEL = 'g/cm³'

export const emptySoilForm: SoilFormState = { soilType: '', fieldCapacityGravimetricPct: '', permanentWiltingPointGravimetricPct: '', bulkDensity: '' }

// Valor fora das cinco opções (ex.: texto livre legado) vira vazio, exigindo nova seleção.
export const normalizeSoilType = (value: string | null | undefined): string => (SOIL_TYPE_OPTIONS as readonly string[]).includes(value ?? '') ? (value as string) : ''

const toText = (value: number | null | undefined) => value == null ? '' : String(value)

export const fromSoil = (soil: SoilProfile): SoilFormState => ({
  soilType: normalizeSoilType(soil.soilType),
  fieldCapacityGravimetricPct: toText(soil.fieldCapacityGravimetricPct),
  permanentWiltingPointGravimetricPct: toText(soil.permanentWiltingPointGravimetricPct),
  bulkDensity: toText(soil.bulkDensity),
})

const inGravimetricRange = (value: string) => Number(value) >= 0 && Number(value) <= 100

export const validateSoilForm = (form: SoilFormState): Record<string, string> => {
  const next: Record<string, string> = {}
  if (!(SOIL_TYPE_OPTIONS as readonly string[]).includes(form.soilType)) next.soilType = 'Selecione o tipo de solo.'
  if (!form.fieldCapacityGravimetricPct.trim()) next.fieldCapacityGravimetricPct = 'Informe a capacidade de campo.'
  else if (!inGravimetricRange(form.fieldCapacityGravimetricPct)) next.fieldCapacityGravimetricPct = 'Informe um valor entre 0 e 100.'
  if (!form.permanentWiltingPointGravimetricPct.trim()) next.permanentWiltingPointGravimetricPct = 'Informe o ponto de murcha permanente.'
  else if (!inGravimetricRange(form.permanentWiltingPointGravimetricPct)) next.permanentWiltingPointGravimetricPct = 'Informe um valor entre 0 e 100.'
  if (!next.fieldCapacityGravimetricPct && !next.permanentWiltingPointGravimetricPct && Number(form.permanentWiltingPointGravimetricPct) >= Number(form.fieldCapacityGravimetricPct)) {
    next.permanentWiltingPointGravimetricPct = 'O ponto de murcha deve ser menor que a capacidade de campo.'
  }
  if (!form.bulkDensity || Number(form.bulkDensity) <= 0 || Number(form.bulkDensity) > 3) next.bulkDensity = 'Informe uma densidade maior que zero e até 3.'
  return next
}

// Edição: campos ocultados vêm do perfil carregado (o PUT substitui o recurso inteiro). Criação: nulos.
export const toSoilInput = (form: SoilFormState, original?: SoilProfile | null): SoilProfileInput => ({
  soilType: form.soilType.trim(),
  fieldCapacity: original?.fieldCapacity ?? null,
  permanentWiltingPoint: original?.permanentWiltingPoint ?? null,
  fieldCapacityGravimetricPct: Number(form.fieldCapacityGravimetricPct),
  permanentWiltingPointGravimetricPct: Number(form.permanentWiltingPointGravimetricPct),
  bulkDensity: Number(form.bulkDensity),
  effectiveRootDepth: original?.effectiveRootDepth ?? null,
  availableWater: original?.availableWater ?? null,
  soilWaterUnit: original?.soilWaterUnit ?? null,
  bulkDensityUnit: original?.bulkDensityUnit ?? null,
  rootDepthUnit: original?.rootDepthUnit ?? null,
  availableWaterUnit: original?.availableWaterUnit ?? null,
})

export const formatPercent = (value: number | null | undefined) => value == null ? '—' : String(value)
export const formatBulkDensity = (value: number | null | undefined) => value == null ? '—' : `${value} ${BULK_DENSITY_UNIT_LABEL}`
