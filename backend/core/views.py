import json
import uuid
from functools import wraps

from django.contrib.auth import authenticate, get_user_model, login, logout, update_session_auth_hash
from django.db import IntegrityError, transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import validate_password
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import AppCollection, LegacyDataMigration, UserProfile


COLLECTIONS = {
    "sms_users",
    "sms_students",
    "sms_teachers",
    "sms_departments",
    "sms_classes",
    "sms_courses",
    "sms_modules",
    "sms_books",
    "sms_book_issues",
    "sms_reservations",
    "sms_fines",
    "sms_notifications",
    "sms_hostels",
    "sms_rooms",
    "sms_allocations",
    "sms_announcements",
    "sms_accounts",
    "sms_fees",
    "sms_salaries",
    "sms_applications",
    "sms_attendance",
    "sms_profile_updates",
    "sms_messages",
    "sms_tickets",
    "sms_events",
    "sms_enrollments",
    "sms_calendar",
    "sms_assignment_submissions",
    "sms_submissions",
    "sms_event_registrations",
    "sms_activity_logs",
    "sms_fee_structures",
    "sms_quizzes",
    "sms_quiz_attempts",
    "sms_face_data",
    "sms_face_logs",
    "sms_results",
    "sms_assessments",
    "sms_assignments",
    "sms_exams",
    "sms_timetable",
    "sms_db_version",
}

ROLE_COLLECTIONS = {
    "hod": {
        "sms_departments", "sms_courses", "sms_modules", "sms_classes",
        "sms_students", "sms_teachers", "sms_attendance", "sms_exams",
        "sms_timetable", "sms_assignments", "sms_assignment_submissions",
        "sms_submissions", "sms_results", "sms_assessments", "sms_announcements", "sms_calendar",
        "sms_events", "sms_applications", "sms_enrollments",
    },
    "teacher": {
        "sms_students", "sms_courses", "sms_modules", "sms_classes",
        "sms_attendance", "sms_exams", "sms_timetable", "sms_assignments",
        "sms_assignment_submissions", "sms_results", "sms_assessments",
        "sms_submissions",
        "sms_announcements", "sms_calendar", "sms_messages", "sms_notifications",
        "sms_quizzes", "sms_quiz_attempts",
    },
    "librarian": {
        "sms_books", "sms_book_issues", "sms_reservations", "sms_fines",
        "sms_students", "sms_notifications", "sms_activity_logs",
    },
    "warden": {
        "sms_hostels", "sms_rooms", "sms_allocations", "sms_students",
        "sms_notifications", "sms_activity_logs",
    },
    "accountant": {
        "sms_accounts", "sms_fees", "sms_fee_structures", "sms_salaries",
        "sms_students", "sms_notifications", "sms_activity_logs",
    },
    "student": {
        "sms_departments", "sms_courses", "sms_modules", "sms_books",
        "sms_students", "sms_fees", "sms_attendance", "sms_timetable",
        "sms_assignments", "sms_assignment_submissions", "sms_results",
        "sms_submissions",
        "sms_assessments", "sms_announcements", "sms_calendar", "sms_events",
        "sms_enrollments", "sms_event_registrations", "sms_tickets",
        "sms_messages", "sms_notifications", "sms_quizzes", "sms_quiz_attempts",
        "sms_profile_updates",
    },
}

ROLE_WRITES = {
    "hod": ROLE_COLLECTIONS["hod"],
    "teacher": {
        "sms_attendance", "sms_exams", "sms_assignments",
        "sms_assignment_submissions", "sms_results", "sms_assessments",
        "sms_messages", "sms_quiz_attempts",
    },
    "librarian": {"sms_books", "sms_book_issues", "sms_reservations", "sms_fines"},
    "warden": {"sms_hostels", "sms_rooms", "sms_allocations"},
    "accountant": {"sms_accounts", "sms_fees", "sms_fee_structures", "sms_salaries"},
    "student": {
        "sms_assignment_submissions", "sms_event_registrations", "sms_tickets",
        "sms_submissions",
        "sms_messages", "sms_quiz_attempts", "sms_profile_updates",
    },
}

STUDENT_OWNED = {
    "sms_students", "sms_fees", "sms_attendance", "sms_assignment_submissions",
    "sms_submissions",
    "sms_results", "sms_assessments", "sms_enrollments",
    "sms_event_registrations", "sms_tickets", "sms_messages",
    "sms_notifications", "sms_quiz_attempts", "sms_profile_updates",
}

USER_MODEL = get_user_model()


def api_login_required(view):
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return JsonResponse({"error": "Authentication required."}, status=401)
        return view(request, *args, **kwargs)
    return wrapped


def _json_body(request):
    try:
        return json.loads(request.body or b"{}")
    except (UnicodeDecodeError, json.JSONDecodeError):
        return None


def _user_role(user):
    if user.is_superuser:
        return "admin"
    try:
        return user.profile.role
    except UserProfile.DoesNotExist:
        return "admin" if user.is_staff else "student"


def _user_info(user):
    role = _user_role(user)
    return {
        "id": str(user.pk),
        "email": user.email or user.username,
        "name": user.get_full_name() or user.email or user.username,
        "role": role,
        "is_staff": user.is_staff,
    }


def _is_admin(user):
    return user.is_staff or user.is_superuser


def _user_identifiers(user):
    values = {str(user.pk), user.username.lower()}
    if user.email:
        values.add(user.email.lower())
    try:
        profile = user.profile
        if profile.student_id:
            values.add(profile.student_id.lower())
        if profile.teacher_id:
            values.add(profile.teacher_id.lower())
    except UserProfile.DoesNotExist:
        pass
    return values


def _owns_record(record, user):
    if not isinstance(record, dict):
        return False
    identifiers = _user_identifiers(user)
    for field in (
        "studentId", "student_id", "teacherId", "teacher_id", "userId",
        "user_id", "email", "userEmail", "studentEmail", "teacherEmail",
        "senderId", "receiverId", "recipientId", "ownerId", "authorId",
        "submittedBy",
    ):
        value = record.get(field)
        if value is not None and str(value).lower() in identifiers:
            return True
    return False


def _filter_collection(name, data, user):
    if _is_admin(user):
        return data
    if name not in ROLE_COLLECTIONS.get(_user_role(user), set()):
        return []
    if _user_role(user) == "student" and name in STUDENT_OWNED and isinstance(data, list):
        return [record for record in data if _owns_record(record, user)]
    if name == "sms_users":
        return []
    return data


@ensure_csrf_cookie
@require_GET
def csrf_token(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_POST
def api_login(request):
    payload = _json_body(request)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Invalid JSON body."}, status=400)
    email = str(payload.get("email", "")).strip()
    password = payload.get("password")
    if not email or not isinstance(password, str):
        return JsonResponse({"error": "Email and password are required."}, status=400)

    account = USER_MODEL.objects.filter(email__iexact=email).first()
    username = account.username if account else email
    user = authenticate(request, username=username, password=password)
    if user is None:
        return JsonResponse({"error": "Invalid email or password."}, status=401)

    login(request, user)
    return JsonResponse({"user": _user_info(user)})


@api_login_required
@require_GET
def api_current_user(request):
    return JsonResponse({"user": _user_info(request.user)})


@api_login_required
@require_POST
def api_logout(request):
    logout(request)
    return JsonResponse({"ok": True})


@api_login_required
@require_POST
def api_change_password(request):
    payload = _json_body(request)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Invalid JSON body."}, status=400)
    current_password = payload.get("currentPassword")
    new_password = payload.get("newPassword")
    if not isinstance(current_password, str) or not isinstance(new_password, str):
        return JsonResponse({"error": "Current and new passwords are required."}, status=400)
    if not request.user.check_password(current_password):
        return JsonResponse({"error": "Current password is incorrect."}, status=400)
    try:
        validate_password(new_password, request.user)
    except ValidationError as error:
        return JsonResponse({"error": " ".join(error.messages)}, status=400)
    request.user.set_password(new_password)
    request.user.save(update_fields=["password"])
    update_session_auth_hash(request, request.user)
    return JsonResponse({"ok": True})


@api_login_required
@require_POST
def api_update_profile(request):
    payload = _json_body(request)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Invalid JSON body."}, status=400)
    password = payload.get("password")
    if not isinstance(password, str) or not request.user.check_password(password):
        return JsonResponse({"error": "Password is incorrect."}, status=400)

    email = payload.get("email")
    name = payload.get("name")
    if email is not None:
        if not isinstance(email, str):
            return JsonResponse({"error": "Enter a valid email address."}, status=400)
        try:
            validate_email(email)
        except ValidationError:
            return JsonResponse({"error": "Enter a valid email address."}, status=400)
        if USER_MODEL.objects.filter(email__iexact=email).exclude(pk=request.user.pk).exists():
            return JsonResponse({"error": "This email is already in use."}, status=400)
        request.user.email = email
    if name is not None:
        if not isinstance(name, str) or len(name.strip()) < 2:
            return JsonResponse({"error": "Name must be at least two characters."}, status=400)
        request.user.first_name = name.strip()[:150]

    request.user.save(update_fields=["email", "first_name"])
    if hasattr(request.user, "profile"):
        request.user.profile.email = request.user.email
        request.user.profile.save(update_fields=["email"])
    return JsonResponse({"user": _user_info(request.user)})


@api_login_required
@require_GET
def app_state(request):
    role = _user_role(request.user)
    if not _is_admin(request.user) and role not in ROLE_COLLECTIONS:
        return JsonResponse({"error": "Role is not configured for data access."}, status=403)

    data = {}
    revisions = {}
    for item in AppCollection.objects.all():
        data[item.name] = _filter_collection(item.name, item.data, request.user)
        if _is_admin(request.user) or item.name in ROLE_COLLECTIONS.get(role, set()):
            revisions[item.name] = item.revision
    return JsonResponse({
        "collections": data,
        "revisions": revisions,
        "legacy_imported": LegacyDataMigration.objects.exists(),
    })


@require_GET
def public_catalog(request):
    collections = dict(
        AppCollection.objects.filter(name__in=["sms_departments", "sms_courses"])
        .values_list("name", "data")
    )
    return JsonResponse({
        "departments": collections.get("sms_departments", []),
        "courses": collections.get("sms_courses", []),
    })


@require_POST
def submit_application(request):
    payload = _json_body(request)
    if not isinstance(payload, dict):
        return JsonResponse({"error": "Invalid application data."}, status=400)

    required = (
        "applicationId", "firstName", "lastName", "studentEmail",
        "parentName", "parentPhone", "courseId",
    )
    if any(
        not isinstance(payload.get(field), str) or not payload[field].strip()
        for field in required
    ):
        return JsonResponse({"error": "Complete all required application fields."}, status=400)
    try:
        validate_email(payload["studentEmail"])
    except (ValidationError, TypeError):
        return JsonResponse({"error": "Enter a valid student email address."}, status=400)

    subjects = payload.get("subjects")
    if (
        not isinstance(subjects, list)
        or len(subjects) != 6
        or any(
            not isinstance(item, dict)
            or not str(item.get("name", "")).strip()
            for item in subjects
        )
    ):
        return JsonResponse({"error": "Choose exactly six subjects."}, status=400)
    try:
        points = [int(item["points"]) for item in subjects]
    except (KeyError, TypeError, ValueError):
        return JsonResponse({"error": "Each subject needs a valid point value."}, status=400)
    if any(point < 1 or point > 9 for point in points):
        return JsonResponse({"error": "Subject points must be between 1 and 9."}, status=400)
    if sum(points) > 36:
        return JsonResponse({"error": "The total subject points cannot exceed 36."}, status=400)

    with transaction.atomic():
        courses = AppCollection.objects.filter(name="sms_courses").first()
        if not courses:
            return JsonResponse({"error": "The application course catalog is not configured yet."}, status=503)
        if not isinstance(courses.data, list):
            return JsonResponse({"error": "The application course catalog is invalid."}, status=503)
        selected_course = next(
            (
                course for course in courses.data
                if isinstance(course, dict) and str(course.get("id")) == str(payload["courseId"])
            ),
            None,
        )
        if not selected_course:
            return JsonResponse({"error": "Select a course from the current catalog."}, status=400)

        applications, _ = AppCollection.objects.select_for_update().get_or_create(
            name="sms_applications",
            defaults={"data": []},
        )
        current = applications.data if isinstance(applications.data, list) else []
        if any(item.get("applicationId") == payload.get("applicationId") for item in current if isinstance(item, dict)):
            return JsonResponse({"error": "This application ID has already been submitted."}, status=409)
        application = {
            **payload,
            "courseName": selected_course.get("courseName") or selected_course.get("title", ""),
            "totalPoints": sum(points),
            "status": "Pending",
            "appliedAt": timezone.now().isoformat(),
        }
        applications.data = [*current, application]
        applications.save()

    return JsonResponse({"application": application}, status=201)


def _sanitize_users(users, allow_admin_accounts, allow_password_updates):
    sanitized = []
    for item in users if isinstance(users, list) else []:
        if not isinstance(item, dict):
            continue
        record = dict(item)
        email = str(record.get("email") or "").strip().lower()
        raw_password = record.pop("password", None)
        role = str(record.get("role") or "student").lower()
        if role == "admin" and not allow_admin_accounts:
            sanitized.append(record)
            continue
        if email and raw_password and role in {
            "admin", "student", "teacher", "hod", "librarian", "warden", "accountant"
        }:
            account, created = USER_MODEL.objects.get_or_create(
                username=email,
                defaults={
                    "email": email,
                    "first_name": str(record.get("name") or "")[:150],
                    "is_staff": role == "admin",
                },
            )
            if created or (allow_password_updates and raw_password):
                account.set_password(str(raw_password))
            if allow_password_updates and not account.is_superuser:
                account.is_staff = role == "admin"
            if created or allow_password_updates:
                account.save()
                profile, _ = UserProfile.objects.get_or_create(user=account)
                profile.role = role
                profile.email = email
                profile.student_id = record.get("student_id") or record.get("studentId") or None
                profile.teacher_id = record.get("teacher_id") or record.get("teacherId") or None
                profile.save()
        sanitized.append(record)
    return sanitized


@api_login_required
@require_POST
def import_legacy_data(request):
    if not _is_admin(request.user):
        return JsonResponse({"error": "Administrator access is required."}, status=403)
    payload = _json_body(request)
    if not isinstance(payload, dict) or not isinstance(payload.get("collections"), dict):
        return JsonResponse({"error": "Expected a collections object."}, status=400)
    if LegacyDataMigration.objects.exists():
        return JsonResponse({"error": "Legacy data has already been imported."}, status=409)

    collections = payload["collections"]
    if len(collections) > 60 or any(name not in COLLECTIONS for name in collections):
        return JsonResponse({"error": "Unknown or excessive collection keys."}, status=400)

    try:
        with transaction.atomic():
            for name, data in collections.items():
                if name == "sms_users":
                    data = _sanitize_users(
                        data,
                        allow_admin_accounts=False,
                        allow_password_updates=False,
                    )
                AppCollection.objects.update_or_create(name=name, defaults={"data": data})
            LegacyDataMigration.objects.create(imported_by=request.user)
    except IntegrityError:
        return JsonResponse({"error": "Legacy data has already been imported."}, status=409)

    return JsonResponse({"imported": len(collections)})


@api_login_required
@require_POST
def update_collection(request, name):
    if name not in COLLECTIONS:
        return JsonResponse({"error": "Unknown collection."}, status=404)
    user = request.user
    role = _user_role(user)
    if not _is_admin(user) and name not in ROLE_WRITES.get(role, set()):
        return JsonResponse({"error": "This role cannot update that collection."}, status=403)

    payload = _json_body(request)
    if not isinstance(payload, dict) or "data" not in payload or "revision" not in payload:
        return JsonResponse({"error": "Expected data and revision fields."}, status=400)
    new_data = payload["data"]
    expected_revision = payload["revision"]
    if not isinstance(expected_revision, int) or expected_revision < 0:
        return JsonResponse({"error": "Invalid collection revision."}, status=400)
    if not isinstance(new_data, (list, dict)) and name != "sms_db_version":
        return JsonResponse({"error": "Collection data must be an array or object."}, status=400)

    with transaction.atomic():
        collection, created = AppCollection.objects.select_for_update().get_or_create(name=name)
        if not created and collection.revision != expected_revision:
            return JsonResponse({
                "error": "This collection changed elsewhere. Reload the page before saving again.",
                "revision": collection.revision,
            }, status=409)
        if not _is_admin(user) and role == "student" and name in STUDENT_OWNED:
            old_data = collection.data if isinstance(collection.data, list) else []
            if not isinstance(new_data, list):
                return JsonResponse({"error": "This collection must be an array."}, status=400)
            if any(not _owns_record(record, user) for record in new_data):
                return JsonResponse({"error": "Records must belong to the signed-in user."}, status=403)
            old_hidden = [record for record in old_data if not _owns_record(record, user)]
            collection.data = old_hidden + new_data
        else:
            collection.data = new_data
        collection.revision += 1
        collection.save()

    if name == "sms_users":
        collection.data = _sanitize_users(
            collection.data,
            allow_admin_accounts=True,
            allow_password_updates=True,
        )
        collection.save(update_fields=["data", "updated_at"])
    return JsonResponse({"ok": True, "data": collection.data, "revision": collection.revision})


@api_login_required
@require_http_methods(["GET", "POST"])
def collection_endpoint(request, name):
    if request.method == "POST":
        return update_collection(request, name)
    if name not in COLLECTIONS:
        return JsonResponse({"error": "Unknown collection."}, status=404)

    user = request.user
    role = _user_role(user)
    if not _is_admin(user) and name not in ROLE_COLLECTIONS.get(role, set()):
        return JsonResponse({"error": "This role cannot read that collection."}, status=403)

    collection = AppCollection.objects.filter(name=name).first()
    if collection is None:
        return JsonResponse({"data": [], "revision": 0})
    return JsonResponse({
        "data": _filter_collection(name, collection.data, user),
        "revision": collection.revision,
    })


@api_login_required
@require_GET
def library_books(request):
    if not _is_admin(request.user) and "sms_books" not in ROLE_COLLECTIONS.get(_user_role(request.user), set()):
        return JsonResponse({"error": "This role cannot read the library catalog."}, status=403)
    collection = AppCollection.objects.filter(name="sms_books").first()
    books = collection.data if collection and isinstance(collection.data, list) else []
    departments_collection = AppCollection.objects.filter(name="sms_departments").first()
    departments = (
        departments_collection.data
        if departments_collection and isinstance(departments_collection.data, list)
        else []
    )
    department_map = {
        str(department.get("id")): department
        for department in departments
        if isinstance(department, dict)
    }

    query = request.GET.get("q", "").strip().casefold()
    department_id = request.GET.get("departmentId")
    category = request.GET.get("category")
    availability = request.GET.get("availability")
    results = []
    for book in books:
        if not isinstance(book, dict):
            continue
        searchable = " ".join(
            str(book.get(field) or "")
            for field in ("title", "author", "isbn", "category")
        ).casefold()
        if query and query not in searchable:
            continue
        if department_id and str(book.get("departmentId")) != department_id:
            continue
        if category and book.get("category") != category:
            continue
        try:
            copies_available = int(book.get("availableCopies") or 0)
        except (TypeError, ValueError):
            copies_available = 0
        if availability == "available" and copies_available <= 0:
            continue
        if availability == "unavailable" and copies_available != 0:
            continue
        results.append({
            **book,
            "department": department_map.get(
                str(book.get("departmentId")),
                {"name": "General", "code": "GEN"},
            ),
        })
    return JsonResponse({"books": results})


def _library_write_allowed(user):
    return _is_admin(user) or _user_role(user) == "librarian"


@api_login_required
@require_POST
def create_library_book(request):
    if not _library_write_allowed(request.user):
        return JsonResponse({"error": "Only administrators and librarians can add books."}, status=403)
    payload = _json_body(request)
    if not isinstance(payload, dict) or not str(payload.get("title", "")).strip():
        return JsonResponse({"error": "A book title is required."}, status=400)

    with transaction.atomic():
        collection, _ = AppCollection.objects.select_for_update().get_or_create(
            name="sms_books",
            defaults={"data": []},
        )
        books = collection.data if isinstance(collection.data, list) else []
        book = {
            **payload,
            "id": str(payload.get("id") or uuid.uuid4()),
        }
        collection.data = [*books, book]
        collection.revision += 1
        collection.save()
    return JsonResponse({"book": book, "revision": collection.revision}, status=201)


@api_login_required
@require_http_methods(["PATCH", "DELETE"])
def library_book_detail(request, book_id):
    if not _library_write_allowed(request.user):
        return JsonResponse({"error": "Only administrators and librarians can update books."}, status=403)

    with transaction.atomic():
        collection = AppCollection.objects.select_for_update().filter(name="sms_books").first()
        if not collection or not isinstance(collection.data, list):
            return JsonResponse({"error": "Book not found."}, status=404)
        books = list(collection.data)
        index = next(
            (i for i, item in enumerate(books) if isinstance(item, dict) and str(item.get("id")) == book_id),
            None,
        )
        if index is None:
            return JsonResponse({"error": "Book not found."}, status=404)

        if request.method == "DELETE":
            del books[index]
            result = None
        else:
            payload = _json_body(request)
            if not isinstance(payload, dict):
                return JsonResponse({"error": "Invalid book update."}, status=400)
            books[index] = {**books[index], **payload, "id": books[index]["id"]}
            result = books[index]

        collection.data = books
        collection.revision += 1
        collection.save()
    return JsonResponse({"book": result, "revision": collection.revision})


@api_login_required
@require_GET
def module_directory(request):
    if not _is_admin(request.user) and "sms_modules" not in ROLE_COLLECTIONS.get(_user_role(request.user), set()):
        return JsonResponse({"error": "This role cannot read the academic catalog."}, status=403)
    collections = dict(
        AppCollection.objects.filter(name__in=["sms_modules", "sms_courses", "sms_departments"])
        .values_list("name", "data")
    )
    modules = _filter_collection("sms_modules", collections.get("sms_modules", []), request.user)
    courses = _filter_collection("sms_courses", collections.get("sms_courses", []), request.user)
    departments = _filter_collection("sms_departments", collections.get("sms_departments", []), request.user)
    if not all(isinstance(items, list) for items in (modules, courses, departments)):
        return JsonResponse({"error": "The academic catalog data is invalid."}, status=503)
    course_map = {
        str(course.get("id")): course for course in courses if isinstance(course, dict)
    }
    department_map = {
        str(department.get("id")): department
        for department in departments
        if isinstance(department, dict)
    }
    result = []
    for module in modules:
        if not isinstance(module, dict):
            continue
        course = course_map.get(str(module.get("courseId")))
        result.append({
            **module,
            "courseName": (course or {}).get("courseName") or "General",
            "department": department_map.get(
                str((course or {}).get("departmentId")),
                {"name": "General", "code": "GEN"},
            ),
        })
    return JsonResponse({"modules": result})
