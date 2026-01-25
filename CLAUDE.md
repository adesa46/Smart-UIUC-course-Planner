# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UIUC Course Website is a Python/Flask backend API for exploring and comparing UIUC courses and professors. It aggregates data from Wade Fagen's GPA dataset, Rate My Professor, and the UIUC Course Explorer.

## Project Structure

```
UIUC-course-website/
├── app/
│   ├── __init__.py
│   ├── server.py        # Flask API with all endpoints
│   └── database.py      # SQLite database layer
├── scrapers/
│   ├── __init__.py
│   ├── engine.py           # Orchestrates all scrapers
│   ├── gpa_scraper.py      # Wade Fagen's GPA dataset
│   ├── rmp_scraper.py      # Rate My Professor
│   └── course_scraper.py   # UIUC Course Explorer
├── data/
│   └── uiuc_courses.db     # SQLite database (generated)
├── run.py               # Server entry point
├── requirements.txt
└── CLAUDE.md
```

## Common Commands

```bash
# Install dependencies
pip install -r requirements.txt

# Run the Flask server (localhost:5000)
python run.py

# Run scrape engine (recommended - runs all scrapers in order)
python -m scrapers.engine                           # Full scrape (all subjects)
python -m scrapers.engine --year 2025 --term fall   # Specific year/term
python -m scrapers.engine --subjects CS ECE         # Specific subjects only
python -m scrapers.engine --skip-gpa                # Skip GPA scraper
python -m scrapers.engine --skip-courses            # Skip Course Explorer scraper
python -m scrapers.engine --skip-rmp                # Skip Rate My Professor
python -m scrapers.engine --rmp-limit 10            # Limit RMP to 10 professors (testing)
python -m scrapers.engine --only-gpa                # Only run GPA scraper
python -m scrapers.engine --only-courses            # Only run Course Explorer
python -m scrapers.engine --only-rmp                # Only run RMP scraper

# Individual scrapers (if needed)
python -m scrapers.gpa_scraper
python -m scrapers.course_scraper
python -m scrapers.rmp_scraper
```

## Architecture

### Data Flow
```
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

## API Endpoints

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
- `GET /api/courses/CS` - Get all CS courses
- `GET /api/courses/CS/128` - Full course details
- `GET /api/courses/CS/128?year=2025&term=spring` - Filter by term
- `GET /api/sections/CS/128` - Get sections with meetings/instructors

### Stats
- `GET /api/stats` - Database statistics

## External Data Sources

1. **Wade Fagen's GPA Dataset**: https://raw.githubusercontent.com/wadefagen/datasets/master/gpa/uiuc-gpa-dataset.csv
2. **Rate My Professor**: School ID 1112 (UIUC)
3. **UIUC Course Explorer**: https://courses.illinois.edu/cisapp/explorer/schedule/{year}/{term}.xml
   - Years available: 2004-2026
   - Terms: winter, spring, summer, fall
