import api from './client';
import type { Plan, PlanSummary, CreatePlanData, PlannedCourse, Semester } from '../types';

export async function getPlans(): Promise<PlanSummary[]> {
  const response = await api.get<PlanSummary[]>('/api/plans');
  return response.data;
}

export async function getPlan(id: number): Promise<Plan> {
  const response = await api.get<Plan>(`/api/plans/${id}`);
  return response.data;
}

export async function createPlan(data: CreatePlanData): Promise<Plan> {
  const response = await api.post<Plan>('/api/plans', data);
  return response.data;
}

export async function updatePlan(id: number, data: Partial<Plan>): Promise<Plan> {
  const response = await api.put<Plan>(`/api/plans/${id}`, data);
  return response.data;
}

export async function deletePlan(id: number): Promise<void> {
  await api.delete(`/api/plans/${id}`);
}

export async function addSemester(
  planId: number,
  data: { year: number; term: string }
): Promise<Semester> {
  const response = await api.post<Semester>(`/api/plans/${planId}/semesters`, data);
  return response.data;
}

export async function deleteSemester(planId: number, semesterId: number): Promise<void> {
  await api.delete(`/api/plans/${planId}/semesters/${semesterId}`);
}

export async function addCourse(
  planId: number,
  semesterId: number,
  data: {
    course_id?: number;
    custom_name?: string;
    credit_hours: number;
    status?: string;
  }
): Promise<PlannedCourse> {
  const response = await api.post<PlannedCourse>(
    `/api/plans/${planId}/semesters/${semesterId}/courses`,
    data
  );
  return response.data;
}

export async function updateCourse(
  planId: number,
  courseId: number,
  data: Partial<PlannedCourse>
): Promise<PlannedCourse> {
  const response = await api.put<PlannedCourse>(
    `/api/plans/${planId}/courses/${courseId}`,
    data
  );
  return response.data;
}

export async function deleteCourse(planId: number, courseId: number): Promise<void> {
  await api.delete(`/api/plans/${planId}/courses/${courseId}`);
}
