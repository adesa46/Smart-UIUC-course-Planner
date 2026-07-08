# UIUC Course Planner & Schedule Optimizer 🎓

A full-stack web application designed for UIUC students to plan their academic journeys, track degree progress, and automatically generate optimal course schedules.

---

## Key Features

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

## Technical Stack

* **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, Framer Motion, Zustand
* **Backend**: Flask (Python), SQLite3
* **Scrapers**: RateMyProfessors scraper, UIUC Course Explorer parser

---

## Getting Started

### Prerequisites
* Python 3.10+
* Node.js 18+

### Setup & Installation

1. **Clone the repository**
2. **Backend Setup**:
   ```bash
   # Create a virtual environment
   python -m venv .venv
   source .venv/bin/activate  # Or `.venv\Scripts\activate` on Windows
   
   # Install dependencies
   pip install -r requirements.txt
   ```
3. **Frontend Setup**:
   ```bash
   cd frontend
   npm install
   ```

### Running the Application

1. **Start the Flask Backend**:
   ```bash
   # From the project root
   python run.py
   ```
   The API will run on `http://127.0.0.1:5000`.

2. **Start the Frontend Development Server**:
   ```bash
   cd frontend
   npm run dev
   ```
   The client will run on `http://localhost:5173`.

---

## Data Sources & Attributions

* **Grade Disparities**: [Wade Fagen's Grade Disparity tool](https://waf.cs.illinois.edu/discovery/grade_disparity_between_sections_at_uiuc/)
* **Ratings**: [Rate My Professors UIUC Page](https://www.ratemyprofessors.com)
* **Sections**: UIUC Course Explorer API
