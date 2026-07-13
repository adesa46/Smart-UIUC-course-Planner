export interface Course {
  id: number;
  subject_code: string;
  number: string;
  title: string;
  description: string | null;
  credit_hours: string;
  degree_attributes: string | null;
}

export interface GPARecord {
  professor_name: string;
  gpa: number;
  students?: number;
}

export interface CourseWithGPA extends Course {
  avg_gpa: number | null;
  gpa_records: GPARecord[];
  sections: Section[];
}

export interface Professor {
  id: number;
  name: string;
  department: string | null;
}

export interface ProfessorRating {
  name: string;
  department: string | null;
  rating: number | null;
  difficulty: number | null;
  num_ratings: number | null;
  would_take_again: number | null;
}

export interface Section {
  id: number;
  crn: string;
  section_number: string;
  year: string;
  term: string;
  enrollment_status: string | null;
  type_code?: string | null;
  meetings: Meeting[];
}

export interface Instructor {
  id: number;
  name: string;
  department: string | null;
  rmp_rating: number | null;
  rmp_difficulty: number | null;
  rmp_num_ratings: number | null;
  rmp_would_take_again: number | null;
}

export interface Meeting {
  id: number;
  type: string;
  type_code?: string | null;
  start_time: string | null;
  end_time: string | null;
  days_of_week: string | null;
  building_name: string | null;
  room_number: string | null;
  instructors: Instructor[];
}

export interface Subject {
  code: string;
  name: string;
  college_code: string | null;
  department_code: string | null;
}
