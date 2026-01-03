from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import rateMyProfessorScraper  # This imports your renamed scraper.py

app = Flask(__name__)
CORS(app)  # Allows the frontend to talk to this server

# 1. LOAD GPA DATA (We load this once when the server starts)
# This prevents us from re-reading the file every time a user clicks a button.
try:
    with open('gpa_data.json', 'r') as f:
        gpa_data = json.load(f)
    print("✅ GPA Data Loaded Successfully")
except FileNotFoundError:
    print("❌ Error: gpa_data.json not found. Make sure it's in the same folder.")
    gpa_data = {}

# 2. DEFINE ROUTES ( The "Buttons" of your API )


@app.route('/')
def home():
    """A simple check to see if the server is running."""
    return "UIUC Course API is Running!"


@app.route('/api/gpa', methods=['GET'])
def get_gpa_info():
    """
    Returns GPA data for a specific course or professor.
    Example usage: /api/gpa?course=CS128
    """
    course_query = request.args.get('course')

    if course_query:
        # Simple search logic (you can make this smarter later)
        results = [item for item in gpa_data if course_query.upper()
                   in item.get('Course', '').upper()]
        return jsonify(results)

    return jsonify(gpa_data)


@app.route('/api/rmp', methods=['GET'])
def get_rmp_info():
    """
    Uses your scraper to get live Rate My Professor data.
    Example usage: /api/rmp?prof=Wade%20Fagen-Ulmschneider
    """
    prof_name = request.args.get('prof')

    if not prof_name:
        return jsonify({"error": "Missing 'prof' parameter"}), 400

    print(f"🔍 Scraping data for: {prof_name}...")

    # We use the School ID for UIUC (usually 1112 or similar, check your scraper logic)
    # Assuming your scraper has a function like get_professor_stats(school_id, name)
    try:
        # You might need to adjust this line based on your actual scraper function name!
        # I am assuming your function is named get_professor_stats
        data = scraper.get_professor_stats(1112, prof_name)
        return jsonify(data)
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# 3. START THE SERVER
if __name__ == '__main__':
    app.run(debug=True, port=5000)
