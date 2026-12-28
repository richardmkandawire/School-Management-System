const API_ROOT = '/api';
const collectionRevisions = new Map();

export const DB_KEYS = {
  USERS: 'sms_users',
  STUDENTS: 'sms_students',
  TEACHERS: 'sms_teachers',
  DEPARTMENTS: 'sms_departments',
  CLASSES: 'sms_classes',
  COURSES: 'sms_courses',
  MODULES: 'sms_modules',
  BOOKS: 'sms_books',
  BOOK_ISSUES: 'sms_book_issues',
  RESERVATIONS: 'sms_reservations',
  FINES: 'sms_fines',
  NOTIFICATIONS: 'sms_notifications',
  HOSTELS: 'sms_hostels',
  ROOMS: 'sms_rooms',
  ALLOCATIONS: 'sms_allocations',
  ANNOUNCEMENTS: 'sms_announcements',
  ACCOUNTS: 'sms_accounts',
  FEES: 'sms_fees',
  SALARIES: 'sms_salaries',
  APPLICATIONS: 'sms_applications',
  ATTENDANCE: 'sms_attendance',
  PROFILE_UPDATES: 'sms_profile_updates',
  MESSAGES: 'sms_messages',
  TICKETS: 'sms_tickets',
  EVENTS: 'sms_events',
  ENROLLMENTS: 'sms_enrollments',
  CALENDAR: 'sms_calendar',
  ASSIGNMENT_SUBMISSIONS: 'sms_assignment_submissions',
  SUBMISSIONS: 'sms_submissions',
  EVENT_REGISTRATIONS: 'sms_event_registrations',
  ACTIVITY_LOGS: 'sms_activity_logs',
  FEE_STRUCTURES: 'sms_fee_structures',
  QUIZZES: 'sms_quizzes',
  QUIZ_ATTEMPTS: 'sms_quiz_attempts',
  FACE_DATA: 'sms_face_data',
  FACE_LOGS: 'sms_face_logs',
  RESULTS: 'sms_results',
  ASSESSMENTS: 'sms_assessments',
  ASSIGNMENTS: 'sms_assignments',
  EXAMS: 'sms_exams',
  TIMETABLE: 'sms_timetable',
};

export const USER_ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'warden', label: 'Warden' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'hod', label: 'HOD' },
];

const csrfToken = () => {
  const tokenCookie = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('csrftoken='));
  return tokenCookie ? decodeURIComponent(tokenCookie.split('=').slice(1).join('=')) : '';
};

const reportRequestError = (error) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('api-request-error', { detail: error.message }));
  }
};

const request = async (path, options = {}) => {
  let response;
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      credentials: 'same-origin',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.method && options.method !== 'GET' ? { 'X-CSRFToken': csrfToken() } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    reportRequestError(error);
    throw error;
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.error || `Request failed (${response.status}).`);
    error.status = response.status;
    if (!(path === '/auth/me/' && response.status === 401)) {
      reportRequestError(error);
    }
    throw error;
  }
  return result;
};

export const resetApiSession = () => collectionRevisions.clear();

export const getCsrfToken = () => request('/auth/csrf/');

export const loginRequest = async (email, password) => {
  await getCsrfToken();
  return request('/auth/login/', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
};

export const currentUserRequest = () => request('/auth/me/');

export const logoutRequest = async () => {
  await getCsrfToken();
  return request('/auth/logout/', { method: 'POST', body: '{}' });
};

export const changePasswordRequest = async (currentPassword, newPassword) => {
  await getCsrfToken();
  return request('/auth/password/', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
};

export const updateProfileRequest = async (profile) => {
  await getCsrfToken();
  return request('/auth/profile/', {
    method: 'POST',
    body: JSON.stringify(profile),
  });
};

export const getAppState = async () => {
  const state = await request('/state/');
  Object.entries(state.revisions || {}).forEach(([name, revision]) => {
    collectionRevisions.set(name, revision);
  });
  return state;
};

export const getCollection = async (name) => {
  const result = await request(`/state/${encodeURIComponent(name)}/`);
  collectionRevisions.set(name, result.revision);
  return result.data;
};

export const getCollections = async (names) => {
  const results = await Promise.all(names.map(async (name) => [name, await getCollection(name)]));
  return Object.fromEntries(results);
};

export const saveCollection = async (name, data) => {
  if (!collectionRevisions.has(name)) {
    await getCollection(name);
  }
  await getCsrfToken();
  const result = await request(`/state/${encodeURIComponent(name)}/`, {
    method: 'POST',
    body: JSON.stringify({ data, revision: collectionRevisions.get(name) }),
  });
  collectionRevisions.set(name, result.revision);
  return result.data;
};

export const getPublicCatalog = () => request('/public/catalog/');

export const submitApplication = async (application) => {
  await getCsrfToken();
  return request('/public/applications/', {
    method: 'POST',
    body: JSON.stringify(application),
  });
};

export const searchBooks = async (query = '', filters = {}) => {
  const params = new URLSearchParams({ q: query });
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const result = await request(`/library/books/?${params.toString()}`);
  return result.books;
};

export const getBooksAcrossDepartments = () => searchBooks();

export const createLibraryBook = async (book) => {
  await getCsrfToken();
  return request('/library/books/create/', {
    method: 'POST',
    body: JSON.stringify(book),
  });
};

export const updateLibraryBook = async (id, changes) => {
  await getCsrfToken();
  return request(`/library/books/${encodeURIComponent(id)}/`, {
    method: 'PATCH',
    body: JSON.stringify(changes),
  });
};

export const deleteLibraryBook = async (id) => {
  await getCsrfToken();
  return request(`/library/books/${encodeURIComponent(id)}/`, { method: 'DELETE' });
};

export const getModulesAcrossDepartments = async () => {
  const result = await request('/academic/modules/');
  return result.modules;
};
