import assert from 'node:assert/strict'
import test from 'node:test'
import { describePlanDateStatus, getActiveManagementPlan, getActivePlanConflict, getInactiveManagementPlans, getPlanDateStatus, toManagementPlanInput, validateManagementPlanForm } from '../src/lib/managementPlans.ts'
import { getManejoStepCompletion } from '../src/lib/manejoFlow.ts'
import { getDailyFormValues, mergeDailyLaunchRecords, validateDailyLaunchForm } from '../src/lib/dailyLaunch.ts'
import type { ManagementPlan } from '../src/lib/api/types.ts'

const basePlan = (id: string, endDate: string, active = false): ManagementPlan => ({ id, areaId: 'area', cropId: `crop-${id}`, soilProfileId: `soil-${id}`, startDate: '2026-01-01', endDate, fFactor: 0.5, sprinklerRateMmPerHour: 5, minIrrigationIntervalDays: 4, irrigationSystem: 'SPRINKLER', active })

test('identifica o plano ativo exclusivamente pela flag active', () => {
  const inactive = basePlan('inactive', '2026-03-31')
  const active = basePlan('active', '2026-12-31', true)
  assert.equal(getActiveManagementPlan([inactive, active])?.id, 'active')
  assert.deepEqual(getInactiveManagementPlans([inactive, active]).map((plan) => plan.id), ['inactive'])
  assert.equal(getActiveManagementPlan([]), null)
  assert.deepEqual(getInactiveManagementPlans([]), [])
})
test('plano ativo com data final no passado continua ativo e inativo que cobre hoje continua inativo', () => {
  const pastActive = basePlan('past', '2020-01-31', true)
  const coveringInactive = basePlan('covering', '2999-12-31', false)
  assert.equal(getActiveManagementPlan([coveringInactive, pastActive])?.id, 'past')
  assert.deepEqual(getInactiveManagementPlans([coveringInactive, pastActive]).map((plan) => plan.id), ['covering'])
})
test('getActivePlanConflict devolve o outro plano ativo da área', () => {
  const active = basePlan('active', '2026-12-31', true)
  const inactive = basePlan('inactive', '2026-03-31')
  assert.equal(getActivePlanConflict([active, inactive], null, true)?.id, 'active')
  assert.equal(getActivePlanConflict([active, inactive], 'inactive', true)?.id, 'active')
})
test('getActivePlanConflict ignora o próprio plano, a ausência de ativo e active falso', () => {
  const active = basePlan('active', '2026-12-31', true)
  const inactive = basePlan('inactive', '2026-03-31')
  assert.equal(getActivePlanConflict([active, inactive], 'active', true), null)
  assert.equal(getActivePlanConflict([inactive], null, true), null)
  assert.equal(getActivePlanConflict([active], null, false), null)
})
test('getPlanDateStatus classifica a data com limites inclusivos', () => {
  const plan = { startDate: '2026-12-03', endDate: '2026-12-31' }
  assert.equal(getPlanDateStatus(plan, '2026-12-02'), 'before-start')
  assert.equal(getPlanDateStatus(plan, '2026-12-03'), 'within')
  assert.equal(getPlanDateStatus(plan, '2026-12-31'), 'within')
  assert.equal(getPlanDateStatus(plan, '2027-01-01'), 'after-end')
  assert.equal(getPlanDateStatus(null, '2026-12-03'), 'no-active-plan')
})
test('describePlanDateStatus devolve aviso com o período e nulo dentro do plano', () => {
  const plan = { startDate: '2026-12-03', endDate: '2026-12-31' }
  assert.equal(describePlanDateStatus('within', plan), null)
  assert.ok(describePlanDateStatus('before-start', plan)?.includes('03/12/2026 a 31/12/2026'))
  assert.ok(describePlanDateStatus('after-end', plan)?.includes('03/12/2026 a 31/12/2026'))
  assert.ok(describePlanDateStatus('no-active-plan', null)?.includes('não tem plano ativo'))
})
test('validateManagementPlanForm exige data final igual ou posterior à inicial', () => {
  const valid = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-01-01', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }
  assert.deepEqual(validateManagementPlanForm(valid), {})
  assert.ok(validateManagementPlanForm({ ...valid, endDate: '' }).endDate)
  assert.ok(validateManagementPlanForm({ ...valid, endDate: '2025-12-31' }).endDate)
})
test('toManagementPlanInput envia endDate e active na criação e na edição', () => {
  const form = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-06-30', active: false, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }
  for (const mode of ['create', 'edit'] as const) {
    const input = toManagementPlanInput(form, mode)
    assert.equal(input.endDate, '2026-06-30')
    assert.equal(input.active, false)
  }
})
test('valida faixa e precisão de F e taxa', () => {
  const valid = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5000', sprinklerRateMmPerHour: '5.0000', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }
  assert.deepEqual(validateManagementPlanForm(valid), {})
  assert.ok(validateManagementPlanForm({ ...valid, fFactor: '0' }).fFactor)
  assert.ok(validateManagementPlanForm({ ...valid, sprinklerRateMmPerHour: '500.00001' }).sprinklerRateMmPerHour)
  assert.ok(validateManagementPlanForm({ ...valid, endDate: '2025-12-31' }).endDate)
})

test('valida o intervalo mínimo de rega (TR)', () => {
  const valid = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }
  assert.deepEqual(validateManagementPlanForm(valid), {})
  assert.ok(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '0' }).minIrrigationIntervalDays)
  assert.ok(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '11' }).minIrrigationIntervalDays)
  assert.ok(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '2.5' }).minIrrigationIntervalDays)
  assert.ok(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '' }).minIrrigationIntervalDays)
  assert.deepEqual(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '1' }), {})
  assert.deepEqual(validateManagementPlanForm({ ...valid, minIrrigationIntervalDays: '10' }), {})
})

test('preserva endDate em atualização e envia referências nulas', () => {
  const input = toManagementPlanInput({ cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-03-31', active: false, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }, 'edit')
  assert.deepEqual(input, { cropId: null, soilProfileId: null, startDate: null, endDate: '2026-03-31', active: false, fFactor: 0.5, sprinklerRateMmPerHour: 5, minIrrigationIntervalDays: 4, irrigationSystem: 'SPRINKLER' })
})

test('monta o payload de criação com os valores em fração decimal', () => {
  const input = toManagementPlanInput({ cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'SPRINKLER' }, 'create')
  assert.deepEqual(input, { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: 0.5, sprinklerRateMmPerHour: 5, minIrrigationIntervalDays: 4, irrigationSystem: 'SPRINKLER' })
})

test('validateManagementPlanForm exige o sistema de irrigação', () => {
  const valid = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'CENTER_PIVOT' }
  assert.deepEqual(validateManagementPlanForm(valid), {})
  assert.deepEqual(validateManagementPlanForm({ ...valid, irrigationSystem: 'SPRINKLER' }), {})
  assert.ok(validateManagementPlanForm({ ...valid, irrigationSystem: '' }).irrigationSystem)
  assert.ok(validateManagementPlanForm({ ...valid, irrigationSystem: 'DRIP' }).irrigationSystem)
  assert.ok(validateManagementPlanForm({ ...valid, irrigationSystem: 'sprinkler' }).irrigationSystem)
})
test('validateManagementPlanForm exige a taxa do aspersor apenas no aspersor', () => {
  const base = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '', minIrrigationIntervalDays: '4' }
  assert.deepEqual(validateManagementPlanForm({ ...base, irrigationSystem: 'CENTER_PIVOT' }), {})
  assert.ok(validateManagementPlanForm({ ...base, irrigationSystem: 'SPRINKLER' }).sprinklerRateMmPerHour)
})
test('validateManagementPlanForm valida a taxa preenchida apenas no aspersor', () => {
  const base = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '0', minIrrigationIntervalDays: '4' }
  assert.ok(validateManagementPlanForm({ ...base, irrigationSystem: 'SPRINKLER' }).sprinklerRateMmPerHour)
  assert.equal(validateManagementPlanForm({ ...base, irrigationSystem: 'CENTER_PIVOT' }).sprinklerRateMmPerHour, undefined)
})
test('toManagementPlanInput envia taxa nula no pivô e quando a taxa está vazia', () => {
  const base = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', minIrrigationIntervalDays: '4' }
  assert.equal(toManagementPlanInput({ ...base, sprinklerRateMmPerHour: '5', irrigationSystem: 'CENTER_PIVOT' }, 'create').sprinklerRateMmPerHour, null)
  assert.equal(toManagementPlanInput({ ...base, sprinklerRateMmPerHour: '', irrigationSystem: 'SPRINKLER' }, 'edit').sprinklerRateMmPerHour, null)
  assert.equal(toManagementPlanInput({ ...base, sprinklerRateMmPerHour: '5', irrigationSystem: 'SPRINKLER' }, 'edit').sprinklerRateMmPerHour, 5)
})
test('toManagementPlanInput envia o sistema de irrigação na criação e na edição', () => {
  const form = { cropId: 'crop', soilProfileId: 'soil', startDate: '2026-01-01', endDate: '2026-12-31', active: true, fFactor: '0.5', sprinklerRateMmPerHour: '5', minIrrigationIntervalDays: '4', irrigationSystem: 'CENTER_PIVOT' }
  assert.equal(toManagementPlanInput(form, 'create').irrigationSystem, 'CENTER_PIVOT')
  assert.equal(toManagementPlanInput(form, 'edit').irrigationSystem, 'CENTER_PIVOT')
  assert.equal(toManagementPlanInput(form, 'edit').cropId, null)
})
test('conclui a revisão somente após a confirmação com dados válidos', () => {
  assert.deepEqual(getManejoStepCompletion({ areaReady: true, dailyDataValid: true, reviewConfirmed: false, resultAvailable: false }), [true, true, false, false])
  assert.deepEqual(getManejoStepCompletion({ areaReady: true, dailyDataValid: true, reviewConfirmed: true, resultAvailable: false }), [true, true, true, false])
})

test('carrega e combina lançamentos preservando valores zero', () => {
  const weather = [{ id: 'weather', areaId: 'area', date: '2026-11-24', etpMm: 4.25, precipitationMm: 0 }]
  const irrigation = [{ id: 'irrigation', areaId: 'area', date: '2026-11-24', manualIrrigationMm: 0 }]
  assert.deepEqual(getDailyFormValues('2026-11-24', weather, irrigation), { etp: '4.25', precipitation: '0', realIrrigation: '0', complete: true })
  assert.deepEqual(mergeDailyLaunchRecords(weather, irrigation), [{ date: '2026-11-24', etpMm: 4.25, precipitationMm: 0, manualIrrigationMm: 0 }])
})

test('valida lançamentos diários aceitando zero e rejeitando data futura', () => {
  const valid = { launchDate: '2026-01-01', etp: '0', precipitation: '0', realIrrigation: '0' }
  assert.deepEqual(validateDailyLaunchForm(valid), {})
  assert.ok(validateDailyLaunchForm({ ...valid, launchDate: '2999-01-01' }).launchDate)
  assert.ok(validateDailyLaunchForm({ ...valid, etp: '1.001' }).etp)
})
