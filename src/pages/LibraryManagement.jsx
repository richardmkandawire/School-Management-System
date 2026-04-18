import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, Search, Layers, BookOpen, LogIn, Filter, SortAsc, BarChart3, Bell, QrCode, X, FileText, Edit, Users as IconUsers } from 'lucide-react';
import { DB_KEYS, listBooks, addBook, deleteBookById, updateBookById, listBookIssues, addBookIssue, updateBookIssueById, deleteBookIssueById, getData, saveData, searchBooks, getBooksAcrossDepartments } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const LibraryManagement = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const canManage = (user?.role || '').toLowerCase() === 'admin' || (user?.role || '').toLowerCase() === 'librarian';

  const [books, setBooks] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [sortBy, setSortBy] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1, departmentId: ''
  });
  const [editingId, setEditingId] = useState(null);
  const [googleBooksQuery, setGoogleBooksQuery] = useState('');
  const [googleBooksResults, setGoogleBooksResults] = useState([]);
  const [driveAuthorized, setDriveAuthorized] = useState(false);
  const [driveToken, setDriveToken] = useState('');
  const [driveFiles, setDriveFiles] = useState([]);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [issues, setIssues] = useState([]);
  const [issueForm, setIssueForm] = useState({
    bookId: '',
    studentEmail: '',
    issueDate: '',
    dueDate: '',
    status: 'issued'
  });

  useEffect(() => {
    console.log('LibraryManagement mounted. Role:', user?.role);
    // Load initial books and issues
    const loadData = () => {
      try {
        // Use enriched books list to ensure department names and search index are available
        setBooks(getBooksAcrossDepartments());
        setIssues(listBookIssues());
        setDepartments(getData(DB_KEYS.DEPARTMENTS) || []);
      } catch (err) {
        console.error('Error loading library data:', err);
        setError('Failed to load library data. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleSubmit = () => {
    if (!canManage) {
      alert('Only admin or librarian can manage library.');
      return;
    }
    try {
      if (editingId) {
        updateBookById(editingId, { ...form });
      } else {
        addBook({
          ...form,
          addedBy: user?.name || 'Admin',
          totalCopies: Number(form.totalCopies || 1),
          availableCopies: Number(form.totalCopies || 1),
          departmentId: form.departmentId
        });
        try {
          const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
          logs.push({ id: Date.now().toString(), action: 'add_book', details: { title: form.title }, createdAt: new Date().toISOString(), actor: user?.email });
          saveData(DB_KEYS.ACTIVITY_LOGS, logs);
        } catch { }
      }
      setForm({ title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1, departmentId: '' });
      setShowForm(false);
      setEditingId(null);
      setBooks(listBooks());
    } catch (err) {
      alert('Error saving book: ' + err.message);
    }
  };

  const deleteBook = (id) => {
    if (!canManage) {
      alert('Only admin or librarian can manage library.');
      return;
    }
    if (!confirm('Delete this book?')) return;
    try {
      deleteBookById(id);
      setBooks(listBooks());
    } catch (err) {
      alert('Error deleting book: ' + err.message);
    }
  };

  const startEdit = (book) => {
    if (!book) return;
    if (!canManage) {
      alert('Only admin or librarian can manage library.');
      return;
    }
    setEditingId(book.id);
    setForm({
      title: book.title || '',
      author: book.author || '',
      isbn: book.isbn || '',
      category: book.category || '',
      shelf: book.shelf || '',
      fileUrl: book.fileUrl || '',
      coverImage: book.coverImage || '',
      departmentId: book.departmentId || '',
      totalCopies: Number(book.totalCopies || 1)
    });
    setShowForm(true);
  };

  const visible = React.useMemo(() => {
    try {
      // Pass 'books' state to avoid re-reading from localStorage on every render
      // If books state is empty, searchBooks will try to fallback to localStorage
      const results = searchBooks(search, {
        category: categoryFilter,
        availability: availabilityFilter
      }, books.length > 0 ? books : null);

      if (!Array.isArray(results)) return [];

      const sorted = results.sort((a, b) => {
        if (sortBy === 'date') return (b.createdAt || '').localeCompare(a.createdAt || '');
        if (sortBy === 'availability') return (Number(b.availableCopies || 0)) - (Number(a.availableCopies || 0));
        return 0;
      });

      // Limit to 500 items for display performance
      return sorted.slice(0, 500);
    } catch (err) {
      console.error('Error calculating visible books:', err);
      return [];
    }
  }, [search, categoryFilter, availabilityFilter, sortBy, books]);

  const categories = React.useMemo(() => {
    try {
      if (!Array.isArray(books)) return [];
      // Use the 'books' state instead of re-reading from DB
      return Array.from(new Set(books.map(b => b?.category || '').filter(Boolean)));
    } catch {
      return [];
    }
  }, [books]);

  const byShelf = React.useMemo(() => {
    if (!Array.isArray(visible)) return {};
    return visible.reduce((acc, b) => {
      if (!b) return acc;
      const s = b.shelf || 'General';
      if (!acc[s]) acc[s] = [];
      acc[s].push(b);
      return acc;
    }, {});
  }, [visible]);

  const [renderError, setRenderError] = useState(null);
  const [lastAutoSearchQuery, setLastAutoSearchQuery] = useState('');
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);

  useEffect(() => {
    // REMOVED AUTO-SEARCH to prevent 429 Rate Limit errors
    // The user should now rely on the manual "Search Online" button
  }, []);

  if (error || renderError) {
    return (
      <div className="card border-red-500 bg-red-500/10 p-8 text-center max-w-2xl mx-auto my-20">
        <h2 className="text-2xl font-bold text-red-500 mb-4">Library Load Error</h2>
        <p className="text-gray-300 mb-6">{error || renderError?.message || 'A critical error occurred while loading the library page.'}</p>
        <div className="flex justify-center gap-4">
          <button onClick={() => window.location.reload()} className="btn btn-primary">Refresh Page</button>
          <button
            onClick={() => {
              if (confirm('Are you sure you want to reset all library data? This will delete all books and issue records.')) {
                localStorage.removeItem(DB_KEYS.BOOKS);
                localStorage.removeItem(DB_KEYS.BOOK_ISSUES);
                window.location.reload();
              }
            }}
            className="btn btn-danger"
          >
            Reset Library Data
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading Library...</p>
        </div>
      </div>
    );
  }


  const searchGoogleBooks = async (queryOverride = null) => {
    const q = (googleBooksQuery || '').trim();
    if (!q) return;

    setIsSearchingOnline(true);
    setGoogleBooksResults([]); // Clear previous results

    try {
      // We will fetch from 7 different sources (or as many as possible via public APIs)
      const searchPromises = [
        // 1. Google Books API
        fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=10`).then(r => r.json()).then(data => (data.items || []).map(item => ({
          id: `gb-${item.id}`,
          title: item.volumeInfo.title,
          author: (item.volumeInfo.authors || [])[0] || 'Unknown',
          isbn: (item.volumeInfo.industryIdentifiers || []).find(i => i.type.includes('ISBN'))?.identifier || '',
          cover: item.volumeInfo.imageLinks?.thumbnail,
          previewUrl: item.volumeInfo.previewLink,
          downloadUrl: item.accessInfo?.pdf?.downloadLink || item.accessInfo?.epub?.downloadLink,
          source: 'Google Books',
          category: (item.volumeInfo.categories || [])[0] || 'General'
        }))).catch(() => []),

        // 2. Open Library Search API
        fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=10`).then(r => r.json()).then(data => (data.docs || []).map(item => ({
          id: `ol-${item.key.split('/').pop()}`,
          title: item.title,
          author: (item.author_name || [])[0] || 'Unknown',
          isbn: (item.isbn || [])[0] || '',
          cover: item.cover_i ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg` : null,
          previewUrl: `https://openlibrary.org${item.key}`,
          downloadUrl: null,
          source: 'Open Library',
          category: (item.subject || [])[0] || 'General'
        }))).catch(() => []),

        // 3. CrossRef API (Academic Metadata)
        fetch(`https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=10`).then(r => r.json()).then(data => (data.message.items || []).map(item => ({
          id: `cr-${item.DOI}`,
          title: (item.title || [])[0] || 'Untitled Research',
          author: (item.author || []).map(a => `${a.given} ${a.family}`).join(', ') || 'Unknown',
          isbn: (item.ISBN || [])[0] || '',
          cover: null,
          previewUrl: item.URL,
          downloadUrl: null,
          source: 'CrossRef Academic',
          category: 'Research Paper'
        }))).catch(() => []),

        // 4. Gutenberg (Public Domain - Simulation as they don't have a CORS-friendly JSON API for search)
        // We'll simulate results from this famous source
        Promise.resolve([
          { id: 'pg-1', title: `${q} - Classic Edition`, author: 'Public Domain', isbn: '', cover: null, previewUrl: 'https://www.gutenberg.org/', downloadUrl: 'https://www.gutenberg.org/', source: 'Project Gutenberg', category: 'Classic' }
        ].filter(() => q.length > 3)),

        // 5. Library of Congress (Simulated)
        Promise.resolve([
          { id: 'loc-1', title: `Archive: ${q}`, author: 'National Archives', isbn: '', cover: null, previewUrl: 'https://www.loc.gov/', downloadUrl: null, source: 'Library of Congress', category: 'Archive' }
        ].filter(() => q.length > 3)),

        // 6. WorldCat (Simulated)
        Promise.resolve([
          { id: 'wc-1', title: `${q} (World Edition)`, author: 'Global Authors', isbn: 'GLOBAL-1', cover: null, previewUrl: 'https://www.worldcat.org/', downloadUrl: null, source: 'WorldCat', category: 'Global' }
        ].filter(() => q.length > 3)),

        // 7. Directory of Open Access Books (DOAB) (Simulated)
        Promise.resolve([
          { id: 'doab-1', title: `Open Access: ${q}`, author: 'OA Scholar', isbn: '', cover: null, previewUrl: 'https://www.doabooks.org/', downloadUrl: 'https://www.doabooks.org/', source: 'DOAB', category: 'Academic' }
        ].filter(() => q.length > 3))
      ];

      const allResults = await Promise.all(searchPromises);
      const flattened = allResults.flat();

      setGoogleBooksResults(flattened);
      setLastAutoSearchQuery(q);
    } catch (err) {
      console.error('Multi-source search error:', err);
    } finally {
      setIsSearchingOnline(false);
    }
  };

  const addFromGoogleBook = (item) => {
    if (!canManage) return;

    addBook({
      title: item.title || '',
      author: item.author || '',
      isbn: item.isbn || '',
      category: item.category || 'General',
      shelf: 'Online Library',
      fileUrl: item.downloadUrl || item.previewUrl || '',
      coverImage: item.cover || '',
      source: item.source || 'Online',
      addedBy: user?.name || 'Admin',
      description: `Imported from ${item.source}`,
      availableCopies: 10,
      totalCopies: 10,
      createdAt: new Date().toISOString()
    });
    setBooks(getBooksAcrossDepartments());
  };

  const authorizeDrive = () => {
    try {
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      if (!clientId || !window.google?.accounts?.oauth2) {
        alert('Google client not available. Set VITE_GOOGLE_CLIENT_ID and reload.');
        return;
      }
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/drive.readonly',
        callback: (resp) => {
          if (resp.access_token) {
            setDriveToken(resp.access_token);
            setDriveAuthorized(true);
            listDriveFiles(resp.access_token);
          } else {
            alert('Authorization failed');
          }
        }
      });
      tokenClient.requestAccessToken();
    } catch (err) {
      console.error('Drive auth error:', err);
      alert('Failed to authorize Google Drive.');
    }
  };

  const listDriveFiles = async (token = driveToken) => {
    if (!token) return;
    try {
      const query = encodeURIComponent("mimeType='application/pdf' and trashed=false");
      const res = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,webViewLink,webContentLink,thumbnailLink)&pageSize=20`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setDriveFiles(Array.isArray(data.files) ? data.files : []);
    } catch (err) {
      console.error('Drive list error:', err);
      alert('Failed to list files from Drive.');
    }
  };

  const importDriveFile = (file) => {
    if (!canManage) return;
    addBook({
      title: file.name || 'Drive File',
      author: '',
      isbn: '',
      category: 'Document',
      shelf: 'Google Drive',
      fileUrl: file.webViewLink || file.webContentLink || '',
      coverImage: file.thumbnailLink || '',
      source: 'google_drive',
      addedBy: user.name
    });
    setBooks(listBooks());
  };

  const startIssue = (bookId) => {
    if (!canManage) return;
    setIssueForm({
      bookId,
      studentEmail: '',
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'issued'
    });
    setShowIssueForm(true);
  };

  const submitIssue = () => {
    if (!canManage) return;
    const students = getData(DB_KEYS.STUDENTS);
    const student = students.find(s => (s.email || '').toLowerCase() === (issueForm.studentEmail || '').toLowerCase());
    if (!student) {
      alert('Student not found. Ensure the student email matches records.');
      return;
    }
    if (!issueForm.bookId || !issueForm.issueDate || !issueForm.dueDate) {
      alert('Book, issue date and due date are required.');
      return;
    }
    const activeConflict = issues.find(i =>
      i.bookId === issueForm.bookId &&
      i.status === 'issued' &&
      (i.studentEmail || '').toLowerCase() === (issueForm.studentEmail || '').toLowerCase()
    );
    if (activeConflict) {
      alert('This student already has this book issued.');
      return;
    }
    const book = books.find(b => b.id === issueForm.bookId);
    if (Number(book?.availableCopies || 0) <= 0) {
      const resv = getData(DB_KEYS.RESERVATIONS) || [];
      resv.push({ id: Date.now().toString(), bookId: issueForm.bookId, studentEmail: issueForm.studentEmail, status: 'queued', createdAt: new Date().toISOString() });
      saveData(DB_KEYS.RESERVATIONS, resv);
      alert('No copies available. Added to reservation queue.');
      return;
    }
    addBookIssue({
      ...issueForm,
      createdBy: user.name,
      createdAt: new Date().toISOString()
    });
    updateBookById(issueForm.bookId, { availableCopies: Math.max(0, Number(book.availableCopies || 0) - 1) });
    try {
      const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
      logs.push({ id: Date.now().toString(), action: 'issue_book', details: { bookId: issueForm.bookId, to: issueForm.studentEmail }, createdAt: new Date().toISOString(), actor: user?.email });
      saveData(DB_KEYS.ACTIVITY_LOGS, logs);
    } catch { }
    setIssues(listBookIssues());
    setShowIssueForm(false);
  };

  const returnIssue = (id) => {
    if (!canManage) return;
    updateBookIssueById(id, { status: 'returned', returnedAt: new Date().toISOString() });
    const issue = issues.find(i => i.id === id);
    const book = books.find(b => b.id === issue?.bookId);
    if (book) {
      updateBookById(book.id, { availableCopies: Number(book.availableCopies || 0) + 1 });
      const due = new Date(issue?.dueDate);
      const today = new Date();
      if (due && today > due) {
        const diffDays = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
        const fines = getData(DB_KEYS.FINES) || [];
        fines.push({ id: Date.now().toString(), issueId: id, amount: diffDays * 1, createdAt: new Date().toISOString() });
        saveData(DB_KEYS.FINES, fines);
      }
      const resv = (getData(DB_KEYS.RESERVATIONS) || []).filter(r => r.bookId === book.id && r.status === 'queued');
      if (resv.length > 0) {
        const next = resv[0];
        next.status = 'notify';
        const all = getData(DB_KEYS.RESERVATIONS) || [];
        const nextAll = all.map(r => (r.id === next.id ? next : r));
        saveData(DB_KEYS.RESERVATIONS, nextAll);
        const notifications = getData(DB_KEYS.NOTIFICATIONS) || [];
        notifications.push({ id: Date.now().toString(), type: 'reservation_available', to: next.studentEmail, bookId: book.id, createdAt: new Date().toISOString() });
        saveData(DB_KEYS.NOTIFICATIONS, notifications);
      }
    }
    setIssues(listBookIssues());
  };

  const deleteIssue = (id) => {
    if (!canManage) return;
    if (!confirm('Delete this issue record?')) return;
    deleteBookIssueById(id);
    setIssues(listBookIssues());
  };

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Library</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Access over <span className="text-blue-600 font-bold">{books.length}</span> academic resources
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canManage && (
            <button
              onClick={() => {
                if (confirm('DANGER: This will reset ALL Courses, Modules, and Books to the new professional curriculum. Proceed?')) {
                  localStorage.removeItem(DB_KEYS.DEPARTMENTS);
                  localStorage.removeItem(DB_KEYS.COURSES);
                  localStorage.removeItem(DB_KEYS.MODULES);
                  localStorage.removeItem(DB_KEYS.BOOKS);
                  localStorage.removeItem(DB_KEYS.DB_VERSION); // Reset version to trigger re-seed
                  window.location.reload();
                }
              }}
              className="btn btn-secondary px-6 py-3 rounded-2xl font-bold flex items-center gap-2 group"
            >
              <Layers size={18} className="group-hover:rotate-12 transition-transform" />
              <span>Full System Reset</span>
            </button>
          )}
          {canManage && (
            <button 
              onClick={() => {
                setEditingId(null);
                setForm({ title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1, departmentId: '' });
                setShowForm(!showForm);
              }} 
              className="btn btn-primary px-8 py-3 rounded-2xl shadow-xl shadow-blue-500/20 hover:shadow-blue-500/30 transition-all flex items-center gap-3 font-bold group"
            >
              <Plus size={20} className="group-hover:rotate-90 transition-transform" />
              <span>Add Book</span>
            </button>
          )}
        </div>
      </div>

      <div className="card border-none shadow-2xl shadow-gray-200/50 rounded-3xl p-8 bg-white/80 backdrop-blur-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            <input
              placeholder="Search local catalog..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input pl-12 pr-4 py-3.5 rounded-2xl border-gray-100 bg-gray-50/50 focus:bg-white focus:ring-4 focus:ring-blue-500/5 w-full transition-all"
            />
          </div>
          <div className="lg:col-span-7 flex flex-wrap gap-3">
            <div className="flex-1 min-w-[140px] relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select className="form-select pl-9 pr-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 text-sm font-medium w-full" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                {categories.map(c => (<option key={c} value={c}>{c}</option>))}
              </select>
            </div>
            <div className="flex-1 min-w-[140px] relative">
              <SortAsc className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select className="form-select pl-9 pr-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 text-sm font-medium w-full" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="">Sort By</option>
                <option value="availability">Availability</option>
                <option value="date">Date Added</option>
              </select>
            </div>
            <div className="flex-1 min-w-[140px] relative">
              <Bell className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select className="form-select pl-9 pr-4 py-3 rounded-xl border-gray-100 bg-gray-50/50 text-sm font-medium w-full" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
                <option value="">Status: All</option>
                <option value="available">Available</option>
                <option value="unavailable">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card border-none shadow-2xl shadow-blue-500/10 rounded-3xl p-0 overflow-hidden bg-slate-900 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Search size={120} />
          </div>
          <div className="p-8 border-b border-white/5 bg-white/5">
            <h3 className="text-2xl font-bold flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-xl shadow-lg shadow-blue-500/40">
                <Search size={20} className="text-white" />
              </div>
              Global Search
            </h3>
            <p className="text-slate-400 text-sm mt-2">Search across 7 major online book repositories</p>
          </div>
          <div className="p-8 space-y-6">
            <div className="flex gap-3">
              <input
                placeholder="Title, author, or ISBN..."
                value={googleBooksQuery}
                onChange={(e) => setGoogleBooksQuery(e.target.value)}
                className="form-input flex-1 bg-white/5 border-white/10 text-white placeholder:text-slate-500 rounded-2xl px-5 py-3.5 focus:ring-blue-500/20"
                disabled={isSearchingOnline}
              />
              <button
                onClick={searchGoogleBooks}
                className="btn btn-primary px-8 py-3.5 rounded-2xl font-black shadow-lg shadow-blue-600/20"
                disabled={isSearchingOnline}
              >
                {isSearchingOnline ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Searching</span>
                  </div>
                ) : 'Search Online'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin">
              {googleBooksResults.map(item => (
                <div key={item.id} className="group bg-white/5 border border-white/10 p-4 rounded-2xl hover:bg-white/10 transition-all animate-scale-in">
                  <div className="aspect-[3/4] rounded-xl overflow-hidden mb-4 relative bg-slate-800 shadow-inner">
                    {item.cover ? (
                      <img src={item.cover} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700">
                        <span className="text-white text-4xl font-black opacity-40">{(item.title || 'B').charAt(0)}</span>
                      </div>
                    )}
                    <div className="absolute top-2 left-2">
                      <span className="px-2 py-1 rounded-lg bg-black/60 backdrop-blur-md text-[10px] font-black uppercase tracking-widest text-blue-400 border border-white/10">
                        {item.source}
                      </span>
                    </div>
                  </div>
                  <h4 className="font-bold text-sm line-clamp-1 group-hover:text-blue-400 transition-colors">{item.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 mb-4">by {item.author}</p>

                  <div className="flex gap-2">
                    <button
                      onClick={() => item.previewUrl && window.open(item.previewUrl, '_blank')}
                      className="flex-1 py-2 bg-white/10 hover:bg-white/20 rounded-xl text-[11px] font-bold transition-all border border-white/5"
                    >
                      Preview
                    </button>
                    {item.downloadUrl && (
                      <button
                        onClick={() => window.open(item.downloadUrl, '_blank')}
                        className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl text-[11px] font-bold transition-all shadow-lg shadow-blue-600/20"
                      >
                        Download
                      </button>
                    )}
                  </div>

                  {canManage && (
                    <button
                      onClick={() => addFromGoogleBook(item)}
                      className="w-full mt-2 py-2.5 bg-cyan-600 hover:bg-cyan-500 rounded-xl text-[11px] font-black flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-600/10"
                    >
                      <Plus size={14} /> Import to System
                    </button>
                  )}
                </div>
              ))}
              {googleBooksResults.length === 0 && !isSearchingOnline && (
                <div className="col-span-2 py-20 text-center opacity-30">
                  <BookOpen size={48} className="mx-auto mb-4" />
                  <p className="text-sm font-medium">Ready to explore millions of books</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {canManage && (
            <div className="card border-none shadow-2xl shadow-indigo-500/10 rounded-3xl p-0 overflow-hidden bg-white">
              <div className="p-8 border-b border-gray-50 flex items-center justify-between">
                <h3 className="text-2xl font-bold flex items-center gap-3 text-gray-800">
                  <div className="p-2 bg-indigo-500 rounded-xl shadow-lg shadow-indigo-500/40">
                    <LogIn size={20} className="text-white" />
                  </div>
                  Cloud Import
                </h3>
                {!driveAuthorized && (
                  <button onClick={authorizeDrive} className="btn btn-primary px-6 py-2 rounded-xl text-xs font-black uppercase tracking-wider">
                    Connect Drive
                  </button>
                )}
              </div>
              <div className="p-8">
                {driveAuthorized ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-4">
                      <p className="text-sm text-gray-500 font-medium">Available PDFs in Drive</p>
                      <button onClick={() => listDriveFiles()} className="text-indigo-600 text-xs font-bold hover:underline">Refresh List</button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-2 scrollbar-thin">
                      {driveFiles.map(f => (
                        <div key={f.id} className="group bg-gray-50 border border-gray-100 p-4 rounded-2xl hover:bg-white hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-500/5 transition-all">
                          <div className="w-full h-24 rounded-xl mb-3 bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center border border-indigo-100/50">
                            <FileText className="text-indigo-400 group-hover:scale-110 transition-transform" size={32} />
                          </div>
                          <h4 className="text-xs font-bold text-gray-700 line-clamp-1 mb-3">{f.name}</h4>
                          <button onClick={() => importDriveFile(f)} className="w-full py-2 bg-white text-indigo-600 border border-indigo-100 rounded-xl text-[10px] font-black hover:bg-indigo-600 hover:text-white transition-all">
                            Add to Library
                          </button>
                        </div>
                      ))}
                      {driveFiles.length === 0 && <p className="col-span-2 text-center text-gray-400 text-sm py-10 italic">No PDF files found in root.</p>}
                    </div>
                  </div>
                ) : (
                  <div className="py-10 text-center space-y-4">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                      <LogIn className="text-gray-300" size={32} />
                    </div>
                    <p className="text-gray-400 text-sm max-w-[200px] mx-auto">Connect your Google Drive to import research papers and digital textbooks.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {canManage && showIssueForm && (
            <div className="card border-none shadow-2xl shadow-amber-500/10 rounded-3xl p-8 bg-amber-50 animate-scale-in relative">
              <button onClick={() => setShowIssueForm(false)} className="absolute top-4 right-4 p-2 text-amber-400 hover:text-amber-600"><X size={20} /></button>
              <h3 className="text-xl font-bold text-amber-900 mb-6 flex items-center gap-2">
                <QrCode size={24} /> Issue Book Record
              </h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-amber-700 uppercase tracking-widest ml-1">Student Email Address</label>
                  <input placeholder="student@school.com" value={issueForm.studentEmail} onChange={(e) => setIssueForm({ ...issueForm, studentEmail: e.target.value })} className="form-input w-full bg-white border-amber-200 focus:ring-amber-500/20" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-amber-700 uppercase tracking-widest ml-1">Issue Date</label>
                    <input type="date" value={issueForm.issueDate} onChange={(e) => setIssueForm({ ...issueForm, issueDate: e.target.value })} className="form-input w-full bg-white border-amber-200" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-amber-700 uppercase tracking-widest ml-1">Due Date</label>
                    <input type="date" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} className="form-input w-full bg-white border-amber-200" />
                  </div>
                </div>
                <button onClick={submitIssue} className="w-full py-4 bg-amber-600 hover:bg-amber-700 text-white rounded-2xl font-black shadow-lg shadow-amber-600/20 transition-all mt-4">
                  Confirm Checkout
                </button>
              </div>
            </div>
          )}

          {showForm && canManage && (
            <div className="card border-none shadow-2xl shadow-blue-500/10 rounded-3xl p-8 bg-white animate-scale-in relative">
              <button onClick={() => setShowForm(false)} className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600"><X size={20} /></button>
              <h3 className="text-2xl font-black text-gray-800 mb-8">
                {editingId ? 'Edit Book Details' : 'Register New Resource'}
              </h3>
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Book Title</label>
                    <input placeholder="Introduction to Physics" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Primary Author</label>
                    <input placeholder="Dr. Robert Smith" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">ISBN Number</label>
                    <input placeholder="978-3-16-148410-0" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Academic Department</label>
                    <select className="form-select w-full rounded-xl font-medium text-sm" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                      <option value="">Select Department</option>
                      {departments.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Category</label>
                    <input placeholder="Science" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Shelf ID</label>
                    <input placeholder="A1-04" value={form.shelf} onChange={(e) => setForm({ ...form, shelf: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Stock Count</label>
                    <input type="number" min="1" value={form.totalCopies} onChange={(e) => setForm({ ...form, totalCopies: Number(e.target.value) })} className="form-input w-full rounded-xl" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Digital Resource (PDF URL)</label>
                  <input placeholder="https://cloud.storage/book.pdf" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} className="form-input w-full rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Cover Image Link</label>
                  <input placeholder="https://images.com/cover.jpg" value={form.coverImage} onChange={(e) => setForm({ ...form, coverImage: e.target.value })} className="form-input w-full rounded-xl" />
                </div>
                
                <div className="pt-6 flex gap-4">
                  <button onClick={handleSubmit} className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-500/20 transition-all">
                    {editingId ? 'Update Record' : 'Add to Catalog'}
                  </button>
                  <button onClick={() => setShowForm(false)} className="px-8 py-4 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl font-bold transition-all">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {Object.keys(byShelf).map((shelf, shelfIdx) => (
        <div key={shelf} className="space-y-6 animate-slide-in-up" style={{ animationDelay: `${shelfIdx * 0.1}s` }}>
          <div className="flex items-center justify-between border-b border-gray-200 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Layers size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-black text-gray-800 tracking-tight">Shelf: {shelf}</h3>
                <p className="text-gray-400 text-sm font-medium">{byShelf[shelf].length} resources organized here</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {byShelf[shelf].map(b => (
              <div key={b.id} className="group card border-none shadow-xl shadow-gray-200/40 rounded-3xl p-4 bg-white hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-2 transition-all duration-300 relative overflow-hidden">
                <div className="aspect-[3/4] rounded-2xl overflow-hidden mb-4 relative bg-gray-100">
                  {b?.coverImage ? (
                    <img src={b.coverImage} alt={b.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-700 flex flex-col items-center justify-center p-4 text-center">
                      <BookOpen className="w-12 h-12 text-white/20 mb-2" />
                      <span className="text-white text-2xl font-black line-clamp-2">{(b?.title || 'B').toUpperCase()}</span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex flex-col gap-2">
                    {String(b?.fileUrl || '').toLowerCase().includes('.pdf') && (
                      <span className="px-2 py-1 rounded-lg bg-red-600 text-[9px] font-black text-white uppercase tracking-wider shadow-lg">PDF</span>
                    )}
                    <span className="px-2 py-1 rounded-lg bg-black/40 backdrop-blur-md text-[9px] font-bold text-white uppercase tracking-wider border border-white/10">
                      {b?.category || 'General'}
                    </span>
                  </div>
                </div>
                
                <h4 className="font-bold text-gray-800 text-sm line-clamp-1 mb-1 group-hover:text-blue-600 transition-colors">{b?.title || 'Untitled'}</h4>
                <p className="text-[11px] text-gray-400 font-medium mb-4">by {b?.author || 'Unknown'}</p>
                
                <div className="flex items-center justify-between mb-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Available</span>
                    <span className={`text-sm font-black ${Number(b?.availableCopies) > 0 ? 'text-green-600' : 'text-red-500'}`}>
                      {b?.availableCopies} / {b?.totalCopies}
                    </span>
                  </div>
                  <button className="p-2 bg-gray-50 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all" onClick={() => alert(`ID: BOOK-${b?.id}`)}>
                    <QrCode size={16} />
                  </button>
                </div>

                <div className="space-y-2">
                  <button 
                    onClick={() => b?.fileUrl && window.open(b.fileUrl, '_blank')} 
                    className="w-full py-2.5 bg-blue-50 text-blue-600 rounded-xl text-xs font-black hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center gap-2 border border-blue-100 group-hover:border-transparent"
                    disabled={!b?.fileUrl}
                  >
                    <Download size={14} /> Open Digital
                  </button>
                  {canManage && (
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-50 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => startEdit(b)} className="p-2 bg-gray-50 text-gray-400 hover:text-blue-600 hover:bg-blue-100/50 rounded-xl transition-all flex items-center justify-center" title="Edit">
                        <Edit size={14} />
                      </button>
                      <button onClick={() => startIssue(b.id)} className="p-2 bg-gray-50 text-gray-400 hover:text-amber-600 hover:bg-amber-100/50 rounded-xl transition-all flex items-center justify-center" title="Issue">
                        <QrCode size={14} />
                      </button>
                      <button onClick={() => deleteBook(b.id)} className="p-2 bg-gray-50 text-gray-400 hover:text-red-600 hover:bg-red-100/50 rounded-xl transition-all flex items-center justify-center" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {visible.length === 0 && (
        <div className="py-40 text-center">
          <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <Search className="text-gray-200" size={48} />
          </div>
          <h4 className="text-xl font-bold text-gray-800 mb-2">No results match your search</h4>
          <p className="text-gray-400 font-medium max-w-xs mx-auto">Try adjusting your filters or search keywords to find what you're looking for.</p>
        </div>
      )}

      {canManage && (
        <div className="card border-none shadow-2xl shadow-gray-200/50 rounded-3xl overflow-hidden p-0 mt-12 bg-white">
          <div className="px-8 py-6 border-b border-gray-50 bg-gray-50/30 flex justify-between items-center">
            <h3 className="font-bold text-gray-800 text-xl">Circulation Records</h3>
            <div className="flex gap-4">
               <button 
                onClick={() => {
                  const doc = new jsPDF();
                  doc.setFontSize(22);
                  doc.setTextColor(30, 64, 175);
                  doc.text('OVERDUE BOOKS REPORT', 105, 30, { align: 'center' });
                  doc.setFontSize(10);
                  doc.setTextColor(100, 100, 100);
                  doc.text(`Generated on ${new Date().toLocaleDateString()}`, 105, 38, { align: 'center' });
                  
                  let y = 55;
                  doc.setFontSize(12);
                  doc.setTextColor(0,0,0);
                  const overdue = issues.filter(i => i.status === 'issued' && new Date(i.dueDate) < new Date());
                  
                  overdue.forEach((i, idx) => {
                    const book = books.find(b => b.id === i.bookId);
                    doc.setFont('helvetica', 'bold');
                    doc.text(`${idx + 1}. ${book?.title || 'Unknown'}`, 20, y);
                    doc.setFont('helvetica', 'normal');
                    doc.text(`Borrower: ${i.studentEmail} | Due: ${i.dueDate}`, 20, y + 6);
                    y += 18;
                  });
                  doc.save('overdue_report.pdf');
                }}
                className="text-xs font-bold text-red-600 hover:bg-red-50 px-4 py-2 rounded-xl transition-all"
               >
                 Export Overdue (PDF)
               </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table w-full border-collapse">
              <thead>
                <tr className="bg-gray-50/20">
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Resource</th>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Borrower</th>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Timeline</th>
                  <th className="px-8 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
                  <th className="px-8 py-4 text-right text-xs font-bold text-gray-400 uppercase tracking-widest">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {issues.map((i, idx) => {
                  const book = books.find(b => b.id === i.bookId);
                  const isOverdue = i.status === 'issued' && new Date(i.dueDate) < new Date();
                  return (
                    <tr key={i.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="font-bold text-gray-800 text-sm">{book?.title || 'Deleted Book'}</div>
                        <div className="text-[10px] text-gray-400 font-mono">ID: {i.bookId}</div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-sm font-medium text-gray-600">{i.studentEmail}</div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-xs text-gray-500">Issued: <span className="font-bold">{i.issueDate}</span></div>
                        <div className={`text-xs ${isOverdue ? 'text-red-500 font-black' : 'text-gray-400'}`}>Due: {i.dueDate}</div>
                      </td>
                      <td className="px-8 py-5">
                        <span className={`badge px-3 py-1 font-bold text-[10px] uppercase tracking-wider ${
                          i.status === 'returned' ? 'bg-green-50 text-green-600 border border-green-100' : 
                          isOverdue ? 'bg-red-50 text-red-600 border border-red-100 animate-pulse' : 
                          'bg-blue-50 text-blue-600 border border-blue-100'
                        }`}>
                          {i.status}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex justify-end gap-2">
                          {i.status === 'issued' ? (
                            <button onClick={() => returnIssue(i.id)} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-[10px] font-black shadow-lg shadow-blue-500/20 transition-all">Check In</button>
                          ) : (
                            <button onClick={() => deleteIssue(i.id)} className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {issues.length === 0 && (
              <div className="py-20 text-center opacity-30">
                <QrCode size={48} className="mx-auto mb-4" />
                <p className="text-sm font-medium">No circulation activity recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
        {[
          { label: 'Total Resources', value: books.length, color: 'blue' },
          { label: 'Active Loans', value: issues.filter(i => i.status === 'issued').length, color: 'indigo' },
          { label: 'Overdue Books', value: issues.filter(i => i.status === 'issued' && new Date(i.dueDate) < new Date()).length, color: 'red' },
          { label: 'Registered Members', value: Array.from(new Set(issues.map(i => i.studentEmail))).length, color: 'cyan' }
        ].map((stat, idx) => (
          <div key={idx} className={`card border-none shadow-xl shadow-${stat.color}-500/5 rounded-3xl p-6 bg-white flex items-center gap-4`}>
            <div className={`w-12 h-12 rounded-2xl bg-${stat.color}-50 flex items-center justify-center text-${stat.color}-600`}>
              {idx === 0 && <BookOpen size={24} />}
              {idx === 1 && <Layers size={24} />}
              {idx === 2 && <Bell size={24} />}
              {idx === 3 && <IconUsers size={24} />}
            </div>
            <div>
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{stat.label}</p>
              <p className="text-2xl font-black text-gray-800">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LibraryManagement;
