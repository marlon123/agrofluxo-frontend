import { isPlanIrrigationSystem } from './irrigationSystem.ts'
import type { ManagementPlan, ManagementPlanInput, PlanIrrigationSystem } from './api/types'

export type ManagementPlanFormValues = {
  cropId: string
  soilProfileId: string
  startDate: string
  endDate: string
  fFactor: string
  sprinklerRateMmPerHour: string
  minIrrigationIntervalDays: string
  irrigationSystem: string
  active: boolean
}

export function getActiveManagementPlan(plans: ManagementPlan[]) {
  return plans.find((plan) => plan.active) || null
}

export function getInactiveManagementPlans(plans: ManagementPlan[]) {
  return plans.filter((plan) => !plan.active)
}

// Outro plano ativo da área que impediria marcar o plano em edição como ativo (o backend recusa com 422).
export function getActivePlanConflict(plans: ManagementPlan[], editingPlanId: string | null, active: boolean) {
  if (!active) return null
  return plans.find((plan) => plan.active && plan.id !== editingPlanId) || null
}

export type PlanDateStatus = 'no-active-plan' | 'before-start' | 'after-end' | 'within'

export function getPlanDateStatus(activePlan: Pick<ManagementPlan, 'startDate' | 'endDate'> | null, date: string): PlanDateStatus {
  if (!activePlan) return 'no-active-plan'
  if (date < activePlan.startDate) return 'before-start'
  if (date > activePlan.endDate) return 'after-end'
  return 'within'
}

const formatPlanDate = (value: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))

export function describePlanDateStatus(status: PlanDateStatus, plan: Pick<ManagementPlan, 'startDate' | 'endDate'> | null) {
  if (status === 'within') return null
  if (status === 'no-active-plan' || !plan) return 'A área não tem plano ativo. O cálculo do balanço será recusado até que um plano seja ativado.'
  return `A data do lançamento está fora do período do plano ativo (${formatPlanDate(plan.startDate)} a ${formatPlanDate(plan.endDate)}). O cálculo do balanço será recusado.`
}

export function validateManagementPlanForm(form: ManagementPlanFormValues) {
  const errors: Record<string, string> = {}
  const decimalPattern = /^\d+(?:\.\d{1,4})?$/
  if (!form.cropId) errors.cropId = 'Selecione uma cultura.'
  if (!form.soilProfileId) errors.soilProfileId = 'Selecione um perfil de solo.'
  if (!form.startDate) errors.startDate = 'Informe a data inicial.'
  if (!form.fFactor || !decimalPattern.test(form.fFactor) || Number(form.fFactor) <= 0 || Number(form.fFactor) > 1) errors.fFactor = 'Informe um valor maior que 0 e até 1, com no máximo 4 casas decimais.'
  // A taxa é obrigatória no aspersor; no pivô o campo fica bloqueado e a taxa não é enviada.
  if (form.irrigationSystem === 'SPRINKLER' && (!form.sprinklerRateMmPerHour || !decimalPattern.test(form.sprinklerRateMmPerHour) || Number(form.sprinklerRateMmPerHour) <= 0 || Number(form.sprinklerRateMmPerHour) > 500)) errors.sprinklerRateMmPerHour = 'Informe um valor maior que 0 e até 500, com no máximo 4 casas decimais.'
  const interval = Number(form.minIrrigationIntervalDays)
  if (!form.minIrrigationIntervalDays || !/^\d+$/.test(form.minIrrigationIntervalDays) || interval < 1 || interval > 10) errors.minIrrigationIntervalDays = 'Informe um intervalo inteiro de 1 a 10 dias.'
  if (!isPlanIrrigationSystem(form.irrigationSystem)) errors.irrigationSystem = 'Selecione o sistema de irrigação.'
  if (!form.endDate) errors.endDate = 'Informe a data final.'
  else if (form.startDate && form.endDate < form.startDate) errors.endDate = 'A data final deve ser igual ou posterior à data inicial.'
  return errors
}

export function toManagementPlanInput(form: ManagementPlanFormValues, mode: 'create' | 'edit'): ManagementPlanInput {
  if (mode === 'edit') return { cropId: null, soilProfileId: null, startDate: null, endDate: form.endDate, active: form.active, fFactor: Number(form.fFactor), sprinklerRateMmPerHour: toSprinklerRate(form), minIrrigationIntervalDays: Number(form.minIrrigationIntervalDays), irrigationSystem: form.irrigationSystem as PlanIrrigationSystem }
  return { cropId: form.cropId, soilProfileId: form.soilProfileId, startDate: form.startDate, endDate: form.endDate, active: form.active, fFactor: Number(form.fFactor), sprinklerRateMmPerHour: toSprinklerRate(form), minIrrigationIntervalDays: Number(form.minIrrigationIntervalDays), irrigationSystem: form.irrigationSystem as PlanIrrigationSystem }
}
function toSprinklerRate(form: ManagementPlanFormValues) {
  return form.irrigationSystem === 'SPRINKLER' && form.sprinklerRateMmPerHour ? Number(form.sprinklerRateMmPerHour) : null
}
