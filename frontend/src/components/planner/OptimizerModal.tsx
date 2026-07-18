import { useState } from 'react';
import { X, Clock, Zap, ArrowRight, BookOpen, Trash2, Star, BarChart3 } from 'lucide-react';
import type { Semester, PlannedCourse } from '../../types';
import { optimizeSchedule } from '../../api/optimizer';
import type { OptimizeRequest, OptimizedSchedule } from '../../api/optimizer';
import { ScheduleOption } from './ScheduleOption';

interface OptimizerModalProps {
  semester: Semester;
  onClose: () => void;
}

interface TimeBlock {
  days: string;
  start: string;
  end: string;
}

export function OptimizerModal({ semester, onClose }: OptimizerModalProps) {
  const [selectedCourses, setSelectedCourses] = useState<PlannedCourse[]>(
    semester.courses.filter(c => c.course) // Default select all that are valid UIUC courses
  );
  
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [criteria, setCriteria] = useState<OptimizeRequest['criteria']>('gpa_disparity');
  
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [schedules, setSchedules] = useState<OptimizedSchedule[] | null>(null);

  const handleToggleCourse = (course: PlannedCourse) => {
    if (selectedCourses.some(c => c.id === course.id)) {
      setSelectedCourses(selectedCourses.filter(c => c.id !== course.id));
    } else {
      setSelectedCourses([...selectedCourses, course]);
    }
  };

  const addTimeBlock = () => {
    setTimeBlocks([...timeBlocks, { days: 'MWF', start: '08:00 AM', end: '10:00 AM' }]);
  };

  const updateTimeBlock = (index: number, field: keyof TimeBlock, value: string) => {
    const newBlocks = [...timeBlocks];
    newBlocks[index] = { ...newBlocks[index], [field]: value };
    setTimeBlocks(newBlocks);
  };

  const removeTimeBlock = (index: number) => {
    setTimeBlocks(timeBlocks.filter((_, i) => i !== index));
  };

  const hasInvalidTimeBlocks = timeBlocks.some(block => !block.days.trim() || !block.start || !block.end);

  const handleOptimize = async () => {
    if (selectedCourses.length === 0 || hasInvalidTimeBlocks) {
      setError("Please select at least one course and fill in all time block details.");
      return;
    }

    setIsOptimizing(true);
    setError(null);
    setSchedules(null);

    try {
      const request: OptimizeRequest = {
        courses: selectedCourses.map(c => ({
          subject_code: c.course!.subject_code,
          number: c.course!.number
        })),
        year: semester.year.toString(),
        term: semester.term,
        criteria,
        blocked_times: timeBlocks
      };

      const result = await optimizeSchedule(request);
      setSchedules(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to optimize schedule');
    } finally {
      setIsOptimizing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="optimizer-title" className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-illinois-orange/10 rounded-lg">
              <Zap className="h-5 w-5 text-illinois-orange" />
            </div>
            <div>
              <h2 id="optimizer-title" className="text-lg font-bold text-slate-800">Schedule Optimizer</h2>
              <p className="text-xs text-slate-500">Find the best sections for {semester.term} {semester.year}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close schedule optimizer"
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
          {/* Configuration Panel */}
          <div className="w-full border-b border-slate-100 flex flex-col bg-slate-50/30 overflow-y-auto md:w-1/3 md:border-b-0 md:border-r">
            <div className="p-5 space-y-6">
              
              {/* Course Selection */}
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Courses to Optimize
                </h3>
                <div className="space-y-2">
                  {semester.courses.filter(c => c.course).map(course => (
                    <label key={course.id} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-illinois-orange/50 transition-colors shadow-sm">
                      <input
                        type="checkbox"
                        checked={selectedCourses.some(c => c.id === course.id)}
                        onChange={() => handleToggleCourse(course)}
                        className="w-4 h-4 text-illinois-orange rounded border-slate-300 focus:ring-illinois-orange"
                      />
                      <span className="text-sm font-medium text-slate-700">
                        {course.course?.subject_code} {course.course?.number}
                      </span>
                    </label>
                  ))}
                  {semester.courses.filter(c => c.course).length === 0 && (
                    <p className="text-sm text-slate-500 italic p-2">No standard courses in this semester to optimize.</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-semibold text-slate-700">Rank schedules by</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setCriteria('gpa_disparity')} className={`rounded-xl border p-3 text-left text-xs font-medium transition ${criteria === 'gpa_disparity' ? 'border-illinois-orange bg-orange-50 text-illinois-orange' : 'border-slate-200 bg-white text-slate-600'}`}><BarChart3 className="mb-1 h-4 w-4" />Grade history</button>
                  <button onClick={() => setCriteria('rmp_rating')} className={`rounded-xl border p-3 text-left text-xs font-medium transition ${criteria === 'rmp_rating' ? 'border-illinois-orange bg-orange-50 text-illinois-orange' : 'border-slate-200 bg-white text-slate-600'}`}><Star className="mb-1 h-4 w-4" />Prof. Rating</button>
                </div>
              </div>

              {/* Time Restrictions */}
              <div>
                <h3 className="text-sm font-semibold text-red-600 mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-red-500" />
                  Avoid Times (Optional)
                </h3>
                
                <div className="space-y-3">
                  {timeBlocks.map((block, index) => (
                    <div key={index} className="p-3 bg-white border border-red-200 rounded-xl shadow-sm space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-medium text-red-500">Days</label>
                        <button onClick={() => removeTimeBlock(index)} className="text-red-400 hover:text-red-600 transition-colors">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div>
                        <input
                          type="text"
                          value={block.days}
                          onChange={(e) => updateTimeBlock(index, 'days', e.target.value.replace(/[^MTWRFHmtwrfh]/g, ''))}
                          placeholder="e.g. MWF"
                          className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-red-500 focus:border-red-500 block p-2"
                        />
                        <p className="text-[10px] text-slate-400 mt-1">
                          Use combinations of: M, T, W, Th, F
                        </p>
                      </div>
                      
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <label className="text-xs font-medium text-slate-500 mb-1 block">Start</label>
                          <select
                            value={block.start}
                            onChange={(e) => updateTimeBlock(index, 'start', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-red-500 focus:border-red-500 block p-2"
                          >
                            {["08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM"].map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex-1">
                          <label className="text-xs font-medium text-slate-500 mb-1 block">End</label>
                          <select
                            value={block.end}
                            onChange={(e) => updateTimeBlock(index, 'end', e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-red-500 focus:border-red-500 block p-2"
                          >
                            {["08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM", "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM"].map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <button
                    onClick={addTimeBlock}
                    className="w-full py-2.5 px-4 bg-white border border-dashed border-red-200 text-sm font-medium text-red-600 rounded-xl hover:border-red-500 hover:text-red-700 transition-colors"
                  >
                    + Add Time Block
                  </button>
                </div>
              </div>
            </div>
            
            <div className="p-5 border-t border-slate-200 bg-white mt-auto sticky bottom-0">
              <button
                onClick={handleOptimize}
                disabled={isOptimizing || selectedCourses.length === 0 || hasInvalidTimeBlocks}
                className="w-full py-3 px-4 bg-illinois-orange hover:bg-[#E84A1C] text-white font-semibold rounded-xl transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isOptimizing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    Run Optimizer
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Panel */}
          <div className="w-full min-h-72 bg-slate-50 p-4 overflow-y-auto md:w-2/3 md:p-6">
            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 text-sm mb-6">
                {error}
              </div>
            )}

            {!schedules && !isOptimizing && !error && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <Zap className="h-16 w-16 mb-4 text-slate-200" />
                <h3 className="text-lg font-medium text-slate-500 mb-1">Ready to Optimize</h3>
                <p className="text-sm">Select your preferences on the left and run the optimizer.</p>
              </div>
            )}

            {isOptimizing && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-illinois-orange mb-4" />
                <p className="text-sm font-medium text-slate-500">Generating optimal schedules...</p>
              </div>
            )}

            {schedules && schedules.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-slate-400">
                <p className="text-sm font-medium text-slate-500">No conflict-free schedules found.</p>
                <p className="text-xs mt-1">Try removing time restrictions or selecting fewer courses.</p>
              </div>
            )}

            {schedules && schedules.length > 0 && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-illinois-blue">
                  Found {schedules.length} optimal schedule{schedules.length !== 1 && 's'}
                </h3>
                
                <div className="space-y-6">
                  {schedules.map((schedule, idx) => (
                    <ScheduleOption 
                      key={idx} 
                      schedule={schedule} 
                      idx={idx} 
                      selectedCourses={selectedCourses}
                      semester={semester}
                      onApplyComplete={onClose}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
