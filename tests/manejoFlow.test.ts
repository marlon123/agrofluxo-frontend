import assert from 'node:assert/strict'
import test from 'node:test'
import { createInitialManejoState, getManejoStepCompletion, isDailyDataValid } from '../src/lib/manejoFlow.ts'
import type { DailyFormData } from '../src/lib/manejoFlow.ts'

const makeForm = (overrides: Partial<DailyFormData> = {}): DailyFormData => ({ launchDate: '2024-05-10', etp: '4', precipitation: '0', realIrrigation: '1', ...overrides })

test('createInitialManejoState retorna o fluxo na etapa inicial sem seleção', () => {
  const state = createInitialManejoState()
  assert.equal(state.currentStep, 0)
  assert.equal(state.selectedAreaId, '')
  assert.deepEqual(state.plans, [])
  assert.equal(state.planDialog, null)
})

test('createInitialManejoState retorna formulário e erros limpos', () => {
  const state = createInitialManejoState()
  assert.deepEqual(state.form, { launchDate: '', etp: '', precipitation: '', realIrrigation: '' })
  assert.deepEqual(state.errors, {})
})

test('createInitialManejoState limpa histórico, avisos, flags e resultado', () => {
  const state = createInitialManejoState()
  assert.deepEqual(state.dailyRecords, [])
  assert.equal(state.dailyError, '')
  assert.equal(state.notice, '')
  assert.equal(state.plansError, '')
  assert.equal(state.dailyLoading, false)
  assert.equal(state.dailySaving, false)
  assert.equal(state.dailySaved, false)
  assert.equal(state.reviewConfirmed, false)
  assert.equal(state.resultAvailable, false)
})

test('createInitialManejoState retorna nova instância sem compartilhar referências mutáveis', () => {
  const first = createInitialManejoState()
  first.form.etp = '9'
  first.plans.push({})
  first.dailyRecords.push({})
  const second = createInitialManejoState()
  assert.notEqual(first, second)
  assert.equal(second.form.etp, '')
  assert.deepEqual(second.plans, [])
  assert.deepEqual(second.dailyRecords, [])
})

test('isDailyDataValid aceita formulário completo com zeros', () => {
  assert.equal(isDailyDataValid(makeForm({ etp: '0', precipitation: '0', realIrrigation: '0' })), true)
})

test('isDailyDataValid rejeita data ou valores vazios e negativos', () => {
  assert.equal(isDailyDataValid(makeForm({ launchDate: '' })), false)
  assert.equal(isDailyDataValid(makeForm({ etp: '' })), false)
  assert.equal(isDailyDataValid(makeForm({ precipitation: '-1' })), false)
  assert.equal(isDailyDataValid(makeForm({ realIrrigation: 'abc' })), false)
})

test('getManejoStepCompletion marca a revisão somente com área, dados válidos e revisão confirmada', () => {
  assert.deepEqual(getManejoStepCompletion({ areaReady: true, dailyDataValid: true, reviewConfirmed: true, resultAvailable: false }), [true, true, true, false])
  assert.deepEqual(getManejoStepCompletion({ areaReady: false, dailyDataValid: true, reviewConfirmed: true, resultAvailable: true }), [false, true, false, true])
})
