import assert from 'node:assert/strict'
import test from 'node:test'
import { cropFieldProps, cropFormFields, cropTableColumns, emptyCropForm, formatScientificName, fromCrop, getCropScientificName, toCropInput, validateCropForm } from '../src/lib/cropForm.ts'
import type { Crop } from '../src/lib/api/types.ts'

const crop: Crop = { id: 'c1', name: 'Milho', variety: ' Híbrido ', cultivationCycleDays: 120, stages: [{ name: 'Inicial', kc: 0.4, stageOrder: 1 }], kc: 1.1, rootDepthMm: 600 }

test('rótulos e ordem dos campos (Nome científico ao lado do Nome popular)', () => {
  assert.deepEqual(cropFormFields.map((field) => [field.label, field.required]), [
    ['Nome popular', true], ['Nome científico', false], ['Kc', true], ['Profundidade radicular (mm)', true],
    ['Variedade', false], ['Ciclo de cultivo (dias)', false],
  ])
})

test('cropFieldProps marca obrigatórios e opcionais', () => {
  assert.deepEqual(cropFieldProps('name'), { label: 'Nome popular', required: true, optional: false })
  assert.deepEqual(cropFieldProps('scientificName'), { label: 'Nome científico', required: false, optional: true })
})

test('a tabela de culturas exibe as colunas finais', () => {
  assert.deepEqual([...cropTableColumns], ['Cultura', 'Nome científico', 'Kc', 'Profundidade radicular', 'Estágios', 'Ações'])
})

test('nome científico ainda não é retornado pela API e aparece como travessão', () => {
  assert.equal(getCropScientificName(crop), null)
  assert.equal(formatScientificName(getCropScientificName(crop)), '—')
  assert.equal(formatScientificName('Zea mays'), 'Zea mays')
})

test('o payload nunca contém scientificName', () => {
  const created = toCropInput({ ...emptyCropForm, name: 'Soja', kc: '1', rootDepthMm: '500' })
  const edited = toCropInput(fromCrop(crop), crop)
  assert.ok(!('scientificName' in created))
  assert.ok(!('scientificName' in edited))
})

test('variety não editada permanece idêntica à original na edição', () => {
  assert.equal(toCropInput(fromCrop(crop), crop).variety, ' Híbrido ')
  assert.equal(toCropInput({ ...fromCrop(crop), variety: 'Outra' }, crop).variety, 'Outra')
  assert.equal(toCropInput({ ...fromCrop(crop), variety: '' }, crop).variety, null)
  assert.equal(toCropInput({ ...fromCrop({ ...crop, variety: null }), name: 'Milho 2' }, { ...crop, variety: null }).variety, null)
})

test('na criação variety é normalizada', () => {
  assert.equal(toCropInput({ ...emptyCropForm, name: 'A', kc: '1', rootDepthMm: '1', variety: '  X ' }).variety, 'X')
  assert.equal(toCropInput({ ...emptyCropForm, name: 'A', kc: '1', rootDepthMm: '1', variety: '  ' }).variety, null)
})

test('as validações atuais de name, kc, rootDepthMm e estágios são preservadas', () => {
  assert.deepEqual(Object.keys(validateCropForm(emptyCropForm)).sort(), ['kc', 'name', 'rootDepthMm'])
  assert.deepEqual(validateCropForm(fromCrop(crop)), {})
  assert.equal(validateCropForm({ ...fromCrop(crop), kc: '2.1' }).kc, 'Informe um Kc maior que zero e até 2.')
  assert.equal(validateCropForm({ ...fromCrop(crop), rootDepthMm: '5001' }).rootDepthMm, 'Informe uma profundidade maior que zero e até 5000 mm.')
  const withBadStage = validateCropForm({ ...fromCrop(crop), stages: [{ name: '', kc: '0', stageOrder: '0' }] })
  assert.deepEqual(Object.keys(withBadStage).sort(), ['stage-0-kc', 'stage-0-name', 'stage-0-order'])
  const tooMany = Array.from({ length: 21 }, (_, i) => ({ name: `E${i}`, kc: '1', stageOrder: String(i + 1) }))
  assert.equal(validateCropForm({ ...fromCrop(crop), stages: tooMany }).stages, 'A API aceita no máximo 20 estágios.')
})
