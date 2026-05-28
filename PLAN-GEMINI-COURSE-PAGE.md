# UIUC Course Planner - Individual Course Page

**Assigned to: Gemini**

## Overview
Build the individual course detail page with prerequisite visualization, GPA charts, and professor information.

---

## Tech Stack
- **Framework**: React 18 + Vite + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Icons**: Lucide React 
- **Data Fetching**: Axios + React Query

---

## Page Route
`/courses/:subject/:number` (e.g., `/courses/CS/128`)

---

## Page Layout

```
┌─────────────────────────────────────────────────────────────────┐
│  Header (shared component - will be provided)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Course Header                                           │   │
│  │  CS 128 • Introduction to Computer Science               │   │
│  │  3 Credit Hours | Avg GPA: 3.21 | Offered: Fall, Spring  │   │
│  │  [+ Add to Plan]                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Prerequisite Map (Color-Coded Curriculum Grid)          │   │
│  │                                                         │   │
│  │  Legend: [color] Prereq Chain [color] Immediate [etc]   │   │
│  │                                                         │   │
│  │     First Year      Second Year     Third Year          │   │
│  │   Fall    Spring   Fall    Spring  Fall    Spring       │   │
│  │  ┌─────┐ ┌─────┐  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐     │   │
│  │  │CS124│ │CS128│  │CS225│ │CS233│ │CS341│ │CS374│     │   │
│  │  └─────┘ └─────┘  └─────┘ └─────┘ └─────┘ └─────┘     │   │
│  │  (hover/click highlights prereqs & postreqs)            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌──────────────────────┐  ┌──────────────────────────────┐   │
│  │  Course Description  │  │  GPA Analysis                │   │
│  │                      │  │  (Tabs: Overview | By Prof)  │   │
│  │  Full description    │  │                              │   │
│  │  from API            │  │  [Bar chart of grades]       │   │
│  │                      │  │  [Prof comparison bars]      │   │
│  │  Degree Attributes:  │  │                              │   │
│  │  • Quant Reasoning   │  │                              │   │
│  └──────────────────────┘  └──────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Professors Teaching This Course                         │   │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐                │   │
│  │  │ Prof 1   │ │ Prof 2   │ │ Prof 3   │                │   │
│  │  │ RMP: 4.2 │ │ RMP: 3.8 │ │ RMP: 4.5 │                │   │
│  │  │ GPA: 3.1 │ │ GPA: 2.9 │ │ GPA: 3.4 │                │   │
│  │  └──────────┘ └──────────┘ └──────────┘                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Availability History                                    │   │
│  │  Grid showing which semesters course was offered         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Components to Build

### 1. CourseHeader.tsx
- Course code (subject + number) and full title
- Credit hours badge
- Average GPA badge (color-coded by grade quality)
- Semesters typically offered (e.g., "Fall, Spring")
- "Add to Plan" button (stores course info, navigates to planner)

### 2. PrerequisiteMap.tsx (Main Feature)
Semester grid with color-coded highlighting (like UIUC CS curriculum map style).

**Layout:**
- Grid organized by Year (First → Fourth) and Term (Fall, Spring)
- Course cards in each cell showing code, title, credits
- When a course is hovered/selected, related courses highlight with distinct colors

**Highlight Types (choose your own colors):**
- Prerequisite chain (all courses leading to selected course)
- Immediate prerequisite (direct prereqs only)
- Credit or concurrent registration required
- Concurrent registration required
- Postrequisite sequence (courses that require the selected course)

**Interaction:**
1. User hovers/clicks on a course (e.g., CS 374)
2. All prerequisite courses highlight
3. All postrequisite courses highlight in different color
4. Legend explains what each color means
5. Click a highlighted course to navigate to its page

**Implementation:**
- CSS grid with conditional background colors
- State tracks `selectedCourse` and computes related courses
- Framer Motion for smooth color transitions

**Data Structure:**
```typescript
interface CourseNode {
  id: string;              // "CS374"
  subject: string;
  number: string;
  title: string;
  credits: number;
  year: number;            // 1-4
  term: 'fall' | 'spring';
  prerequisites: string[]; // ["CS233", "CS173"]
  corequisites: string[];  // Concurrent allowed
}

interface HighlightState {
  selected: string | null;
  prereqChain: string[];      // All ancestors
  immediatePrereq: string[];  // Direct prereqs
  corequisites: string[];     // Concurrent
  postrequisites: string[];   // Descendants
}
```

**Note:** For MVP, hardcode prerequisite data for CS major courses. Can expand later.

### 3. CourseDescription.tsx
- Full description text from API
- Degree attributes / Gen Ed categories
- Credit hours details

### 4. GPAAnalysis.tsx
Tabbed section with Recharts visualizations:
- **Overview Tab**: Bar chart of grade distribution (A+, A, A-, B+, B, etc.)
- **By Professor Tab**: Horizontal bar chart comparing GPAs across professors

### 5. ProfessorGrid.tsx
Grid of professor cards for instructors who teach this course:
- Professor name
- RMP rating (star display or number)
- RMP difficulty score
- Average GPA given in this course
- "Would take again" percentage
- Click to see more details

### 6. ProfessorCard.tsx
Individual professor card component used by ProfessorGrid.

### 7. AvailabilityHistory.tsx
Visual grid showing historical course offerings:
```
         Fall  Spring  Summer
2024      ●      ●       ○
2023      ●      ●       ○
2022      ●      ●       ○
```

---

## API Endpoints (Backend Already Exists)

```typescript
// Main course data
GET /api/courses/CS/128
Response: {
  id, subject_code, number, title, description,
  credit_hours, degree_attributes, avg_gpa,
  gpa_records: [{ professor_name, gpa }],
  sections: [{ year, term, ... }]
}

// Professor RMP data
GET /api/rmp?prof=Wade%20Fagen
Response: [{
  name, department, rating, difficulty,
  num_ratings, would_take_again
}]

// Section history for availability
GET /api/sections/CS/128
Response: [{
  year, term, section_number, crn,
  meetings: [{ type, start_time, end_time, days_of_week, instructors }]
}]

// GPA by course
GET /api/gpa/CS/128
Response: {
  course: "CS 128",
  avg_gpa: 3.21,
  records: [{ professor_name, gpa }]
}
```

---

## Files to Create

```
frontend/src/
├── pages/
│   └── CoursePage.tsx              # Main page component
├── components/
│   └── course-page/
│       ├── CourseHeader.tsx
│       ├── PrerequisiteMap.tsx     # Grid with color highlighting
│       ├── PrereqLegend.tsx        # Color legend
│       ├── PrereqCourseCard.tsx    # Course card in prereq grid
│       ├── CourseDescription.tsx
│       ├── GPAAnalysis.tsx         # Tabbed charts
│       ├── GradeDistributionChart.tsx
│       ├── ProfessorGPAChart.tsx
│       ├── ProfessorGrid.tsx
│       ├── ProfessorCard.tsx
│       └── AvailabilityHistory.tsx
├── hooks/
│   └── useCourseData.ts            # React Query hook
└── data/
    └── prerequisites.ts            # Hardcoded prereq data (MVP)
```

---

## Shared Components (Coordinate with Claude's Implementation)

These components should be consistent across both parts:

### CourseCard (shared/CourseCard.tsx)
```typescript
interface CourseCardProps {
  subjectCode: string;    // "CS"
  courseNumber: string;   // "128"
  title: string;          // "Introduction to Computer Science"
  creditHours: number;    // 3
  avgGpa?: number;        // 3.45
  onClick?: () => void;
}
```

### GPABadge (shared/GPABadge.tsx)
Displays GPA with appropriate color coding based on value.

### RatingDisplay (shared/RatingDisplay.tsx)
Displays RMP rating (stars or numeric).

---

## Integration Points

1. **Header**: Use shared Header component (Claude will build this)
2. **"Add to Plan" Button**: Should store selected course and redirect to `/planner` with course pre-selected
3. **Navigation**: Course cards in prereq map should link to `/courses/:subject/:number`
4. **Shared Types**: Use common TypeScript interfaces for Course, Professor, etc.

---

## Styling Guidelines

- Use Tailwind CSS for all styling
- Use shadcn/ui components (Card, Tabs, Badge, Button, etc.)
- Add Framer Motion animations for:
  - Page load transitions
  - Prerequisite highlighting transitions
  - Card hover effects
- Make it responsive (mobile-friendly)
- Keep the UI clean and modern

---

## Verification Checklist

1. Navigate to `/courses/CS/128`
2. Verify course header shows correct data from API
3. Check prerequisite map renders courses in grid
4. Hover over a course - verify prereqs/postreqs highlight
5. Click highlighted course - verify navigation works
6. Verify GPA charts display data correctly
7. Check professor cards show RMP ratings
8. Verify availability grid shows historical offerings
9. Test "Add to Plan" button functionality
10. Test responsive layout on mobile
