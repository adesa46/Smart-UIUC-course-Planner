import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar } from 'lucide-react';
import { usePlanStore, isPastSemester } from '../../stores/planStore';
import type { TermType } from '../../types';

interface AddSemesterModalProps {
  onClose: () => void;
}

export function AddSemesterModal({ onClose }: AddSemesterModalProps) {
  const { addSemester } = usePlanStore();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState<number>(currentYear);
  const [term, setTerm] = useState<TermType>('fall');
  const [error, setError] = useState<string | null>(null);

  const terms: { value: TermType; label: string }[] = [
    { value: 'spring', label: 'Spring' },
    { value: 'summer', label: 'Summer' },
    { value: 'fall', label: 'Fall' },
    { value: 'winter', label: 'Winter' },
  ];

  const handleAdd = () => {
    if (isPastSemester(year, term)) {
      setError("Cannot add a past semester. Planner is for planning current and future terms.");
      return;
    }
    addSemester(year, term);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-semester-title"
          className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <h2 id="add-semester-title" className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-illinois-orange" />
              Add Semester
            </h2>
            <button
              onClick={onClose}
              aria-label="Close add semester dialog"
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <div className="p-6">
            {error && (
              <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-xs font-semibold border border-red-100">
                {error}
              </div>
            )}
            <div className="mb-5">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(parseInt(e.target.value) || currentYear)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-illinois-orange focus:border-transparent transition-all font-medium text-slate-800"
                min={2000}
                max={2100}
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-slate-700 mb-2">Term</label>
              <div className="grid grid-cols-2 gap-3">
                {terms.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => setTerm(t.value)}
                    className={`py-2.5 rounded-lg border text-sm font-medium transition-all ${
                      term === t.value
                        ? 'border-illinois-orange bg-orange-50 text-illinois-orange shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleAdd}
              className="w-full bg-illinois-orange hover:bg-orange-600 text-white font-medium py-3 rounded-xl transition-all shadow-sm hover:shadow-md hover:-translate-y-0.5"
            >
              Add Semester
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
