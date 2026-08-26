# Smart UIUC Course Planner 🎓

A full-stack web application designed for UIUC students to plan their academic journeys, track degree progress, and automatically generate optimal course schedules.

---

## 🌟 Key Features

1. **Academic Planner**:
   * Drag-and-drop course planning across semesters.
   * Dynamic semester organization (Summer, Winter, Spring, Fall).
   * Intelligent exclusion of past terms to focus purely on future planning.

2. **Schedule Optimizer (The Magic)**:
   * Available dynamically for the **current and upcoming semester**.
   * Conflict-free schedule generator using a backtracking algorithm.
   * Auto-schedules primary lecture sections and provides intelligent dropdowns for accompanying **Discussions (DIS)** or **Labs (LBD)**.
   * Prefilters secondary sections based on section prefixes (e.g. `AL1` only pairs with `AD*` discussions) to prevent mismatched classes.
   * Strict time-conflict checks in the UI prevent selecting overlapping slots.

3. **Professor & GPA Analytics**:
   * Access to historical UIUC GPA statistics based on **Wade Fagen's Grade Disparity dataset**.
   * Integrates real-time ratings and difficulty metrics from **RateMyProfessors**.
   * Helps students choose sections based on average professor GPAs and grade disparities.

---

## 🛠️ Technical Stack & Architecture

### Stack
* **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Zustand
* **Backend**: Flask (Python), SQLite3
* **Scrapers**: RateMyProfessors scraper, UIUC Course Explorer parser

### Architecture & Data Flow
```text
External Sources → Scrapers → SQLite Database → Flask API → JSON Responses
```

### Database Schema (`data/uiuc_courses.db`)
- `professors` - name, department
- `professor_ratings` - rating, difficulty, num_ratings, would_take_again
- `subjects` - code, name, college_code, department info
- `courses` - subject_code, number, title, description, credits
- `course_gpa` - professor_id, subject_code, course_number, gpa
- `sections` - course_id, crn, section_number, year, term, dates
- `meetings` - section_id, type, time, days, building, room
- `meeting_instructors` - meeting_id, professor_id

---

## 🚀 Getting Started (Local Setup)

### Prerequisites
* Python 3.10+
* Node.js 18+

### Setup & Installation
1. **Clone the repository**
2. **Backend Setup**:
   ```bash
   python -m venv .venv
   source .venv/Scripts/activate  # Or `.venv/bin/activate` on Mac/Linux
   pip install -r requirements.txt
   ```
3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   ```

### Running the Application (3 Terminals)

**Terminal 1: Flask Backend Server**
```bash
# In the root folder
source .venv/Scripts/activate
python run.py
```
*API hosts at http://127.0.0.1:5000*

**Terminal 2: Vite Frontend Server**
```bash
cd frontend
npm run dev
```
*Website hosts at http://localhost:5173*

**Terminal 3 (Optional): Scrape/Populate Course Data**
If your local SQLite database is empty, use this terminal to scrape UIUC Course Explorer, GPAs, and RMP ratings.
```bash
# In the root folder
source .venv/Scripts/activate

# Run for desired subjects:
python -m scrapers.engine --subjects BIOE CS MATH STAT
```

---

## 🔌 API Endpoints

### GPA
- `GET /api/gpa?course=CS128` - Search GPA by course
- `GET /api/gpa?professor=Fagen` - Search GPA by professor
- `GET /api/gpa/CS/128` - Get GPA for specific course

### Professors
- `GET /api/professors?q=Fagen` - Search professors
- `GET /api/professors/<name>` - Get professor details with GPA and ratings
- `GET /api/rmp?prof=<name>` - Get Rate My Professor data

### Courses
- `GET /api/subjects` - List all subjects
- `GET /api/courses?q=machine%20learning` - Search courses
- `GET /api/courses/CS/128` - Full course details
- `GET /api/sections/CS/128` - Get sections with meetings/instructors

---

## 📊 Data Sources & Attributions

* **Grade Disparities**: [Wade Fagen's Grade Disparity tool](https://waf.cs.illinois.edu/discovery/grade_disparity_between_sections_at_uiuc/)
* **Ratings**: [Rate My Professors UIUC Page](https://www.ratemyprofessors.com)
* **Sections**: UIUC Course Explorer API
