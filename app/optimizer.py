from datetime import datetime
import itertools
from app.database import Database

class ScheduleOptimizer:
    def __init__(self):
        self.db = Database()

    def _parse_time(self, time_str):
        """Parse '09:00 AM' into minutes since midnight."""
        if not time_str or time_str == 'ARRANGED':
            return None
        try:
            time_obj = datetime.strptime(time_str.strip(), "%I:%M %p")
            return time_obj.hour * 60 + time_obj.minute
        except ValueError:
            return None

    def _times_overlap(self, start1, end1, days1, start2, end2, days2):
        if not (start1 and end1 and days1 and start2 and end2 and days2):
            return False
        
        # Check if they share any days
        shared_days = set(days1.strip()) & set(days2.strip())
        if not shared_days:
            return False
            
        # Check time overlap
        return max(start1, start2) < min(end1, end2)

    def _is_conflict(self, meetings1, meetings2):
        for m1 in meetings1:
            for m2 in meetings2:
                start1 = self._parse_time(m1.get('start_time'))
                end1 = self._parse_time(m1.get('end_time'))
                days1 = m1.get('days_of_week')
                
                start2 = self._parse_time(m2.get('start_time'))
                end2 = self._parse_time(m2.get('end_time'))
                days2 = m2.get('days_of_week')
                
                if self._times_overlap(start1, end1, days1, start2, end2, days2):
                    return True
        return False

    def _violates_restrictions(self, meetings, blocked_times):
        """
        blocked_times: list of dicts {'days': 'MWF', 'start': '08:00 AM', 'end': '10:00 AM'}
        """
        if not blocked_times:
            return False
            
        for m in meetings:
            start1 = self._parse_time(m.get('start_time'))
            end1 = self._parse_time(m.get('end_time'))
            days1 = m.get('days_of_week')
            
            if not (start1 and end1 and days1):
                continue
                
            for block in blocked_times:
                start2 = self._parse_time(block.get('start'))
                end2 = self._parse_time(block.get('end'))
                days2 = block.get('days', 'MTWRFSU')
                if days2:
                    days2 = days2.upper().replace('TH', 'R')
                 
                if self._times_overlap(start1, end1, days1, start2, end2, days2):
                    return True
        return False

    def _score_schedule(self, schedule, criteria, course_details):
        gpa_score = 0
        gpa_count = 0
        rmp_score = 0
        rmp_count = 0
        
        for section in schedule:
            course_id = section['course_id']
            details = course_details[course_id]
            section['course_avg_gpa'] = details.get('avg_gpa')
            
            for meeting in section.get('meetings', []):
                for instructor in meeting.get('instructors', []):
                    # Always calculate and store GPA info for the frontend
                    prof_name = instructor.get('name', '')
                    prof_last = prof_name.split(' ')[-1].lower() if prof_name else ''
                    
                    prof_gpa = None
                    matching_records = []
                    if prof_last and prof_last != 'staff' and details.get('gpa_records'):
                        for r in details['gpa_records']:
                            gpa_name = (r.get('professor_name') or '').lower()
                            if ',' in gpa_name:
                                if gpa_name.split(',')[0].strip() == prof_last:
                                    matching_records.append(r)
                            elif prof_last in gpa_name:
                                matching_records.append(r)
                    
                    if matching_records:
                        total_students = sum(r.get('students', 0) for r in matching_records)
                        if total_students > 0:
                            prof_gpa = sum(r.get('gpa', 0) * r.get('students', 0) for r in matching_records) / total_students
                        else:
                            prof_gpa = sum(r.get('gpa', 0) for r in matching_records) / len(matching_records)
                    
                    if prof_gpa is not None:
                        instructor['prof_gpa'] = round(prof_gpa, 2)
                        
                    if prof_gpa is not None and details.get('avg_gpa') is not None:
                        disparity = prof_gpa - details['avg_gpa']
                        instructor['disparity'] = round(disparity, 2)
                        gpa_score += disparity
                        gpa_count += 1
                            
                    if instructor.get('rmp_rating'):
                        rmp_score += instructor['rmp_rating']
                        rmp_count += 1
                        
        final_gpa = gpa_score / gpa_count if gpa_count > 0 else -999
        final_rmp = rmp_score / rmp_count if rmp_count > 0 else 0
        return final_gpa, final_rmp

    def optimize(self, courses, year, term, criteria, blocked_times=None, max_results=5):
        """
        courses: list of dicts {'subject_code': 'CS', 'number': '173'}
        """
        course_details = {}
        course_options = [] # list of lists of sections
        
        for c in courses:
            details = self.db.get_full_course_details(c['subject_code'], c['number'], year, term)
            if not details:
                continue
            
            course_id = details['id']
            course_details[course_id] = details
            
            valid_sections = []
            for sec in details.get('sections', []):
                sec['course_id'] = course_id
                sec['course_subject'] = c['subject_code']
                sec['course_number'] = c['number']
                if not self._violates_restrictions(sec.get('meetings', []), blocked_times):
                    valid_sections.append(sec)
            
            if not valid_sections:
                course_options.append([])
                continue
                
            # Group by type_code
            grouped = {}
            for sec in valid_sections:
                # Default to LEC if no meetings or type_code
                type_code = 'LEC'
                if sec.get('meetings'):
                    type_code = sec['meetings'][0].get('type_code') or 'LEC'
                if type_code not in grouped:
                    grouped[type_code] = []
                grouped[type_code].append(sec)
                
            # Determine primary type
            priority = ['LEC', 'LCD', 'ONL', 'SEM', 'DIS', 'LAB', 'Q']
            primary_type = None
            for p in priority:
                if p in grouped:
                    primary_type = p
                    break
            if not primary_type:
                primary_type = list(grouped.keys())[0]
                
            primary_sections = grouped[primary_type]
            
            # Attach linked sections to each primary section
            for sec in primary_sections:
                sec_num = sec.get('section_number', '')
                prefix = sec_num[0] if sec_num and sec_num[0].isalpha() else None
                
                filtered_linked = {}
                for k, v in grouped.items():
                    if k == primary_type:
                        continue
                    # If primary section starts with a letter, only keep secondary sections starting with the same letter
                    if prefix:
                        matched_v = [s for s in v if s.get('section_number', '').startswith(prefix)]
                        if matched_v:
                            filtered_linked[k] = matched_v
                    else:
                        # Fallback if no prefix logic applies
                        filtered_linked[k] = v
                
                if filtered_linked:
                    sec['linked_sections'] = filtered_linked
                
            course_options.append(primary_sections)

        if not course_options or any(len(opts) == 0 for opts in course_options):
            return [] # Infeasible

        valid_schedules = []
        
        # Backtracking search
        def backtrack(course_idx, current_schedule):
            # Limit the number of generated schedules to prevent infinite loops / memory issues on extremely large schedules
            if len(valid_schedules) > 1000:
                return

            if course_idx == len(course_options):
                valid_schedules.append(list(current_schedule))
                return
                
            for section in course_options[course_idx]:
                # Check conflicts with current_schedule
                has_conflict = False
                for prev_section in current_schedule:
                    if self._is_conflict(prev_section.get('meetings', []), section.get('meetings', [])):
                        has_conflict = True
                        break
                
                if not has_conflict:
                    current_schedule.append(section)
                    backtrack(course_idx + 1, current_schedule)
                    current_schedule.pop()

        backtrack(0, [])
        
        # Score schedules
        scored_schedules = []
        for sched in valid_schedules:
            gpa_score, rmp_score = self._score_schedule(sched, criteria, course_details)
            sort_key = (rmp_score, gpa_score) if criteria == 'rmp_rating' else (gpa_score, rmp_score)
            scored_schedules.append({
                'score': round(gpa_score, 2),  # Keep 'score' for backward compatibility
                'gpa_score': round(gpa_score, 2),
                'rmp_score': round(rmp_score, 2),
                'sort_key': sort_key,
                'sections': sched
            })
            
        # Sort by sort_key descending (prioritizes GPA first, then RMP)
        scored_schedules.sort(key=lambda x: x['sort_key'], reverse=True)
        
        # Remove sort_key before sending to frontend
        for s in scored_schedules:
            del s['sort_key']
            
        return scored_schedules[:max_results]
