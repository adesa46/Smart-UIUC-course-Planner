import sqlite3
import sys

def main():
    conn = sqlite3.connect('data/uiuc_courses.db')
    c = conn.cursor()

    c.execute('''
        SELECT p.name, cg.gpa 
        FROM course_gpa cg
        JOIN professors p ON cg.professor_id = p.id
        WHERE cg.subject_code='CS' AND cg.course_number='173'
    ''')
    print("GPA records for CS 173 in the database:")
    for row in c.fetchall():
        print(f"  {row[0]}: {row[1]}")

if __name__ == '__main__':
    main()
