import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { useAuthStore } from '../stores';
import { GraduationCap, BarChart3, Users, Calendar, ArrowRight, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { useState, type FormEvent } from 'react';
import { searchCourses } from '../api/courses';
import type { Course } from '../types';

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
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-illinois-orange/10 to-white py-20 px-4">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={containerVariants}
          className="container mx-auto max-w-4xl text-center"
        >
          <motion.h1
            variants={itemVariants}
            className="text-4xl md:text-5xl font-bold text-gray-900 mb-6"
          >
            Plan Your UIUC Journey
          </motion.h1>
          <motion.p
            variants={itemVariants}
            className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto"
          >
            Compare professors, track GPA data, and build your perfect schedule with real data from Rate My Professor and historical grade distributions.
          </motion.p>

          {/* CTA Button */}
          <motion.div variants={itemVariants} className="mt-8">
            <Link
              to={isAuthenticated ? '/planner' : '/login'}
              className="inline-flex items-center gap-2 bg-illinois-orange text-white px-6 py-3 rounded-full font-medium hover:bg-illinois-orange-dark transition-colors shadow-lg hover:shadow-xl"
            >
              {isAuthenticated ? 'Go to Planner' : 'Get Started - It\'s Free'}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </motion.div>
          <motion.div variants={itemVariants} className="relative mx-auto mt-8 max-w-xl text-left">
            <form onSubmit={search} className="flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/5">
              <input value={query} onChange={(e) => { setQuery(e.target.value); if (!e.target.value) setResults([]); }} placeholder="Find a course — try CS 128" className="min-w-0 flex-1 bg-transparent px-4 py-2.5 text-sm outline-none" />
              <button disabled={searching || query.trim().length < 2} className="rounded-xl bg-illinois-blue px-5 text-sm font-semibold text-white disabled:opacity-50">{searching ? 'Searching…' : 'Search'}</button>
            </form>
            {results.length > 0 && <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">{results.map((course) => <Link key={course.id} to={`/courses/${course.subject_code}/${course.number}`} className="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-slate-50"><span><strong className="text-illinois-blue">{course.subject_code} {course.number}</strong><span className="ml-3 text-sm text-slate-500">{course.title}</span></span><ArrowRight size={16} className="text-slate-300" /></Link>)}</div>}
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-2xl font-bold text-center text-gray-900 mb-12"
          >
            Everything you need to plan your courses
          </motion.h2>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={containerVariants}
            className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {/* Feature 1: GPA Data */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">GPA Data</h3>
                <p className="text-gray-600 text-sm">
                  Access historical GPA distributions from <a href="https://waf.cs.illinois.edu/discovery/grade_disparity_between_sections_at_uiuc/" target="_blank" rel="noopener noreferrer" className="text-illinois-orange hover:underline font-medium">Wade Fagen's dataset</a>. Compare grades across professors.
                </p>
              </div>
            </motion.div>

            {/* Feature 2: Professor Ratings */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 bg-illinois-blue/10 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-illinois-blue" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Professor Ratings</h3>
                <p className="text-gray-600 text-sm">
                  See real <a href="https://www.ratemyprofessors.com" target="_blank" rel="noopener noreferrer" className="text-illinois-orange hover:underline font-medium">Rate My Professors</a> ratings, difficulty scores, and student feedback.
                </p>
              </div>
            </motion.div>

            {/* Feature 3: Visual Planner */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 bg-illinois-orange/10 rounded-lg flex items-center justify-center mb-4">
                  <Calendar className="h-6 w-6 text-illinois-orange" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Visual Planner</h3>
                <p className="text-gray-600 text-sm">
                  Drag and drop courses to plan your semesters. Track prerequisites, credit hours, and progress toward graduation.
                </p>
              </div>
            </motion.div>

            {/* Feature 4: Schedule Optimizer */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-amber-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Schedule Optimizer</h3>
                <p className="text-gray-600 text-sm">
                  The magic of this website. Automatically builds optimal, conflict-free course schedules matching your blocked times.
                </p>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4 bg-white">
        <div className="container mx-auto max-w-5xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-gray-600">
            <GraduationCap className="h-5 w-5 text-illinois-orange" />
            <span className="text-sm">UIUC Course Planner</span>
          </div>
          <p className="text-sm text-gray-500">
            Data from Wade Fagen's GPA Dataset, Rate My Professor, and UIUC Course Explorer
          </p>
        </div>
      </footer>
    </div>
  );
}
