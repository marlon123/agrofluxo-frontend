export type DailyFormData = {
  launchDate: string
  etp: string
  precipitation: string
  realIrrigation: string
}

export type ManejoStepStateInput = {
  areaReady: boolean
  dailyDataValid: boolean
  reviewConfirmed: boolean
  resultAvailable: boolean
}

// Estado inicial do fluxo de manejo; cada chamada retorna uma nova instância.
export function createInitialManejoState() {
  return {
    currentStep: 0,
    form: { launchDate: '', etp: '', precipitation: '', realIrrigation: '' } as DailyFormData,
    errors: {} as Partial<Record<keyof DailyFormData, string>>,
    selectedAreaId: '',
    plans: [] as unknown[],
    plansError: '',
    planDialog: null,
    dailyRecords: [] as unknown[],
    dailyError: '',
    dailyLoading: false,
    dailySaving: false,
    dailySaved: false,
    notice: '',
    reviewConfirmed: false,
    resultAvailable: false,
  }
}
const hasNonNegativeNumber = (value: string) => value.trim() !== '' && Number.isFinite(Number(value)) && Number(value) >= 0

export function isDailyDataValid(form: DailyFormData) {
  return Boolean(form.launchDate) &&
    hasNonNegativeNumber(form.etp) &&
    hasNonNegativeNumber(form.precipitation) &&
    hasNonNegativeNumber(form.realIrrigation)
}

export function getManejoStepCompletion({ areaReady, dailyDataValid, reviewConfirmed, resultAvailable }: ManejoStepStateInput) {
  return [areaReady, dailyDataValid, areaReady && dailyDataValid && reviewConfirmed, resultAvailable]
}
