import type { Course, Section } from './course';

export type TermType = 'fall' | 'spring' | 'summer' | 'winter';
export type CourseStatus = 'planned' | 'completed' | 'in_progress';

export interface PlannedCourse {
  id: number;
  course_id: number | null;
  course: Course | null;
  custom_name: string | null;
  custom_subject: string | null;
  custom_number: string | null;
  credit_hours: number;
  status: CourseStatus;
  is_transfer: boolean;
  notes: string | null;
  selected_sections?: Section[];
}

export interface Semester {
  id: number;
  year: number;
  term: TermType;
  sort_order: number;
  courses: PlannedCourse[];
}

export interface PriorCredit {
  id: number;
  course_id: number | null;
  course: Course | null;
  custom_name: string | null;
  credit_hours: number;
  source: string | null;
}

export interface Plan {
  id: number;
  user_id: number;
  name: string;
  created_at: string;
  updated_at: string;
  semesters: Semester[];
  prior_credits: PriorCredit[];
}

export interface PlanSummary {
  id: number;
  name: string;
  created_at: string;
  total_credits: number;
  semester_count: number;
}

export interface CreatePlanData {
  name: string;
  start_year?: number;
  start_term?: TermType;
}
