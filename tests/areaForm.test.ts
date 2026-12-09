import assert from 'node:assert/strict'
import test from 'node:test'
import { areaFieldProps, areaFormFields, areaTableColumns, emptyAreaForm, formatGeneralCharacteristics, fromArea, toAreaInput } from '../src/lib/areaForm.ts'
import type { Area } from '../src/lib/api/types.ts'

const area: Area = { id: 'a1', name: 'Talhão 1', areaHectares: 12.5, latitude: -10.5, longitude: -48.2, generalCharacteristics: 'Solo plano', irrigationSystemType: 'CENTER_PIVOT', systemFlowRate: 150, irrigationEfficiency: 0.85 }

test('o formulário de área não contém os campos removidos', () => {
  const keys = areaFormFields.map((field) => field.key as string)
  assert.ok(!keys.includes('irrigationSystemType'))
  assert.ok(!keys.includes('systemFlowRate'))
  const labels = areaFormFields.map((field) => field.label)
  assert.ok(!labels.includes('Sistema de irrigação'))
  assert.ok(!labels.includes('Vazão do sistema'))
})

test('somente Nome é obrigatório e os demais campos são opcionais, na ordem definida', () => {
  assert.deepEqual(areaFormFields.map((field) => [field.label, field.required]), [
    ['Nome', true], ['Tamanho (ha)', false], ['Eficiência de irrigação', false], ['Latitude', false], ['Longitude', false], ['Características gerais', false],
  ])
})

test('areaFieldProps marca opcionais com optional e obrigatórios com required', () => {
  assert.deepEqual(areaFieldProps('name'), { label: 'Nome', required: true, optional: false })
  assert.deepEqual(areaFieldProps('latitude'), { label: 'Latitude', required: false, optional: true })
})

test('a tabela de áreas exibe as colunas finais', () => {
  assert.deepEqual([...areaTableColumns], ['Área', 'Tamanho', 'Características gerais', 'Ações'])
})

test('características gerais usa travessão quando nulo ou vazio', () => {
  assert.equal(formatGeneralCharacteristics(null), '—')
  assert.equal(formatGeneralCharacteristics(''), '—')
  assert.equal(formatGeneralCharacteristics('   '), '—')
  assert.equal(formatGeneralCharacteristics('Solo plano'), 'Solo plano')
})

test('a edição preserva sistema e vazão de irrigação ocultados', () => {
  const input = toAreaInput({ ...fromArea(area), name: ' Talhão 2 ' }, area)
  assert.equal(input.name, 'Talhão 2')
  assert.equal(input.irrigationSystemType, 'CENTER_PIVOT')
  assert.equal(input.systemFlowRate, 150)
  assert.equal(input.irrigationEfficiency, 0.85)
  assert.equal(input.areaHectares, 12.5)
})

test('a criação envia os campos ocultados como nulos e converte vazios em null', () => {
  const input = toAreaInput({ ...emptyAreaForm, name: 'Nova' })
  assert.deepEqual(input, { name: 'Nova', areaHectares: null, latitude: null, longitude: null, generalCharacteristics: null, irrigationSystemType: null, systemFlowRate: null, irrigationEfficiency: null })
})

test('a edição preserva campos ocultados nulos e permite limpar campos visíveis', () => {
  const legacy: Area = { ...area, irrigationSystemType: null, systemFlowRate: null }
  const input = toAreaInput({ ...fromArea(legacy), generalCharacteristics: '' }, legacy)
  assert.equal(input.irrigationSystemType, null)
  assert.equal(input.systemFlowRate, null)
  assert.equal(input.generalCharacteristics, null)
})
