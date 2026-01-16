from flask import Flask, jsonify, request
from flask_cors import CORS
from .database import Database

app = Flask(__name__)
CORS(app)

db = Database()


@app.route('/')
def home():
    return "UIUC Course API is Running!"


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


def create_app():
    return app


if __name__ == '__main__':
    app.run(debug=True, port=5000)
