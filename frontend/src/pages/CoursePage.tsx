import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BarChart3, BookOpen, CalendarDays, Clock, MapPin, Users } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { getCourse } from '../api/courses';
import type { CourseWithGPA } from '../types';

export default function CoursePage() {
  const { subject = '', number = '' } = useParams();
  const [course, setCourse] = useState<CourseWithGPA | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    getCourse(subject, number).then(setCourse).catch(() => setError('We could not find that course.'));
  }, [subject, number]);

  return <div className="min-h-screen bg-[#f7f6f3]">
    <Header />
    <main id="main-content" tabIndex={-1} className="site-container py-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft size={16} /> Back home</Link>
      {error ? <div className="mt-10 rounded-2xl border bg-white p-10 text-center text-slate-600">{error}</div> : !course ? <div className="mt-10 h-40 animate-pulse rounded-2xl bg-slate-200" /> : <>
        <section className="mt-6 overflow-hidden rounded-3xl bg-illinois-blue text-white shadow-xl shadow-slate-900/10">
          <div className="p-7 sm:p-10 bg-[radial-gradient(circle_at_85%_10%,rgba(232,74,39,.38),transparent_35%)]">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-orange-300">{course.subject_code} · {course.credit_hours} credit hours</p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight">{course.subject_code} {course.number}</h1>
            <p className="mt-3 text-xl text-blue-100">{course.title}</p>
          </div>
        </section>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="flex items-center gap-2 font-semibold text-lg"><BookOpen size={20} className="text-illinois-orange" /> About this course</h2><p className="mt-4 leading-7 text-slate-600">{course.description || 'No course description is available.'}</p>{course.degree_attributes && <p className="mt-4 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-900">{course.degree_attributes}</p>}</section>
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold text-lg"><CalendarDays size={20} className="text-illinois-orange" /> Available sections</h2><span className="text-sm text-slate-400">{course.sections?.length || 0} listed</span></div><div className="mt-4 space-y-3">{course.sections?.length ? course.sections.slice(0, 20).map((section) => <div key={section.id} className="rounded-xl border border-slate-200 p-4"><div className="flex justify-between gap-4"><strong>Section {section.section_number}</strong><span className="text-xs text-slate-400">CRN {section.crn}</span></div>{section.meetings.map((meeting) => <div key={meeting.id} className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3"><span className="flex gap-2"><Clock size={16} />{meeting.days_of_week || 'Arranged'} {meeting.start_time || ''}</span><span className="flex gap-2"><MapPin size={16} />{meeting.building_name || 'Online / TBA'}</span><span className="flex gap-2"><Users size={16} />{meeting.instructors.map(i => i.name).join(', ') || 'Staff'}</span></div>)}</div>) : <p className="py-6 text-center text-slate-400">No current section data available.</p>}</div></section>
          </div>
          <aside className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="flex items-center gap-2 text-sm font-medium text-slate-500"><BarChart3 size={18} /> Historical average GPA</p><p className="mt-2 text-5xl font-semibold tracking-tight text-illinois-blue">{course.avg_gpa?.toFixed(2) || '—'}</p><p className="mt-2 text-xs text-slate-400">Based on {course.gpa_records?.length || 0} instructor records</p></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-semibold">Instructor GPA leaders</h2><div className="mt-4 space-y-3">{course.gpa_records?.slice().sort((a,b) => b.gpa-a.gpa).slice(0,6).map((record) => <div key={record.professor_name} className="flex justify-between gap-3 text-sm"><span className="truncate text-slate-600">{record.professor_name}</span><strong>{record.gpa.toFixed(2)}</strong></div>)}</div></div>
          </aside>
        </div>
      </>}
    </main>
  </div>;
}
