from django.db import models
from django.contrib.auth.models import User
from django.conf import settings


# ---------------------------------------------------------------------------
# Core reference tables
# ---------------------------------------------------------------------------


class Department(models.Model):
    """Academic department (e.g., Computer Science, Mathematics)."""
    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=20, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name = "Department"
        verbose_name_plural = "Departments"

    def __str__(self):
        return f"{self.code} – {self.name}"


class Course(models.Model):
    """An academic course offered by a department."""
    title = models.CharField(max_length=200)
    code = models.CharField(max_length=30, unique=True)
    department = models.ForeignKey(
        Department, on_delete=models.CASCADE, related_name="courses"
    )
    credits = models.PositiveSmallIntegerField(default=3)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Course"
        verbose_name_plural = "Courses"
        ordering = ["title"]

    def __str__(self):
        return f"{self.code} – {self.title}"


class Module(models.Model):
    """A module / subject within a course."""
    course = models.ForeignKey(
        Course, on_delete=models.CASCADE, related_name="modules"
    )
    code = models.CharField(max_length=30)
    name = models.CharField(max_length=150)
    semester = models.PositiveSmallIntegerField()  # 1‑8 typically
    credits = models.PositiveSmallIntegerField(default=3)
    is_core = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Module"
        verbose_name_plural = "Modules"
        unique_together = ("course", "code")

    def __str__(self):
        return f"{self.code} – {self.name}"


# ---------------------------------------------------------------------------
# User‑related profiles
# ---------------------------------------------------------------------------


class UserProfile(models.Model):
    """Extended profile linking Django User to a role and optional person data."""
    ROLE_CHOICES = (
        ("student", "Student"),
        ("teacher", "Teacher"),
        ("admin", "Administrator"),
        ("hod", "Head of Department"),
        ("librarian", "Librarian"),
        ("warden", "Warden"),
        ("accountant", "Accountant"),
    )
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="student")
    # Common fields used across roles
    student_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    teacher_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    email = models.EmailField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    date_joined = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "User Profile"
        verbose_name_plural = "User Profiles"

    def __str__(self):
        return f"{self.user.username} ({self.role})"


# ---------------------------------------------------------------------------
# Attendance
# ---------------------------------------------------------------------------


class Attendance(models.Model):
    """Per‑session attendance record for a student in a module."""
    student = models.ForeignKey(
        "core.Student", on_delete=models.CASCADE, related_name="attendance_records"
    )
    module = models.ForeignKey(
        Module, on_delete=models.CASCADE, related_name="attendance_records"
    )
    date = models.DateField()
    status = models.CharField(max_length=10, choices=[("present", "Present"), ("absent", "Absent")])

    class Meta:
        verbose_name = "Attendance"
        verbose_name_plural = "Attendance"
        unique_together = ("student", "module", "date")

    def __str__(self):
        return f"{self.student} – {self.module} – {self.date} ({self.status})"


class Student(models.Model):
    """Concrete student record – mirrors the frontend student data structure."""
    user = models.OneToOneField(
        UserProfile, on_delete=models.CASCADE, related_name="student_profile"
    )
    student_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    first_name = models.CharField(max_length=80)
    last_name = models.CharField(max_length=80, blank=True)
    email = models.EmailField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=10, choices=[("male", "Male"), ("female", "Female"), ("other", "Other")], blank=True)
    department = models.ForeignKey(
        Department, on_delete=models.SET_NULL, null=True, blank=True, related_name="students"
    )
    course = models.ForeignKey(
        Course, on_delete=models.SET_NULL, null=True, blank=True, related_name="students"
    )
    enrollment_date = models.DateField()
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Student"
        verbose_name_plural = "Students"
        ordering = ["first_name", "last_name"]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.student_id})"


class Teacher(models.Model):
    """Teacher record – mirrors frontend usage."""
    user = models.OneToOneField(
        UserProfile, on_delete=models.CASCADE, related_name="teacher_profile"
    )
    teacher_id = models.CharField(max_length=20, unique=True, null=True, blank=True)
    first_name = models.CharField(max_length=80)
    last_name = models.CharField(max_length=80, blank=True)
    email = models.EmailField(unique=True, null=True, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    department = models.ForeignKey(
        Department, on_delete=models.SET_NULL, null=True, blank=True, related_name="teachers"
    )
    hire_date = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "Teacher"
        verbose_name_plural = "Teachers"
        ordering = ["first_name", "last_name"]

    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.teacher_id})"


# ---------------------------------------------------------------------------
# Fee payments
# ---------------------------------------------------------------------------


class FeePayment(models.Model):
    """Tuition / fee payment received from a student."""
    student = models.ForeignKey(
        Student, on_delete=models.CASCADE, related_name="fee_payments"
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_date = models.DateField()
    description = models.CharField(max_length=200, blank=True)  # e.g., "Tuition Jan 2025"
    paid_by = models.CharField(max_length=100, blank=True)  # name or method
    receipt_number = models.CharField(max_length=50, unique=True, blank=True)

    class Meta:
        verbose_name = "Fee Payment"
        verbose_name_plural = "Fee Payments"
        ordering = ["-payment_date"]

    def __str__(self):
        return f"Receipt {self.receipt_number} – {self.student} – {self.amount}"


class AppCollection(models.Model):
    """JSONB-backed compatibility storage for frontend application collections."""
    name = models.CharField(max_length=100, unique=True)
    data = models.JSONField(default=list)
    revision = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)


class LegacyDataMigration(models.Model):
    """Records the one-time import of data from a browser's localStorage."""
    singleton = models.BooleanField(default=True, unique=True)
    imported_at = models.DateTimeField(auto_now_add=True)
    imported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
