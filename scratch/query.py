import sqlite3

conn = sqlite3.connect('db/database.db')
c = conn.cursor()

c.execute("SELECT DISTINCT type_code FROM sections WHERE course_id = (SELECT id FROM courses WHERE subject_code = 'CS' AND number = '173')")
print(c.fetchall())
