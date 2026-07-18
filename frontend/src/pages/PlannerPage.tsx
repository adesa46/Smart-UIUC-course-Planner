import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { usePlanStore, useUIStore } from '../stores';
import { Plus, MoreHorizontal, GripVertical, X, Check, Clock, BookOpen, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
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
import { OptimizerModal } from '../components/planner/OptimizerModal';
import { AddSemesterModal } from '../components/planner/AddSemesterModal';
import { AddCourseModal } from '../components/planner/AddCourseModal';
import { CourseDetailsModal } from '../components/planner/CourseDetailsModal';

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

  if (allCompleted) return 'border-t-emerald-500';
  if (hasInProgress) return 'border-t-amber-400';
  if (hasCompleted) return 'border-t-emerald-400';
  return 'border-t-slate-300';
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
      className={`group mx-3 mb-2 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_8px_rgba(15,23,42,.04)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md ${isDragging ? 'z-50' : ''}`}
    >
      <div
        className="flex cursor-pointer items-start gap-2.5 px-3 py-3.5 transition-colors hover:bg-slate-50/70"
        onClick={() => onViewDetails(course)}
      >
        {/* Drag Handle */}
        <div
          {...attributes}
          {...listeners}
          className="mt-0.5 cursor-grab touch-none opacity-40 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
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
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${getStatusStyle(course.status)} transition-colors hover:ring-2 hover:ring-slate-200`}
          title={`Status: ${getStatusLabel(course.status)}. Click to change.`}
        >
          {getStatusIcon(course.status)}
        </button>

        {/* Course Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-extrabold tracking-tight text-slate-950">{courseCode}</span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-slate-400">{creditLabel}</span>
          </div>
          {courseTitle && (
            <p className="mt-1 truncate text-[11px] leading-snug text-slate-500">{courseTitle}</p>
          )}
          {course.selected_sections && course.selected_sections.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {course.selected_sections.map((sec, i) => (
                <span key={i} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                  {sec.type_code || sec.section_number} {sec.section_number || sec.crn}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Remove Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(semesterId, course.id);
          }}
          className="mt-0.5 rounded-lg p-1 text-slate-300 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
          aria-label={`Remove ${courseCode}`}
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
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
    <div className="w-64 rounded-2xl border border-illinois-orange/40 bg-white px-4 py-3 shadow-2xl shadow-slate-950/20">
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
// ─── Semester Optimizer Helper ───────────────────────────────────────────────
const isSemesterOptimizable = (semester: Semester) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const month = now.getMonth();
  
  // 0-4: Spring, 5-7: Summer, 8-11: Fall
  const currentTermIdx = month < 5 ? 0 : month < 8 ? 1 : 2;
  const terms = ['spring', 'summer', 'fall', 'winter'];
  
  const currentTermValue = currentYear * 4 + currentTermIdx;
  const termIdx = terms.indexOf(semester.term);
  const semValue = semester.year * 4 + termIdx;
  
  // Allow current and next semester
  return semValue === currentTermValue || semValue === currentTermValue + 1;
};

// ─── Semester Column ───────────────────────────────────────────────
interface SemesterColumnProps {
  semester: Semester;
  onRemoveCourse: (semesterId: number, courseId: number) => void;
  onAddCourse: (semester: Semester) => void;
  onViewCourseDetails: (course: PlannedCourse) => void;
  onCycleStatus: (courseId: number) => void;
  onRemoveSemester?: (semesterId: number) => void;
  onOptimize: (semester: Semester) => void;
  index: number;
}

function SemesterColumn({
  semester,
  onRemoveCourse,
  onAddCourse,
  onViewCourseDetails,
  onCycleStatus,
  onRemoveSemester,
  onOptimize,
  index,
}: SemesterColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: `semester-${semester.id}` });
  const [showMenu, setShowMenu] = useState(false);
  const totalCredits = semester.courses.reduce((sum, c) => sum + c.credit_hours, 0);
  const termLabel = semester.term.charAt(0).toUpperCase() + semester.term.slice(1);
  const accentClass = getColumnAccent(semester);

  return (
    <motion.div
      ref={setNodeRef}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className={`group flex w-[min(21rem,calc(100vw-2rem))] flex-shrink-0 flex-col overflow-visible rounded-[24px] border border-t-4 bg-slate-100/90 shadow-[0_12px_35px_-18px_rgba(15,23,42,.35)] backdrop-blur ${isOver ? 'border-illinois-orange ring-4 ring-orange-100' : 'border-x-slate-200 border-b-slate-200'} ${accentClass} transition-all sm:w-[292px]`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between px-4 pb-3 pt-4">
        <div>
          <h3 className="text-sm font-extrabold tracking-tight text-slate-900">{termLabel} {semester.year}</h3>
          <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-[.1em] tabular-nums text-slate-400">
            {totalCredits} {totalCredits === 1 ? 'hour' : 'hours'}
          </span>
        </div>
        {/* Semester Header Actions */}
        <div className="flex items-center gap-1 transition-opacity">
          {isSemesterOptimizable(semester) && (
            <button 
              onClick={() => onOptimize(semester)}
              className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-600 transition hover:scale-105 hover:bg-amber-200"
              title="Magic Optimize Schedule"
            >
              <Zap className="h-4 w-4" />
            </button>
          )}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="grid h-8 w-8 place-items-center rounded-xl text-slate-400 transition-colors hover:bg-white hover:text-slate-700"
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
      </div>

      {/* Course List */}
      <SortableContext
        items={semester.courses.map((c) => `course-${c.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div className="min-h-24 flex-1 py-1" data-semester-id={semester.id}>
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
        onClick={() => onAddCourse(semester)}
        className="mx-3 mb-3 mt-1 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white/50 px-3 py-2.5 text-[11px] font-bold text-slate-400 transition hover:border-illinois-orange/50 hover:bg-orange-50 hover:text-illinois-orange"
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
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    activePlan, plans, loadPlan, loadPlans, createPlan, isLoading,
    removeCourse, moveCourse, updateCourseStatus, removeSemester,
    error, clearError,
  } = usePlanStore();
  const { openModal, activeModal, modalData, closeModal } = useUIStore();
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
    if (!planId && searchParams.get('new') !== '1' && plans.length > 0 && !isLoading) {
      navigate(`/planner/${plans[0].id}`, { replace: true });
    }
  }, [planId, plans, isLoading, navigate, searchParams]);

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

  const onAddCourse = (semester: Semester) => {
    openModal('addCourse', { semester });
  };

  const onOptimize = (semester: Semester) => {
    openModal('optimizer', { semester });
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
    openModal('addSemester');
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
    if (overIdStr.startsWith('semester-')) {
      const targetId = parseInt(overIdStr.replace('semester-', ''));
      if (targetId !== activeResult.semester.id) {
        void moveCourse(activeResult.semester.id, targetId, activeResult.course.id);
      }
      return;
    }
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
    if (overIdStr.startsWith('semester-')) {
      const targetId = parseInt(overIdStr.replace('semester-', ''));
      if (targetId !== activeResult.semester.id) {
        void moveCourse(activeResult.semester.id, targetId, activeResult.course.id);
      }
      return;
    }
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
  const completedCredits = activePlan
    ? activePlan.semesters.reduce((sum, semester) => sum + semester.courses.filter((course) => course.status === 'completed').reduce((credits, course) => credits + course.credit_hours, 0), 0)
    : 0;
  const shouldShowCreateModal = showCreateModal || searchParams.get('new') === '1' || (!planId && plans.length === 0 && !isLoading);

  // ─── Loading State ────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="min-h-screen bg-planner-bg">
        <Header />
        <div id="main-content" tabIndex={-1} className="flex h-[calc(100vh-72px)] items-center justify-center">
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
        {shouldShowCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md rounded-[28px] border border-white/60 bg-white p-7 shadow-2xl shadow-slate-950/25"
            >
              <p className="mb-2 text-[10px] font-black uppercase tracking-[.18em] text-illinois-orange">New workspace</p>
              <h2 className="mb-1 text-2xl font-black tracking-tight">Create your course plan</h2>
              <p className="mb-6 text-sm text-slate-500">Give your roadmap a name. You can change it later.</p>
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => {
                  setNewPlanName(e.target.value);
                  if (error) clearError();
                }}
                placeholder="Plan name"
                className={`mb-2 w-full rounded-2xl border bg-slate-50 px-4 py-3.5 text-sm font-semibold outline-none focus:bg-white focus:ring-4 focus:ring-orange-100 ${error ? 'border-red-400' : 'border-slate-200 focus:border-illinois-orange'}`}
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
                  className="rounded-xl bg-illinois-orange px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-orange-500/20 transition hover:-translate-y-0.5 hover:bg-illinois-orange-dark"
                >
                  Create Plan
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {Boolean(activePlan) && activePlan ? (
        <main id="main-content" tabIndex={-1} className="flex h-[calc(100vh-72px)] flex-col">
          {/* Plan Toolbar */}
          <div className="flex flex-col gap-4 border-b border-slate-200/80 bg-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between lg:px-8">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.18em] text-illinois-orange">Academic roadmap</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <h1 className="text-2xl font-black tracking-[-.035em] text-slate-950">{activePlan.name}</h1>
                <span className="text-xs font-medium text-slate-400">{activePlan.semesters.length} semesters</span>
              </div>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto">
              <div className="rounded-2xl bg-slate-100 px-4 py-2"><p className="text-[9px] font-black uppercase tracking-wider text-slate-400">Mapped</p><p className="text-sm font-black text-slate-800">{totalCredits} hrs</p></div>
              <div className="rounded-2xl bg-emerald-50 px-4 py-2"><p className="text-[9px] font-black uppercase tracking-wider text-emerald-500">Completed</p><p className="text-sm font-black text-emerald-800">{completedCredits} hrs</p></div>
              <div className="hidden items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-[10px] font-bold text-slate-400 lg:flex"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-emerald-500" /> Done</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-amber-400" /> Active</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-full bg-slate-300" /> Planned</span></div>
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
            <div className="planner-canvas planner-scroll flex-1 overflow-x-auto">
              <div className="flex min-w-max items-start gap-4 p-5 pb-28 lg:p-8 lg:pb-28">
                {activePlan.semesters
                  .slice()
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((semester, index) => (
                    <SemesterColumn
                      key={semester.id}
                      semester={semester}
                      index={index}
                      onRemoveCourse={handleRemoveCourse}
                      onAddCourse={onAddCourse}
                      onViewCourseDetails={handleViewCourseDetails}
                      onCycleStatus={handleCycleStatus}
                      onRemoveSemester={activePlan.semesters.length > 1 ? removeSemester : undefined}
                      onOptimize={onOptimize}
                    />
                  ))}

                {/* Removed Add Semester Column */}
              </div>
            </div>

            <DragOverlay>
              {activeId && activeCourse ? <CourseCardOverlay course={activeCourse} /> : null}
            </DragOverlay>
          </DndContext>

          {/* Floating Add Semester Button */}
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleAddSemester}
            className="fixed bottom-6 right-5 z-40 flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3.5 text-sm font-extrabold text-white shadow-2xl shadow-slate-950/25 transition-all hover:bg-illinois-orange sm:bottom-8 sm:right-8"
          >
            <Plus className="h-5 w-5" />
            <span>Add Semester</span>
          </motion.button>
          {/* Schedule Optimizer Instructions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="fixed bottom-6 left-5 z-40 hidden max-w-[360px] rounded-2xl bg-slate-900 p-5 text-white shadow-2xl shadow-slate-950/20 sm:block md:left-8 md:max-w-md"
          >
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-400/20 text-yellow-400">
                <Zap className="h-5 w-5" fill="currentColor" />
              </div>
              <div className="text-sm">
                <p className="mb-1.5 font-extrabold tracking-wide text-white uppercase">Schedule Optimizer</p>
                <p className="font-medium leading-relaxed text-slate-300">
                  Click the yellow <Zap className="inline h-4 w-4 text-yellow-400 pb-0.5" /> icon on a semester to instantly transform your planned courses into a conflict-free schedule optimized for maximum GPA.
                </p>
              </div>
            </div>
          </motion.div>
          
        </main>
      ) : null}
      {activeModal === 'optimizer' && Boolean(modalData.semester) && (
        <OptimizerModal
          semester={modalData.semester as Semester}
          onClose={closeModal}
        />
      )}
      {activeModal === 'addSemester' && (
        <AddSemesterModal onClose={closeModal} />
      )}
      <AddCourseModal />
      <CourseDetailsModal />
    </div>
  );
}
