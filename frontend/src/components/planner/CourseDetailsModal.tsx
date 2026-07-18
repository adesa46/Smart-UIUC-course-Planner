import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, BookOpen, BarChart3, Calendar, Star, Users, Clock, MapPin, Loader2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { useUIStore } from '../../stores';
import * as coursesApi from '../../api/courses';
import type { Course, Section, GPARecord, ProfessorRating } from '../../types';

// Convert internal day codes (M, T, W, R, F) to readable format with commas
const formatDays = (days: string) => {
  const dayMap: Record<string, string> = { M: 'M', T: 'T', W: 'W', R: 'Th', F: 'F', S: 'S' };
  return days.split('').map(d => dayMap[d] || d).join(', ');
};

type TabType = 'overview' | 'professors' | 'sections';

interface GPAData {
  course: string;
  avg_gpa: number;
  records: GPARecord[];
}

export function CourseDetailsModal() {
  const { activeModal, modalData, closeModal } = useUIStore();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [course, setCourse] = useState<Course | null>(null);
  const [gpaData, setGpaData] = useState<GPAData | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [professorRatings, setProfessorRatings] = useState<Record<string, ProfessorRating>>({});
  const [isLoading, setIsLoading] = useState(true);

  const isOpen = activeModal === 'courseDetail';
  const courseData = modalData?.course as Course | undefined;
  const customName = modalData?.customName as string | undefined;

  useEffect(() => {
    if (!isOpen) {
      setActiveTab('overview');
      setCourse(null);
      setGpaData(null);
      setSections([]);
      setProfessorRatings({});
      setIsLoading(true);
      return;
    }

    if (courseData) {
      setCourse(courseData);
      loadCourseDetails(courseData);
    }
  }, [isOpen, courseData]);

  const loadCourseDetails = async (c: Course) => {
    setIsLoading(true);
    try {
      // Fetch GPA data and sections in parallel
      const [gpa, sectionData] = await Promise.all([
        coursesApi.getGPA(c.subject_code, c.number).catch(() => null),
        coursesApi.getSections(c.subject_code, c.number).catch(() => []),
      ]);

      setGpaData(gpa);
      setSections(sectionData);

      // We no longer need to fetch RMP separately because it's included in sectionData's instructors!
      const ratings: Record<string, ProfessorRating> = {};
      sectionData.forEach(section => {
        section.meetings.forEach(meeting => {
          meeting.instructors.forEach(instructor => {
            if (instructor.rmp_rating) {
              ratings[instructor.name] = {
                name: instructor.name,
                department: instructor.department,
                rating: instructor.rmp_rating,
                difficulty: instructor.rmp_difficulty,
                num_ratings: instructor.rmp_num_ratings,
                would_take_again: instructor.rmp_would_take_again
              };
            }
          });
        });
      });
      setProfessorRatings(ratings);
    } catch (error) {
      console.error('Failed to load course details:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getGPAColor = (gpa: number) => {
    if (gpa >= 3.5) return 'text-green-600 bg-green-100';
    if (gpa >= 3.0) return 'text-blue-600 bg-blue-100';
    if (gpa >= 2.5) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const tabs: { id: TabType; label: string; icon: typeof BookOpen }[] = [
    { id: 'overview', label: 'Overview', icon: BookOpen },
    { id: 'professors', label: 'Professors & Grades', icon: Users },
    { id: 'sections', label: 'Sections', icon: Calendar },
  ];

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
            aria-labelledby="course-details-title"
            className="max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/60 bg-white shadow-2xl shadow-black/30"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b bg-illinois-blue px-6 py-5 text-white">
              <div>
                <h2 id="course-details-title" className="text-lg font-semibold">
                  {course ? `${course.subject_code} ${course.number}` : customName || 'Course Details'}
                </h2>
                {course && (
                  <p className="text-sm text-white/80">{course.title}</p>
                )}
              </div>
              <button
                onClick={closeModal}
                aria-label="Close course details dialog"
                className="p-1 text-white/80 hover:text-white transition-colors"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            {course && (
              <div className="flex border-b">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'text-illinois-orange border-b-2 border-illinois-orange'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Content */}
            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-illinois-orange" />
                </div>
              ) : !course ? (
                <div className="text-center py-8 text-gray-500">
                  <p className="font-medium mb-2">{customName || 'Custom Course'}</p>
                  <p className="text-sm">No additional details available for custom courses.</p>
                </div>
              ) : (
                <>
                  {/* Overview Tab */}
                  {activeTab === 'overview' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-medium text-gray-500 mb-1">Credit Hours</h3>
                        <p className="text-gray-900">{course.credit_hours}</p>
                      </div>
                      {course.description && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">Description</h3>
                          <p className="text-gray-900 text-sm leading-relaxed">{course.description}</p>
                        </div>
                      )}
                      {course.degree_attributes && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">Degree Attributes</h3>
                          <p className="text-gray-900 text-sm">{course.degree_attributes}</p>
                        </div>
                      )}
                      {gpaData && (
                        <div>
                          <h3 className="text-sm font-medium text-gray-500 mb-1">Average GPA</h3>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getGPAColor(gpaData.avg_gpa)}`}>
                            {gpaData.avg_gpa.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Professors & Grades Tab */}
                  {activeTab === 'professors' && (
                    <div className="space-y-4">
                      {gpaData ? (
                        <>
                          <div className="bg-gray-50 rounded-lg p-4 text-center">
                            <p className="text-sm text-gray-500 mb-1">Course Average GPA</p>
                            <p className={`text-3xl font-bold ${gpaData.avg_gpa >= 3.0 ? 'text-green-600' : 'text-yellow-600'}`}>
                              {gpaData.avg_gpa.toFixed(2)}
                            </p>
                          </div>
                          {gpaData.records.length > 0 && (
                            <div>
                              <h3 className="text-sm font-medium text-gray-500 mb-3">Professor Breakdown</h3>
                              <div className="space-y-3">
                                {gpaData.records
                                  .sort((a, b) => b.gpa - a.gpa)
                                  .map((record, idx) => {
                                    const rating = professorRatings[record.professor_name];
                                    const disparity = record.gpa - gpaData.avg_gpa;
                                    
                                    return (
                                      <div key={idx} className="flex flex-col p-4 border border-gray-100 bg-gray-50/50 rounded-lg shadow-sm">
                                        <div className="flex items-center justify-between mb-2">
                                          <div className="flex items-center gap-2">
                                            <Users className="h-4 w-4 text-gray-400" />
                                            <span className="text-base font-semibold text-gray-900">{record.professor_name}</span>
                                          </div>
                                          <span className={`px-2 py-1 rounded text-sm font-medium ${getGPAColor(record.gpa)}`}>
                                            GPA: {record.gpa.toFixed(2)}
                                          </span>
                                        </div>
                                        
                                        <div className="grid grid-cols-2 gap-4 mt-2 pt-3 border-t border-gray-200/60">
                                          {/* Grade Disparity */}
                                          <div>
                                            <span className="block text-xs text-gray-500 mb-1">Grade Disparity</span>
                                            <div className={`flex items-center gap-1 text-sm font-medium ${
                                              disparity > 0.05 ? 'text-emerald-600' : 
                                              disparity < -0.05 ? 'text-rose-600' : 
                                              'text-gray-500'
                                            }`}>
                                              {disparity > 0.05 ? <TrendingUp className="h-4 w-4" /> : 
                                               disparity < -0.05 ? <TrendingDown className="h-4 w-4" /> : 
                                               <Minus className="h-4 w-4" />}
                                              {disparity > 0 ? '+' : ''}{disparity.toFixed(2)} 
                                              <span className="text-xs text-gray-400 font-normal ml-1">vs Avg</span>
                                            </div>
                                          </div>
                                          
                                          {/* RMP Rating */}
                                          <div>
                                            <span className="block text-xs text-gray-500 mb-1">RateMyProfessor</span>
                                            {rating ? (
                                              <div className="flex items-center gap-2 text-sm">
                                                <span className="flex items-center gap-1 font-medium text-amber-500">
                                                  <Star className="h-4 w-4 fill-current" />
                                                  {rating.rating?.toFixed(1) || 'N/A'}
                                                </span>
                                                {rating.difficulty && (
                                                  <span className="text-xs text-gray-500">
                                                    Diff: {rating.difficulty.toFixed(1)}
                                                  </span>
                                                )}
                                              </div>
                                            ) : (
                                              <span className="text-sm text-gray-400 italic">No rating found</span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <BarChart3 className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                          <p>No GPA or Professor data available for this course.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Sections Tab */}
                  {activeTab === 'sections' && (
                    <div className="space-y-4">
                      {sections.length > 0 ? (
                        sections.map((section) => (
                          <div key={section.id} className="border border-gray-200 rounded-lg overflow-hidden">
                            <div className="bg-gray-50 px-4 py-2 border-b">
                              <div className="flex items-center justify-between">
                                <span className="font-medium text-gray-900">
                                  Section {section.section_number}
                                </span>
                                <span className="text-sm text-gray-500">CRN: {section.crn}</span>
                              </div>
                              <p className="text-xs text-gray-500">{section.term} {section.year}</p>
                            </div>
                            <div className="p-4 space-y-3">
                              {section.meetings.map((meeting, idx) => (
                                <div key={idx} className="text-sm">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="px-2 py-0.5 bg-illinois-blue/10 text-illinois-blue rounded text-xs font-medium">
                                      {meeting.type}
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2 text-gray-600">
                                    {meeting.days_of_week && meeting.start_time && (
                                      <div className="flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        <span>{formatDays(meeting.days_of_week)} {meeting.start_time}-{meeting.end_time}</span>
                                      </div>
                                    )}
                                    {meeting.building_name && (
                                      <div className="flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        <span>{meeting.building_name} {meeting.room_number}</span>
                                      </div>
                                    )}
                                  </div>
                                  {meeting.instructors.length > 0 && (
                                    <div className="mt-2 space-y-1">
                                      {meeting.instructors.map((instructor, iIdx) => {
                                        const rating = professorRatings[instructor.name];
                                        return (
                                          <div key={iIdx} className="flex items-center justify-between bg-gray-50 rounded px-2 py-1">
                                            <span className="text-gray-900">{instructor.name}</span>
                                            {rating && rating.rating && (
                                              <div className="flex items-center gap-2 text-xs">
                                                <span className="flex items-center gap-1 text-yellow-600">
                                                  <span className="font-medium text-[10px] uppercase tracking-wider text-slate-400 mr-1">Prof. Rating:</span>
                                                  <Star className="h-3 w-3 fill-current" />
                                                  {rating.rating.toFixed(1)}
                                                </span>
                                                {rating.difficulty && (
                                                  <span className="text-gray-500">
                                                    Difficulty: {rating.difficulty.toFixed(1)}/5
                                                  </span>
                                                )}
                                                {rating.would_take_again !== null && (
                                                  <span className="text-green-600">
                                                    {rating.would_take_again.toFixed(0)}% Would Take Again
                                                  </span>
                                                )}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <Calendar className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                          <p>No section data available for this course.</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
