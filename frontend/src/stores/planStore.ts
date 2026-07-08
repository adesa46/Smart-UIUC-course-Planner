import { create } from 'zustand';
import type { Plan, PlanSummary, CreatePlanData, PlannedCourse, Semester, TermType, Course } from '../types';

// LocalStorage helpers
const PLANS_KEY = 'uiuc_planner_plans';

export const isPastSemester = (year: number, term: TermType): boolean => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth();
  
  // 0-4: Spring, 5-7: Summer, 8-11: Fall
  let currentTermIdx = month < 5 ? 0 : month < 8 ? 1 : 2;
  const terms: TermType[] = ['spring', 'summer', 'fall', 'winter'];
  
  const currentTermValue = currentYear * 4 + currentTermIdx;
  const termIdx = terms.indexOf(term);
  const semValue = year * 4 + (termIdx >= 0 ? termIdx : 0);
  
  return semValue < currentTermValue;
};

const getStoredPlans = (): Plan[] => {
  try {
    const stored = localStorage.getItem(PLANS_KEY);
    const plans: Plan[] = stored ? JSON.parse(stored) : [];
    // Filter out past semesters for each plan
    return plans.map(plan => ({
      ...plan,
      semesters: plan.semesters.filter(sem => !isPastSemester(sem.year, sem.term))
    }));
  } catch {
    return [];
  }
};

const saveStoredPlans = (plans: Plan[]) => {
  localStorage.setItem(PLANS_KEY, JSON.stringify(plans));
};

let nextId = Date.now();
const generateId = (): number => {
  return nextId++;
};

// Generate default semesters based on start year/term
const generateDefaultSemesters = (startYear?: number, startTerm?: TermType): Semester[] => {
  const year = startYear || new Date().getFullYear();
  const term = startTerm || 'fall';
  const semesters: Semester[] = [];

  const terms: TermType[] = ['fall', 'spring'];
  let currentYear = year;
  let termIndex = term === 'fall' ? 0 : 1;

  for (let i = 0; i < 8; i++) {
    semesters.push({
      id: generateId(),
      year: currentYear,
      term: terms[termIndex],
      sort_order: i,
      courses: [],
    });

    if (termIndex === 1) {
      currentYear++;
      termIndex = 0;
    } else {
      termIndex = 1;
    }
  }

  return semesters;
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

  addCourse: (semesterId: number, courseData: {
    course_id?: number;
    course?: Course;
    custom_name?: string;
    credit_hours: number;
  }) => Promise<void>;
  updateCourse: (semesterId: number, courseId: number, updates: Partial<PlannedCourse>) => Promise<void>;
  removeCourse: (semesterId: number, courseId: number) => Promise<void>;
  moveCourse: (fromSemId: number, toSemId: number, courseId: number) => void;
  updateCourseStatus: (courseId: number, status: string) => Promise<void>;

  addSemester: (year: number, term: TermType) => Promise<void>;
  removeSemester: (semesterId: number) => Promise<void>;

  savePlan: () => Promise<void>;
  clearError: () => void;
}

export const usePlanStore = create<PlanState>((set, get) => ({
  plans: [],
  activePlan: null,
  isLoading: false,
  isDirty: false,
  error: null,

  loadPlans: async () => {
    set({ isLoading: true, error: null });
    try {
      const allPlans = getStoredPlans();
      const summaries: PlanSummary[] = allPlans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        created_at: plan.created_at,
        total_credits: plan.semesters.reduce(
          (sum, sem) => sum + sem.courses.reduce((s, c) => s + c.credit_hours, 0),
          0
        ),
        semester_count: plan.semesters.length,
      }));
      set({ plans: summaries, isLoading: false });
    } catch {
      set({ error: 'Failed to load plans', isLoading: false });
    }
  },

  loadPlan: async (id: number) => {
    set({ isLoading: true, error: null });
    try {
      const allPlans = getStoredPlans();
      const plan = allPlans.find((p) => p.id === id);
      if (plan) {
        set({ activePlan: plan, isLoading: false });
      } else {
        set({ error: 'Plan not found', isLoading: false });
      }
    } catch {
      set({ error: 'Failed to load plan', isLoading: false });
    }
  },

  createPlan: async (data: CreatePlanData) => {
    set({ isLoading: true, error: null });
    try {
      // Check for duplicate plan names
      const allPlans = getStoredPlans();
      const nameExists = allPlans.some(p => p.name.toLowerCase() === data.name.toLowerCase());
      if (nameExists) {
        set({ error: 'A plan with this name already exists', isLoading: false });
        throw new Error('Plan name already exists');
      }

      const now = new Date().toISOString();
      const newPlan: Plan = {
        id: generateId(),
        user_id: 0,
        name: data.name,
        created_at: now,
        updated_at: now,
        semesters: generateDefaultSemesters(data.start_year, data.start_term),
        prior_credits: [],
      };

      allPlans.push(newPlan);
      saveStoredPlans(allPlans);

      const { plans } = get();
      set({
        plans: [...plans, {
          id: newPlan.id,
          name: newPlan.name,
          created_at: newPlan.created_at,
          total_credits: 0,
          semester_count: newPlan.semesters.length,
        }],
        activePlan: newPlan,
        isLoading: false,
      });
      return newPlan;
    } catch (err) {
      // Only set a generic error if no specific error was already set
      const currentError = get().error;
      if (!currentError) {
        set({ error: 'Failed to create plan', isLoading: false });
      }
      throw err;
    }
  },

  deletePlan: async (id: number) => {
    try {
      const allPlans = getStoredPlans();
      const filtered = allPlans.filter((p) => p.id !== id);
      saveStoredPlans(filtered);

      const { plans, activePlan } = get();
      set({
        plans: plans.filter((p) => p.id !== id),
        activePlan: activePlan?.id === id ? null : activePlan,
      });
    } catch {
      set({ error: 'Failed to delete plan' });
    }
  },

  setActivePlan: (plan: Plan | null) => {
    set({ activePlan: plan, isDirty: false });
  },

  addCourse: async (semesterId: number, courseData) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const newCourse: PlannedCourse = {
        id: generateId(),
        course_id: courseData.course_id || null,
        course: courseData.course || null,
        custom_name: courseData.custom_name || null,
        custom_subject: null,
        custom_number: null,
        credit_hours: courseData.credit_hours,
        status: 'planned',
        is_transfer: false,
        notes: null,
      };

      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: activePlan.semesters.map((sem) =>
          sem.id === semesterId
            ? { ...sem, courses: [...sem.courses, newCourse] }
            : sem
        ),
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to add course' });
    }
  },

  removeCourse: async (semesterId: number, courseId: number) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: activePlan.semesters.map((sem) =>
          sem.id === semesterId
            ? { ...sem, courses: sem.courses.filter((c) => c.id !== courseId) }
            : sem
        ),
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to remove course' });
    }
  },

  updateCourse: async (semesterId: number, courseId: number, updates: Partial<PlannedCourse>) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: activePlan.semesters.map((sem) =>
          sem.id === semesterId
            ? {
                ...sem,
                courses: sem.courses.map((c) =>
                  c.id === courseId ? { ...c, ...updates } : c
                ),
              }
            : sem
        ),
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to update course' });
    }
  },

  moveCourse: (fromSemId: number, toSemId: number, courseId: number) => {
    const { activePlan } = get();
    if (!activePlan || fromSemId === toSemId) return;

    const fromSemester = activePlan.semesters.find((s) => s.id === fromSemId);
    const course = fromSemester?.courses.find((c) => c.id === courseId);
    if (!course) return;

    const updatedPlan = {
      ...activePlan,
      updated_at: new Date().toISOString(),
      semesters: activePlan.semesters.map((sem) => {
        if (sem.id === fromSemId) {
          return { ...sem, courses: sem.courses.filter((c) => c.id !== courseId) };
        }
        if (sem.id === toSemId) {
          return { ...sem, courses: [...sem.courses, course] };
        }
        return sem;
      }),
    };

    // Save to localStorage immediately
    const allPlans = getStoredPlans();
    const idx = allPlans.findIndex((p) => p.id === activePlan.id);
    if (idx >= 0) {
      allPlans[idx] = updatedPlan;
      saveStoredPlans(allPlans);
    }

    set({ activePlan: updatedPlan, isDirty: false });
  },

  updateCourseStatus: async (courseId: number, status: string) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: activePlan.semesters.map((sem) => ({
          ...sem,
          courses: sem.courses.map((c) =>
            c.id === courseId ? { ...c, status: status as PlannedCourse['status'] } : c
          ),
        })),
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to update course status' });
    }
  },

  addSemester: async (year: number, term: TermType) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const newSemester: Semester = {
        id: generateId(),
        year,
        term,
        sort_order: activePlan.semesters.length,
        courses: [],
      };

      const termWeights: Record<TermType, number> = {
        'spring': 1,
        'summer': 2,
        'fall': 3,
        'winter': 4,
      };

      const newSemesters = [...activePlan.semesters, newSemester];
      newSemesters.sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return termWeights[a.term] - termWeights[b.term];
      });

      // Update sort_order for all semesters
      newSemesters.forEach((sem, idx) => {
        sem.sort_order = idx;
      });

      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: newSemesters,
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to add semester' });
    }
  },

  removeSemester: async (semesterId: number) => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      const updatedPlan = {
        ...activePlan,
        updated_at: new Date().toISOString(),
        semesters: activePlan.semesters.filter((s) => s.id !== semesterId),
      };

      // Save to localStorage
      const allPlans = getStoredPlans();
      const idx = allPlans.findIndex((p) => p.id === activePlan.id);
      if (idx >= 0) {
        allPlans[idx] = updatedPlan;
        saveStoredPlans(allPlans);
      }

      set({ activePlan: updatedPlan });
    } catch {
      set({ error: 'Failed to remove semester' });
    }
  },

  savePlan: async () => {
    const { activePlan } = get();
    if (!activePlan) return;

    try {
      // Already saved to localStorage in each operation
      set({ isDirty: false });
    } catch {
      set({ error: 'Failed to save plan' });
    }
  },

  clearError: () => set({ error: null }),
}));
