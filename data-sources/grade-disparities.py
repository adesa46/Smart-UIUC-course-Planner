import pandas as pd
import json
import io
import requests

# 1. Get the raw data from Wade's GitHub
url = "https://raw.githubusercontent.com/wadefagen/datasets/master/gpa/uiuc-gpa-dataset.csv"
print("Downloading GPA Dataset...")
s = requests.get(url).content

# 2. Load it into a table (DataFrame)
df = pd.read_csv(io.StringIO(s.decode('utf-8')))

# 3. Define the UIUC GPA Scale
gpa_scale = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.67,
    'B+': 3.33, 'B': 3.0, 'B-': 2.67,
    'C+': 2.33, 'C': 2.0, 'C-': 1.67,
    'D+': 1.33, 'D': 1.0, 'D-': 0.67, 'F': 0.0
}

# 4. Calculate "Weighted GPA" for every single row
# (We need to multiply grades by the number of students who got them)
df['Total_Points'] = 0
df['Total_Students'] = 0

for grade, points in gpa_scale.items():
    if grade in df.columns:
        df['Total_Points'] += df[grade] * points
        df['Total_Students'] += df[grade]

# 5. Group by Professor and Course
# This merges "Fall 2010" and "Spring 2011" into one big average
print("Calculating averages...")
grouped = df.groupby(['Primary Instructor', 'Subject', 'Number']).agg({
    'Total_Points': 'sum',
    'Total_Students': 'sum',
    'Course Title': 'first'
}).reset_index()

# 6. Calculate the final average
grouped['Average_GPA'] = round(
    grouped['Total_Points'] / grouped['Total_Students'], 2)

# 7. Convert to a Dictionary for your website
# Format: { "Angrave, Lawrence": { "CS 125": 3.67, ... } }
gpa_data = {}

for _, row in grouped.iterrows():
    prof = row['Primary Instructor']
    course = f"{row['Subject']} {row['Number']}"
    gpa = row['Average_GPA']

    if prof not in gpa_data:
        gpa_data[prof] = {}

    gpa_data[prof][course] = gpa

# 8. Save to JSON
with open('gpa_data.json', 'w') as f:
    json.dump(gpa_data, f, indent=4)

print("✅ Success! Created gpa_data.json")
