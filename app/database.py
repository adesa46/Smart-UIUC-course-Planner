import sqlite3
import json
import os
from contextlib import contextmanager

DATABASE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "uiuc_courses.db")


class Database:
    def __init__(self, db_path=DATABASE_PATH):
        self.db_path = db_path
        # Ensure data directory exists
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
        self._init_db()
        self._migrate_db()

    def _migrate_db(self):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            try:
                cursor.execute("ALTER TABLE course_gpa ADD COLUMN students INTEGER DEFAULT 0")
            except Exception:
                pass # Column already exists
            try:
                cursor.execute("ALTER TABLE planned_courses ADD COLUMN selected_sections TEXT")
            except Exception:
                pass # Column already exists

    @contextmanager
    def _get_connection(self):
        """Context manager for database connections."""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA busy_timeout = 5000")
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def _init_db(self):
        """Initialize database schema."""
        with self._get_connection() as conn:
            cursor = conn.cursor()

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS professors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL UNIQUE,
                    department TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS professor_ratings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    professor_id INTEGER NOT NULL,
                    rating REAL,
                    difficulty REAL,
                    num_ratings INTEGER,
                    would_take_again REAL,
                    scraped_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (professor_id) REFERENCES professors(id)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS subjects (
                    code TEXT PRIMARY KEY,
                    name TEXT,
                    college_code TEXT,
                    department_code TEXT,
                    department_head TEXT,
                    address TEXT,
                    phone TEXT,
                    website TEXT
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS courses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    subject_code TEXT NOT NULL,
                    number TEXT NOT NULL,
                    title TEXT,
                    description TEXT,
                    credit_hours TEXT,
                    degree_attributes TEXT,
                    FOREIGN KEY (subject_code) REFERENCES subjects(code),
                    UNIQUE(subject_code, number)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS course_gpa (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    professor_id INTEGER NOT NULL,
                    subject_code TEXT NOT NULL,
                    course_number TEXT NOT NULL,
                    gpa REAL NOT NULL,
                    FOREIGN KEY (professor_id) REFERENCES professors(id),
                    UNIQUE(professor_id, subject_code, course_number)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS gen_ed_categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    course_id INTEGER NOT NULL,
                    category_id TEXT,
                    description TEXT,
                    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS gen_ed_attributes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    gen_ed_category_id INTEGER NOT NULL,
                    code TEXT,
                    description TEXT,
                    FOREIGN KEY (gen_ed_category_id) REFERENCES gen_ed_categories(id) ON DELETE CASCADE
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS sections (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    course_id INTEGER NOT NULL,
                    crn TEXT NOT NULL,
                    section_number TEXT,
                    year TEXT NOT NULL,
                    term TEXT NOT NULL,
                    status_code TEXT,
                    enrollment_status TEXT,
                    start_date TEXT,
                    end_date TEXT,
                    section_text TEXT,
                    FOREIGN KEY (course_id) REFERENCES courses(id),
                    UNIQUE(crn, year, term)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS meetings (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    section_id INTEGER NOT NULL,
                    type TEXT,
                    type_code TEXT,
                    start_time TEXT,
                    end_time TEXT,
                    days_of_week TEXT,
                    building_name TEXT,
                    room_number TEXT,
                    FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS meeting_instructors (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    meeting_id INTEGER NOT NULL,
                    professor_id INTEGER NOT NULL,
                    FOREIGN KEY (meeting_id) REFERENCES meetings(id) ON DELETE CASCADE,
                    FOREIGN KEY (professor_id) REFERENCES professors(id),
                    UNIQUE(meeting_id, professor_id)
                )
            """)

            # ==================== User & Plan Tables ====================

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    name TEXT,
                    major TEXT,
                    start_year INTEGER,
                    start_term TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS refresh_tokens (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    token TEXT NOT NULL UNIQUE,
                    expires_at TIMESTAMP NOT NULL,
                    revoked INTEGER DEFAULT 0,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS plans (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER NOT NULL,
                    name TEXT NOT NULL DEFAULT 'My Plan',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS plan_semesters (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    plan_id INTEGER NOT NULL,
                    year INTEGER NOT NULL,
                    term TEXT NOT NULL CHECK(term IN ('fall', 'spring', 'summer', 'winter')),
                    sort_order INTEGER NOT NULL,
                    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE,
                    UNIQUE(plan_id, year, term)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS planned_courses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    semester_id INTEGER NOT NULL,
                    course_id INTEGER,
                    custom_name TEXT,
                    custom_subject TEXT,
                    custom_number TEXT,
                    credit_hours INTEGER NOT NULL,
                    status TEXT DEFAULT 'planned' CHECK(status IN ('planned', 'completed', 'in_progress')),
                    is_transfer INTEGER DEFAULT 0,
                    notes TEXT,
                    selected_sections TEXT,
                    FOREIGN KEY (semester_id) REFERENCES plan_semesters(id) ON DELETE CASCADE,
                    FOREIGN KEY (course_id) REFERENCES courses(id)
                )
            """)

            cursor.execute("""
                CREATE TABLE IF NOT EXISTS prior_credits (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    plan_id INTEGER NOT NULL,
                    course_id INTEGER,
                    custom_name TEXT,
                    credit_hours INTEGER NOT NULL,
                    source TEXT,
                    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE,
                    FOREIGN KEY (course_id) REFERENCES courses(id)
                )
            """)

            # Create indexes
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_courses_subject ON courses(subject_code)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_course_gpa_professor ON course_gpa(professor_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_course_gpa_course ON course_gpa(subject_code, course_number)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_sections_course ON sections(course_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_sections_term ON sections(year, term)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_professors_name ON professors(name)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_plan_semesters_plan ON plan_semesters(plan_id)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_planned_courses_semester ON planned_courses(semester_id)")

    # ==================== Professor Methods ====================

    def get_or_create_professor(self, name, department=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT id FROM professors WHERE name = ?", (name,))
            row = cursor.fetchone()
            if row:
                return row["id"]
            cursor.execute(
                "INSERT INTO professors (name, department) VALUES (?, ?)",
                (name, department)
            )
            return cursor.lastrowid

    def get_professor(self, professor_id=None, name=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if professor_id:
                cursor.execute("SELECT * FROM professors WHERE id = ?", (professor_id,))
            elif name:
                cursor.execute("SELECT * FROM professors WHERE name = ?", (name,))
            else:
                return None
            row = cursor.fetchone()
            return dict(row) if row else None

    def search_professors(self, query):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT * FROM professors WHERE name LIKE ? ORDER BY name LIMIT 50",
                (f"%{query}%",)
            )
            return [dict(row) for row in cursor.fetchall()]

    # ==================== Professor Rating Methods ====================

    def add_professor_rating(self, professor_id, rating, difficulty, num_ratings, would_take_again):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO professor_ratings
                (professor_id, rating, difficulty, num_ratings, would_take_again)
                VALUES (?, ?, ?, ?, ?)
            """, (professor_id, rating, difficulty, num_ratings, would_take_again))
            return cursor.lastrowid

    def get_professor_rating(self, professor_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM professor_ratings
                WHERE professor_id = ?
                ORDER BY scraped_at DESC LIMIT 1
            """, (professor_id,))
            row = cursor.fetchone()
            return dict(row) if row else None

    # ==================== GPA Methods ====================

    def add_gpa_record(self, professor_name, subject_code, course_number, gpa, students=0):
        professor_id = self.get_or_create_professor(professor_name)
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO course_gpa (professor_id, subject_code, course_number, gpa, students)
                VALUES (?, ?, ?, ?, ?)
            """, (professor_id, subject_code, course_number, gpa, students))
            return cursor.lastrowid

    def get_gpa_by_course(self, subject_code, course_number):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT p.name as professor_name, cg.gpa, cg.students
                FROM course_gpa cg
                JOIN professors p ON cg.professor_id = p.id
                WHERE cg.subject_code = ? AND cg.course_number = ?
            """, (subject_code, course_number))
            return [dict(row) for row in cursor.fetchall()]

    def get_gpa_by_professor(self, professor_name):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT cg.subject_code, cg.course_number, cg.gpa
                FROM course_gpa cg
                JOIN professors p ON cg.professor_id = p.id
                WHERE p.name = ?
                ORDER BY cg.subject_code, cg.course_number
            """, (professor_name,))
            return [dict(row) for row in cursor.fetchall()]

    def search_gpa(self, query):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            query_upper = query.upper().replace(" ", "")
            cursor.execute("""
                SELECT p.name as professor_name,
                       cg.subject_code,
                       cg.course_number,
                       cg.subject_code || ' ' || cg.course_number as course,
                       cg.gpa
                FROM course_gpa cg
                JOIN professors p ON cg.professor_id = p.id
                WHERE REPLACE(cg.subject_code || cg.course_number, ' ', '') LIKE ?
                ORDER BY cg.subject_code, cg.course_number, p.name
            """, (f"%{query_upper}%",))
            return [dict(row) for row in cursor.fetchall()]

    # ==================== Course Methods ====================

    def get_or_create_course(self, subject_code, number, title=None, description=None,
                             credit_hours=None, degree_attributes=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(
                "SELECT id FROM courses WHERE subject_code = ? AND number = ?",
                (subject_code, number)
            )
            row = cursor.fetchone()
            if row:
                if title or description:
                    cursor.execute("""
                        UPDATE courses SET title = COALESCE(?, title),
                        description = COALESCE(?, description),
                        credit_hours = COALESCE(?, credit_hours),
                        degree_attributes = COALESCE(?, degree_attributes)
                        WHERE id = ?
                    """, (title, description, credit_hours, degree_attributes, row["id"]))
                return row["id"]
            cursor.execute("""
                INSERT INTO courses (subject_code, number, title, description, credit_hours, degree_attributes)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (subject_code, number, title, description, credit_hours, degree_attributes))
            return cursor.lastrowid

    def get_course(self, subject_code, number):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM courses WHERE subject_code = ? AND number = ?
            """, (subject_code, number))
            row = cursor.fetchone()
            return dict(row) if row else None

    def get_courses_by_subject(self, subject_code):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM courses WHERE subject_code = ? ORDER BY number
            """, (subject_code,))
            return [dict(row) for row in cursor.fetchall()]

    def search_courses(self, query):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM courses
                WHERE subject_code || ' ' || number LIKE ?
                   OR title LIKE ?
                ORDER BY subject_code, number
                LIMIT 100
            """, (f"%{query}%", f"%{query}%"))
            return [dict(row) for row in cursor.fetchall()]

    # ==================== Section Methods ====================

    def add_section(self, course_id, crn, section_number, year, term, status_code=None,
                    enrollment_status=None, start_date=None, end_date=None, section_text=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO sections
                (course_id, crn, section_number, year, term, status_code,
                 enrollment_status, start_date, end_date, section_text)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (course_id, crn, section_number, year, term, status_code,
                  enrollment_status, start_date, end_date, section_text))
            return cursor.lastrowid

    def get_sections(self, subject_code, course_number, year=None, term=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            query = """
                SELECT s.*, c.subject_code, c.number as course_number, c.title
                FROM sections s
                JOIN courses c ON s.course_id = c.id
                WHERE c.subject_code = ? AND c.number = ?
            """
            params = [subject_code, course_number]
            if year:
                query += " AND s.year = ?"
                params.append(year)
            if term:
                query += " AND s.term = ?"
                params.append(term)
            query += " ORDER BY s.year DESC, s.term, s.section_number"
            cursor.execute(query, params)
            return [dict(row) for row in cursor.fetchall()]

    # ==================== Meeting Methods ====================

    def add_meeting(self, section_id, type_name=None, type_code=None, start_time=None,
                    end_time=None, days_of_week=None, building_name=None, room_number=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO meetings
                (section_id, type, type_code, start_time, end_time,
                 days_of_week, building_name, room_number)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (section_id, type_name, type_code, start_time, end_time,
                  days_of_week, building_name, room_number))
            return cursor.lastrowid

    def add_meeting_instructor(self, meeting_id, professor_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR IGNORE INTO meeting_instructors (meeting_id, professor_id)
                VALUES (?, ?)
            """, (meeting_id, professor_id))

    def get_section_with_meetings(self, section_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM sections WHERE id = ?", (section_id,))
            section = cursor.fetchone()
            if not section:
                return None
            section_dict = dict(section)

            cursor.execute("SELECT * FROM meetings WHERE section_id = ?", (section_id,))
            meetings = []
            for meeting in cursor.fetchall():
                meeting_dict = dict(meeting)
                cursor.execute("""
                    SELECT p.*, 
                           pr.rating as rmp_rating, 
                           pr.difficulty as rmp_difficulty,
                           pr.num_ratings as rmp_num_ratings,
                           pr.would_take_again as rmp_would_take_again
                    FROM professors p
                    JOIN meeting_instructors mi ON p.id = mi.professor_id
                    LEFT JOIN professor_ratings pr ON p.id = pr.professor_id
                    WHERE mi.meeting_id = ?
                    GROUP BY p.id
                """, (meeting["id"],))
                meeting_dict["instructors"] = [dict(i) for i in cursor.fetchall()]
                meetings.append(meeting_dict)
            section_dict["meetings"] = meetings
            return section_dict

    # ==================== Subject Methods ====================

    def add_subject(self, code, name=None, college_code=None, department_code=None,
                    department_head=None, address=None, phone=None, website=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT OR REPLACE INTO subjects
                (code, name, college_code, department_code, department_head, address, phone, website)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (code, name, college_code, department_code, department_head, address, phone, website))

    def get_all_subjects(self):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM subjects ORDER BY code")
            return [dict(row) for row in cursor.fetchall()]

    # ==================== Import Methods ====================

    def import_gpa_data(self, json_path):
        with open(json_path, 'r') as f:
            data = json.load(f)

        count = 0
        for professor_name, courses in data.items():
            for course_code, gpa in courses.items():
                parts = course_code.split()
                if len(parts) >= 2:
                    subject_code = parts[0]
                    course_number = " ".join(parts[1:])
                    self.add_gpa_record(professor_name, subject_code, course_number, gpa)
                    count += 1

        print(f"Imported {count} GPA records")
        return count

    def import_professor_ratings(self, json_path):
        with open(json_path, 'r') as f:
            data = json.load(f)

        count = 0
        for prof in data:
            if prof.get("found", False):
                professor_id = self.get_or_create_professor(
                    prof["name"],
                    prof.get("department")
                )
                self.add_professor_rating(
                    professor_id,
                    prof.get("rating"),
                    prof.get("difficulty"),
                    prof.get("num_ratings"),
                    prof.get("would_take_again")
                )
                count += 1

        print(f"Imported {count} professor ratings")
        return count

    def import_course_data(self, json_path):
        with open(json_path, 'r') as f:
            data = json.load(f)
        return self.import_course_data_direct(data)

    def import_course_data_direct(self, data):
        year = data.get("year", "2025")
        term = data.get("term", "spring")

        course_count = 0
        section_count = 0

        for subject in data.get("subjects", []):
            if "error" in subject:
                continue

            self.add_subject(
                subject["code"],
                subject.get("name"),
                subject.get("collegeCode"),
                subject.get("departmentCode"),
                subject.get("departmentHead"),
                subject.get("address"),
                subject.get("phone"),
                subject.get("website")
            )

            for course in subject.get("courses", []):
                if "error" in course:
                    continue

                course_id = self.get_or_create_course(
                    course.get("subject", subject["code"]),
                    course.get("number"),
                    course.get("title"),
                    course.get("description"),
                    course.get("creditHours"),
                    course.get("degreeAttributes")
                )
                course_count += 1

                with self._get_connection() as conn:
                    cursor = conn.cursor()
                    for cat in course.get("genEdCategories", []):
                        cursor.execute("""
                            INSERT INTO gen_ed_categories (course_id, category_id, description)
                            VALUES (?, ?, ?)
                        """, (course_id, cat.get("id"), cat.get("description")))
                        cat_id = cursor.lastrowid
                        for attr in cat.get("attributes", []):
                            cursor.execute("""
                                INSERT INTO gen_ed_attributes (gen_ed_category_id, code, description)
                                VALUES (?, ?, ?)
                            """, (cat_id, attr.get("code"), attr.get("description")))

                for section in course.get("sections", []):
                    section_id = self.add_section(
                        course_id,
                        section.get("crn"),
                        section.get("sectionNumber", "").strip() if section.get("sectionNumber") else None,
                        year,
                        term,
                        section.get("statusCode"),
                        section.get("enrollmentStatus"),
                        section.get("startDate"),
                        section.get("endDate"),
                        section.get("sectionText")
                    )
                    section_count += 1

                    for meeting in section.get("meetings", []):
                        meeting_id = self.add_meeting(
                            section_id,
                            meeting.get("type"),
                            meeting.get("typeCode"),
                            meeting.get("start"),
                            meeting.get("end"),
                            meeting.get("daysOfWeek", "").strip() if meeting.get("daysOfWeek") else None,
                            meeting.get("buildingName"),
                            meeting.get("roomNumber")
                        )

                        for instructor in meeting.get("instructors", []):
                            first = instructor.get("firstName", "")
                            last = instructor.get("lastName", "")
                            name = f"{first} {last}".strip()
                            if name:
                                prof_id = self.get_or_create_professor(name)
                                self.add_meeting_instructor(meeting_id, prof_id)

        print(f"Imported {course_count} courses and {section_count} sections")
        return course_count, section_count

    # ==================== Full Course Details ====================

    def get_full_course_details(self, subject_code, course_number, year=None, term=None):
        course = self.get_course(subject_code, course_number)
        if not course:
            return None

        result = dict(course)
        result["gpa_records"] = self.get_gpa_by_course(subject_code, course_number)
        result["avg_gpa"] = None
        if result["gpa_records"]:
            total_students = sum([r.get("students", 0) for r in result["gpa_records"]])
            if total_students > 0:
                weighted_gpa = sum([r["gpa"] * r.get("students", 0) for r in result["gpa_records"]]) / total_students
                result["avg_gpa"] = round(weighted_gpa, 2)
            else:
                gpas = [r["gpa"] for r in result["gpa_records"]]
                result["avg_gpa"] = round(sum(gpas) / len(gpas), 2)

        sections = self.get_sections(subject_code, course_number, year, term)
        result["sections"] = []
        for section in sections:
            section_detail = self.get_section_with_meetings(section["id"])
            if section_detail:
                result["sections"].append(section_detail)

        return result

    # ==================== Statistics ====================

    def get_stats(self):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            stats = {}
            for table in ["professors", "professor_ratings", "subjects", "courses",
                          "course_gpa", "sections", "meetings"]:
                cursor.execute(f"SELECT COUNT(*) as count FROM {table}")
                stats[table] = cursor.fetchone()["count"]
            return stats


    # ==================== User Methods ====================

    def create_user(self, email, password_hash, name=None, major=None, start_year=None, start_term=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO users (email, password_hash, name, major, start_year, start_term)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (email, password_hash, name, major, start_year, start_term))
            return cursor.lastrowid

    def get_user_by_email(self, email):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE LOWER(email) = LOWER(?)", (email,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def get_user_by_id(self, user_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def update_user(self, user_id, **kwargs):
        allowed_fields = ['name', 'major', 'start_year', 'start_term']
        updates = {k: v for k, v in kwargs.items() if k in allowed_fields and v is not None}
        if not updates:
            return self.get_user_by_id(user_id)

        with self._get_connection() as conn:
            cursor = conn.cursor()
            set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
            set_clause += ", updated_at = CURRENT_TIMESTAMP"
            values = list(updates.values()) + [user_id]
            cursor.execute(f"UPDATE users SET {set_clause} WHERE id = ?", values)
            return self.get_user_by_id(user_id)

    # ==================== Refresh Token Methods ====================

    def add_refresh_token(self, user_id, token, expires_at):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO refresh_tokens (user_id, token, expires_at)
                VALUES (?, ?, ?)
            """, (user_id, token, expires_at))
            return cursor.lastrowid

    def get_refresh_token(self, token):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM refresh_tokens
                WHERE token = ? AND revoked = 0 AND expires_at > datetime('now')
            """, (token,))
            row = cursor.fetchone()
            return dict(row) if row else None

    def revoke_refresh_token(self, token):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE refresh_tokens SET revoked = 1 WHERE token = ?", (token,))

    def revoke_user_tokens(self, user_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?", (user_id,))

    # ==================== Plan Methods ====================

    def create_plan(self, user_id, name="My Plan", start_year=None, start_term=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO plans (user_id, name)
                VALUES (?, ?)
            """, (user_id, name))
            plan_id = cursor.lastrowid

            # Generate 8 semesters if start info provided
            if start_year and start_term:
                year = start_year
                term = start_term
                for i in range(8):
                    cursor.execute("""
                        INSERT INTO plan_semesters (plan_id, year, term, sort_order)
                        VALUES (?, ?, ?, ?)
                    """, (plan_id, year, term, i))
                    if term == 'fall':
                        term = 'spring'
                        year += 1
                    else:
                        term = 'fall'

            return plan_id

    def get_user_plans(self, user_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT p.id, p.name, p.created_at,
                       COUNT(DISTINCT ps.id) as semester_count,
                       COALESCE(SUM(pc.credit_hours), 0) as total_credits
                FROM plans p
                LEFT JOIN plan_semesters ps ON p.id = ps.plan_id
                LEFT JOIN planned_courses pc ON ps.id = pc.semester_id
                WHERE p.user_id = ?
                GROUP BY p.id
                ORDER BY p.created_at DESC
            """, (user_id,))
            return [dict(row) for row in cursor.fetchall()]

    def get_plan(self, plan_id, user_id=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if user_id:
                cursor.execute("SELECT * FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id))
            else:
                cursor.execute("SELECT * FROM plans WHERE id = ?", (plan_id,))
            row = cursor.fetchone()
            if not row:
                return None

            plan = dict(row)

            # Get semesters with courses
            cursor.execute("""
                SELECT * FROM plan_semesters WHERE plan_id = ? ORDER BY sort_order
            """, (plan_id,))
            semesters = []
            for sem_row in cursor.fetchall():
                semester = dict(sem_row)
                cursor.execute("""
                    SELECT pc.*, c.subject_code, c.number, c.title, c.description, c.credit_hours as course_credits
                    FROM planned_courses pc
                    LEFT JOIN courses c ON pc.course_id = c.id
                    WHERE pc.semester_id = ?
                """, (semester["id"],))
                courses = []
                for course_row in cursor.fetchall():
                    course_dict = dict(course_row)
                    if course_dict.get("course_id"):
                        course_dict["course"] = {
                            "id": course_dict["course_id"],
                            "subject_code": course_dict.pop("subject_code", None),
                            "number": course_dict.pop("number", None),
                            "title": course_dict.pop("title", None),
                            "description": course_dict.pop("description", None),
                            "credit_hours": course_dict.pop("course_credits", None),
                        }
                    else:
                        course_dict["course"] = None
                        course_dict.pop("subject_code", None)
                        course_dict.pop("number", None)
                        course_dict.pop("title", None)
                        course_dict.pop("description", None)
                        course_dict.pop("course_credits", None)
                    if course_dict.get('selected_sections'):
                        try:
                            course_dict['selected_sections'] = json.loads(course_dict['selected_sections'])
                        except json.JSONDecodeError:
                            course_dict['selected_sections'] = []
                    courses.append(course_dict)
                semester["courses"] = courses
                semesters.append(semester)
            plan["semesters"] = semesters

            # Get prior credits
            cursor.execute("""
                SELECT pc.*, c.subject_code, c.number, c.title
                FROM prior_credits pc
                LEFT JOIN courses c ON pc.course_id = c.id
                WHERE pc.plan_id = ?
            """, (plan_id,))
            prior_credits = []
            for row in cursor.fetchall():
                credit = dict(row)
                if credit.get("course_id"):
                    credit["course"] = {
                        "id": credit["course_id"],
                        "subject_code": credit.pop("subject_code", None),
                        "number": credit.pop("number", None),
                        "title": credit.pop("title", None),
                    }
                else:
                    credit["course"] = None
                    credit.pop("subject_code", None)
                    credit.pop("number", None)
                    credit.pop("title", None)
                prior_credits.append(credit)
            plan["prior_credits"] = prior_credits

            return plan

    def update_plan(self, plan_id, user_id, name=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if name:
                cursor.execute("""
                    UPDATE plans SET name = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND user_id = ?
                """, (name, plan_id, user_id))
            return self.get_plan(plan_id, user_id)

    def delete_plan(self, plan_id, user_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id))
            return cursor.rowcount > 0

    # ==================== Plan Semester Methods ====================

    def add_plan_semester(self, plan_id, year, term, user_id=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            # Verify plan ownership if user_id provided
            if user_id:
                cursor.execute("SELECT id FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id))
                if not cursor.fetchone():
                    return None

            # Get max sort_order
            cursor.execute("SELECT MAX(sort_order) as max_order FROM plan_semesters WHERE plan_id = ?", (plan_id,))
            row = cursor.fetchone()
            sort_order = (row["max_order"] or -1) + 1

            cursor.execute("""
                INSERT INTO plan_semesters (plan_id, year, term, sort_order)
                VALUES (?, ?, ?, ?)
            """, (plan_id, year, term, sort_order))
            semester_id = cursor.lastrowid

            cursor.execute("SELECT * FROM plan_semesters WHERE id = ?", (semester_id,))
            return dict(cursor.fetchone())

    def planned_course_belongs_to_plan(self, course_id, plan_id):
        """Return whether a planned-course row is nested under the supplied plan."""
        with self._get_connection() as conn:
            row = conn.execute("""
                SELECT 1
                FROM planned_courses pc
                JOIN plan_semesters ps ON ps.id = pc.semester_id
                WHERE pc.id = ? AND ps.plan_id = ?
            """, (course_id, plan_id)).fetchone()
            return row is not None

    def delete_plan_semester(self, plan_id, semester_id, user_id=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if user_id:
                cursor.execute("SELECT id FROM plans WHERE id = ? AND user_id = ?", (plan_id, user_id))
                if not cursor.fetchone():
                    return False
            cursor.execute("DELETE FROM plan_semesters WHERE id = ? AND plan_id = ?", (semester_id, plan_id))
            return cursor.rowcount > 0

    # ==================== Planned Course Methods ====================

    def add_planned_course(self, semester_id, course_id=None, custom_name=None, credit_hours=3, status="planned", selected_sections=None):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            sections_json = json.dumps(selected_sections) if selected_sections else None
            cursor.execute("""
                INSERT INTO planned_courses (semester_id, course_id, custom_name, credit_hours, status, selected_sections)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (semester_id, course_id, custom_name, credit_hours, status, sections_json))
            course_id_inserted = cursor.lastrowid

            # Return the created course with details
            cursor.execute("""
                SELECT pc.*, c.subject_code, c.number, c.title, c.description, c.credit_hours as course_credits
                FROM planned_courses pc
                LEFT JOIN courses c ON pc.course_id = c.id
                WHERE pc.id = ?
            """, (course_id_inserted,))
            row = cursor.fetchone()
            if not row:
                return None

            course_dict = dict(row)
            if course_dict.get("course_id"):
                course_dict["course"] = {
                    "id": course_dict["course_id"],
                    "subject_code": course_dict.pop("subject_code", None),
                    "number": course_dict.pop("number", None),
                    "title": course_dict.pop("title", None),
                    "description": course_dict.pop("description", None),
                    "credit_hours": course_dict.pop("course_credits", None),
                }
            else:
                course_dict["course"] = None
                course_dict.pop("subject_code", None)
                course_dict.pop("number", None)
                course_dict.pop("title", None)
                course_dict.pop("description", None)
                course_dict.pop("course_credits", None)

            return course_dict

    def update_planned_course(self, course_id, **kwargs):
        allowed_fields = ['semester_id', 'status', 'notes', 'credit_hours', 'selected_sections']
        updates = {k: v for k, v in kwargs.items() if k in allowed_fields}
        if not updates:
            return None
            
        if 'selected_sections' in updates and isinstance(updates['selected_sections'], (list, dict)):
            updates['selected_sections'] = json.dumps(updates['selected_sections'])

        with self._get_connection() as conn:
            cursor = conn.cursor()
            set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
            values = list(updates.values()) + [course_id]
            cursor.execute(f"UPDATE planned_courses SET {set_clause} WHERE id = ?", values)

            cursor.execute("""
                SELECT pc.*, c.subject_code, c.number, c.title
                FROM planned_courses pc
                LEFT JOIN courses c ON pc.course_id = c.id
                WHERE pc.id = ?
            """, (course_id,))
            row = cursor.fetchone()
            if row:
                course_dict = dict(row)
                if course_dict.get('selected_sections'):
                    try:
                        course_dict['selected_sections'] = json.loads(course_dict['selected_sections'])
                    except json.JSONDecodeError:
                        course_dict['selected_sections'] = []
                return course_dict
            return None

    def delete_planned_course(self, course_id):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM planned_courses WHERE id = ?", (course_id,))
            return cursor.rowcount > 0


def get_db():
    return Database()
