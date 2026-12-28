import json

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from .models import AppCollection, LegacyDataMigration, UserProfile


class AppStateApiTests(TestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="admin@example.test",
            email="admin@example.test",
            password="SecureTestPassword123!",
        )

    def test_import_hashes_legacy_passwords_and_removes_them_from_collection(self):
        self.client.force_login(self.admin)

        response = self.client.post(
            reverse("api-state-import"),
            data=json.dumps({
                "collections": {
                    "sms_users": [
                        {
                            "id": "student-1",
                            "email": "student@example.test",
                            "password": "LegacyPassword123!",
                            "role": "student",
                            "studentId": "S-001",
                        },
                        {
                            "id": "legacy-admin",
                            "email": "legacy-admin@example.test",
                            "password": "LegacyAdminPassword123!",
                            "role": "admin",
                        },
                    ],
                    "sms_books": [{"id": "book-1", "title": "Sample"}],
                }
            }),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 200)
        imported_user = User.objects.get(username="student@example.test")
        self.assertTrue(imported_user.check_password("LegacyPassword123!"))
        self.assertFalse(User.objects.filter(username="legacy-admin@example.test").exists())
        users_collection = AppCollection.objects.get(name="sms_users")
        self.assertNotIn("password", users_collection.data[0])
        self.assertTrue(LegacyDataMigration.objects.exists())

        updated = self.client.post(
            reverse("api-state-update", args=["sms_books"]),
            data=json.dumps({
                "revision": 1,
                "data": [{"id": "book-1", "title": "Updated"}],
            }),
            content_type="application/json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["revision"], 2)

        stale = self.client.post(
            reverse("api-state-update", args=["sms_books"]),
            data=json.dumps({"revision": 1, "data": []}),
            content_type="application/json",
        )
        self.assertEqual(stale.status_code, 409)

        duplicate = self.client.post(
            reverse("api-state-import"),
            data=json.dumps({"collections": {"sms_books": []}}),
            content_type="application/json",
        )
        self.assertEqual(duplicate.status_code, 409)

    def test_student_state_is_scoped_and_student_cannot_write_shared_books(self):
        student = User.objects.create_user(
            username="student@example.test",
            email="student@example.test",
            password="StudentPassword123!",
        )
        UserProfile.objects.create(
            user=student,
            role="student",
            email="student@example.test",
            student_id="S-001",
        )
        AppCollection.objects.create(name="sms_students", data=[
            {"id": "S-001", "student_id": "S-001", "name": "Own record"},
            {"id": "S-002", "student_id": "S-002", "name": "Other record"},
        ])
        AppCollection.objects.create(name="sms_books", data=[{"id": "book-1"}])
        AppCollection.objects.create(name="sms_users", data=[{"email": "private@example.test"}])
        self.client.force_login(student)

        state = self.client.get(reverse("api-state")).json()["collections"]
        self.assertEqual(state["sms_students"], [
            {"id": "S-001", "student_id": "S-001", "name": "Own record"}
        ])
        self.assertEqual(state["sms_books"], [{"id": "book-1"}])
        self.assertEqual(state["sms_users"], [])

        response = self.client.post(
            reverse("api-state-update", args=["sms_books"]),
            data=json.dumps({"data": []}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 403)

    def test_public_application_is_validated_and_saved_to_postgres_collection(self):
        AppCollection.objects.create(
            name="sms_courses",
            data=[{"id": "course-1", "courseName": "Computer Science"}],
        )
        application = {
            "applicationId": "APP-2026-123456",
            "firstName": "Alex",
            "lastName": "Student",
            "studentEmail": "alex@example.test",
            "parentName": "Parent",
            "parentPhone": "555-0100",
            "courseId": "course-1",
            "courseName": "Untrusted course name",
            "subjects": [{"name": f"Subject {index}", "points": 5} for index in range(6)],
            "totalPoints": 999,
            "status": "Accepted",
        }

        response = self.client.post(
            reverse("api-public-applications"),
            data=json.dumps(application),
            content_type="application/json",
        )

        self.assertEqual(response.status_code, 201)
        saved = AppCollection.objects.get(name="sms_applications").data[0]
        self.assertEqual(saved["courseName"], "Computer Science")
        self.assertEqual(saved["totalPoints"], 30)
        self.assertEqual(saved["status"], "Pending")
