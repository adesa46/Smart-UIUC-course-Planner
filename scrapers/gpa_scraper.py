"""
GPA Data Scraper
Downloads and processes GPA data from Wade Fagen's UIUC dataset.
"""
import pandas as pd
import json
import io
import requests
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.database import Database

GPA_URL = "https://raw.githubusercontent.com/wadefagen/datasets/master/gpa/uiuc-gpa-dataset.csv"

GPA_SCALE = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.67,
    'B+': 3.33, 'B': 3.0, 'B-': 2.67,
    'C+': 2.33, 'C': 2.0, 'C-': 1.67,
    'D+': 1.33, 'D': 1.0, 'D-': 0.67, 'F': 0.0
}


def download_gpa_data(output_file=None, import_to_db=True):
    """
    Download and process GPA data from Wade Fagen's dataset.

    Args:
        output_file: Optional path to save JSON output
        import_to_db: Whether to import into database

    Returns:
        Dictionary of GPA data by professor
    """
    print("Downloading GPA Dataset...")
    response = requests.get(GPA_URL)
    df = pd.read_csv(io.StringIO(response.content.decode('utf-8')))

    # Calculate weighted GPA for every row
    df['Total_Points'] = 0
    df['Total_Students'] = 0

    for grade, points in GPA_SCALE.items():
        if grade in df.columns:
            df['Total_Points'] += df[grade] * points
            df['Total_Students'] += df[grade]

    # Group by Professor and Course
    print("Calculating averages...")
    grouped = df.groupby(['Primary Instructor', 'Subject', 'Number']).agg({
        'Total_Points': 'sum',
        'Total_Students': 'sum',
        'Course Title': 'first'
    }).reset_index()

    grouped['Average_GPA'] = round(
        grouped['Total_Points'] / grouped['Total_Students'], 2)

    # Convert to dictionary
    gpa_data = {}
    for _, row in grouped.iterrows():
        prof = row['Primary Instructor']
        course = f"{row['Subject']} {row['Number']}"
        gpa = row['Average_GPA']

        if prof not in gpa_data:
            gpa_data[prof] = {}
        gpa_data[prof][course] = gpa

    # Save to JSON if output file specified
    if output_file:
        with open(output_file, 'w') as f:
            json.dump(gpa_data, f, indent=4)
        print(f"Saved to {output_file}")

    # Import into database
    if import_to_db:
        print("Importing into database...")
        db = Database()
        count = 0
        for professor_name, courses in gpa_data.items():
            for course_code, gpa in courses.items():
                parts = course_code.split()
                if len(parts) >= 2:
                    subject_code = parts[0]
                    course_number = " ".join(parts[1:])
                    db.add_gpa_record(professor_name, subject_code, course_number, gpa)
                    count += 1
        print(f"Imported {count} GPA records into database")

    return gpa_data


if __name__ == "__main__":
    output_path = os.path.join(os.path.dirname(__file__), "..", "data", "gpa_data.json")
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    download_gpa_data(output_file=output_path)
    print("Done!")
