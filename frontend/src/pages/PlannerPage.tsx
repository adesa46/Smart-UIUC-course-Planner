import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { usePlanStore, useUIStore } from '../stores';
import { Plus, GripVertical, X } from 'lucide-react';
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

interface SortableCourseCardProps {
  course: PlannedCourse;
  semesterId: number;
  onRemove: (semesterId: number, courseId: number) => void;
  onViewDetails: (course: PlannedCourse) => void;
}

function SortableCourseCard({ course, semesterId, onRemove, onViewDetails }: SortableCourseCardProps) {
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 border-green-300';
      case 'in_progress':
        return 'bg-blue-100 border-blue-300';
      default:
        return 'bg-white border-gray-200';
    }
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: isDragging ? 0.5 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={`p-3 rounded-lg border ${getStatusColor(course.status)} group cursor-pointer hover:shadow-md transition-shadow ${isDragging ? 'shadow-lg ring-2 ring-illinois-orange' : ''}`}
      onClick={() => onViewDetails(course)}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing touch-none"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4 text-gray-300 hover:text-gray-500" />
          </div>
          <div>
            <p className="font-medium text-gray-900 text-sm">
              {course.course
                ? `${course.course.subject_code} ${course.course.number}`
                : course.custom_name || 'Custom Course'}
            </p>
            <p className="text-xs text-gray-500">
              {course.credit_hours} hrs
            </p>
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove(semesterId, course.id);
          }}
          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      {course.course && (
        <p className="text-xs text-gray-500 mt-1 line-clamp-2 ml-6">
          {course.course.title}
        </p>
      )}
    </motion.div>
  );
}

function CourseCardOverlay({ course }: { course: PlannedCourse }) {
  return (
    <div className="p-3 rounded-lg border border-illinois-orange bg-illinois-orange/10 shadow-xl w-56">
      <div className="flex items-center gap-2">
        <GripVertical className="h-4 w-4 text-illinois-orange" />
        <div>
          <p className="font-medium text-gray-900 text-sm">
            {course.course
              ? `${course.course.subject_code} ${course.course.number}`
              : course.custom_name || 'Custom Course'}
          </p>
          <p className="text-xs text-gray-500">
            {course.credit_hours} hrs
          </p>
        </div>
      </div>
    </div>
  );
}

interface DroppableSemesterProps {
  semester: Semester;
  onRemoveCourse: (semesterId: number, courseId: number) => void;
  onAddCourse: (semesterId: number) => void;
  onViewCourseDetails: (course: PlannedCourse) => void;
}

function DroppableSemester({ semester, onRemoveCourse, onAddCourse, onViewCourseDetails }: DroppableSemesterProps) {
  const getTotalCredits = (sem: Semester) => {
    return sem.courses.reduce((sum, c) => sum + c.credit_hours, 0);
  };

  const getTermLabel = (term: string, year: number) => {
    const termName = term.charAt(0).toUpperCase() + term.slice(1);
    return `${termName} ${year}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      className="w-64 flex-shrink-0 bg-white rounded-lg border border-gray-200 shadow-sm"
    >
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="font-medium text-gray-900">
          {getTermLabel(semester.term, semester.year)}
        </h3>
        <p className="text-sm text-gray-500">
          {getTotalCredits(semester)} credit hours
        </p>
      </div>

      <SortableContext
        items={semester.courses.map((c) => `course-${c.id}`)}
        strategy={verticalListSortingStrategy}
      >
        <div
          className="p-2 space-y-2 min-h-[200px]"
          data-semester-id={semester.id}
        >
          <AnimatePresence mode="popLayout">
            {semester.courses.map((course) => (
              <SortableCourseCard
                key={course.id}
                course={course}
                semesterId={semester.id}
                onRemove={onRemoveCourse}
                onViewDetails={onViewCourseDetails}
              />
            ))}
          </AnimatePresence>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onAddCourse(semester.id)}
            className="w-full p-3 border-2 border-dashed border-gray-200 rounded-lg text-gray-400 hover:border-illinois-orange/50 hover:text-illinois-orange transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span className="text-sm">Add Course</span>
          </motion.button>
        </div>
      </SortableContext>
    </motion.div>
  );
}

export default function PlannerPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { activePlan, plans, loadPlan, loadPlans, createPlan, isLoading, removeCourse, moveCourse, error, clearError } = usePlanStore();
  const { openModal } = useUIStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlanName, setNewPlanName] = useState('My Plan');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeCourse, setActiveCourse] = useState<PlannedCourse | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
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

  const handleAddCourse = (semesterId: number) => {
    openModal('addCourse', { semesterId });
  };

  const handleViewCourseDetails = (course: PlannedCourse) => {
    openModal('courseDetail', {
      course: course.course,
      customName: course.custom_name
    });
  };

  const findCourseAndSemester = (courseIdStr: string) => {
    if (!activePlan) return null;
    const courseId = parseInt(courseIdStr.replace('course-', ''));
    for (const semester of activePlan.semesters) {
      const course = semester.courses.find((c) => c.id === courseId);
      if (course) {
        return { course, semester };
      }
    }
    return null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    const result = findCourseAndSemester(active.id as string);
    if (result) {
      setActiveCourse(result.course);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over || !activePlan) return;

    const activeIdStr = active.id as string;
    const overIdStr = over.id as string;

    const activeResult = findCourseAndSemester(activeIdStr);
    if (!activeResult) return;

    let targetSemesterId: number | null = null;

    if (overIdStr.startsWith('course-')) {
      const overResult = findCourseAndSemester(overIdStr);
      if (overResult) {
        targetSemesterId = overResult.semester.id;
      }
    }

    if (targetSemesterId && targetSemesterId !== activeResult.semester.id) {
      moveCourse(activeResult.semester.id, targetSemesterId, activeResult.course.id);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveCourse(null);

    if (!over || !activePlan) return;

    const activeIdStr = active.id as string;
    const overIdStr = over.id as string;

    if (activeIdStr === overIdStr) return;

    const activeResult = findCourseAndSemester(activeIdStr);
    if (!activeResult) return;

    let targetSemesterId: number | null = null;

    if (overIdStr.startsWith('course-')) {
      const overResult = findCourseAndSemester(overIdStr);
      if (overResult) {
        targetSemesterId = overResult.semester.id;
      }
    }

    if (targetSemesterId && targetSemesterId !== activeResult.semester.id) {
      moveCourse(activeResult.semester.id, targetSemesterId, activeResult.course.id);
    }
  };

  const getTotalCredits = (semester: Semester) => {
    return semester.courses.reduce((sum, c) => sum + c.credit_hours, 0);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="rounded-full h-8 w-8 border-b-2 border-illinois-orange"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Create Plan Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-xl p-6 w-full max-w-md mx-4 shadow-xl"
            >
              <h2 className="text-xl font-semibold mb-4">Create Your First Plan</h2>
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => {
                  setNewPlanName(e.target.value);
                  if (error) clearError();
                }}
                placeholder="Plan name"
                className={`w-full px-4 py-2 border rounded-lg mb-2 focus:outline-none focus:ring-2 focus:ring-illinois-orange ${error ? 'border-red-500' : 'border-gray-300'}`}
              />
              {error && (
                <p className="text-red-500 text-sm mb-4">{error}</p>
              )}
              <div className="flex gap-3 justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/account')}
                  className="px-4 py-2 text-gray-600 hover:text-gray-900"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCreatePlan}
                  className="px-4 py-2 bg-illinois-orange text-white rounded-lg hover:bg-illinois-orange-dark"
                >
                  Create Plan
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {activePlan && (
        <main className="h-[calc(100vh-64px)] flex flex-col">
          {/* Plan Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between px-4 py-3 bg-white border-b"
          >
            <h1 className="text-lg font-semibold text-gray-900">{activePlan.name}</h1>
            <div className="text-sm text-gray-500">
              Total Credits: {activePlan.semesters.reduce((sum, s) => sum + getTotalCredits(s), 0)}
            </div>
          </motion.div>

          {/* Semester Grid with DnD */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="flex-1 overflow-x-auto">
              <div className="flex gap-4 p-4 min-w-max">
                {activePlan.semesters
                  .sort((a, b) => a.sort_order - b.sort_order)
                  .map((semester, index) => (
                    <motion.div
                      key={semester.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <DroppableSemester
                        semester={semester}
                        onRemoveCourse={handleRemoveCourse}
                        onAddCourse={handleAddCourse}
                        onViewCourseDetails={handleViewCourseDetails}
                      />
                    </motion.div>
                  ))}

                {/* Add Semester Button */}
                <motion.button
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-64 flex-shrink-0 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 hover:border-illinois-orange/50 hover:bg-illinois-orange/5 transition-colors flex flex-col items-center justify-center gap-2 min-h-[300px]"
                >
                  <Plus className="h-6 w-6 text-gray-400" />
                  <span className="text-sm text-gray-500">Add Semester</span>
                </motion.button>
              </div>
            </div>

            <DragOverlay>
              {activeId && activeCourse ? (
                <CourseCardOverlay course={activeCourse} />
              ) : null}
            </DragOverlay>
          </DndContext>
        </main>
      )}
    </div>
  );
}
