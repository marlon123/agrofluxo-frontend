import assert from 'node:assert/strict'
import test from 'node:test'
import {
  describeIrrigationSystemHint,
  describeOperatingTime,
  describePivotTiming,
  getIrrigationSystemLabel,
  IRRIGATION_SYSTEM_OPTIONS,
  isPlanIrrigationSystem,
  REIRRIGATION_WARNING,
} from '../src/lib/irrigationSystem.ts'
import type { PivotTiming } from '../src/lib/api/types.ts'

const makePivot = (overrides: Partial<PivotTiming> = {}): PivotTiming => ({
  status: 'CONFIGURATION_FOUND',
  speedPercent: 50,
  depthMm: 4.4,
  lapTimeHours: 14.88,
  ...overrides,
})
const operatingTime = { hours: 14.88, wholeHours: 14, minutes: 53 }

test('IRRIGATION_SYSTEM_OPTIONS lista aspersor e pivô central', () => {
  assert.deepEqual(IRRIGATION_SYSTEM_OPTIONS, [
    { value: 'SPRINKLER', label: 'Aspersor' },
    { value: 'CENTER_PIVOT', label: 'Pivô central' },
  ])
})

test('isPlanIrrigationSystem aceita somente SPRINKLER e CENTER_PIVOT', () => {
  assert.equal(isPlanIrrigationSystem('SPRINKLER'), true)
  assert.equal(isPlanIrrigationSystem('CENTER_PIVOT'), true)
  assert.equal(isPlanIrrigationSystem('DRIP'), false)
  assert.equal(isPlanIrrigationSystem('sprinkler'), false)
  assert.equal(isPlanIrrigationSystem(''), false)
  assert.equal(isPlanIrrigationSystem(null), false)
  assert.equal(isPlanIrrigationSystem(undefined), false)
})

test('getIrrigationSystemLabel devolve o rótulo de cada sistema', () => {
  assert.equal(getIrrigationSystemLabel('SPRINKLER'), 'Aspersor')
  assert.equal(getIrrigationSystemLabel('CENTER_PIVOT'), 'Pivô central')
})

test('getIrrigationSystemLabel devolve "Não informado" para nulo, ausente e desconhecido', () => {
  assert.equal(getIrrigationSystemLabel(null), 'Não informado')
  assert.equal(getIrrigationSystemLabel(undefined), 'Não informado')
  assert.equal(getIrrigationSystemLabel('DRIP'), 'Não informado')
})

test('describePivotTiming devolve nulo quando o pivô está ausente', () => {
  assert.equal(describePivotTiming(null), null)
  assert.equal(describePivotTiming(undefined), null)
})

test('describePivotTiming formata CONFIGURATION_FOUND sem aviso', () => {
  assert.deepEqual(describePivotTiming(makePivot()), {
    speed: '50 %',
    depth: '4,4 mm por volta',
    lapTime: '14,88 h',
    reirrigationRequired: false,
    warning: null,
  })
})

test('describePivotTiming formata REIRRIGATION_REQUIRED com zeros à direita e aviso', () => {
  const view = describePivotTiming(makePivot({ status: 'REIRRIGATION_REQUIRED', speedPercent: 10, depthMm: 22, lapTimeHours: 74.4 }))
  assert.equal(view?.depth, '22,0 mm por volta')
  assert.equal(view?.lapTime, '74,40 h')
  assert.equal(view?.speed, '10 %')
  assert.equal(view?.reirrigationRequired, true)
  assert.equal(view?.warning, REIRRIGATION_WARNING)
})

test('describePivotTiming não exibe aviso em CONFIGURATION_FOUND com 74,40 h', () => {
  const view = describePivotTiming(makePivot({ speedPercent: 10, depthMm: 22, lapTimeHours: 74.4 }))
  assert.equal(view?.lapTime, '74,40 h')
  assert.equal(view?.reirrigationRequired, false)
  assert.equal(view?.warning, null)
})

test('describePivotTiming exibe os dados sem aviso quando o status é desconhecido', () => {
  const view = describePivotTiming(makePivot({ status: 'OUTRO' as PivotTiming['status'] }))
  assert.equal(view?.speed, '50 %')
  assert.equal(view?.reirrigationRequired, false)
  assert.equal(view?.warning, null)
})

test('describeOperatingTime usa o rótulo do pivô quando há pivotTiming', () => {
  const view = describeOperatingTime({ operatingTime, pivotTiming: makePivot() }, { irrigationSystem: 'CENTER_PIVOT' })
  assert.equal(view.label, 'Tempo de uma volta do pivô')
  assert.equal(view.value, '14h 53min')
  assert.equal(view.pivot?.speed, '50 %')
})

test('describeOperatingTime mantém o rótulo do aspersor quando pivotTiming é nulo', () => {
  const view = describeOperatingTime({ operatingTime: { hours: 2.5, wholeHours: 2, minutes: 30 }, pivotTiming: null }, { irrigationSystem: 'SPRINKLER' })
  assert.equal(view.label, 'Tempo de aspersor')
  assert.equal(view.value, '2h 30min')
  assert.equal(view.pivot, null)
})

test('describeOperatingTime trata balanço legado sem os campos novos', () => {
  const view = describeOperatingTime({ operatingTime: { hours: 1, wholeHours: 1, minutes: 0 } })
  assert.equal(view.label, 'Tempo de aspersor')
  assert.equal(view.pivot, null)
})

test('describeOperatingTime mostra 74h 24min no caso REIRRIGATION_REQUIRED', () => {
  const view = describeOperatingTime({
    operatingTime: { hours: 74.4, wholeHours: 74, minutes: 24 },
    pivotTiming: makePivot({ status: 'REIRRIGATION_REQUIRED', speedPercent: 10, depthMm: 22, lapTimeHours: 74.4 }),
  })
  assert.equal(view.value, '74h 24min')
  assert.equal(view.pivot?.reirrigationRequired, true)
})

test('describeIrrigationSystemHint explica o campo e a taxa só para o pivô central', () => {
  assert.ok(describeIrrigationSystemHint('SPRINKLER').field.includes('taxa do aspersor'))
  assert.equal(describeIrrigationSystemHint('SPRINKLER').sprinklerRate, null)
  assert.equal(describeIrrigationSystemHint('').sprinklerRate, null)
  assert.ok(describeIrrigationSystemHint('CENTER_PIVOT').sprinklerRate?.includes('não é usada'))
})
