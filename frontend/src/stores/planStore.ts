import { create } from 'zustand';
import * as plansApi from '../api/plans';
import type { Course, CreatePlanData, Plan, PlannedCourse, PlanSummary, TermType } from '../types';

export const isPastSemester = (year: number, term: TermType): boolean => {
  const now = new Date();
  const currentTerm = now.getMonth() < 5 ? 'spring' : now.getMonth() < 8 ? 'summer' : 'fall';
  const order: TermType[] = ['spring', 'summer', 'fall', 'winter'];
  return year * 4 + order.indexOf(term) < now.getFullYear() * 4 + order.indexOf(currentTerm);
};

interface PlanState {
  plans: PlanSummary[];
  activePlan: Plan | null;
  isLoading: boolean;
  isDirty: boolean;
  error: string | null;
  loadPlans: () => Promise<void>;
  loadPlan: (id: number) => Promise<void>;
  createPlan: (data: CreatePlanData) => Promise<Plan>;
  deletePlan: (id: number) => Promise<void>;
  setActivePlan: (plan: Plan | null) => void;
  addCourse: (semesterId: number, data: { course_id?: number; course?: Course; custom_name?: string | null; credit_hours: number }) => Promise<void>;
  updateCourse: (semesterId: number, courseId: number, updates: Partial<PlannedCourse>) => Promise<void>;
  removeCourse: (semesterId: number, courseId: number) => Promise<void>;
  moveCourse: (fromSemId: number, toSemId: number, courseId: number) => Promise<void>;
  updateCourseStatus: (courseId: number, status: PlannedCourse['status']) => Promise<void>;
  addSemester: (year: number, term: TermType) => Promise<void>;
  removeSemester: (semesterId: number) => Promise<void>;
  savePlan: () => Promise<void>;
  clearError: () => void;
}

const messageFor = (error: unknown, fallback: string) => {
  if (typeof error === 'object' && error && 'response' in error) {
    const response = (error as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

export const usePlanStore = create<PlanState>((set, get) => ({
  plans: [], activePlan: null, isLoading: false, isDirty: false, error: null,

  loadPlans: async () => {
    set({ isLoading: true, error: null });
    try { set({ plans: await plansApi.getPlans() }); }
    catch (e) { set({ error: messageFor(e, 'Failed to load plans') }); }
    finally { set({ isLoading: false }); }
  },

  loadPlan: async (id) => {
    set({ isLoading: true, error: null });
    try { set({ activePlan: await plansApi.getPlan(id) }); }
    catch (e) { set({ error: messageFor(e, 'Plan not found'), activePlan: null }); }
    finally { set({ isLoading: false }); }
  },

  createPlan: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const plan = await plansApi.createPlan(data);
      set({ activePlan: plan });
      await get().loadPlans();
      return plan;
    } catch (e) {
      set({ error: messageFor(e, 'Failed to create plan'), isLoading: false });
      throw e;
    }
  },

  deletePlan: async (id) => {
    try {
      await plansApi.deletePlan(id);
      set((state) => ({ plans: state.plans.filter((p) => p.id !== id), activePlan: state.activePlan?.id === id ? null : state.activePlan }));
    } catch (e) { set({ error: messageFor(e, 'Failed to delete plan') }); }
  },

  setActivePlan: (activePlan) => set({ activePlan, isDirty: false }),

  addCourse: async (semesterId, data) => {
    const plan = get().activePlan;
    if (!plan) return;
    try {
      const created = await plansApi.addCourse(plan.id, semesterId, {
        course_id: data.course_id, custom_name: data.custom_name || undefined, credit_hours: data.credit_hours,
      });
      if (data.course) created.course = data.course;
      set({ activePlan: { ...plan, semesters: plan.semesters.map((s) => s.id === semesterId ? { ...s, courses: [...s.courses, created] } : s) } });
    } catch (e) { set({ error: messageFor(e, 'Failed to add course') }); throw e; }
  },

  updateCourse: async (_semesterId, courseId, updates) => {
    const plan = get().activePlan;
    if (!plan) return;
    try {
      await plansApi.updateCourse(plan.id, courseId, updates);
      set({ activePlan: { ...plan, semesters: plan.semesters.map((s) => ({ ...s, courses: s.courses.map((c) => c.id === courseId ? { ...c, ...updates } : c) })) } });
    } catch (e) { set({ error: messageFor(e, 'Failed to update course') }); throw e; }
  },

  removeCourse: async (_semesterId, courseId) => {
    const plan = get().activePlan;
    if (!plan) return;
    try {
      await plansApi.deleteCourse(plan.id, courseId);
      set({ activePlan: { ...plan, semesters: plan.semesters.map((s) => ({ ...s, courses: s.courses.filter((c) => c.id !== courseId) })) } });
    } catch (e) { set({ error: messageFor(e, 'Failed to remove course') }); throw e; }
  },

  moveCourse: async (fromSemId, toSemId, courseId) => {
    const plan = get().activePlan;
    if (!plan || fromSemId === toSemId) return;
    const course = plan.semesters.find((s) => s.id === fromSemId)?.courses.find((c) => c.id === courseId);
    if (!course) return;
    try {
      await plansApi.updateCourse(plan.id, courseId, { semester_id: toSemId } as Partial<PlannedCourse>);
      set({ activePlan: { ...plan, semesters: plan.semesters.map((s) => s.id === fromSemId ? { ...s, courses: s.courses.filter((c) => c.id !== courseId) } : s.id === toSemId ? { ...s, courses: [...s.courses, course] } : s) } });
    } catch (e) { set({ error: messageFor(e, 'Failed to move course') }); }
  },

  updateCourseStatus: async (courseId, status) => {
    const semester = get().activePlan?.semesters.find((s) => s.courses.some((c) => c.id === courseId));
    if (semester) await get().updateCourse(semester.id, courseId, { status });
  },

  addSemester: async (year, term) => {
    const plan = get().activePlan;
    if (!plan) return;
    if (plan.semesters.some((s) => s.year === year && s.term === term)) {
      set({ error: 'That semester is already in this plan' }); return;
    }
    try {
      const semester = await plansApi.addSemester(plan.id, { year, term });
      const semesters = [...plan.semesters, semester].sort((a, b) => a.year - b.year || ['spring','summer','fall','winter'].indexOf(a.term) - ['spring','summer','fall','winter'].indexOf(b.term));
      set({ activePlan: { ...plan, semesters } });
    } catch (e) { set({ error: messageFor(e, 'Failed to add semester') }); throw e; }
  },

  removeSemester: async (semesterId) => {
    const plan = get().activePlan;
    if (!plan) return;
    try {
      await plansApi.deleteSemester(plan.id, semesterId);
      set({ activePlan: { ...plan, semesters: plan.semesters.filter((s) => s.id !== semesterId) } });
    } catch (e) { set({ error: messageFor(e, 'Failed to remove semester') }); throw e; }
  },

  savePlan: async () => set({ isDirty: false }),
  clearError: () => set({ error: null }),
}));
