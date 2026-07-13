import { useState } from 'react';
import { Clock, Star, Check } from 'lucide-react';
import { usePlanStore } from '../../stores/planStore';
import type { PlannedCourse, Semester } from '../../types';
import type { OptimizedMeeting, OptimizedSchedule, OptimizedSection } from '../../api/optimizer';

interface ScheduleOptionProps {
  schedule: OptimizedSchedule;
  idx: number;
  selectedCourses: PlannedCourse[];
  semester: Semester;
  onApplyComplete: () => void;
}

export function ScheduleOption({ schedule, idx, selectedCourses, semester, onApplyComplete }: ScheduleOptionProps) {
  const updateCourse = usePlanStore(state => state.updateCourse);
  const [selectedLinked, setSelectedLinked] = useState<Record<string, OptimizedSection>>({});
  const [error, setError] = useState<string | null>(null);

  // Parse time for conflict checking
  const parseTime = (timeStr: string) => {
    if (!timeStr || timeStr === 'ARRANGED') return null;
    try {
      const match = timeStr.match(/(\d+):(\d+)\s+(AM|PM)/i);
      if (!match) return null;
      const [, h, m, ampm] = match;
      let hour = parseInt(h);
      if (ampm.toUpperCase() === 'PM' && hour !== 12) hour += 12;
      if (ampm.toUpperCase() === 'AM' && hour === 12) hour = 0;
      return hour * 60 + parseInt(m);
    } catch {
      return null;
    }
  };

  const timesOverlap = (m1: OptimizedMeeting, m2: OptimizedMeeting) => {
    if (!m1.start_time || !m1.end_time || !m1.days_of_week || 
        !m2.start_time || !m2.end_time || !m2.days_of_week) return false;
    
    // Check days
    const days1 = m1.days_of_week.split('');
    const days2 = m2.days_of_week.split('');
    if (!days1.some((d: string) => days2.includes(d))) return false;

    // Check times
    const start1 = parseTime(m1.start_time);
    const end1 = parseTime(m1.end_time);
    const start2 = parseTime(m2.start_time);
    const end2 = parseTime(m2.end_time);

    if (start1 === null || end1 === null || start2 === null || end2 === null) return false;

    return Math.max(start1, start2) < Math.min(end1, end2);
  };

  const isConflict = (section1: OptimizedSection, section2: OptimizedSection) => {
    const m1 = section1.meetings || [];
    const m2 = section2.meetings || [];
    for (const meet1 of m1) {
      for (const meet2 of m2) {
        if (timesOverlap(meet1, meet2)) return true;
      }
    }
    return false;
  };

  const checkConflict = (courseId: number, typeCode: string, section: OptimizedSection) => {
    // Check against primary sections
    for (const primary of schedule.sections) {
      if (primary.course_id === courseId && primary.crn === section.crn) continue; // Same section
      if (isConflict(primary, section)) return true;
    }

    // Check against other selected linked sections
    for (const [key, selectedSec] of Object.entries(selectedLinked)) {
      const [cId, tCode] = key.split('_');
      if (parseInt(cId) === courseId && tCode === typeCode) continue; // Same slot
      if (isConflict(selectedSec, section)) return true;
    }
    
    return false;
  };

  const handleSelectLinked = (courseId: number, typeCode: string, sectionIdStr: string, availableSections: OptimizedSection[]) => {
    setError(null);
    if (!sectionIdStr) {
      const newLinked = { ...selectedLinked };
      delete newLinked[`${courseId}_${typeCode}`];
      setSelectedLinked(newLinked);
      return;
    }

    const section = availableSections.find(s => s.id.toString() === sectionIdStr);
    if (!section) return;
    if (section && checkConflict(courseId, typeCode, section)) {
      setError(`Cannot select ${section.section_number || section.crn} due to a time conflict with another class.`);
      return;
    }

    setSelectedLinked({
      ...selectedLinked,
      [`${courseId}_${typeCode}`]: section
    });
  };

  const handleApply = async () => {
    // For each course in the schedule, save the primary section + selected secondary sections
    for (const primary of schedule.sections) {
      // Find the PlannedCourse to update
      const plannedCourse = selectedCourses.find(
        c => c.course?.subject_code === primary.course_subject && c.course?.number === primary.course_number
      );
      if (!plannedCourse) continue;

      const sectionsToSave = [primary];
      
      // Add secondary sections for this course
      if (primary.linked_sections) {
        for (const typeCode of Object.keys(primary.linked_sections)) {
          const selected = selectedLinked[`${primary.course_id}_${typeCode}`];
          if (selected) {
            sectionsToSave.push(selected);
          }
        }
      }

      await updateCourse(semester.id, plannedCourse.id, {
        selected_sections: sectionsToSave
      });
    }

    onApplyComplete();
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
        <span className="font-semibold text-slate-700 flex items-center gap-2">
          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-illinois-blue text-white text-xs">
            {idx + 1}
          </span>
          Option {idx + 1}
        </span>
        <button
          onClick={handleApply}
          className="px-3 py-1.5 bg-illinois-orange text-white text-sm font-medium rounded-lg hover:bg-[#E84A1C] transition-colors flex items-center gap-1.5"
        >
          <Check className="w-4 h-4" />
          Apply to Schedule
        </button>
      </div>
      
      {error && (
        <div className="px-5 py-2 bg-rose-50 text-rose-600 text-sm border-b border-rose-100 font-medium">
          {error}
        </div>
      )}
      
      <div className="p-5">
        <div className="space-y-4">
          {schedule.sections.map((section, sIdx) => (
            <div key={sIdx} className="flex gap-4 p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
              <div className="w-1/3">
                <h4 className="font-semibold text-illinois-blue">
                  {section.course_subject} {section.course_number}
                </h4>
                <div className="text-xs text-slate-500 mt-1 flex flex-col gap-1">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600 font-medium">{section.section_number || 'Primary'}</span>
                      <span>CRN: {section.crn}</span>
                    </div>
                    <span className={`text-[10px] font-bold ${section.enrollment_status === 'Closed' ? 'text-red-500' : 'text-emerald-600'}`}>
                      {section.enrollment_status || 'Open'}
                    </span>
                  </div>
                  
                  {/* Linked Sections Dropdowns */}
                  {section.linked_sections && Object.entries(section.linked_sections).map(([typeCode, linkedSecs]) => (
                    <div key={typeCode} className="mt-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        Select {typeCode}
                      </label>
                      <select 
                        className="w-full text-xs p-1.5 border border-slate-200 rounded focus:border-illinois-blue focus:ring-1 focus:ring-illinois-blue outline-none"
                        value={selectedLinked[`${section.course_id}_${typeCode}`]?.id?.toString() || ''}
                        onChange={(e) => handleSelectLinked(section.course_id, typeCode, e.target.value, linkedSecs)}
                      >
                        <option value="">-- Choose {typeCode} --</option>
                        {linkedSecs.map((ls) => (
                          <option key={ls.id} value={ls.id.toString()}>
                            {ls.section_number || ls.crn} [{ls.enrollment_status || 'Open'}] ({ls.meetings?.[0]?.start_time || 'TBA'} - {ls.meetings?.[0]?.days_of_week || 'TBA'})
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="w-2/3 space-y-2">
                {/* Primary Meetings */}
                {section.meetings?.map((meeting, mIdx) => (
                  <MeetingBlock key={`m_${mIdx}`} meeting={meeting} section={section} />
                ))}
                
                {/* Secondary Selected Meetings */}
                {section.linked_sections && Object.keys(section.linked_sections).map(typeCode => {
                  const selected = selectedLinked[`${section.course_id}_${typeCode}`];
                  if (!selected) return null;
                  return selected.meetings?.map((meeting, mIdx) => (
                     <MeetingBlock key={`ls_${typeCode}_${mIdx}`} meeting={meeting} section={selected} isSecondary />
                  ));
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MeetingBlock({ meeting, section, isSecondary = false }: { meeting: OptimizedMeeting, section: OptimizedSection, isSecondary?: boolean }) {
  return (
    <div className={`text-sm flex flex-col gap-1 bg-white border border-slate-100 p-2 rounded-lg ${isSecondary ? 'bg-slate-50 border-dashed' : ''}`}>
      <div className="flex items-center gap-2 text-slate-700 font-medium">
        <Clock className="h-3.5 w-3.5 text-slate-400" />
        {meeting.days_of_week || 'TBA'} • {meeting.start_time || 'TBA'} - {meeting.end_time || 'TBA'}
        <span className={`text-xs px-1.5 py-0.5 rounded ${isSecondary ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-600'}`}>
          {meeting.type_code}
        </span>
        {isSecondary && <span className="text-[10px] text-slate-400 font-normal ml-auto">({section.section_number})</span>}
      </div>
      <div className="pl-5 text-slate-500 text-xs flex flex-col gap-1.5">
        {meeting.instructors?.length === 0 && <span className="italic">Staff</span>}
        {meeting.instructors?.map((inst, iIdx) => (
          <div key={iIdx} className="flex flex-col gap-1 border-l-2 border-slate-100 pl-2">
            <div className="flex justify-between items-center">
              <span className="font-semibold text-slate-700 truncate min-w-0 mr-2">{inst.name}</span>
              {inst.prof_gpa && (
                <div className="flex items-baseline gap-1 whitespace-nowrap flex-shrink-0">
                  <span className={`text-sm font-bold ${inst.prof_gpa >= 3.0 ? 'text-green-600' : 'text-yellow-600'}`}>
                    <span className="text-[10px] text-slate-400 font-medium mr-1 uppercase tracking-wider">Prof GPA:</span>
                    {inst.prof_gpa.toFixed(2)}
                  </span>
                  {section.course_avg_gpa && (
                    <span className="text-[10px] text-slate-400 font-medium ml-1">
                      (Course: {section.course_avg_gpa.toFixed(2)})
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 bg-slate-50 rounded p-1">
              <div className="flex items-center gap-1">
                <span className="font-medium text-[10px] uppercase tracking-wider text-slate-400">Rating:</span>
                {inst.rmp_rating ? (
                  <span className="flex items-center text-amber-500 font-bold">
                    <Star className="h-3 w-3 fill-current mr-0.5" />
                    {inst.rmp_rating.toFixed(1)}
                  </span>
                ) : (
                  <span className="italic text-[10px]">N/A</span>
                )}
              </div>
              {inst.disparity !== undefined && inst.disparity !== null && (
                <div className="flex items-center gap-1 ml-2">
                  <span className={`font-bold flex items-center text-[10px] ${inst.disparity > 0.05 ? 'text-emerald-600' : inst.disparity < -0.05 ? 'text-rose-600' : 'text-slate-400'}`}>
                    {inst.disparity > 0 ? '+' : ''}{Math.abs(inst.disparity).toFixed(2)} {inst.disparity >= 0 ? 'above' : 'below'} average
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        <div className="flex justify-between items-center mt-1 pt-1 border-t border-slate-50">
          <span></span>
          <span className="text-slate-400">{meeting.building_name} {meeting.room_number}</span>
        </div>
      </div>
    </div>
  );
}
