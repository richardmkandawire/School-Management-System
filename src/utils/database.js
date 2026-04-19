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
  QUIZ_ATTEMPTS: 'sms_quiz_attempts',
  FACE_DATA: 'sms_face_data',
  FACE_LOGS: 'sms_face_logs',
  DB_VERSION: 'sms_db_version'
};

const CURRENT_DB_VERSION = '2.0'; // Increment this to force a full re-seed for all users

export const USER_ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'librarian', label: 'Librarian' },
  { value: 'warden', label: 'Warden' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'hod', label: 'HOD' }
];

export const initializeDB = () => {
  try {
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
      try {
        const item = localStorage.getItem(key);
        if (!item) {
          localStorage.setItem(key, JSON.stringify([]));
        } else {
          // Verify it's valid JSON
          JSON.parse(item);
        }
      } catch (e) {
        console.warn(`Corrupted data found for key ${key}, resetting to empty array.`);
        localStorage.setItem(key, JSON.stringify([]));
      }
    });

    // Check version and force re-seed if necessary
    const savedVersion = localStorage.getItem(DB_KEYS.DB_VERSION);
    const courses = getData(DB_KEYS.COURSES);
    const hasGenericNames = courses.some(c => (c.courseName || '').includes('Specialization') || (c.courseName || '').includes('Module'));

    if (savedVersion !== CURRENT_DB_VERSION || courses.length < 5 || hasGenericNames) {
      console.log('Force re-seeding to professional names (Version update)...');
      seedDatabase();
      localStorage.setItem(DB_KEYS.DB_VERSION, CURRENT_DB_VERSION);
      // Immediate reload to apply changes
      window.location.reload();
    }
  } catch (error) {
    console.error('Fatal error during DB initialization:', error);
  }
};

export const seedDatabase = () => {
  console.log('Seeding database with professional course names...');

  // Clear existing data to prevent duplicates or mixing with old generic data
  localStorage.setItem(DB_KEYS.DEPARTMENTS, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.COURSES, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.MODULES, JSON.stringify([]));
  localStorage.setItem(DB_KEYS.BOOKS, JSON.stringify([]));

  const departments = [
    { id: 'dept-1', name: 'Computer Science', code: 'CS' },
    { id: 'dept-2', name: 'Information Technology', code: 'IT' },
    { id: 'dept-3', name: 'Software Engineering', code: 'SE' },
    { id: 'dept-4', name: 'Data Science', code: 'DS' },
    { id: 'dept-5', name: 'Cyber Security', code: 'CYS' },
    { id: 'dept-6', name: 'Artificial Intelligence', code: 'AI' },
    { id: 'dept-7', name: 'Business Administration', code: 'BA' },
    { id: 'dept-8', name: 'Finance & Accounting', code: 'FA' },
    { id: 'dept-9', name: 'Marketing', code: 'MKT' },
    { id: 'dept-10', name: 'Human Resources', code: 'HR' },
    { id: 'dept-11', name: 'Electrical Engineering', code: 'EE' },
    { id: 'dept-12', name: 'Mechanical Engineering', code: 'ME' },
    { id: 'dept-13', name: 'Civil Engineering', code: 'CE' },
    { id: 'dept-14', name: 'Nursing & Midwifery', code: 'NM' },
    { id: 'dept-15', name: 'Public Health', code: 'PH' },
    { id: 'dept-16', name: 'Law', code: 'LAW' },
    { id: 'dept-17', name: 'Journalism & Media', code: 'JM' },
    { id: 'dept-18', name: 'Education', code: 'EDU' },
    { id: 'dept-19', name: 'Psychology', code: 'PSY' },
    { id: 'dept-20', name: 'Social Work', code: 'SW' }
  ];

  const courseNamesMap = {
    'dept-1': ['BSc in Computer Science', 'Computer Systems Engineering', 'Computational Theory', 'Advanced Computing', 'Software Development', 'Web Engineering', 'Cloud Solutions', 'Algorithm Design', 'Distributed Computing', 'Network Security', 'Human-Computer Interaction', 'Parallel Systems', 'Database Architecture', 'Mobile Systems', 'System Administration'],
    'dept-2': ['Information Systems', 'IT Management', 'Network Administration', 'Cloud Computing', 'Database Management', 'Enterprise IT', 'IT Governance', 'Business Information Systems', 'Network Design', 'Systems Integration', 'Web Technologies', 'IT Security', 'Service Management', 'Digital Transformation', 'Data Warehousing'],
    'dept-3': ['Software Architecture', 'Full Stack Development', 'Mobile App Development', 'DevOps & CI/CD', 'Software Quality Assurance', 'Agile Software Engineering', 'System Design', 'Backend Engineering', 'Frontend Architecture', 'Cloud-Native Apps', 'API Development', 'Distributed Software', 'Embedded Systems', 'Game Development', 'Enterprise Software'],
    'dept-4': ['Big Data Analytics', 'Statistical Modeling', 'Machine Learning', 'Data Engineering', 'Predictive Analytics', 'Data Visualization', 'Mining Large Datasets', 'Business Intelligence', 'Deep Learning', 'Quantitative Methods', 'Applied Statistics', 'Data Mining', 'Big Data Systems', 'Optimization Techniques', 'Statistical Computing'],
    'dept-5': ['Network Security', 'Ethical Hacking', 'Digital Forensics', 'Cryptography', 'Information Assurance', 'Cyber Defense', 'Incident Response', 'Security Management', 'Cloud Security', 'Web Security', 'Malware Analysis', 'Risk Assessment', 'Compliance & Policy', 'Network Forensics', 'Application Security'],
    'dept-6': ['Neural Networks', 'Robotics & Control', 'Natural Language Processing', 'Computer Vision', 'AI Fundamentals', 'Expert Systems', 'Machine Intelligence', 'Cognitive Computing', 'Intelligent Agents', 'Deep Learning Systems', 'Reinforcement Learning', 'Probabilistic AI', 'Planning & Search', 'Heuristic Methods', 'Evolutionary Computing'],
    'dept-7': ['Strategic Management', 'Entrepreneurship', 'Operations Management', 'International Business', 'Organizational Leadership', 'Business Analytics', 'Project Management', 'Supply Chain Management', 'Innovation Management', 'Corporate Strategy', 'Small Business Mgmt', 'Risk Management', 'Public Sector Mgmt', 'Change Management', 'Sustainability in Business'],
    'dept-8': ['Financial Accounting', 'Corporate Finance', 'Investment Analysis', 'Auditing & Assurance', 'Cost Accounting', 'Taxation', 'Financial Markets', 'Portfolio Management', 'Financial Modeling', 'Risk Analysis', 'Treasury Management', 'Financial Reporting', 'Public Finance', 'Banking & Insurance', 'International Finance'],
    'dept-9': ['Digital Marketing', 'Consumer Behavior', 'Brand Management', 'Market Research', 'Advertising Strategy', 'Public Relations', 'Sales Management', 'Product Management', 'Social Media Marketing', 'CRM Systems', 'Global Marketing', 'Marketing Analytics', 'Copywriting', 'Content Strategy', 'Marketing Communications'],
    'dept-10': ['Strategic HR', 'Organizational Behavior', 'Talent Management', 'Labor Relations', 'HR Analytics', 'Employee Engagement', 'Training & Development', 'Compensation & Benefits', 'Conflict Resolution', 'HR Policy', 'Recruitment Strategy', 'Performance Management', 'Employee Wellness', 'Diversity & Inclusion', 'Change Management'],
    'dept-11': ['Power Systems', 'Control Systems', 'Telecommunications', 'Microelectronics', 'Electrical Circuits', 'Renewable Energy', 'Signal Processing', 'Digital Electronics', 'Instrumentation', 'Electromagnetics', 'Power Electronics', 'VLSI Design', 'Embedded Systems', 'Robotics Engineering', 'Smart Grids'],
    'dept-12': ['Thermodynamics', 'Fluid Mechanics', 'Robotic Systems', 'Manufacturing Tech', 'Statics & Dynamics', 'Material Science', 'Heat Transfer', 'CAD/CAM', 'Mechatronics', 'Kinematics', 'IC Engines', 'Turbo Machinery', 'Industrial Safety', 'Solid Mechanics', 'Mechanical Design'],
    'dept-13': ['Structural Design', 'Hydraulics', 'Geotechnical Engineering', 'Urban Planning', 'Surveying', 'Building Materials', 'Soil Mechanics', 'Concrete Tech', 'Steel Structures', 'Transport Eng', 'Waste Management', 'Construction Mgmt', 'Geology', 'Water Resources', 'Environmental Engineering'],
    'dept-14': ['Clinical Nursing', 'Midwifery Practice', 'Critical Care', 'Pediatric Nursing', 'Anatomy & Physio', 'Nursing Ethics', 'Pharmacology', 'Maternal Health', 'Community Health', 'Nutrition', 'Mental Health', 'Health Assessment', 'Surgery Nursing', 'Gerontology', 'Public Health Nursing'],
    'dept-15': ['Epidemiology', 'Health Policy', 'Environmental Health', 'Global Health', 'Public Health Intro', 'Biostatistics', 'Social Determinants', 'Health Promotion', 'Communicable Disease', 'Occupational Health', 'Research Methods', 'Health Informatics', 'Sanitation', 'Food Safety', 'Emergency Health'],
    'dept-16': ['Commercial Law', 'Criminal Law', 'Constitutional Law', 'International Law', 'Legal Systems', 'Contract Law', 'Tort Law', 'Family Law', 'Property Law', 'Human Rights', 'Jurisprudence', 'Evidence Law', 'Admin Law', 'Corporate Governance', 'Legal Ethics'],
    'dept-17': ['Broadcast Journalism', 'Digital Media Production', 'Public Relations', 'Media Ethics', 'News Writing', 'Photojournalism', 'Editing & Layout', 'Media Law', 'Social Media Journalism', 'Documentary Film', 'Mass Comm Theory', 'Feature Writing', 'Global Media', 'Research for Media', 'Media Management'],
    'dept-18': ['Early Childhood Education', 'Secondary Education', 'Special Needs Education', 'Curriculum Dev', 'Educational Psych', 'Teaching Methods', 'Classroom Mgmt', 'Ed Assessment', 'Literacy Dev', 'Sociology of Ed', 'Inclusive Ed', 'Educational Tech', 'Adult Education', 'History of Ed', 'Educational Leadership'],
    'dept-19': ['Clinical Psychology', 'Social Psychology', 'Developmental Psychology', 'Cognitive Science', 'Intro to Psych', 'Research Design', 'Personality Theory', 'Biopsychology', 'Abnormal Psych', 'Health Psych', 'Educational Psych', 'Counseling Basics', 'Motivation', 'Psychometrics', 'Counseling Skills'],
    'dept-20': ['Child Welfare', 'Community Development', 'Social Policy', 'Geriatric Care', 'Intro to Social Work', 'Human Development', 'Social Welfare', 'Case Management', 'Group Work', 'Crisis Intervention', 'Social Justice', 'Advocacy', 'Child Protection', 'Community Org', 'Social Research']
  };

  const moduleNamesMap = {
    'dept-1': ['Intro to Programming', 'Data Structures', 'Algorithms', 'Operating Systems', 'Database Systems', 'Computer Networks', 'Discrete Mathematics', 'Theory of Computation', 'Software Testing', 'Web Tech'],
    'dept-2': ['IT Fundamentals', 'Systems Analysis', 'Database Admin', 'Network Protocols', 'Cloud Infrastructure', 'Enterprise Systems', 'Security Principles', 'Project Management', 'Tech Support', 'E-Commerce'],
    'dept-3': ['Object Oriented Design', 'Agile Methodologies', 'UI/UX Design', 'API Development', 'Distributed Systems', 'Software Quality', 'Mobile Development', 'Version Control', 'Design Patterns', 'Microservices'],
    'dept-4': ['Linear Algebra', 'Python for Data', 'Data Mining', 'Predictive Modeling', 'Visualization', 'SQL for Data', 'Spark & Hadoop', 'Ethics in AI', 'R Programming', 'Time Series'],
    'dept-5': ['Intro to Cyber', 'Network Defense', 'Incident Response', 'Malware Analysis', 'Security Audits', 'Cloud Security', 'Risk Management', 'Compliance', 'Penetration Testing', 'Security Ops'],
    'dept-6': ['AI Fundamentals', 'Logic & Reasoning', 'Machine Learning I', 'Robotics Basics', 'NLP Systems', 'Deep Learning', 'Expert Systems', 'Planning & Search', 'Probabilistic AI', 'AI Ethics'],
    'dept-7': ['Intro to Business', 'Economics 101', 'Business Law', 'Org Leadership', 'Decision Making', 'Global Markets', 'Supply Chain', 'Business Analytics', 'Change Management', 'Sustainability'],
    'dept-8': ['Accounting Basics', 'Taxation Law', 'Cost Accounting', 'Financial Markets', 'Risk Analysis', 'Portfolio Mgmt', 'Audit Standards', 'Treasury Mgmt', 'Reporting Standards', 'Ethics in Finance'],
    'dept-9': ['Marketing Intro', 'Social Media Marketing', 'Ad Strategy', 'Publicity & PR', 'Sales Management', 'Product Dev', 'CRM Systems', 'Global Marketing', 'Copywriting', 'Content Strategy'],
    'dept-10': ['HR Fundamentals', 'Recruitment Strategy', 'Comp & Benefits', 'Training & Dev', 'Employee Wellness', 'Performance Mgmt', 'Labor Law', 'HR Analytics', 'Diversity & Inclusion', 'Conflict Resolution'],
    'dept-11': ['Circuit Theory', 'Electromagnetics', 'Digital Electronics', 'Signal Processing', 'Power Electronics', 'Renewable Energy', 'Embedded Systems', 'VLSI Design', 'Instrumentation', 'Control Theory'],
    'dept-12': ['Statics & Dynamics', 'Material Science', 'Heat Transfer', 'CAD/CAM', 'Mechatronics', 'Kinematics', 'IC Engines', 'Turbo Machinery', 'Industrial Safety', 'Solid Mechanics'],
    'dept-13': ['Surveying', 'Building Materials', 'Soil Mechanics', 'Concrete Tech', 'Steel Structures', 'Transport Eng', 'Waste Management', 'Construction Mgmt', 'Geology', 'Water Resources'],
    'dept-14': ['Anatomy & Physio', 'Nursing Ethics', 'Pharmacology', 'Maternal Health', 'Community Health', 'Nutrition', 'Mental Health', 'Health Assessment', 'Surgery Nursing', 'Gerontology'],
    'dept-15': ['Public Health Intro', 'Biostatistics', 'Social Determinants', 'Health Promotion', 'Communicable Disease', 'Occupational Health', 'Research Methods', 'Health Informatics', 'Sanitation', 'Food Safety'],
    'dept-16': ['Legal Systems', 'Contract Law', 'Tort Law', 'Family Law', 'Property Law', 'Human Rights', 'Jurisprudence', 'Evidence Law', 'Admin Law', 'Corporate Governance'],
    'dept-17': ['News Writing', 'Photojournalism', 'Editing & Layout', 'Media Law', 'Social Media Journalism', 'Documentary Film', 'Mass Comm Theory', 'Feature Writing', 'Global Media', 'Research for Media'],
    'dept-18': ['Educational Psych', 'Teaching Methods', 'Classroom Mgmt', 'Ed Assessment', 'Literacy Dev', 'Sociology of Ed', 'Inclusive Ed', 'Educational Tech', 'Adult Education', 'History of Ed'],
    'dept-19': ['Intro to Psych', 'Research Design', 'Personality Theory', 'Biopsychology', 'Abnormal Psych', 'Health Psych', 'Educational Psych', 'Counseling Basics', 'Motivation', 'Psychometrics'],
    'dept-20': ['Intro to Social Work', 'Human Development', 'Social Welfare', 'Case Management', 'Group Work', 'Crisis Intervention', 'Social Justice', 'Advocacy', 'Child Protection', 'Community Org']
  };

  const courseLevels = ['undergraduate', 'regular', 'odl', 'diploma', 'certificate'];
  const courses = [];
  const modules = [];

  let courseIdCounter = 1;
  let moduleIdCounter = 1;

  departments.forEach(dept => {
    const realCourseNames = courseNamesMap[dept.id] || [];
    const realModuleNames = moduleNamesMap[dept.id] || [];

    // Generate 15 courses per department using real names
    for (let i = 1; i <= 15; i++) {
      const courseId = `course-${courseIdCounter++}`;
      const courseCode = `${dept.code}${100 + i}`;
      const courseName = realCourseNames[(i - 1) % realCourseNames.length];

      courses.push({
        id: courseId,
        courseCode,
        courseName,
        departmentId: dept.id,
        credits: Math.floor(Math.random() * 6) + 18, // Updated credits to 18-24 range
        duration: '4 Years',
        description: `This is a comprehensive course in ${courseName} offered by the ${dept.name} department.`,
        level: courseLevels[Math.floor(Math.random() * courseLevels.length)],
        createdAt: new Date().toISOString(),
        createdBy: 'System'
      });

      // Generate 10 modules per course using real names
      for (let sem = 1; sem <= 10; sem++) {
        const moduleId = `mod-${moduleIdCounter++}`;
        const moduleName = realModuleNames[(sem - 1) % realModuleNames.length];

        modules.push({
          id: moduleId,
          moduleCode: `${courseCode}-M${sem}`,
          moduleName: `${moduleName}`,
          courseId: courseId,
          teacherId: '',
          credits: 6, // Standardized module credits to 6
          semester: sem.toString(),
          description: `Core module for ${courseName} - ${moduleName}`,
          createdAt: new Date().toISOString(),
          createdBy: 'System'
        });
      }
    }
  });

  saveData(DB_KEYS.DEPARTMENTS, departments);
  saveData(DB_KEYS.COURSES, courses);
  saveData(DB_KEYS.MODULES, modules);

  // Generate 10,000 realistic books distributed across all departments
  // This is the absolute safe limit for browser localStorage (approx 5MB total data)
  const bookCategories = ['Textbook', 'Reference', 'Research Paper', 'Journal', 'Guide', 'Thesis'];
  const books = [];
  let bookIdCounter = 1;

  departments.forEach(dept => {
    const deptCourses = courses.filter(c => c.departmentId === dept.id);
    const realModuleNames = moduleNamesMap[dept.id] || ['General Study'];

    // Generate 500 books per department (10,000 total)
    for (let i = 1; i <= 500; i++) {
      const relatedCourse = deptCourses[i % deptCourses.length];
      const relatedModule = realModuleNames[i % realModuleNames.length];
      const category = bookCategories[i % bookCategories.length];

      const bookId = `book-${bookIdCounter++}`;
      const title = `${relatedModule} ${category}: ${['Comprehensive Guide', 'Advanced Principles', 'Modern Perspectives', 'Case Studies', 'Foundations'][i % 5]}`;

      books.push({
        id: bookId,
        title,
        author: `Prof. ${['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'][i % 8]}`,
        isbn: `ISBN-${100000 + bookIdCounter}`,
        category,
        shelf: `${dept.code}-${Math.floor(i / 50) + 1}`,
        totalCopies: 10,
        availableCopies: Math.floor(Math.random() * 11),
        departmentId: dept.id,
        courseId: relatedCourse.id,
        description: `Academic resource for ${relatedCourse.courseName}.`,
        createdAt: new Date().toISOString(),
        addedBy: 'System-Auto'
      });
    }
  });

  saveData(DB_KEYS.BOOKS, books);

  console.log(`Seeded ${departments.length} departments, ${courses.length} courses, ${modules.length} modules, and ${books.length} books.`);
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
    const stringified = JSON.stringify(data);
    localStorage.setItem(key, stringified);
    return true;
  } catch (error) {
    if (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      console.error(`Storage limit exceeded when saving ${key}.`);
      // If it's the books key, try to save a smaller version or alert
      if (key === DB_KEYS.BOOKS && Array.isArray(data)) {
        alert('Warning: Local storage is full. Some books could not be saved. Consider clearing some data.');
        const reducedData = data.slice(0, Math.floor(data.length / 2));
        localStorage.setItem(key, JSON.stringify(reducedData));
      }
    } else {
      console.error(`Error saving ${key}:`, error);
    }
    return false;
  }
};

// Backward-compatible alias used by face-recognition components.
export const setData = saveData;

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

// Optimization: Cache results to avoid redundant mapping of 5000+ items
let booksCache = null;
let lastBooksRaw = null;

// Pre-processed search keys to avoid toLowerCase() in loops
let searchIndex = new Map();

export const getBooksAcrossDepartments = () => {
  const booksRaw = localStorage.getItem(DB_KEYS.BOOKS);
  const departmentsRaw = localStorage.getItem(DB_KEYS.DEPARTMENTS);

  // Return cache if data hasn't changed
  if (booksCache && booksRaw === lastBooksRaw && booksCache.length > 0) {
    return booksCache;
  }

  try {
    let books = [];
    try {
      books = booksRaw ? JSON.parse(booksRaw) : [];
      if (!Array.isArray(books)) books = [];
    } catch (e) {
      console.error('Corrupted books data in localStorage, resetting...', e);
      localStorage.setItem(DB_KEYS.BOOKS, JSON.stringify([]));
      books = [];
    }

    // Limit the processing to 1500 items if the list is too huge, 
    // to prevent browser hang on first load
    if (books.length > 1500) {
      console.warn(`Total books (${books.length}) exceeds performance threshold. Limiting processing to 1500.`);
      books = books.slice(0, 1500);
    }

    let departments = [];
    try {
      departments = departmentsRaw ? JSON.parse(departmentsRaw) : [];
      if (!Array.isArray(departments)) departments = [];
    } catch (e) {
      console.error('Corrupted departments data in localStorage, resetting...', e);
      localStorage.setItem(DB_KEYS.DEPARTMENTS, JSON.stringify([]));
      departments = [];
    }

    // Create a map for quick department lookup
    const deptMap = new Map(departments.map(d => [d.id, d]));

    const result = books.map(book => {
      if (!book || !book.id) return null;
      const enriched = {
        ...book,
        department: deptMap.get(book.departmentId) || { name: 'General', code: 'GEN' }
      };

      // Update search index for this book
      const searchKey = `${enriched.title || ''} ${enriched.author || ''} ${enriched.isbn || ''} ${enriched.category || ''}`.toLowerCase();
      searchIndex.set(enriched.id, searchKey);

      return enriched;
    }).filter(Boolean);

    // Update cache
    booksCache = result;
    lastBooksRaw = booksRaw;
    return result;
  } catch (error) {
    console.error('Error getting books across departments:', error);
    return [];
  }
};

// Unified Search API for Books
export const searchBooks = (query, filters = {}, booksSource = null) => {
  // Use provided books array or get from storage
  let books = booksSource || getBooksAcrossDepartments() || [];

  // If no source or storage is empty, try raw storage
  if (books.length === 0) {
    const raw = localStorage.getItem(DB_KEYS.BOOKS);
    if (raw) {
      try {
        books = JSON.parse(raw);
      } catch (e) {
        console.error('Error parsing raw books in search:', e);
      }
    }
  }

  const { departmentId, category, availability } = filters;

  const q = (query || '').toLowerCase().trim();

  // If everything is empty, return all books
  if (!q && !departmentId && !category && !availability) {
    return books;
  }

  return books.filter(book => {
    if (!book) return false;

    // Use pre-processed search index if available, otherwise fallback
    const matchesQuery = !q || (
      searchIndex.has(book.id)
        ? searchIndex.get(book.id).includes(q)
        : `${book.title || ''} ${book.author || ''} ${book.isbn || ''} ${book.category || ''}`.toLowerCase().includes(q)
    );

    // Filter by Department
    const matchesDept = !departmentId || String(book.departmentId) === String(departmentId);

    // Filter by Category
    const matchesCat = !category || book.category === category;

    // Filter by Availability
    const matchesAvail = !availability || (
      availability === 'available' ? (Number(book.availableCopies || 0) > 0) : (Number(book.availableCopies || 0) === 0)
    );

    return matchesQuery && matchesDept && matchesCat && matchesAvail;
  });
};

// Modules across departments "API"
export const getModulesAcrossDepartments = () => {
  const modules = getData(DB_KEYS.MODULES);
  const courses = getData(DB_KEYS.COURSES);
  const departments = getData(DB_KEYS.DEPARTMENTS);

  const courseMap = new Map(courses.map(c => [c.id, c]));
  const deptMap = new Map(departments.map(d => [d.id, d]));

  return modules.map(module => {
    const course = courseMap.get(module.courseId);
    const department = course ? deptMap.get(course.departmentId) : null;
    return {
      ...module,
      courseName: course?.courseName || 'General',
      department: department || { name: 'General', code: 'GEN' }
    };
  });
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
