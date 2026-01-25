import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Plus, Loader2 } from 'lucide-react';
import { useUIStore, usePlanStore } from '../../stores';
import * as coursesApi from '../../api/courses';
import type { Course } from '../../types';

export function AddCourseModal() {
  const { activeModal, modalData, closeModal } = useUIStore();
  const { addCourse } = usePlanStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Course[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCredits, setCustomCredits] = useState(3);
  const [isAdding, setIsAdding] = useState(false);

  const isOpen = activeModal === 'addCourse';
  const semesterId = modalData?.semesterId as number | undefined;

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSearchResults([]);
      setCustomMode(false);
      setCustomName('');
      setCustomCredits(3);
    }
  }, [isOpen]);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await coursesApi.searchCourses(query);
      setSearchResults(results.slice(0, 10));
    } catch (error) {
      console.error('Search failed:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddCourse = async (course: Course) => {
    if (!semesterId) return;
    setIsAdding(true);
    try {
      await addCourse(semesterId, {
        course_id: course.id,
        course: course,
        credit_hours: parseInt(course.credit_hours) || 3,
      });
      closeModal();
    } catch (error) {
      console.error('Failed to add course:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const handleAddCustomCourse = async () => {
    if (!semesterId || !customName.trim()) return;
    setIsAdding(true);
    try {
      await addCourse(semesterId, {
        custom_name: customName,
        credit_hours: customCredits,
      });
      closeModal();
    } catch (error) {
      console.error('Failed to add custom course:', error);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={closeModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-xl w-full max-w-lg max-h-[80vh] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Add Course</h2>
              <button
                onClick={closeModal}
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4">
              {!customMode ? (
                <>
                  {/* Search Input */}
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search courses (e.g., CS 128, Machine Learning)"
                      value={searchQuery}
                      onChange={(e) => handleSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange"
                      autoFocus
                    />
                  </div>

                  {/* Search Results */}
                  <div className="max-h-64 overflow-y-auto mb-4">
                    {isSearching ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-illinois-orange" />
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="space-y-2">
                        {searchResults.map((course) => (
                          <motion.button
                            key={course.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            whileHover={{ scale: 1.01 }}
                            onClick={() => handleAddCourse(course)}
                            disabled={isAdding}
                            className="w-full p-3 text-left border border-gray-200 rounded-lg hover:border-illinois-orange/50 hover:bg-illinois-orange/5 transition-colors disabled:opacity-50"
                          >
                            <p className="font-medium text-gray-900">
                              {course.subject_code} {course.number}
                            </p>
                            <p className="text-sm text-gray-600 line-clamp-1">
                              {course.title}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {course.credit_hours}
                            </p>
                          </motion.button>
                        ))}
                      </div>
                    ) : searchQuery.length >= 2 ? (
                      <p className="text-center text-gray-500 py-8">
                        No courses found
                      </p>
                    ) : (
                      <p className="text-center text-gray-400 py-8">
                        Type at least 2 characters to search
                      </p>
                    )}
                  </div>

                  {/* Custom Course Option */}
                  <button
                    onClick={() => setCustomMode(true)}
                    className="w-full p-3 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 hover:border-illinois-orange/50 hover:text-illinois-orange transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add custom course
                  </button>
                </>
              ) : (
                /* Custom Course Form */
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Course Name
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g., AP Credit - Calculus"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Credit Hours
                    </label>
                    <input
                      type="number"
                      value={customCredits}
                      onChange={(e) => setCustomCredits(parseInt(e.target.value) || 0)}
                      min={0}
                      max={20}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setCustomMode(false)}
                      className="flex-1 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      Back
                    </button>
                    <button
                      onClick={handleAddCustomCourse}
                      disabled={!customName.trim() || isAdding}
                      className="flex-1 py-2 bg-illinois-orange text-white rounded-lg hover:bg-illinois-orange-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAdding ? 'Adding...' : 'Add Course'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
