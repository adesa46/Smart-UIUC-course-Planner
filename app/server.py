import os
import re
import secrets
import uuid
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
import xml.etree.ElementTree as ET

try:
    import bcrypt
    from flask_jwt_extended import (
        JWTManager, create_access_token, create_refresh_token,
        jwt_required, get_jwt_identity, get_jwt
    )
    AUTH_ENABLED = True
except ImportError:
    AUTH_ENABLED = False
    print("Warning: bcrypt or flask-jwt-extended not installed. Auth endpoints disabled.")

from app.database import Database
from app.optimizer import ScheduleOptimizer

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": os.environ.get(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")}}, supports_credentials=True)

# JWT Configuration
app.config['JWT_SECRET_KEY'] = os.environ.get(
    'JWT_SECRET_KEY', 'uiuc-course-planner-development-secret-change-in-production'
)
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(minutes=15)
app.config['JWT_REFRESH_TOKEN_EXPIRES'] = timedelta(days=7)
app.config['JWT_TOKEN_LOCATION'] = ['headers']

if AUTH_ENABLED:
    jwt = JWTManager(app)

db = Database()


def auth_required(f):
    """Decorator that requires authentication if AUTH_ENABLED, otherwise passes through."""
    if not AUTH_ENABLED:
        @wraps(f)
        def wrapper(*args, **kwargs):
            return f(*args, **kwargs)
        return wrapper
    return jwt_required()(f)


@app.route('/')
def home():
    return jsonify({"name": "UIUC Course Planner API", "status": "ok"})


@app.route('/api/health')
def health():
    return jsonify({"status": "ok", "database": db.get_stats()})


def public_user(user):
    result = dict(user)
    result.pop('password_hash', None)
    return result


def issue_tokens(user_id):
    identity = str(user_id)
    return {
        "access_token": create_access_token(identity=identity),
        "refresh_token": create_refresh_token(identity=identity),
    }


# ==================== GPA Endpoints ====================

@app.route('/api/gpa', methods=['GET'])
def get_gpa():
    course_query = request.args.get('course')
    professor_query = request.args.get('professor')

    if course_query:
        results = db.search_gpa(course_query)
        return jsonify(results)

    if professor_query:
        professors = db.search_professors(professor_query)
        results = []
        for prof in professors:
            gpa_records = db.get_gpa_by_professor(prof['name'])
            if gpa_records:
                results.append({
                    "professor": prof['name'],
                    "courses": gpa_records
                })
        return jsonify(results)

    return jsonify({"error": "Missing 'course' or 'professor' parameter"}), 400


@app.route('/api/gpa/<subject>/<number>', methods=['GET'])
def get_course_gpa(subject, number):
    results = db.get_gpa_by_course(subject.upper(), number)
    if results:
        gpas = [r['gpa'] for r in results]
        return jsonify({
            "course": f"{subject.upper()} {number}",
            "avg_gpa": round(sum(gpas) / len(gpas), 2),
            "records": results
        })
    return jsonify({"error": "Course not found"}), 404


# ==================== Professor Endpoints ====================

@app.route('/api/professors', methods=['GET'])
def search_professors():
    query = request.args.get('q')
    if not query:
        return jsonify({"error": "Missing 'q' parameter"}), 400

    results = db.search_professors(query)
    return jsonify(results)


@app.route('/api/professors/<name>', methods=['GET'])
def get_professor(name):
    professor = db.get_professor(name=name)
    if not professor:
        return jsonify({"error": "Professor not found"}), 404

    result = dict(professor)
    result['gpa_records'] = db.get_gpa_by_professor(name)
    result['rating'] = db.get_professor_rating(professor['id'])

    return jsonify(result)


@app.route('/api/rmp', methods=['GET'])
def get_rmp():
    prof_name = request.args.get('prof')
    if not prof_name:
        return jsonify({"error": "Missing 'prof' parameter"}), 400

    professors = db.search_professors(prof_name)
    results = []
    for prof in professors:
        rating = db.get_professor_rating(prof['id'])
        if rating:
            results.append({
                "name": prof['name'],
                "department": prof.get('department'),
                "rating": rating['rating'],
                "difficulty": rating['difficulty'],
                "num_ratings": rating['num_ratings'],
                "would_take_again": rating['would_take_again']
            })

    if results:
        return jsonify(results)
    return jsonify({"error": "No ratings found for professor"}), 404


# ==================== Course Endpoints ====================

@app.route('/api/subjects', methods=['GET'])
def get_subjects():
    return jsonify(db.get_all_subjects())


@app.route('/api/courses', methods=['GET'])
def search_courses():
    query = request.args.get('q')
    if not query:
        return jsonify({"error": "Missing 'q' parameter"}), 400

    results = db.search_courses(query)
    return jsonify(results)


@app.route('/api/courses/<subject>', methods=['GET'])
def get_courses_by_subject(subject):
    results = db.get_courses_by_subject(subject.upper())
    return jsonify(results)


@app.route('/api/courses/<subject>/<number>', methods=['GET'])
def get_course(subject, number):
    year = request.args.get('year')
    term = request.args.get('term')

    details = db.get_full_course_details(subject.upper(), number, year, term)
    if details:
        return jsonify(details)
    return jsonify({"error": "Course not found"}), 404


@app.route('/api/sections/<subject>/<number>', methods=['GET'])
def get_sections(subject, number):
    year = request.args.get('year')
    term = request.args.get('term')

    sections = db.get_sections(subject.upper(), number, year, term)
    results = []
    for section in sections:
        section_detail = db.get_section_with_meetings(section['id'])
        if section_detail:
            results.append(section_detail)

    return jsonify(results)


# ==================== Stats Endpoint ====================

@app.route('/api/stats', methods=['GET'])
def get_stats():
    return jsonify(db.get_stats())


# ==================== Authentication Endpoints ====================

@app.route('/api/auth/register', methods=['POST'])
def register():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    email = (data.get('email') or '').strip().lower()
    password = data.get('password')

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        return jsonify({"error": "Enter a valid email address"}), 400
    if len(password) < 8:
        return jsonify({"error": "Password must be at least 8 characters"}), 400
    if data.get('start_term') not in (None, 'fall', 'spring', 'summer', 'winter'):
        return jsonify({"error": "Invalid start term"}), 400

    # Check if user exists
    existing_user = db.get_user_by_email(email)
    if existing_user:
        return jsonify({"error": "Email already registered"}), 400

    # Hash password
    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

    # Create user
    user_id = db.create_user(
        email=email,
        password_hash=password_hash,
        name=data.get('name'),
        major=data.get('major'),
        start_year=data.get('start_year'),
        start_term=data.get('start_term')
    )

    user = public_user(db.get_user_by_id(user_id))
    return jsonify({"user": user, **issue_tokens(user_id)}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    email = (data.get('email') or '').strip().lower()
    password = data.get('password')

    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400

    user = db.get_user_by_email(email)
    if not user:
        return jsonify({"error": "Invalid email or password"}), 401

    if not bcrypt.checkpw(password.encode('utf-8'), user['password_hash'].encode('utf-8')):
        return jsonify({"error": "Invalid email or password"}), 401

    return jsonify({"user": public_user(user), **issue_tokens(user['id'])})


@app.route('/api/auth/guest', methods=['POST'])
def guest_login():
    """Create a private server-backed guest workspace for instant evaluation."""
    guest_id = uuid.uuid4().hex
    password_hash = bcrypt.hashpw(secrets.token_bytes(32), bcrypt.gensalt()).decode('utf-8')
    user_id = db.create_user(
        email=f"guest-{guest_id}@planner.local",
        password_hash=password_hash,
        name="Guest Student",
        start_year=datetime.now().year,
        start_term='fall',
    )
    user = public_user(db.get_user_by_id(user_id))
    return jsonify({"user": user, **issue_tokens(user_id)}), 201


@app.route('/api/auth/logout', methods=['POST'])
def logout():
    # In a more complete implementation, we would revoke the token
    return jsonify({"message": "Logged out successfully"})


@app.route('/api/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    current_user = get_jwt_identity()
    access_token = create_access_token(identity=current_user)
    return jsonify({"access_token": access_token})


@app.route('/api/auth/me', methods=['GET'])
@auth_required
def get_me():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    user = db.get_user_by_id(user_id)
    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify(public_user(user))


@app.route('/api/auth/me', methods=['PUT'])
@auth_required
def update_me():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    if data.get('start_term') not in (None, 'fall', 'spring', 'summer', 'winter'):
        return jsonify({"error": "Invalid start term"}), 400

    user = db.update_user(user_id, **data)
    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify(public_user(user))


# ==================== Plan Endpoints ====================

@app.route('/api/plans', methods=['GET'])
@auth_required
def get_plans():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    plans = db.get_user_plans(user_id)
    return jsonify(plans)


@app.route('/api/plans', methods=['POST'])
@auth_required
def create_plan():
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    name = (data.get('name') or 'My Plan').strip()
    if len(name) > 80:
        return jsonify({"error": "Plan name must be 80 characters or fewer"}), 400
    start_year = data.get('start_year')
    start_term = data.get('start_term')

    # If no start info provided, try to get from user
    if not start_year or not start_term:
        user = db.get_user_by_id(user_id)
        if user:
            start_year = start_year or user.get('start_year') or datetime.now().year
            start_term = start_term or user.get('start_term') or 'fall'

    plan_id = db.create_plan(user_id, name, start_year, start_term)
    plan = db.get_plan(plan_id, user_id)

    return jsonify(plan), 201


@app.route('/api/plans/<int:plan_id>', methods=['GET'])
@auth_required
def get_plan(plan_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    plan = db.get_plan(plan_id, user_id)

    if not plan:
        return jsonify({"error": "Plan not found"}), 404

    return jsonify(plan)


@app.route('/api/plans/<int:plan_id>', methods=['PUT'])
@auth_required
def update_plan(plan_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    data = request.get_json() or {}

    plan = db.update_plan(plan_id, user_id, name=data.get('name'))
    if not plan:
        return jsonify({"error": "Plan not found"}), 404

    return jsonify(plan)


@app.route('/api/plans/<int:plan_id>', methods=['DELETE'])
@auth_required
def delete_plan(plan_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    success = db.delete_plan(plan_id, user_id)

    if not success:
        return jsonify({"error": "Plan not found"}), 404

    return jsonify({"message": "Plan deleted"})


# ==================== Plan Semester Endpoints ====================

@app.route('/api/plans/<int:plan_id>/semesters', methods=['POST'])
@auth_required
def add_semester(plan_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    data = request.get_json()

    if not data or 'year' not in data or 'term' not in data:
        return jsonify({"error": "Year and term are required"}), 400
    if data.get('term') not in ('fall', 'spring', 'summer', 'winter'):
        return jsonify({"error": "Invalid term"}), 400

    semester = db.add_plan_semester(plan_id, data['year'], data['term'], user_id)
    if not semester:
        return jsonify({"error": "Plan not found"}), 404

    semester['courses'] = []
    return jsonify(semester), 201


@app.route('/api/plans/<int:plan_id>/semesters/<int:semester_id>', methods=['DELETE'])
@auth_required
def delete_semester(plan_id, semester_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())
    success = db.delete_plan_semester(plan_id, semester_id, user_id)

    if not success:
        return jsonify({"error": "Semester not found"}), 404

    return jsonify({"message": "Semester deleted"})


# ==================== Planned Course Endpoints ====================

@app.route('/api/plans/<int:plan_id>/semesters/<int:semester_id>/courses', methods=['POST'])
@auth_required
def add_course_to_semester(plan_id, semester_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())

    # Verify plan ownership
    plan = db.get_plan(plan_id, user_id)
    if not plan:
        return jsonify({"error": "Plan not found"}), 404

    # Verify semester belongs to plan
    semester_exists = any(s['id'] == semester_id for s in plan['semesters'])
    if not semester_exists:
        return jsonify({"error": "Semester not found"}), 404

    data = request.get_json() or {}
    if not data.get('course_id') and not (data.get('custom_name') or '').strip():
        return jsonify({"error": "Choose a course or provide a custom name"}), 400
    course = db.add_planned_course(
        semester_id=semester_id,
        course_id=data.get('course_id'),
        custom_name=data.get('custom_name'),
        credit_hours=data.get('credit_hours', 3),
        status=data.get('status', 'planned')
    )

    return jsonify(course), 201


@app.route('/api/plans/<int:plan_id>/courses/<int:course_id>', methods=['PUT'])
@auth_required
def update_course_in_plan(plan_id, course_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())

    # Verify plan ownership
    plan = db.get_plan(plan_id, user_id)
    if not plan:
        return jsonify({"error": "Plan not found"}), 404

    if not db.planned_course_belongs_to_plan(course_id, plan_id):
        return jsonify({"error": "Course not found"}), 404

    data = request.get_json() or {}
    if data.get('semester_id') and not any(s['id'] == data['semester_id'] for s in plan['semesters']):
        return jsonify({"error": "Destination semester not found"}), 404
    course = db.update_planned_course(course_id, **data)

    if not course:
        return jsonify({"error": "Course not found"}), 404

    return jsonify(course)


@app.route('/api/plans/<int:plan_id>/courses/<int:course_id>', methods=['DELETE'])
@auth_required
def delete_course_from_plan(plan_id, course_id):
    if not AUTH_ENABLED:
        return jsonify({"error": "Authentication not enabled"}), 503

    user_id = int(get_jwt_identity())

    # Verify plan ownership
    plan = db.get_plan(plan_id, user_id)
    if not plan:
        return jsonify({"error": "Plan not found"}), 404

    if not db.planned_course_belongs_to_plan(course_id, plan_id):
        return jsonify({"error": "Course not found"}), 404

    success = db.delete_planned_course(course_id)
    if not success:
        return jsonify({"error": "Course not found"}), 404

    return jsonify({"message": "Course removed"})


# ==================== Optimizer Endpoints ====================

@app.route('/api/optimize_schedule', methods=['POST'])
def optimize_schedule():
    data = request.get_json() or {}
    courses = data.get('courses', [])
    year = data.get('year', '2026')
    term = data.get('term', 'fall')
    criteria = data.get('criteria', 'gpa_disparity')
    blocked_times = data.get('blocked_times', [])
    
    if not courses:
        return jsonify({"error": "No courses provided"}), 400
    if len(courses) > 12:
        return jsonify({"error": "Optimize at most 12 courses at a time"}), 400
        
    optimizer = ScheduleOptimizer()
    schedules = optimizer.optimize(courses, year, term, criteria, blocked_times)
    
    return jsonify(schedules)


@app.route('/api/status/<year>/<term>/<subject>/<number>/<crn>', methods=['GET'])
def get_live_section_status(year, term, subject, number, crn):
    """Fetch live enrollment status from UIUC Course Explorer XML API."""
    url = f"https://courses.illinois.edu/cisapp/explorer/schedule/{year}/{term}/{subject}/{number}/{crn}.xml"
    try:
        response = requests.get(url, timeout=5)
        if response.status_code == 200:
            root = ET.fromstring(response.content)
            enrollment_elem = root.find('.//enrollmentStatus')
            if enrollment_elem is None:
                # Try without prefix just in case
                enrollment_elem = root.find('enrollmentStatus')
            
            if enrollment_elem is not None:
                return jsonify({"status": enrollment_elem.text, "success": True})
            else:
                return jsonify({"status": "Unknown", "success": True})
        return jsonify({"error": "Failed to fetch status", "success": False}), 400
    except Exception as e:
        return jsonify({"error": str(e), "success": False}), 500


def create_app():
    return app


if __name__ == '__main__':
    app.run(debug=True, port=5000)
