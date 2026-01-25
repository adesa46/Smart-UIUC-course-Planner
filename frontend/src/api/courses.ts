import api from './client';
import type { Course, CourseWithGPA, Subject, Section, ProfessorRating, GPARecord } from '../types';

export async function getSubjects(): Promise<Subject[]> {
  const response = await api.get<Subject[]>('/api/subjects');
  return response.data;
}

export async function searchCourses(query: string): Promise<Course[]> {
  const response = await api.get<Course[]>('/api/courses', {
    params: { q: query },
  });
  return response.data;
}

export async function getCoursesBySubject(subject: string): Promise<Course[]> {
  const response = await api.get<Course[]>(`/api/courses/${subject}`);
  return response.data;
}

export async function getCourse(
  subject: string,
  number: string,
  year?: string,
  term?: string
): Promise<CourseWithGPA> {
  const response = await api.get<CourseWithGPA>(`/api/courses/${subject}/${number}`, {
    params: { year, term },
  });
  return response.data;
}

export async function getGPA(
  subject: string,
  number: string
): Promise<{ course: string; avg_gpa: number; records: GPARecord[] }> {
  const response = await api.get(`/api/gpa/${subject}/${number}`);
  return response.data;
}

export async function getSections(
  subject: string,
  number: string,
  year?: string,
  term?: string
): Promise<Section[]> {
  const response = await api.get<Section[]>(`/api/sections/${subject}/${number}`, {
    params: { year, term },
  });
  return response.data;
}

export async function getRMPRating(professorName: string): Promise<ProfessorRating[]> {
  const response = await api.get<ProfessorRating[]>('/api/rmp', {
    params: { prof: professorName },
  });
  return response.data;
}

export async function searchProfessors(query: string): Promise<{ id: number; name: string; department: string }[]> {
  const response = await api.get('/api/professors', {
    params: { q: query },
  });
  return response.data;
}
