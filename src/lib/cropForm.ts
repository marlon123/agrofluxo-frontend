import type { Crop, CropInput } from './api/types'

export type StageForm = { name: string; kc: string; stageOrder: string }

// Estado visual do formulário de Cultura. `scientificName` não faz parte dele: o campo é exibido desabilitado.
export type CropFormState = { name: string; variety: string; cultivationCycleDays: string; kc: string; rootDepthMm: string; stages: StageForm[] }

export type CropFieldKey = 'name' | 'kc' | 'rootDepthMm' | 'scientificName' | 'variety' | 'cultivationCycleDays'
export type CropFieldDefinition = { key: CropFieldKey; label: string; required: boolean }

// Ordem de exibição: obrigatórios primeiro, opcionais abaixo. Os estágios (opcionais) aparecem após estes campos.
export const cropFormFields: readonly CropFieldDefinition[] = [
  { key: 'name', label: 'Nome popular', required: true },
  { key: 'scientificName', label: 'Nome científico', required: false },
  { key: 'kc', label: 'Kc', required: true },
  { key: 'rootDepthMm', label: 'Profundidade radicular (mm)', required: true },
  { key: 'variety', label: 'Variedade', required: false },
  { key: 'cultivationCycleDays', label: 'Ciclo de cultivo (dias)', required: false },
]

export const cropFieldProps = (key: CropFieldKey) => {
  const field = cropFormFields.find((item) => item.key === key)
  if (!field) throw new Error(`Campo de cultura desconhecido: ${key}`)
  return { label: field.label, required: field.required, optional: !field.required }
}

export const cropTableColumns = ['Cultura', 'Nome científico', 'Kc', 'Profundidade radicular', 'Estágios', 'Ações'] as const

// Único ponto de leitura do nome científico. O backend ainda não retorna o campo; ao suportá-lo, só esta função muda.
export const getCropScientificName = (_crop: Crop): string | null => null

export const formatScientificName = (value: string | null | undefined) => value?.trim() ? value : '—'

export const emptyCropForm: CropFormState = { name: '', variety: '', cultivationCycleDays: '', kc: '', rootDepthMm: '', stages: [] }

export const fromCrop = (crop: Crop): CropFormState => ({
  name: crop.name,
  variety: crop.variety || '',
  cultivationCycleDays: crop.cultivationCycleDays == null ? '' : String(crop.cultivationCycleDays),
  kc: crop.kc == null ? '' : String(crop.kc),
  rootDepthMm: crop.rootDepthMm == null ? '' : String(crop.rootDepthMm),
  stages: (crop.stages || []).map((stage) => ({ name: stage.name, kc: String(stage.kc), stageOrder: String(stage.stageOrder) })),
})

// Mantém as validações originais; apenas foram extraídas da página para serem testáveis.
export const validateCropForm = (form: CropFormState): Record<string, string> => {
  const next: Record<string, string> = {}
  if (!form.name.trim()) next.name = 'Informe o nome da cultura.'
  if (!form.kc || Number(form.kc) <= 0 || Number(form.kc) > 2) next.kc = 'Informe um Kc maior que zero e até 2.'
  if (!form.rootDepthMm || Number(form.rootDepthMm) <= 0 || Number(form.rootDepthMm) > 5000) next.rootDepthMm = 'Informe uma profundidade maior que zero e até 5000 mm.'
  form.stages.forEach((stage, index) => {
    if (!stage.name.trim()) next[`stage-${index}-name`] = 'Informe o nome.'
    if (!stage.kc || Number(stage.kc) <= 0 || Number(stage.kc) > 2) next[`stage-${index}-kc`] = 'Kc inválido.'
    if (!stage.stageOrder || Number(stage.stageOrder) < 1) next[`stage-${index}-order`] = 'Ordem inválida.'
  })
  if (form.stages.length > 20) next.stages = 'A API aceita no máximo 20 estágios.'
  return next
}

// Não envia `scientificName`. Na edição, `variety` não editada segue exatamente como veio da API.
export const toCropInput = (form: CropFormState, original?: Crop | null): CropInput => ({
  name: form.name.trim(),
  variety: original && form.variety === (original.variety ?? '') ? original.variety : form.variety.trim() || null,
  cultivationCycleDays: form.cultivationCycleDays.trim() ? Number(form.cultivationCycleDays) : null,
  kc: Number(form.kc),
  rootDepthMm: Number(form.rootDepthMm),
  stages: form.stages.map((stage) => ({ name: stage.name.trim(), kc: Number(stage.kc), stageOrder: Number(stage.stageOrder) })),
})
