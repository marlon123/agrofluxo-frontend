import type { Area, AreaInput } from './api/types'

// Estado visual do formulário de Área. Campos ocultados (sistema e vazão de irrigação) não fazem parte dele.
export type AreaFormState = {
  name: string
  areaHectares: string
  irrigationEfficiency: string
  latitude: string
  longitude: string
  generalCharacteristics: string
}

export type AreaFieldDefinition = { key: keyof AreaFormState; label: string; required: boolean }

// Ordem de exibição dos campos do diálogo de Área.
export const areaFormFields: readonly AreaFieldDefinition[] = [
  { key: 'name', label: 'Nome', required: true },
  { key: 'areaHectares', label: 'Tamanho (ha)', required: false },
  { key: 'irrigationEfficiency', label: 'Eficiência de irrigação', required: false },
  { key: 'latitude', label: 'Latitude', required: false },
  { key: 'longitude', label: 'Longitude', required: false },
  { key: 'generalCharacteristics', label: 'Características gerais', required: false },
]

// Rótulo e indicação de obrigatório/opcional de um campo, para uso direto no FormField.
export const areaFieldProps = (key: keyof AreaFormState) => {
  const field = areaFormFields.find((item) => item.key === key)
  if (!field) throw new Error(`Campo de área desconhecido: ${key}`)
  return { label: field.label, required: field.required, optional: !field.required }
}

export const areaTableColumns = ['Área', 'Tamanho', 'Características gerais', 'Ações'] as const

export const emptyAreaForm: AreaFormState = { name: '', areaHectares: '', irrigationEfficiency: '', latitude: '', longitude: '', generalCharacteristics: '' }

const toText = (value: number | string | null | undefined) => (value ?? '').toString()

export const fromArea = (area: Area): AreaFormState => ({
  name: toText(area.name),
  areaHectares: toText(area.areaHectares),
  irrigationEfficiency: toText(area.irrigationEfficiency),
  latitude: toText(area.latitude),
  longitude: toText(area.longitude),
  generalCharacteristics: toText(area.generalCharacteristics),
})

export const toNumberOrNull = (value: string) => value.trim() === '' ? null : Number(value)

// O PUT substitui o recurso inteiro: na edição, os campos ocultados são mantidos a partir da área carregada.
export const toAreaInput = (form: AreaFormState, original?: Area | null): AreaInput => ({
  name: form.name.trim(),
  areaHectares: toNumberOrNull(form.areaHectares),
  latitude: toNumberOrNull(form.latitude),
  longitude: toNumberOrNull(form.longitude),
  generalCharacteristics: form.generalCharacteristics.trim() || null,
  irrigationSystemType: original?.irrigationSystemType ?? null,
  systemFlowRate: original?.systemFlowRate ?? null,
  irrigationEfficiency: toNumberOrNull(form.irrigationEfficiency),
})

export const formatGeneralCharacteristics = (value: string | null | undefined) => value?.trim() ? value : '—'
