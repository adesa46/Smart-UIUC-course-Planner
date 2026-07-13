const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface OptimizeRequest {
  courses: { subject_code: string; number: string }[];
  year: string;
  term: string;
  criteria: 'gpa_disparity' | 'rmp_rating';
  blocked_times: { days: string; start: string; end: string }[];
}

export interface OptimizedSchedule {
  score: number;
  gpa_score: number;
  rmp_score: number;
  sections: OptimizedSection[];
}

export interface OptimizedInstructor extends Instructor {
  prof_gpa?: number;
  disparity?: number;
}

export interface OptimizedMeeting extends Omit<Meeting, 'instructors'> {
  instructors: OptimizedInstructor[];
}

export interface OptimizedSection extends Omit<Section, 'meetings'> {
  course_id: number;
  course_subject: string;
  course_number: string;
  course_avg_gpa?: number;
  meetings: OptimizedMeeting[];
  linked_sections?: Record<string, OptimizedSection[]>;
}

export const optimizeSchedule = async (request: OptimizeRequest): Promise<OptimizedSchedule[]> => {
  const response = await fetch(`${API_URL}/optimize_schedule`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to optimize schedule: ${response.statusText}`);
  }

  return response.json();
};
import type { Instructor, Meeting, Section } from '../types';
