# School Management System

A role-based school operations application for managing academic records, student services, and day-to-day administration.

## Features

- **People:** user accounts, student admissions and records, and teacher management.
- **Academics:** departments, classes, courses, modules, timetables, attendance, assignments, exams, and results.
- **School operations:** library catalog and circulation, hostel rooms and student placements, and announcements.
- **Finance:** fee payments, staff salaries, account entries, and school-wide reports.
- **Student portal:** access to learning information, schedules, assignments, results, and payment history.
- **Access control:** role-aware navigation and server-side access rules for administrators, students, teachers, heads of department, librarians, wardens, and accountants.
- **Admissions:** a public application form backed by the school API.

## Technology

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, React Router, Lucide |
| Backend | Django, Django sessions, PostgreSQL |
| Database driver | psycopg2 |
| Documents | jsPDF |

The frontend communicates with the Django API. During development, Vite proxies `/api` requests to Django at `http://127.0.0.1:8000`.

## Requirements

- Python and pip
- PostgreSQL
- Node.js and npm
- Windows Command Prompt (commands below use Windows paths and activation)

## Local development

### 1. Create a PostgreSQL database

Create a database and user in PostgreSQL or pgAdmin. For example, in `psql`:

```sql
CREATE USER sms_user WITH PASSWORD 'choose-a-local-password';
CREATE DATABASE sms_db OWNER sms_user;
```

### 2. Configure and run the backend

Create `backend\.env` and set the database connection and Django development settings:

```dotenv
DJANGO_SECRET_KEY=replace-with-a-local-secret
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
DJANGO_CSRF_TRUSTED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

POSTGRES_DB=sms_db
POSTGRES_USER=sms_user
POSTGRES_PASSWORD=choose-a-local-password
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
```

Keep `.env` private; do not commit real credentials or secret keys.

In Command Prompt:

```cmd
cd /d C:\path\to\School-Management-System\backend
py -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py check
python manage.py createsuperuser
python manage.py runserver
```

Set a valid email address when creating the superuser; use that email and password to sign in. Django serves the API at `http://127.0.0.1:8000`.

### 3. Run the frontend

Open a second Command Prompt:

```cmd
cd /d C:\path\to\School-Management-System\frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Keep both development servers running while using the app.

## Legacy data migration

The backend provides a one-time, administrator-only `POST /api/state/import/` endpoint for importing legacy browser `sms_*` collections. The frontend does **not** run this import automatically. Legacy administrator accounts are not imported; create an administrator with `python manage.py createsuperuser`. Eligible non-administrator account passwords are converted to Django password hashes, and raw passwords are removed from imported records.

## Checks

Run these commands from their respective directories.

Frontend:

```cmd
npm run lint
npm run build
```

Backend:

```cmd
python manage.py test
```

## Production note

The included Django settings are intended for local development. Before deployment, configure a strong `DJANGO_SECRET_KEY`, set `DJANGO_DEBUG=False`, and set production-appropriate `DJANGO_ALLOWED_HOSTS`, `DJANGO_CSRF_TRUSTED_ORIGINS`, and database credentials. Do not expose the development server as a production service.

## Project layout

```text
backend/    Django API, PostgreSQL configuration, and tests
frontend/   React and Vite application
README.md   Project setup and developer documentation
```
