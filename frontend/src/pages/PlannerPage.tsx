import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { usePlanStore, useUIStore } from '../stores';
import { Plus, MoreHorizontal, GripVertical, X, Check, Clock, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Semester, PlannedCourse } from '../types';

// ─── Status helpers ────────────────────────────────────────────────
function getStatusIcon(status: string) {
  switch (status) {
    case 'completed':
      return <Check className="h-3.5 w-3.5" />;
    case 'in_progress':
      return <Clock className="h-3.5 w-3.5" />;
    default:
      return <BookOpen className="h-3.5 w-3.5" />;
  }
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'completed':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    case 'in_progress':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    default:
      return 'bg-slate-100 text-slate-500 border-slate-200';
  }
}

function getStatusLabel(status: string) {
  switch (status) {
    case 'completed': return 'Completed';
    case 'in_progress': return 'In Progress';
    default: return 'Planned';
  }
}

function getColumnAccent(semester: Semester) {
  const hasCompleted = semester.courses.some(c => c.status === 'completed');
  const allCompleted = semester.courses.length > 0 && semester.courses.every(c => c.status === 'completed');
  const hasInProgress = semester.courses.some(c => c.status === 'in_progress');

  if (allCompleted) return 'border-l-emerald-500';
  if (hasInProgress) return 'border-l-amber-400';
  if (hasCompleted) return 'border-l-emerald-400';
  return 'border-l-slate-300';
}

// ─── Sortable Course Row ───────────────────────────────────────────
interface SortableCourseRowProps {
  course: PlannedCourse;
  semesterId: number;
  onRemove: (semesterId: number, courseId: number) => void;
  onViewDetails: (course: PlannedCourse) => void;
  onCycleStatus: (courseId: number) => void;
}

function SortableCourseRow({ course, semesterId, onRemove, onViewDetails, onCycleStatus }: SortableCourseRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `course-${course.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const courseCode = course.custom_name || (course.course
    ? `${course.course.subject_code} ${course.course.number}`
    : 'Custom Course');

  const courseTitle = course.course?.title || '';
  const creditLabel = course.credit_hours === 1 ? '1 hr' : `${course.credit_hours} hrs`;

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: isDragging ? 0.4 : 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0 }}
      transition={{ duration: 0.15 }}
      className={`group border-b border-slate-100 last:border-b-0 ${isDragging ? 'z-50' : ''}`}
    >
      <div
        className="flex items-start gap-2 px-3 py-2.5 hover:bg-slate-50/80 transition-colors cursor-pointer"
        onClick={() => onViewDetails(course)}
      >
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab active:cursor-grabbing touch-none opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-3.5 w-3.5 text-slate-300" />
        </div>

        {/* Status Indicator */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onCycleStatus(course.id);
          }}
          className={`mt-0.5 flex items-center justify-center w-5 h-5 rounded-full border ${getStatusStyle(course.status)} transition-colors hover:ring-2 hover:ring-offset-1 hover:ring-slate-200`}
          title={`Status: ${getStatusLabel(course.status)}. Click to change.`}
        >
          {getStatusIcon(course.status)}
        </button>

        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-sm text-slate-900 tracking-tight">{courseCode}</span>
            <span className="text-xs text-slate-400 tabular-nums">{creditLabel}</span>
          </div>
          {courseTitle && (
            <p className="text-xs text-slate-500 leading-snug mt-0.5 truncate">{courseTitle}</p>
          )}
        </div>

        {/* Remove Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(semesterId, course.id);
          }}
          className="mt-0.5 opacity-0 group-hover:opacity-100 p-0.5 text-slate-300 hover:text-red-500 transition-all"
          title="Remove course"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Drag Overlay Card ─────────────────────────────────────────────
function CourseCardOverlay({ course }: { course: PlannedCourse }) {
  const courseCode = course.custom_name || (course.course
    ? `${course.course.subject_code} ${course.course.number}`
    : 'Custom Course');

  return (
    <div className="bg-white rounded-lg border border-illinois-orange/40 shadow-xl px-4 py-3 w-56">
      <div className="flex items-center gap-2">
        <div className={`flex items-center justify-center w-5 h-5 rounded-full border ${getStatusStyle(course.status)}`}>
          {getStatusIcon(course.status)}
        </div>
        <div>
          <p className="font-semibold text-sm text-slate-900">{courseCode}</p>
          <p className="text-xs text-slate-400">{course.credit_hours} hrs</p>
        </div>
      </div>
    </div>
  );
}

// ─── Semester Column ───────────────────────────────────────────────
interface SemesterColumnProps {
  semester: Semester;
  onRemoveCourse: (semesterId: number, courseId: number) => void;
  onAddCourse: (semester: Semester) => void;
  onViewCourseDetails: (course: PlannedCourse) => void;
  onCycleStatus: (courseId: number) => void;
  onRemoveSemester?: (semesterId: number) => void;
  index: number;
}

function SemesterColumn({
  semester,
  onRemoveCourse,
  onAddCourse,
  onViewCourseDetails,
  onCycleStatus,
  onRemoveSemester,
  index,
}: SemesterColumnProps) {
  const [showMenu, setShowMenu] = useState(false);
  const totalCredits = semester.courses.reduce((sum, c) => sum + c.credit_hours, 0);
  const termLabel = semester.term.charAt(0).toUpperCase() + semester.term.slice(1);
  const accentClass = getColumnAccent(semester);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className={`w-60 flex-shrink-0 bg-white rounded-lg border border-slate-200 border-l-4 ${accentClass} shadow-sm flex flex-col`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-slate-100">
        <div className="flex items-baseline gap-2">
          <h3 className="font-semibold text-sm text-slate-800">{termLabel} {semester.year}</h3>
          <span className="text-xs text-slate-400 tabular-nums">
            {totalCredits} {totalCredits === 1 ? 'hour' : 'hours'}
          </span>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded hover:bg-slate-100 transition-colors"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-8 z-50 bg-white border border-slate-200 rounded-lg shadow-lg py-1 w-40">
                <button
                  onClick={() => {
                    setShowMenu(false);
                    onAddCourse(semester);
                  }}
                  className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Add Course
                </button>
                {onRemoveSemester && (
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      if (confirm(`Remove ${termLabel} ${semester.year}? All courses in it will be removed.`)) {
                        onRemoveSemester(semester.id);
                      }
                    }}
                    className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    Remove Semester
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Course List */}
      <SortableContext
        items={semester.courses.map((c) => `course-${c.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex-1" data-semester-id={semester.id}>
          <AnimatePresence mode="popLayout">
            {semester.courses.map((course) => (
              <SortableCourseRow
                key={course.id}
                course={course}
                semesterId={semester.id}
                onRemove={onRemoveCourse}
                onViewDetails={onViewCourseDetails}
                onCycleStatus={onCycleStatus}
              />
            ))}
          </AnimatePresence>
        </div>
      </SortableContext>

      {/* Add Course Button */}
      <button
        onClick={() => onAddCourse(semester.id)}
        className="flex items-center gap-1.5 px-3 py-2.5 text-xs text-slate-400 hover:text-illinois-orange hover:bg-orange-50/50 transition-colors border-t border-slate-100"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>Add Course</span>
      </button>
    </motion.div>
  );
}

// ─── Main Planner Page ─────────────────────────────────────────────
export default function PlannerPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const {
    activePlan, plans, loadPlan, loadPlans, createPlan, isLoading,
    removeCourse, moveCourse, updateCourseStatus, removeSemester, addSemester,
    error, clearError,
  } = usePlanStore();
  const { openModal } = useUIStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlanName, setNewPlanName] = useState('My Plan');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeCourse, setActiveCourse] = useState<PlannedCourse | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (planId) {
      loadPlan(parseInt(planId));
    } else {
      loadPlans();
    }
  }, [planId, loadPlan, loadPlans]);

  useEffect(() => {
    if (!planId && plans.length > 0 && !isLoading) {
      navigate(`/planner/${plans[0].id}`, { replace: true });
    } else if (!planId && plans.length === 0 && !isLoading) {
      setShowCreateModal(true);
    }
  }, [planId, plans, isLoading, navigate]);

  const handleCreatePlan = async () => {
    try {
      const plan = await createPlan({ name: newPlanName });
      setShowCreateModal(false);
      navigate(`/planner/${plan.id}`);
    } catch (error) {
      console.error('Failed to create plan:', error);
    }
  };

  const handleRemoveCourse = async (semesterId: number, courseId: number) => {
    if (confirm('Remove this course?')) {
      await removeCourse(semesterId, courseId);
    }
  };

  const handleAddCourse = (semester: Semester) => {
    openModal('addCourse', { semesterId: semester.id, year: semester.year, term: semester.term });
  };

  const handleViewCourseDetails = (course: PlannedCourse) => {
    openModal('courseDetail', { course: course.course, customName: course.custom_name });
  };

  const handleCycleStatus = (courseId: number) => {
    if (!activePlan) return;
    for (const sem of activePlan.semesters) {
      const course = sem.courses.find(c => c.id === courseId);
      if (course) {
        const statusOrder = ['planned', 'in_progress', 'completed'] as const;
        const currentIdx = statusOrder.indexOf(course.status);
        const nextStatus = statusOrder[(currentIdx + 1) % statusOrder.length];
        updateCourseStatus(courseId, nextStatus);
        break;
      }
    }
  };

  const handleAddSemester = () => {
    if (!activePlan) return;
    const lastSem = activePlan.semesters[activePlan.semesters.length - 1];
    let nextYear = lastSem ? lastSem.year : new Date().getFullYear();
    let nextTerm: 'fall' | 'spring' = lastSem?.term === 'fall' ? 'spring' : 'fall';
    if (lastSem?.term === 'fall') nextYear++;
    addSemester(nextYear, nextTerm);
  };

  // ─── DnD Handlers ─────────────────────────────────────────────
  const findCourseAndSemester = (courseIdStr: string) => {
    if (!activePlan) return null;
    const courseId = parseInt(courseIdStr.replace('course-', ''));
    for (const semester of activePlan.semesters) {
      const course = semester.courses.find((c) => c.id === courseId);
      if (course) return { course, semester };
    }
    return null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
    const result = findCourseAndSemester(event.active.id as string);
    if (result) setActiveCourse(result.course);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || !activePlan) return;
    const activeResult = findCourseAndSemester(active.id as string);
    if (!activeResult) return;
    const overIdStr = over.id as string;
    if (overIdStr.startsWith('course-')) {
      const overResult = findCourseAndSemester(overIdStr);
      if (overResult && overResult.semester.id !== activeResult.semester.id) {
        moveCourse(activeResult.semester.id, overResult.semester.id, activeResult.course.id);
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveCourse(null);
    if (!over || !activePlan) return;
    if ((active.id as string) === (over.id as string)) return;
    const activeResult = findCourseAndSemester(active.id as string);
    if (!activeResult) return;
    const overIdStr = over.id as string;
    if (overIdStr.startsWith('course-')) {
      const overResult = findCourseAndSemester(overIdStr);
      if (overResult && overResult.semester.id !== activeResult.semester.id) {
        moveCourse(activeResult.semester.id, overResult.semester.id, activeResult.course.id);
      }
    }
  };

  const totalCredits = activePlan
    ? activePlan.semesters.reduce((sum, s) => sum + s.courses.reduce((cs, c) => cs + c.credit_hours, 0), 0)
    : 0;

  // ─── Loading State ────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-planner-bg">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="rounded-full h-8 w-8 border-2 border-illinois-orange border-t-transparent"
          />
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-planner-bg">
      <Header />

      {/* Create Plan Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl"
            >
              <h2 className="text-xl font-semibold mb-1">Create Your Course Plan</h2>
              <p className="text-sm text-slate-500 mb-5">Give your plan a name to get started.</p>
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => {
                  setNewPlanName(e.target.value);
                  if (error) clearError();
                }}
                placeholder="Plan name"
                className={`w-full px-4 py-2.5 border rounded-lg mb-2 text-sm focus:outline-none focus:ring-2 focus:ring-illinois-orange ${error ? 'border-red-400' : 'border-slate-300'}`}
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleCreatePlan()}
              />
              {error && <p className="text-red-500 text-xs mb-3">{error}</p>}
              <div className="flex gap-3 justify-end mt-4">
                <button
                  onClick={() => navigate('/account')}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreatePlan}
                  className="px-5 py-2 text-sm bg-illinois-orange text-white rounded-lg hover:bg-illinois-orange-dark transition-colors font-medium"
                >
                  Create Plan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {activePlan && (
        <main className="h-[calc(100vh-64px)] flex flex-col">
          {/* Plan Toolbar */}
          <div className="flex items-center justify-between px-5 py-3 bg-white border-b border-slate-200">
            <div className="flex items-baseline gap-3">
              <h1 className="text-base font-semibold text-slate-900">{activePlan.name}</h1>
              <span className="text-xs text-slate-400">
                {activePlan.semesters.length} semesters · {totalCredits} total hours
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-3 text-xs text-slate-400 mr-4">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  Completed
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                  In Progress
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" />
                  Planned
                </span>
              </div>
            </div>
          </div>

          {/* Semester Grid */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="flex-1 overflow-x-auto planner-scroll">
              <div className="flex gap-3 p-4 min-w-max items-start">
                {activePlan.semesters
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((semester, index) => (
                    <SemesterColumn
                      key={semester.id}
                      semester={semester}
                      index={index}
                      onRemoveCourse={handleRemoveCourse}
                      onAddCourse={handleAddCourse}
                      onViewCourseDetails={handleViewCourseDetails}
                      onCycleStatus={handleCycleStatus}
                      onRemoveSemester={activePlan.semesters.length > 1 ? removeSemester : undefined}
                    />
                  ))}

                {/* Add Semester Column */}
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={handleAddSemester}
                  className="w-60 flex-shrink-0 bg-white/60 rounded-lg border-2 border-dashed border-slate-200 hover:border-illinois-orange/40 hover:bg-orange-50/30 transition-all flex flex-col items-center justify-center gap-2 min-h-[160px] cursor-pointer"
                >
                  <Plus className="h-5 w-5 text-slate-400" />
                  <span className="text-xs text-slate-400 font-medium">Add Semester</span>
                </motion.button>
              </div>
            </div>

            <DragOverlay>
              {activeId && activeCourse ? <CourseCardOverlay course={activeCourse} /> : null}
            </DragOverlay>
          </DndContext>
        </main>
      )}
    </div>
  );
}
