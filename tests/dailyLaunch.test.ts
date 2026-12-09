import assert from 'node:assert/strict'
import test from 'node:test'
import { getDailyFormValues, getDailyHistoryQuery, getDailyQueryRange, mergeDailyLaunchRecords, validateDailyLaunchForm } from '../src/lib/dailyLaunch.ts'
import type { DailyWeather, ManualIrrigation } from '../src/lib/api/types.ts'
import type { DailyFormData } from '../src/lib/manejoFlow.ts'

const makeWeather = (date: string, etpMm = 4, precipitationMm = 1): DailyWeather => ({ id: `w-${date}`, areaId: 'a1', date, etpMm, precipitationMm })
const makeIrrigation = (date: string, manualIrrigationMm = 2): ManualIrrigation => ({ id: `i-${date}`, areaId: 'a1', date, manualIrrigationMm })
const makeForm = (overrides: Partial<DailyFormData> = {}): DailyFormData => ({ launchDate: '2024-05-10', etp: '4.5', precipitation: '0', realIrrigation: '10', ...overrides })

test('getDailyQueryRange retorna período de 365 dias terminando na data informada', () => {
  assert.deepEqual(getDailyQueryRange('2024-06-15'), { from: '2023-06-16', to: '2024-06-15' })
})

test('getDailyQueryRange atravessa a virada de ano e o ano bissexto', () => {
  assert.deepEqual(getDailyQueryRange('2024-01-01'), { from: '2023-01-01', to: '2024-01-01' })
  assert.deepEqual(getDailyQueryRange('2024-12-31'), { from: '2024-01-01', to: '2024-12-31' })
})

test('getDailyHistoryQuery termina o período na data atual informada', () => {
  const query = getDailyHistoryQuery('a1', '2024-06-15')
  assert.equal(query.to, '2024-06-15')
  assert.equal(query.from, '2023-06-16')
})

test('getDailyHistoryQuery gera a mesma chave para a mesma área e data', () => {
  assert.equal(getDailyHistoryQuery('a1', '2024-06-15').key, getDailyHistoryQuery('a1', '2024-06-15').key)
})

test('getDailyHistoryQuery gera chave diferente para outra área', () => {
  assert.notEqual(getDailyHistoryQuery('a1', '2024-06-15').key, getDailyHistoryQuery('a2', '2024-06-15').key)
})

test('getDailyHistoryQuery gera chave diferente para outra data', () => {
  assert.notEqual(getDailyHistoryQuery('a1', '2024-06-15').key, getDailyHistoryQuery('a1', '2024-06-16').key)
})

test('mergeDailyLaunchRecords retorna lista vazia quando não há registros', () => {
  assert.deepEqual(mergeDailyLaunchRecords([], []), [])
})

test('mergeDailyLaunchRecords combina clima e irrigação da mesma data em um registro', () => {
  const result = mergeDailyLaunchRecords([makeWeather('2024-05-10', 4, 1)], [makeIrrigation('2024-05-10', 2)])
  assert.deepEqual(result, [{ date: '2024-05-10', etpMm: 4, precipitationMm: 1, manualIrrigationMm: 2 }])
})

test('mergeDailyLaunchRecords mantém registros parciais de datas distintas', () => {
  const result = mergeDailyLaunchRecords([makeWeather('2024-05-10')], [makeIrrigation('2024-05-11')])
  assert.equal(result.length, 2)
  assert.equal(result[1].manualIrrigationMm, undefined)
  assert.equal(result[0].etpMm, undefined)
})

test('mergeDailyLaunchRecords ordena pela data mais recente primeiro', () => {
  const result = mergeDailyLaunchRecords([makeWeather('2024-05-09'), makeWeather('2024-05-11'), makeWeather('2024-05-10')], [])
  assert.deepEqual(result.map((entry) => entry.date), ['2024-05-11', '2024-05-10', '2024-05-09'])
})

test('getDailyFormValues retorna campos vazios quando não há registro da data', () => {
  assert.deepEqual(getDailyFormValues('2024-05-10', [makeWeather('2024-05-09')], [makeIrrigation('2024-05-09')]), { etp: '', precipitation: '', realIrrigation: '', complete: false })
})

test('getDailyFormValues preenche somente o que existe quando o registro é parcial', () => {
  const values = getDailyFormValues('2024-05-10', [makeWeather('2024-05-10', 4.5, 0)], [])
  assert.deepEqual(values, { etp: '4.5', precipitation: '0', realIrrigation: '', complete: false })
})

test('getDailyFormValues marca como completo quando há clima e irrigação da data', () => {
  const values = getDailyFormValues('2024-05-10', [makeWeather('2024-05-10', 4, 1)], [makeIrrigation('2024-05-10', 0)])
  assert.deepEqual(values, { etp: '4', precipitation: '1', realIrrigation: '0', complete: true })
})

test('validateDailyLaunchForm não retorna erros para um formulário válido', () => {
  assert.deepEqual(validateDailyLaunchForm(makeForm()), {})
})

test('validateDailyLaunchForm aceita os limites 0 e 1000', () => {
  assert.deepEqual(validateDailyLaunchForm(makeForm({ etp: '0', precipitation: '1000', realIrrigation: '0' })), {})
})

test('validateDailyLaunchForm rejeita campos vazios', () => {
  const errors = validateDailyLaunchForm(makeForm({ launchDate: '', etp: '', precipitation: ' ', realIrrigation: '' }))
  assert.ok(errors.launchDate)
  assert.ok(errors.etp)
  assert.ok(errors.precipitation)
  assert.ok(errors.realIrrigation)
})

test('validateDailyLaunchForm rejeita valores acima de 1000 e negativos', () => {
  const errors = validateDailyLaunchForm(makeForm({ etp: '1000.01', precipitation: '-1' }))
  assert.ok(errors.etp)
  assert.ok(errors.precipitation)
  assert.equal(errors.realIrrigation, undefined)
})

test('validateDailyLaunchForm rejeita mais de 2 casas decimais', () => {
  const errors = validateDailyLaunchForm(makeForm({ realIrrigation: '1.234' }))
  assert.ok(errors.realIrrigation)
})

test('validateDailyLaunchForm rejeita data futura', () => {
  const errors = validateDailyLaunchForm(makeForm({ launchDate: '2999-01-01' }))
  assert.ok(errors.launchDate)
})
