import { apiClient, buildQuery } from './client'
import type { ManualIrrigation, ManualIrrigationInput, Area, AreaInput, Crop, CropInput, DailyWeather, DailyWeatherInput, ManagementPlan, ManagementPlanInput, PagedResponse, SoilProfile, SoilProfileInput, WaterBalanceInput, WaterBalanceListParams, WaterBalanceResult } from './types'

export const areasService = {
  list: (params: { page: number; size: number; sortBy?: 'name' | 'areaHectares'; direction?: 'asc' | 'desc' }) => apiClient.get<PagedResponse<Area>>(`/areas${buildQuery(params)}`),
  get: (id: string) => apiClient.get<Area>(`/areas/${id}`),
  create: (input: AreaInput) => apiClient.post<Area>('/areas', input),
  update: (id: string, input: AreaInput) => apiClient.put<Area>(`/areas/${id}`, input),
  remove: (id: string) => apiClient.delete(`/areas/${id}`),
}

export const cropsService = {
  list: (params: { page: number; size: number }) => apiClient.get<PagedResponse<Crop>>(`/crops${buildQuery(params)}`),
  get: (id: string) => apiClient.get<Crop>(`/crops/${id}`),
  create: (input: CropInput) => apiClient.post<Crop>('/crops', input),
  update: (id: string, input: CropInput) => apiClient.put<Crop>(`/crops/${id}`, input),
  remove: (id: string) => apiClient.delete(`/crops/${id}`),
}

export const soilProfilesService = {
  list: (params: { page: number; size: number }) => apiClient.get<PagedResponse<SoilProfile>>(`/soil-profiles${buildQuery(params)}`),
  get: (id: string) => apiClient.get<SoilProfile>(`/soil-profiles/${id}`),
  create: (input: SoilProfileInput) => apiClient.post<SoilProfile>('/soil-profiles', input),
  update: (id: string, input: SoilProfileInput) => apiClient.put<SoilProfile>(`/soil-profiles/${id}`, input),
  remove: (id: string) => apiClient.delete(`/soil-profiles/${id}`),
}

export const managementPlansService = {
  list: (areaId: string) => apiClient.get<ManagementPlan[]>(`/areas/${areaId}/management-plans`),
  get: (areaId: string, planId: string) => apiClient.get<ManagementPlan>(`/areas/${areaId}/management-plans/${planId}`),
  create: (areaId: string, input: ManagementPlanInput) => apiClient.post<ManagementPlan>(`/areas/${areaId}/management-plans`, input),
  update: (areaId: string, planId: string, input: ManagementPlanInput) => apiClient.put<ManagementPlan>(`/areas/${areaId}/management-plans/${planId}`, input),
}

export const dailyWeatherService = {
  list: (areaId: string, params: { from: string; to: string }) => apiClient.get<DailyWeather[]>(`/areas/${areaId}/daily-weather${buildQuery(params)}`),
  upsert: (areaId: string, input: DailyWeatherInput) => apiClient.post<DailyWeather>(`/areas/${areaId}/daily-weather`, input),
}

export const manualIrrigationService = {
  list: (areaId: string, params: { from: string; to: string }) => apiClient.get<ManualIrrigation[]>(`/areas/${areaId}/manual-irrigation${buildQuery(params)}`),
  upsert: (areaId: string, input: ManualIrrigationInput) => apiClient.post<ManualIrrigation>(`/areas/${areaId}/manual-irrigation`, input),
}

export const waterBalanceService = {
  calculate: (areaId: string, input: WaterBalanceInput) => apiClient.post<WaterBalanceResult>(`/areas/${areaId}/water-balance/calculate`, input),
  list: (areaId: string, params: WaterBalanceListParams) => apiClient.get<PagedResponse<WaterBalanceResult>>(`/areas/${areaId}/water-balance${buildQuery(params as Record<string, string | number | undefined>)}`),
  get: (areaId: string, date: string) => apiClient.get<WaterBalanceResult>(`/areas/${areaId}/water-balance/${date}`),
}
