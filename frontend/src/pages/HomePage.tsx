import { Link, useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { useAuthStore } from '../stores';
import { useState } from 'react';
import { GraduationCap, BarChart3, Users, Calendar, Search, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HomePage() {
  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const match = searchQuery.match(/^([A-Za-z]+)\s*(\d+)$/);
      if (match) {
        navigate(`/courses/${match[1].toUpperCase()}/${match[2]}`);
      }
    }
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

          {/* Search Bar */}
          <motion.form
            variants={itemVariants}
            onSubmit={handleSearch}
            className="max-w-md mx-auto mb-8"
          >
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search for a course (e.g., CS 128)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-full border border-gray-200 focus:outline-none focus:ring-2 focus:ring-illinois-orange focus:border-transparent shadow-sm"
              />
            </div>
          </motion.form>

          {/* CTA Button */}
          <motion.div variants={itemVariants}>
            <Link
              to={isAuthenticated ? '/planner' : '/register'}
              className="inline-flex items-center gap-2 bg-illinois-orange text-white px-6 py-3 rounded-full font-medium hover:bg-illinois-orange-dark transition-colors shadow-lg hover:shadow-xl"
            >
              {isAuthenticated ? 'Go to Planner' : 'Get Started - It\'s Free'}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-16 px-4">
        <div className="container mx-auto max-w-5xl">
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
            className="grid md:grid-cols-3 gap-8"
          >
            {/* Feature 1: GPA Data */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">GPA Data</h3>
              <p className="text-gray-600 text-sm">
                Access historical GPA distributions from Wade Fagen's dataset. Compare grades across professors and make informed decisions.
              </p>
            </motion.div>

            {/* Feature 2: Professor Ratings */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 bg-illinois-blue/10 rounded-lg flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-illinois-blue" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Professor Ratings</h3>
              <p className="text-gray-600 text-sm">
                See Rate My Professor ratings, difficulty scores, and "would take again" percentages for every instructor.
              </p>
            </motion.div>

            {/* Feature 3: Visual Planner */}
            <motion.div
              variants={itemVariants}
              whileHover={{ scale: 1.02, y: -4 }}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 bg-illinois-orange/10 rounded-lg flex items-center justify-center mb-4">
                <Calendar className="h-6 w-6 text-illinois-orange" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Visual Planner</h3>
              <p className="text-gray-600 text-sm">
                Drag and drop courses to plan your semesters. Track prerequisites, credit hours, and progress toward graduation.
              </p>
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
