# UIUC Course Planner - Main Application

**Assigned to: Claude**

## Overview
Build the Home page, Account page, Course Planner, and authentication system. Also implement backend changes for user accounts and plan storage.

---

## Tech Stack
- **Framework**: React 18 + Vite + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Charts**: Recharts (for any needed visualizations)
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **State Management**: Zustand
- **Data Fetching**: Axios + React Query
- **Drag & Drop**: @dnd-kit
- **Auth**: JWT with HTTP-only refresh tokens

---

## Pages to Build

### 1. Home Page (`/`)
Landing page for all users:
- Hero section with app name and description
- Feature highlights (GPA data, RMP integration, visual planner)
- Course search bar (searches and redirects to course page)
- "Get Started" CTA → Register (or go to planner if logged in)
- Preview screenshots/mockups of the planner

### 2. Login Page (`/login`)
- Email/password form
- "Don't have an account? Register" link
- Error handling for invalid credentials

### 3. Register Page (`/register`)
- Email, password, confirm password
- Optional: name, major, start year/term
- "Already have an account? Login" link

### 4. Account Page (`/account`) - Protected
User profile and saved plans:
- User info display (name, email, major, start year)
- Edit profile button/form
- List of saved plans showing:
  - Plan name
  - Created date
  - Total credits
  - Actions: Open, Rename, Delete
- "Create New Plan" button

### 5. Planner Page (`/planner/:planId?`) - Protected
Main course planner interface:
- Semester grid with horizontal scroll
- Course cards with status indicators
- Drag and drop between semesters
- Add Course modal with search
- Collapsible sidebar for prior credits
- Auto-save to backend
- Semester management (add/remove semesters)

---

## Page Layouts

### Home Page
```
┌─────────────────────────────────────────────────────────────────┐
│  Header                                              [Login]    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│           Plan Your UIUC Journey                                │
│    Compare professors, track GPA data, build your schedule      │
│                                                                 │
│         [Search for a course...]                                │
│                                                                 │
│         [Get Started - It's Free]                               │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│  Features:                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                      │
│  │ GPA Data │  │ RMP      │  │ Visual   │                      │
│  │ Compare  │  │ Ratings  │  │ Planner  │                      │
│  └──────────┘  └──────────┘  └──────────┘                      │
│                                                                 │
│  [Screenshot preview of planner]                                │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Account Page
```
┌─────────────────────────────────────────────────────────────────┐
│  Header                                           [User Menu]   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  My Account                                                     │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Name: John Doe              [Edit Profile]              │   │
│  │  Email: john@illinois.edu                                │   │
│  │  Major: Computer Science                                 │   │
│  │  Started: Fall 2023                                      │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  My Plans                                    [+ Create New Plan]│
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  📋 4-Year CS Plan           120 credits    [Open] [Del] │   │
│  │     Created: Jan 15, 2024                                │   │
│  ├─────────────────────────────────────────────────────────┤   │
│  │  📋 Backup Plan              90 credits     [Open] [Del] │   │
│  │     Created: Jan 20, 2024                                │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Planner Page
```
┌─────────────────────────────────────────────────────────────────┐
│  Header                                           [User Menu]   │
├─────────┬───────────────────────────────────────────────────────┤
│ Prior   │  Fall 2023   Spring 2024   Fall 2024   Spring 2025   │
│ Credits │  16 hrs      15 hrs        17 hrs      16 hrs        │
│         │ ┌─────────┐ ┌─────────┐  ┌─────────┐ ┌─────────┐    │
│ ┌─────┐ │ │ CS 124  │ │ CS 128  │  │ CS 225  │ │ CS 233  │    │
│ │AP   │ │ │ 3 hrs   │ │ 3 hrs   │  │ 4 hrs   │ │ 3 hrs   │    │
│ │Calc │ │ └─────────┘ └─────────┘  └─────────┘ └─────────┘    │
│ │4hrs │ │ ┌─────────┐ ┌─────────┐  ┌─────────┐ ┌─────────┐    │
│ └─────┘ │ │ MATH221 │ │ MATH231 │  │ MATH241 │ │ CS 374  │    │
│         │ │ 4 hrs   │ │ 3 hrs   │  │ 4 hrs   │ │ 4 hrs   │    │
│ [+Add]  │ └─────────┘ └─────────┘  └─────────┘ └─────────┘    │
│         │                                                       │
│         │ [+ Add Course] [+ Add Course] [+ Add Course] [+ Add] │
│         │                                                       │
│         │                              [+ Add Semester]         │
└─────────┴───────────────────────────────────────────────────────┘
```

---

## Components to Build

### Layout Components
- `Header.tsx` - Top nav with logo, nav links, user menu (shared with Gemini's page)
- `Sidebar.tsx` - Collapsible prior credits panel
- `MainLayout.tsx` - Layout wrapper with header
- `ProtectedRoute.tsx` - Route guard for authenticated pages

### Planner Components
- `PlannerBoard.tsx` - Main grid container with horizontal scroll
- `SemesterColumn.tsx` - Single semester column (Fall 2023, etc.)
- `CourseCard.tsx` - Draggable course card with status
- `AddCourseModal.tsx` - Modal with term selector, course search, credits
- `AddCourseButton.tsx` - "+ Add Course" trigger button
- `PriorCreditsPanel.tsx` - Sidebar listing prior/transfer credits

### Auth Components
- `LoginForm.tsx` - Email/password form
- `RegisterForm.tsx` - Registration form
- `UserMenu.tsx` - Dropdown with account/logout options

### Account Components
- `UserProfile.tsx` - Display/edit user info
- `PlanList.tsx` - List of user's saved plans
- `PlanCard.tsx` - Individual plan in the list
- `CreatePlanModal.tsx` - Modal for creating new plan

### Home Components
- `HeroSection.tsx` - Main hero with CTA
- `FeatureCards.tsx` - Feature highlights
- `CourseSearchBar.tsx` - Search input that redirects to course page

---

## State Management (Zustand)

### authStore.ts
```typescript
interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
}
```

### planStore.ts
```typescript
interface PlanState {
  plans: Plan[];
  activePlan: Plan | null;
  isDirty: boolean;

  loadPlans: () => Promise<void>;
  createPlan: (name: string, startYear: number, startTerm: string) => Promise<Plan>;
  deletePlan: (id: number) => Promise<void>;
  setActivePlan: (id: number) => void;

  addCourse: (semesterId: number, course: PlannedCourse) => void;
  removeCourse: (semesterId: number, courseId: number) => void;
  moveCourse: (fromSemId: number, toSemId: number, courseId: number) => void;

  addSemester: (year: number, term: string) => void;
  removeSemester: (semesterId: number) => void;

  savePlan: () => Promise<void>;  // Auto-called on changes (debounced)
}
```

### uiStore.ts
```typescript
interface UIState {
  sidebarOpen: boolean;
  activeModal: 'addCourse' | 'createPlan' | 'editProfile' | null;
  modalData: any;

  toggleSidebar: () => void;
  openModal: (modal: string, data?: any) => void;
  closeModal: () => void;
}
```

---

## Backend Changes Required

### New Database Tables
Add to `app/database.py`:

```sql
-- User accounts
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    name TEXT,
    major TEXT,
    start_year INTEGER,
    start_term TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Refresh tokens for JWT
CREATE TABLE refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    revoked INTEGER DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Course plans
CREATE TABLE plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL DEFAULT 'My Plan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Semesters within a plan
CREATE TABLE plan_semesters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id INTEGER NOT NULL,
    year INTEGER NOT NULL,
    term TEXT NOT NULL CHECK(term IN ('fall', 'spring', 'summer', 'winter')),
    sort_order INTEGER NOT NULL,
    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE,
    UNIQUE(plan_id, year, term)
);

-- Courses in semesters
CREATE TABLE planned_courses (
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
    FOREIGN KEY (semester_id) REFERENCES plan_semesters(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Prior/transfer credits
CREATE TABLE prior_credits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id INTEGER NOT NULL,
    course_id INTEGER,
    custom_name TEXT,
    credit_hours INTEGER NOT NULL,
    source TEXT,  -- 'AP', 'Transfer', 'IB', etc.
    FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id)
);

-- Indexes
CREATE INDEX idx_plans_user ON plans(user_id);
CREATE INDEX idx_plan_semesters_plan ON plan_semesters(plan_id);
CREATE INDEX idx_planned_courses_semester ON planned_courses(semester_id);
CREATE INDEX idx_users_email ON users(email);
```

### New API Endpoints
Add to `app/server.py`:

**Authentication:**
```
POST /api/auth/register
  Body: { email, password, name?, major?, start_year?, start_term? }
  Response: { user, access_token }
  Sets: refresh_token cookie

POST /api/auth/login
  Body: { email, password }
  Response: { user, access_token }
  Sets: refresh_token cookie

POST /api/auth/logout
  Clears: refresh_token cookie

POST /api/auth/refresh
  Reads: refresh_token cookie
  Response: { access_token }

GET /api/auth/me
  Headers: Authorization: Bearer <token>
  Response: { user }

PUT /api/auth/me
  Headers: Authorization: Bearer <token>
  Body: { name?, major?, start_year?, start_term? }
  Response: { user }
```

**Plans:**
```
GET /api/plans
  Headers: Authorization: Bearer <token>
  Response: [{ id, name, created_at, total_credits, semester_count }]

POST /api/plans
  Headers: Authorization: Bearer <token>
  Body: { name, start_year?, start_term? }
  Response: { plan with auto-generated semesters }

GET /api/plans/:id
  Headers: Authorization: Bearer <token>
  Response: {
    id, name,
    semesters: [{ id, year, term, courses: [...] }],
    prior_credits: [...]
  }

PUT /api/plans/:id
  Headers: Authorization: Bearer <token>
  Body: { name?, semesters?, prior_credits? }
  Response: { updated plan }

DELETE /api/plans/:id
  Headers: Authorization: Bearer <token>

POST /api/plans/:id/semesters
  Body: { year, term }
  Response: { semester }

DELETE /api/plans/:id/semesters/:semesterId

POST /api/plans/:id/semesters/:semesterId/courses
  Body: { course_id?, custom_name?, credit_hours, status? }
  Response: { planned_course with course details }

PUT /api/plans/:id/courses/:courseId
  Body: { semester_id?, status?, notes? }
  Response: { planned_course }

DELETE /api/plans/:id/courses/:courseId

POST /api/plans/:id/prior-credits
  Body: { course_id?, custom_name?, credit_hours, source }

DELETE /api/plans/:id/prior-credits/:creditId
```

### Backend Dependencies
Add to `requirements.txt`:
```
flask-jwt-extended>=4.5.0
bcrypt>=4.0.0
python-dotenv>=1.0.0
```

---

## Files to Create

### Frontend
```
frontend/src/
├── pages/
│   ├── HomePage.tsx
│   ├── LoginPage.tsx
│   ├── RegisterPage.tsx
│   ├── AccountPage.tsx
│   └── PlannerPage.tsx
├── components/
│   ├── layout/
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── MainLayout.tsx
│   │   └── ProtectedRoute.tsx
│   ├── planner/
│   │   ├── PlannerBoard.tsx
│   │   ├── SemesterColumn.tsx
│   │   ├── CourseCard.tsx
│   │   ├── AddCourseModal.tsx
│   │   ├── AddCourseButton.tsx
│   │   └── PriorCreditsPanel.tsx
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── UserMenu.tsx
│   ├── account/
│   │   ├── UserProfile.tsx
│   │   ├── PlanList.tsx
│   │   ├── PlanCard.tsx
│   │   └── CreatePlanModal.tsx
│   ├── home/
│   │   ├── HeroSection.tsx
│   │   ├── FeatureCards.tsx
│   │   └── CourseSearchBar.tsx
│   └── shared/
│       ├── CourseCard.tsx      # Shared with Gemini
│       ├── GPABadge.tsx        # Shared with Gemini
│       └── LoadingSpinner.tsx
├── stores/
│   ├── authStore.ts
│   ├── planStore.ts
│   └── uiStore.ts
├── hooks/
│   ├── useAuth.ts
│   ├── usePlan.ts
│   └── useCourseSearch.ts
├── api/
│   ├── client.ts           # Axios instance with interceptors
│   ├── auth.ts
│   ├── plans.ts
│   └── courses.ts
└── types/
    ├── user.ts
    ├── plan.ts
    └── course.ts
```

### Backend (modify existing)
```
app/
├── server.py       # Add auth and plan endpoints
└── database.py     # Add user/plan tables and methods
```

---

## Semester Generation Logic

When creating a new plan:
1. Get user's start year and term (or use defaults)
2. Auto-generate 8 semesters (4 years of Fall + Spring)
3. Allow user to add/remove semesters manually

```typescript
function generateSemesters(startYear: number, startTerm: 'fall' | 'spring'): Semester[] {
  const semesters = [];
  let year = startYear;
  let term = startTerm;

  for (let i = 0; i < 8; i++) {
    semesters.push({ year, term, sort_order: i });
    if (term === 'fall') {
      term = 'spring';
      year++;
    } else {
      term = 'fall';
    }
  }
  return semesters;
}
```

---

## Shared Components (Coordinate with Gemini)

These components should be consistent across both parts:

### CourseCard (shared/CourseCard.tsx)
```typescript
interface CourseCardProps {
  subjectCode: string;
  courseNumber: string;
  title: string;
  creditHours: number;
  avgGpa?: number;
  status?: 'planned' | 'completed' | 'in_progress';
  draggable?: boolean;
  onClick?: () => void;
}
```

### GPABadge (shared/GPABadge.tsx)
Displays GPA with appropriate color coding.

---

## Integration Points

1. **Header**: Shared across all pages including Gemini's Course Page
2. **Course Page Link**: Clicking a course card in planner → `/courses/:subject/:number`
3. **Add to Plan**: Course Page's "Add to Plan" button should work with planner
4. **Shared Types**: Use common TypeScript interfaces

---

## Styling Guidelines

- Use Tailwind CSS for all styling
- Use shadcn/ui components
- Add Framer Motion animations for:
  - Page transitions
  - Modal open/close
  - Drag and drop feedback
  - Card interactions
- Make it responsive
- Keep UI clean and modern

---

## Verification Checklist

### Auth Flow
1. Register new user with email/password
2. Login with credentials
3. Verify JWT token in memory, refresh token in cookie
4. Refresh page - verify stays logged in (auto-refresh)
5. Logout - verify tokens cleared

### Account Page
1. View user profile info
2. Edit profile (name, major)
3. Create new plan
4. View list of plans
5. Delete a plan

### Planner
1. Create plan with auto-generated semesters
2. Search and add course via modal
3. Drag course between semesters
4. Remove course from semester
5. Add new semester
6. Remove semester
7. Add prior credit
8. Verify auto-save (check network/database)
9. Refresh page - verify plan persists

### Home Page
1. Search for course - verify redirects to course page
2. Click "Get Started" - verify registration flow
3. If logged in, verify shows "Go to Planner"

### Integration
1. From Course Page "Add to Plan" - verify course appears in planner
2. From Planner click course - verify navigates to Course Page
