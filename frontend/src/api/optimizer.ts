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
  sections: any[];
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
