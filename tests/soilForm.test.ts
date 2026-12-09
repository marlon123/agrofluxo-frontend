import assert from 'node:assert/strict'
import test from 'node:test'
import { SOIL_DIALOG_DESCRIPTION, SOIL_PAGE_EYEBROW, SOIL_TYPE_OPTIONS, emptySoilForm, formatBulkDensity, formatPercent, fromSoil, normalizeSoilType, soilFieldProps, soilFormFields, soilTableColumns, toSoilInput, validateSoilForm } from '../src/lib/soilForm.ts'
import type { SoilProfile } from '../src/lib/api/types.ts'

const soil: SoilProfile = {
  id: 's1', soilType: 'Argiloso', fieldCapacity: 0.35, permanentWiltingPoint: 0.2, fieldCapacityGravimetricPct: 30, permanentWiltingPointGravimetricPct: 15,
  bulkDensity: 1.3, effectiveRootDepth: 600, availableWater: 90, soilWaterUnit: 'VOLUMETRIC_WATER_CONTENT', bulkDensityUnit: 'GRAMS_PER_CUBIC_CENTIMETER', rootDepthUnit: 'MILLIMETERS', availableWaterUnit: 'MILLIMETERS',
}
const valid = { soilType: 'Argiloso', fieldCapacityGravimetricPct: '30', permanentWiltingPointGravimetricPct: '15', bulkDensity: '1.3' }

test('o select de tipo de solo tem exatamente as cinco opções', () => {
  assert.deepEqual([...SOIL_TYPE_OPTIONS], ['Arenoso', 'Argiloso', 'Siltoso', 'Humoso', 'Calcário'])
})

test('valor fora da lista é rejeitado e legado vira vazio', () => {
  assert.equal(validateSoilForm({ ...valid, soilType: 'Franco' }).soilType, 'Selecione o tipo de solo.')
  assert.equal(validateSoilForm({ ...valid, soilType: '' }).soilType, 'Selecione o tipo de solo.')
  assert.equal(validateSoilForm({ ...valid, soilType: 'argiloso' }).soilType, 'Selecione o tipo de solo.')
  assert.equal(normalizeSoilType('Franco'), '')
  assert.equal(normalizeSoilType('Calcário'), 'Calcário')
  assert.equal(fromSoil({ ...soil, soilType: 'argila' }).soilType, '')
  assert.deepEqual(validateSoilForm(valid), {})
})

test('rótulos e campos visíveis são os quatro obrigatórios finais', () => {
  assert.deepEqual(soilFormFields.map((field) => [field.label, field.required]), [
    ['Tipo de solo', true], ['Densidade aparente', true], ['Capacidade de campo (%)', true], ['Ponto de murcha permanente (%)', true],
  ])
  assert.deepEqual(soilFieldProps('bulkDensity'), { label: 'Densidade aparente', required: true })
  const labels = soilFormFields.map((field) => field.label).join('|')
  for (const removed of ['gravimétric', 'volumétric', 'Profundidade efetiva', 'Água disponível', 'Unidade']) assert.ok(!labels.includes(removed), removed)
})

test('textos do cabeçalho e do diálogo', () => {
  assert.equal(SOIL_PAGE_EYEBROW, 'Cadastro')
  assert.ok(!SOIL_DIALOG_DESCRIPTION.includes('pares'))
})

test('a tabela de perfis exibe as colunas finais', () => {
  assert.deepEqual([...soilTableColumns], ['Tipo de solo', 'Capacidade de campo (%)', 'PMP (%)', 'Densidade aparente', 'Ações'])
})

test('formatação da tabela usa g/cm³ fixo e travessão para nulos', () => {
  assert.equal(formatBulkDensity(1.3), '1.3 g/cm³')
  assert.equal(formatBulkDensity(null), '—')
  assert.equal(formatPercent(null), '—')
  assert.equal(formatPercent(30), '30')
})

test('campos gravimétricos legados vazios são exigidos', () => {
  const errors = validateSoilForm(fromSoil({ ...soil, fieldCapacityGravimetricPct: null, permanentWiltingPointGravimetricPct: null }))
  assert.ok(errors.fieldCapacityGravimetricPct)
  assert.ok(errors.permanentWiltingPointGravimetricPct)
})

test('faixa e relação entre capacidade de campo e ponto de murcha são mantidas', () => {
  assert.equal(validateSoilForm({ ...valid, permanentWiltingPointGravimetricPct: '30' }).permanentWiltingPointGravimetricPct, 'O ponto de murcha deve ser menor que a capacidade de campo.')
  assert.ok(validateSoilForm({ ...valid, fieldCapacityGravimetricPct: '101' }).fieldCapacityGravimetricPct)
  assert.equal(validateSoilForm({ ...valid, bulkDensity: '3.1' }).bulkDensity, 'Informe uma densidade maior que zero e até 3.')
  assert.equal(validateSoilForm({ ...valid, bulkDensity: '' }).bulkDensity, 'Informe uma densidade maior que zero e até 3.')
})

test('a edição preserva os campos ocultados', () => {
  const input = toSoilInput({ ...fromSoil(soil), bulkDensity: '1.4' }, soil)
  assert.equal(input.fieldCapacity, 0.35)
  assert.equal(input.permanentWiltingPoint, 0.2)
  assert.equal(input.effectiveRootDepth, 600)
  assert.equal(input.availableWater, 90)
  assert.equal(input.soilWaterUnit, 'VOLUMETRIC_WATER_CONTENT')
  assert.equal(input.bulkDensityUnit, 'GRAMS_PER_CUBIC_CENTIMETER')
  assert.equal(input.rootDepthUnit, 'MILLIMETERS')
  assert.equal(input.availableWaterUnit, 'MILLIMETERS')
  assert.equal(input.bulkDensity, 1.4)
})

test('a criação envia campos ocultados como null', () => {
  assert.deepEqual(toSoilInput(valid), {
    soilType: 'Argiloso', fieldCapacity: null, permanentWiltingPoint: null, fieldCapacityGravimetricPct: 30, permanentWiltingPointGravimetricPct: 15, bulkDensity: 1.3,
    effectiveRootDepth: null, availableWater: null, soilWaterUnit: null, bulkDensityUnit: null, rootDepthUnit: null, availableWaterUnit: null,
  })
  assert.deepEqual(emptySoilForm, { soilType: '', fieldCapacityGravimetricPct: '', permanentWiltingPointGravimetricPct: '', bulkDensity: '' })
})
