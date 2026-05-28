import sys
import os
import sqlite3

sys.path.insert(0, os.path.abspath('.'))

from app.database import Database
from scrapers.rmp_scraper import scrape_professors

def main():
    print("Finding CS 173 professors...")
    db = Database()
    conn = sqlite3.connect(db.db_path)
    c = conn.cursor()

    # 1. Get course ID for CS 173
    c.execute('SELECT id FROM courses WHERE subject_code="CS" AND number="173"')
    row = c.fetchone()
    if not row:
        print('CS 173 not found in DB! Run course scraper first.')
        return

    course_id = row[0]

    # 2. Get sections
    c.execute('SELECT id FROM sections WHERE course_id=?', (course_id,))
    section_ids = [r[0] for r in c.fetchall()]

    # 3. Get meetings
    meeting_ids = []
    if section_ids:
        placeholders = ','.join('?' for _ in section_ids)
        c.execute(f'SELECT id FROM meetings WHERE section_id IN ({placeholders})', section_ids)
        meeting_ids = [r[0] for r in c.fetchall()]

    # 4. Get professors from sections
    professors = []
    if meeting_ids:
        placeholders = ','.join('?' for _ in meeting_ids)
        c.execute(f'''
            SELECT DISTINCT p.name 
            FROM professors p
            JOIN meeting_instructors mi ON p.id = mi.professor_id
            WHERE mi.meeting_id IN ({placeholders})
        ''', meeting_ids)
        professors.extend([r[0] for r in c.fetchall()])

    # 5. Also get professors from GPA dataset
    c.execute('''
        SELECT DISTINCT p.name 
        FROM course_gpa cg
        JOIN professors p ON cg.professor_id = p.id
        WHERE cg.subject_code="CS" AND cg.course_number="173"
    ''')
    for row in c.fetchall():
        professors.append(row[0])

    # 6. Format names for RateMyProfessor (First Last)
    formatted_names = []
    for name in professors:
        if name.lower() == 'staff':
            continue
        if ', ' in name:
            parts = name.split(', ', 1)
            if len(parts) == 2:
                formatted_names.append(f'{parts[1]} {parts[0]}')
            else:
                formatted_names.append(name)
        else:
            formatted_names.append(name)

    formatted_names = sorted(set(formatted_names))
    
    print(f'\nFound {len(formatted_names)} unique CS 173 professors:')
    for name in formatted_names:
        print(f'  - {name}')
    print('\nStarting Rate My Professor scrape...\n')

    if formatted_names:
        scrape_professors(formatted_names)
        
    print("\nDone! Refresh the browser to see the ratings.")

if __name__ == '__main__':
    main()
