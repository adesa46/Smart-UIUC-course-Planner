import os
import tempfile
import unittest

from app.database import Database
import app.server as server


class ApiFlowTests(unittest.TestCase):
    def setUp(self):
        handle, self.path = tempfile.mkstemp(suffix='.db')
        os.close(handle)
        server.db = Database(self.path)
        server.app.config.update(TESTING=True, JWT_SECRET_KEY='test-secret-that-is-at-least-32-bytes')
        self.client = server.app.test_client()

    def tearDown(self):
        os.remove(self.path)

    def auth(self):
        response = self.client.post('/api/auth/register', json={
            'email': 'student@illinois.edu', 'password': 'strong-pass',
            'name': 'Test Student', 'start_year': 2026, 'start_term': 'fall',
        })
        self.assertEqual(response.status_code, 201)
        data = response.get_json()
        return {'Authorization': f"Bearer {data['access_token']}"}, data

    def test_health_and_validation(self):
        self.assertEqual(self.client.get('/api/health').status_code, 200)
        response = self.client.post('/api/auth/register', json={
            'email': 'bad', 'password': 'short',
        })
        self.assertEqual(response.status_code, 400)

    def test_complete_plan_flow(self):
        headers, auth = self.auth()
        refresh = self.client.post('/api/auth/refresh', headers={
            'Authorization': f"Bearer {auth['refresh_token']}"
        })
        self.assertEqual(refresh.status_code, 200)

        created = self.client.post('/api/plans', headers=headers, json={'name': 'Degree Plan'})
        self.assertEqual(created.status_code, 201)
        plan = created.get_json()
        self.assertEqual(len(plan['semesters']), 8)

        semester = plan['semesters'][0]
        added = self.client.post(
            f"/api/plans/{plan['id']}/semesters/{semester['id']}/courses",
            headers=headers, json={'custom_name': 'CS Elective', 'credit_hours': 3},
        )
        self.assertEqual(added.status_code, 201)
        course = added.get_json()

        destination = plan['semesters'][1]
        moved = self.client.put(
            f"/api/plans/{plan['id']}/courses/{course['id']}", headers=headers,
            json={'semester_id': destination['id'], 'status': 'in_progress'},
        )
        self.assertEqual(moved.status_code, 200)

        loaded = self.client.get(f"/api/plans/{plan['id']}", headers=headers).get_json()
        target = next(s for s in loaded['semesters'] if s['id'] == destination['id'])
        self.assertEqual(target['courses'][0]['status'], 'in_progress')


if __name__ == '__main__':
    unittest.main()
