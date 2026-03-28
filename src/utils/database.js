// Database utility functions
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
  EVENT_REGISTRATIONS: 'sms_event_registrations',
  ACTIVITY_LOGS: 'sms_activity_logs',
  FEE_STRUCTURES: 'sms_fee_structures',
  QUIZZES: 'sms_quizzes',
  QUIZ_ATTEMPTS: 'sms_quiz_attempts'
};

export const USER_ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'warden', label: 'Warden' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'hod', label: 'HOD' }
];

export const initializeDB = () => {
  const users = localStorage.getItem(DB_KEYS.USERS);
  if (!users) {
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify([{
      id: '1',
      email: 'www.ntchindimkandawire@gmail.com',
      password: 'qwerty@2003',
      role: 'admin',
      name: 'System Admin',
      createdAt: new Date().toISOString()
    }]));
  }

  Object.values(DB_KEYS).forEach(key => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify([]));
    }
  });
};

export const getData = (key) => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error(`Error getting ${key}:`, error);
    return [];
  }
};

export const saveData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Error saving ${key}:`, error);
    return false;
  }
};

// Books API utilities
export const listBooks = () => {
  return getData(DB_KEYS.BOOKS);
};

export const addBook = (book) => {
  const all = getData(DB_KEYS.BOOKS);
  const record = { id: Date.now().toString(), ...book };
  all.push(record);
  saveData(DB_KEYS.BOOKS, all);
  return record;
};

export const deleteBookById = (id) => {
  const next = getData(DB_KEYS.BOOKS).filter(b => b.id !== id);
  saveData(DB_KEYS.BOOKS, next);
  return next;
};

export const updateBookById = (id, patch) => {
  const all = getData(DB_KEYS.BOOKS);
  const next = all.map(b => (b.id === id ? { ...b, ...patch } : b));
  saveData(DB_KEYS.BOOKS, next);
  return next.find(b => b.id === id) || null;
};

// Book Issue utilities
export const listBookIssues = () => {
  return getData(DB_KEYS.BOOK_ISSUES);
};

export const addBookIssue = (issue) => {
  const all = getData(DB_KEYS.BOOK_ISSUES);
  const record = { id: Date.now().toString(), ...issue };
  all.push(record);
  saveData(DB_KEYS.BOOK_ISSUES, all);
  return record;
};

export const updateBookIssueById = (id, patch) => {
  const all = getData(DB_KEYS.BOOK_ISSUES);
  const next = all.map(b => (b.id === id ? { ...b, ...patch } : b));
  saveData(DB_KEYS.BOOK_ISSUES, next);
  return next.find(b => b.id === id) || null;
};

export const deleteBookIssueById = (id) => {
  const next = getData(DB_KEYS.BOOK_ISSUES).filter(b => b.id !== id);
  saveData(DB_KEYS.BOOK_ISSUES, next);
  return next;
};

export const importBooksFromUrl = async (url) => {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch: ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Invalid data format: expected array');
    const all = getData(DB_KEYS.BOOKS);
    const byIsbn = new Map(all.map(b => [b.isbn, b]));
    data.forEach(item => {
      const book = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        title: item.title || '',
        author: item.author || '',
        isbn: item.isbn || '',
        category: item.category || '',
        shelf: item.shelf || '',
        fileUrl: item.fileUrl || '',
        coverImage: item.coverImage || '',
        addedBy: 'import'
      };
      if (book.isbn && byIsbn.has(book.isbn)) {
        const existing = byIsbn.get(book.isbn);
        Object.assign(existing, book);
      } else {
        all.push(book);
        if (book.isbn) byIsbn.set(book.isbn, book);
      }
    });
    saveData(DB_KEYS.BOOKS, all);
    return all;
  } catch (err) {
    console.error('importBooksFromUrl error:', err);
    throw err;
  }
};
