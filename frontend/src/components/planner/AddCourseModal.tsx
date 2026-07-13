import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Plus, Loader2, AlertTriangle, Star } from 'lucide-react';
import { useUIStore, usePlanStore } from '../../stores';
import * as coursesApi from '../../api/courses';
import type { Course, CourseWithGPA } from '../../types';

function CourseSearchResultItem({ 
  course, 
  onAdd, 
  isAdding, 
  year, 
  term 
}: { 
  course: Course, 
  onAdd: (c: Course, sectionName?: string) => void, 
  isAdding: boolean,
  year?: string,
  term?: string
}) {
  const [details, setDetails] = useState<CourseWithGPA | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const toggleExpanded = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !details) {
      setIsLoading(true);
      void coursesApi.getCourse(course.subject_code, course.number, year, term)
        .then(setDetails)
        .finally(() => setIsLoading(false));
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-illinois-orange/30 hover:shadow-md">
      <div 
        className="p-3 flex justify-between items-start cursor-pointer"
        onClick={toggleExpanded}
      >
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-gray-900">
              {course.subject_code} {course.number}
            </p>
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{course.credit_hours}</span>
            {details?.avg_gpa && (
              <span className="text-xs font-bold bg-illinois-blue/10 text-illinois-blue px-2 py-0.5 rounded" title="Average Course GPA">
                Avg GPA: {details.avg_gpa.toFixed(2)}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 mt-0.5">{course.title}</p>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onAdd(course); }}
          disabled={isAdding}
          className="ml-4 px-3 py-1.5 bg-illinois-orange/10 text-illinois-orange hover:bg-illinois-orange hover:text-white text-sm font-medium rounded-md transition-colors disabled:opacity-50"
        >
          Add
        </button>
      </div>
      
      {expanded && (
        <div className="bg-gray-50 border-t border-gray-100">
          {isLoading ? (
            <div className="p-4 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-gray-400" /></div>
          ) : details && details.sections && details.sections.length > 0 ? (
            <div className="p-2 space-y-2">
              {details.sections.map((section) => (
                <div key={section.id} className="bg-white border border-gray-200 rounded p-2 shadow-sm">
                  <div className="flex justify-between items-center mb-2 pb-2 border-b border-gray-100">
                    <span className="text-sm font-bold text-gray-700">Section {section.section_number || section.crn}</span>
                    <div className="flex items-center gap-2">
                      {section.enrollment_status && section.enrollment_status.toLowerCase() !== 'unknown' && (
                        <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${
                          section.enrollment_status.includes('Open') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {section.enrollment_status}
                        </span>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); onAdd(course, `Section ${section.section_number || section.crn}`); }}
                        disabled={isAdding}
                        className="px-2 py-1 bg-illinois-blue/10 text-illinois-blue hover:bg-illinois-blue hover:text-white text-xs font-medium rounded transition-colors disabled:opacity-50"
                      >
                        Add Section
                      </button>
                    </div>
                  </div>
                  
                  {section.meetings.map((meeting, mIdx) => (
                    <div key={mIdx} className="space-y-2">
                      {meeting.instructors.length === 0 && <span className="text-xs text-gray-400 italic">No instructor assigned</span>}
                      {meeting.instructors.map((instructor, iIdx) => {
                        const rmp = instructor.rmp_rating;
                        // Extract last name from instructor (Course Explorer format: "First Last" or "F Last")
                        const profLastName = instructor.name.split(' ').pop()?.toLowerCase() || '';
                        const matchingRecords = profLastName && profLastName !== 'staff'
                          ? details.gpa_records?.filter(r => {
                              const gpaName = r.professor_name?.toLowerCase() || '';
                              // GPA dataset uses "Last, First" format, instructor uses "First Last"
                              // Match if: GPA name starts with the last name (before comma),
                              // or GPA name contains the last name as a word
                              if (gpaName.includes(',')) {
                                const gpaLastName = gpaName.split(',')[0].trim();
                                return gpaLastName === profLastName;
                              }
                              return gpaName.includes(profLastName);
                            }) || []
                          : [];
                        
                        let profGpa: number | undefined = undefined;
                        if (matchingRecords.length > 0) {
                          const totalStudents = matchingRecords.reduce((sum, r) => sum + (r.students || 0), 0);
                          if (totalStudents > 0) {
                            profGpa = matchingRecords.reduce((sum, r) => sum + r.gpa * (r.students || 0), 0) / totalStudents;
                          } else {
                            // fallback to simple average if students data isn't available
                            profGpa = matchingRecords.reduce((sum, r) => sum + r.gpa, 0) / matchingRecords.length;
                          }
                        }

                        const disparity = profGpa !== undefined && details.avg_gpa !== null 
                          ? profGpa - details.avg_gpa 
                          : null;    
                        return (
                          <div key={iIdx} className="text-xs">
                            <div className="flex justify-between items-center mb-1">
                              <span className="font-semibold text-gray-800 truncate min-w-0 mr-2">{instructor.name}</span>
                              {profGpa && (
                                <span className={`font-medium px-1.5 py-0.5 rounded whitespace-nowrap flex-shrink-0 ${profGpa >= 3.0 ? 'bg-green-50 text-green-700' : 'bg-yellow-50 text-yellow-700'}`}>
                                  <span className="text-[10px] opacity-70 uppercase tracking-wider mr-1 font-semibold">Prof GPA:</span>
                                  {profGpa.toFixed(2)}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-gray-500 bg-gray-50/50 rounded p-1">
                              <div className="flex items-center gap-1">
                                <span className="font-medium text-[10px] uppercase tracking-wider text-gray-400">Rating:</span>
                                {rmp ? (
                                  <span className="flex items-center text-amber-500 font-bold">
                                    <Star className="h-3 w-3 fill-current mr-0.5" />
                                    {rmp.toFixed(1)}
                                  </span>
                                ) : (
                                  <span className="italic">N/A</span>
                                )}
                              </div>
                              {disparity !== null && (
                                <div className="flex items-center gap-1 ml-2">
                                  <span className={`font-bold flex items-center text-[10px] ${disparity > 0.05 ? 'text-emerald-600' : disparity < -0.05 ? 'text-rose-600' : 'text-gray-400'}`}>
                                    {disparity > 0 ? '+' : ''}{Math.abs(disparity).toFixed(2)} {disparity >= 0 ? 'above' : 'below'} average
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ) : details && (!details.sections || details.sections.length === 0) ? (
            <div className="p-3 text-center text-xs text-gray-400 italic">No sections found for this course.</div>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function AddCourseModal() {
  const { activeModal, modalData, closeModal } = useUIStore();
  const { addCourse } = usePlanStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Course[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [customNumber, setCustomNumber] = useState('');
  const [customCredits, setCustomCredits] = useState(3);
  const [isAdding, setIsAdding] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isOpen = activeModal === 'addCourse';
  const semesterId = (modalData?.semesterId as number | undefined) || (modalData?.semester as { id?: number } | undefined)?.id;

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSearchResults([]);
      setSearchError(null);
      setCustomMode(false);
      setCustomName('');
      setCustomSubject('');
      setCustomNumber('');
      setCustomCredits(3);
    }
  }, [isOpen]);

  const performSearch = useCallback(async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const results = await coursesApi.searchCourses(query);
      setSearchResults(results.slice(0, 10));
    } catch (error: unknown) {
      console.error('Search failed:', error);
      setSearchResults([]);
      // Check if it's a network error (backend not running)
      if (error && typeof error === 'object' && 'code' in error && (error as { code: string }).code === 'ERR_NETWORK') {
        setSearchError('Cannot connect to the course database. Use "Add custom course" below to manually enter a course.');
      } else {
        setSearchError('Search failed. Try again or add a custom course.');
      }
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    
    // Debounce the search
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      performSearch(query);
    }, 300);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const handleAddCourse = async (course: Course, sectionName?: string) => {
    if (!semesterId) return;
    setIsAdding(true);
    try {
      await addCourse(semesterId, {
        course_id: course.id,
        course: course,
        custom_name: sectionName ? `${course.subject_code} ${course.number} (${sectionName})` : null,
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
    if (!semesterId) return;
    
    // Build the display name
    let displayName = customName.trim();
    if (customSubject.trim() && customNumber.trim()) {
      displayName = `${customSubject.trim().toUpperCase()} ${customNumber.trim()}`;
      if (customName.trim()) {
        displayName += ` - ${customName.trim()}`;
      }
    }
    
    if (!displayName) return;
    
    setIsAdding(true);
    try {
      await addCourse(semesterId, {
        custom_name: displayName,
        credit_hours: customCredits,
      });
      closeModal();
    } catch (error) {
      console.error('Failed to add custom course:', error);
    } finally {
      setIsAdding(false);
    }
  };

  const isCustomValid = () => {
    return customName.trim() || (customSubject.trim() && customNumber.trim());
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-course-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl shadow-black/30"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div><p className="text-[9px] font-black uppercase tracking-[.18em] text-illinois-orange">Course catalog</p><h2 id="add-course-title" className="mt-1 text-xl font-black tracking-tight">Add a course</h2></div>
              <button
                onClick={closeModal}
                aria-label="Close add course dialog"
                className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto flex-1">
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
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-4 text-sm font-medium outline-none transition focus:border-illinois-orange focus:bg-white focus:ring-4 focus:ring-orange-100"
                      autoFocus
                    />
                  </div>

                  {/* Search Results */}
                  <div className="mb-4">
                    {isSearching ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-illinois-orange" />
                      </div>
                    ) : searchError ? (
                      <div className="py-6 px-4 text-center">
                        <AlertTriangle className="h-8 w-8 text-amber-500 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">{searchError}</p>
                      </div>
                    ) : searchResults.length > 0 ? (
                      <div className="space-y-2">
                        {searchResults.map((course) => (
                          <CourseSearchResultItem 
                            key={course.id} 
                            course={course} 
                            onAdd={handleAddCourse}
                            isAdding={isAdding}
                            year={modalData?.year ? String(modalData.year) : undefined}
                            term={typeof modalData?.term === 'string' ? modalData.term : undefined}
                          />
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
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={customSubject}
                        onChange={(e) => setCustomSubject(e.target.value)}
                        placeholder="e.g., CS"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange uppercase"
                        autoFocus
                        maxLength={10}
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Number
                      </label>
                      <input
                        type="text"
                        value={customNumber}
                        onChange={(e) => setCustomNumber(e.target.value)}
                        placeholder="e.g., 128"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange"
                        maxLength={10}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Course Name <span className="text-gray-400 font-normal">(optional if subject/number provided)</span>
                    </label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="e.g., Introduction to Computer Science"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange"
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
                      disabled={!isCustomValid() || isAdding}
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
