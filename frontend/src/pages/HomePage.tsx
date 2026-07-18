import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, BookOpen, CalendarRange, Check, Database, Search, ShieldCheck, Sparkles, Star, Users, Zap } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { useAuthStore } from '../stores';
import { searchCourses } from '../api/courses';
import type { Course } from '../types';

const reveal = { hidden: { opacity: 0, y: 22 }, visible: { opacity: 1, y: 0 } };

export default function HomePage() {
  const { isAuthenticated } = useAuthStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Course[]>([]);
  const [searching, setSearching] = useState(false);

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try { setResults((await searchCourses(query.trim())).slice(0, 5)); }
    finally { setSearching(false); }
  };

  return <div className="min-h-screen bg-[#f4f3ef] text-slate-950">
    <Header />

    <main id="main-content" tabIndex={-1}>
      <section aria-labelledby="home-heading" className="relative overflow-hidden bg-illinois-blue pb-16 pt-14 text-white sm:pb-24 sm:pt-20">
        <div aria-hidden="true" className="hero-grid absolute inset-0 opacity-30" />
        <div aria-hidden="true" className="absolute -right-24 -top-40 h-[520px] w-[520px] rounded-full bg-illinois-orange/30 blur-[120px]" />
        <div aria-hidden="true" className="absolute -bottom-52 left-1/4 h-96 w-96 rounded-full bg-blue-400/15 blur-[110px]" />
        <div className="site-container relative grid min-w-0 grid-cols-1 items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div initial={false} animate="visible" transition={{ staggerChildren: .08 }} className="min-w-0">
            <motion.div variants={reveal} className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] text-blue-100 backdrop-blur"><Sparkles className="h-3.5 w-3.5 text-orange-300" /> Built for Illinois students</motion.div>
            <motion.h1 id="home-heading" variants={reveal} className="max-w-3xl text-[clamp(3.2rem,7vw,6.6rem)] font-black leading-[.9] tracking-[-.065em]">Build a better <span className="text-illinois-orange">semester.</span></motion.h1>
            <motion.p variants={reveal} className="mt-7 max-w-xl text-base leading-7 text-blue-100/80 sm:text-lg">One clear workspace for course research, professor data, degree planning, and conflict-free schedules.</motion.p>
            <motion.div variants={reveal} className="mt-9 flex flex-wrap items-center gap-3">
              <Link to={isAuthenticated ? '/planner' : '/login'} className="group inline-flex items-center gap-3 rounded-full bg-illinois-orange px-6 py-3.5 text-sm font-extrabold text-white shadow-2xl shadow-orange-950/25 transition hover:-translate-y-1 hover:bg-[#ff5a30]">{isAuthenticated ? 'Open my planner' : 'Plan for free'} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
              <span className="flex basis-full items-center gap-2 px-1 text-xs font-semibold text-blue-100/65 sm:basis-auto sm:px-3"><ShieldCheck className="h-4 w-4" /> No credit card. Guest mode included.</span>
            </motion.div>
          </motion.div>

          <motion.div aria-hidden="true" initial={false} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: .18, duration: .55 }} className="relative min-w-0">
            <div className="absolute -inset-8 rounded-full bg-orange-400/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[28px] border border-white/15 bg-white/[.09] p-3 shadow-2xl shadow-black/25 backdrop-blur-xl">
              <div className="rounded-[20px] bg-[#f9fafb] p-4 text-slate-950 sm:p-5">
                <div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-slate-400">Fall 2026</p><h2 className="mt-1 text-lg font-extrabold tracking-tight">My semester</h2></div><span className="rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-extrabold text-emerald-700">15 credit hours</span></div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[['CS 225','Data Structures','4'],['MATH 257','Linear Algebra','3'],['STAT 400','Statistics','4'],['CS 361','Probability','4']].map(([code,title,hours], i) => <motion.div key={code} initial={false} animate={{ opacity: 1, y: 0 }} transition={{ delay: .35 + i * .08 }} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"><div className="flex items-start justify-between"><span className="text-sm font-black text-illinois-blue">{code}</span><span className="text-[10px] font-bold text-slate-400">{hours} hrs</span></div><p className="mt-1 text-xs text-slate-500">{title}</p><div className="mt-3 flex items-center gap-1.5 text-[10px] font-bold text-emerald-600"><Check className="h-3 w-3" /> No conflicts</div></motion.div>)}
                </div>
                <div className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-illinois-blue py-3 text-xs font-extrabold text-white"><Zap className="h-3.5 w-3.5 text-orange-300" /> Optimize this semester</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="relative z-10 mx-auto -mt-7 max-w-5xl px-4 sm:px-6">
        <div className="rounded-[22px] border border-slate-200/80 bg-white p-2 shadow-[0_20px_60px_-20px_rgba(15,23,42,.3)]">
          <form role="search" aria-label="Course catalog search" onSubmit={search} className="flex items-center gap-2">
            <Search aria-hidden="true" className="ml-3 h-5 w-5 shrink-0 text-slate-500" />
            <label htmlFor="course-search" className="sr-only">Search the UIUC course catalog</label>
            <input id="course-search" type="search" autoComplete="off" aria-controls="course-search-results" aria-expanded={results.length > 0} aria-describedby="course-search-status" value={query} onChange={(e) => { setQuery(e.target.value); if (!e.target.value) setResults([]); }} placeholder="Search 389 courses — try CS 128 or machine learning" className="min-w-0 flex-1 bg-transparent px-2 py-3.5 text-sm font-medium outline-none placeholder:text-slate-500 sm:text-base" />
            <button disabled={searching || query.trim().length < 2} className="rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-illinois-orange disabled:opacity-40">{searching ? 'Finding…' : 'Explore'}</button>
          </form>
          <p id="course-search-status" aria-live="polite" className="sr-only">{searching ? 'Searching courses' : results.length > 0 ? `${results.length} courses found` : query.length >= 2 ? 'No courses found' : ''}</p>
          {results.length > 0 && <ul id="course-search-results" className="border-t border-slate-100 p-2">{results.map(course => <li key={course.id}><Link to={`/courses/${course.subject_code}/${course.number}`} className="group flex items-center justify-between rounded-xl px-3 py-3 transition hover:bg-slate-50"><span className="min-w-0"><strong className="mr-3 text-sm font-black text-illinois-blue">{course.subject_code} {course.number}</strong><span className="text-sm text-slate-600">{course.title}</span></span><ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-illinois-orange" /></Link></li>)}</ul>}
        </div>
      </section>

      <section aria-labelledby="features-heading" className="site-container py-20 sm:py-28">
        <div className="mb-12 grid gap-5 lg:grid-cols-2 lg:items-end"><div><p className="text-xs font-black uppercase tracking-[.2em] text-illinois-orange">Everything in one place</p><h2 id="features-heading" className="mt-3 max-w-xl text-4xl font-black leading-[1.02] tracking-[-.045em] sm:text-5xl">Less tab switching.<br />More confident choices.</h2></div><p className="max-w-lg text-sm leading-6 text-slate-500 lg:justify-self-end">Real course data meets a planner designed around how students actually make decisions.</p></div>
        <div className="grid auto-rows-[220px] gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="relative overflow-hidden rounded-[28px] bg-illinois-orange p-7 text-white lg:col-span-2"><div className="absolute -bottom-16 -right-10 h-52 w-52 rounded-full border-[36px] border-white/10" /><BarChart3 className="h-7 w-7" /><h3 className="mt-8 text-2xl font-black tracking-tight">Grade data with context</h3><p className="mt-2 max-w-md text-sm leading-6 text-orange-50/80">Compare course averages and instructor disparities across 22,000+ historical GPA records from Wade Fagen's dataset.</p></div>
          <div className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-sm"><Users className="h-7 w-7 text-illinois-blue" /><h3 className="mt-8 text-xl font-black tracking-tight">Instructor signals</h3><p className="mt-2 text-sm leading-6 text-slate-500">RateMyProfessors ratings, difficulty, and grade history together.</p></div>
          <div className="rounded-[28px] bg-amber-50 p-7 border border-amber-100/50"><Zap className="h-7 w-7 text-amber-500" /><h3 className="mt-8 text-2xl font-black tracking-tight text-amber-900">Schedule Optimizer</h3><p className="mt-2 text-sm leading-6 text-amber-800/80">Generate 5 optimized, conflict-free schedules instantly.</p></div>
          <div className="rounded-[28px] bg-[#dff3e8] p-7 lg:col-span-2"><CalendarRange className="h-7 w-7 text-emerald-700" /><h3 className="mt-8 text-2xl font-black tracking-tight text-emerald-950">See the whole degree, not just next week.</h3><p className="mt-2 text-sm text-emerald-900/65">Drag courses across semesters and keep every status in sync.</p></div>
          <div className="relative overflow-hidden rounded-[28px] bg-slate-950 p-7 text-white lg:col-span-2"><div className="absolute right-5 top-5 grid h-20 w-20 place-items-center rounded-3xl bg-white/10"><BookOpen className="h-9 w-9 text-orange-400" /></div><h3 className="mt-16 text-2xl font-black tracking-tight">Conflict-free by design</h3><p className="mt-2 max-w-sm text-sm leading-6 text-slate-400">Block off work, sleep, or practice. The optimizer handles the section math.</p></div>
        </div>
      </section>

      <section aria-label="Course data statistics" className="border-y border-slate-200 bg-white py-16"><div className="site-container grid gap-8 text-center sm:grid-cols-3">{[[Database,'389','courses'],[BookOpen,'2,198','sections'],[BarChart3,'22K+','GPA records']].map(([Icon,value,label]) => <div key={String(label)}><Icon aria-hidden="true" className="mx-auto h-5 w-5 text-illinois-orange" /><p className="mt-3 text-4xl font-black tracking-[-.05em]">{String(value)}</p><p className="mt-1 text-xs font-bold uppercase tracking-[.16em] text-slate-500">{String(label)}</p></div>)}</div></section>

      <section className="px-4 py-20 sm:px-6"><div className="mx-auto max-w-5xl overflow-hidden rounded-[36px] bg-illinois-blue px-6 py-14 text-center text-white shadow-2xl shadow-blue-950/20 sm:px-12"><p className="text-xs font-black uppercase tracking-[.2em] text-orange-300">Your next semester starts here</p><h2 className="mx-auto mt-4 max-w-2xl text-4xl font-black tracking-[-.045em] sm:text-5xl">Turn course chaos into a clear plan.</h2><Link to={isAuthenticated ? '/planner' : '/login'} className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-black text-illinois-blue transition hover:-translate-y-1">{isAuthenticated ? 'Open planner' : 'Get started'} <ArrowRight className="h-4 w-4" /></Link></div></section>
    </main>

    <footer aria-label="Site footer" className="border-t border-slate-200 py-8"><div className="site-container flex flex-col items-center justify-between gap-4 text-center text-xs text-slate-500 sm:flex-row sm:text-left"><span className="font-bold text-slate-700">Illinois Course Planner</span><span className="sm:text-right">Course Explorer · Grade Disparity · Rate My Professors</span></div></footer>
  </div>;
}
