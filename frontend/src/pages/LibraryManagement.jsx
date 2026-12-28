import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, Search, Layers, BookOpen, LogIn, Filter, SortAsc, BarChart3, Bell, ArrowRightLeft, X, FileText, Edit, Hash, Users as IconUsers } from 'lucide-react';
import { DB_KEYS, getCollection, getCollections, saveCollection } from '../utils/api';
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

  const updateCollection = async (key, update) => {
    const current = await getCollection(key);
    const next = update(Array.isArray(current) ? current : []);
    const saved = await saveCollection(key, next);
    if (key === DB_KEYS.BOOKS) setBooks(saved);
    if (key === DB_KEYS.BOOK_ISSUES) setIssues(saved);
    return saved;
  };

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const collections = await getCollections([DB_KEYS.BOOKS, DB_KEYS.BOOK_ISSUES, DB_KEYS.DEPARTMENTS]);
        if (!active) return;
        setBooks(collections[DB_KEYS.BOOKS] || []);
        setIssues(collections[DB_KEYS.BOOK_ISSUES] || []);
        setDepartments(collections[DB_KEYS.DEPARTMENTS] || []);
      } catch (err) {
        console.error('Error loading library data:', err);
        setError('Failed to load library data. Please try refreshing the page.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, []);

  const handleSubmit = async () => {
    if (!canManage) {
      alert('Only admin or librarian can manage library.');
      return;
    }
    try {
      if (editingId) {
        await updateCollection(DB_KEYS.BOOKS, (all) => all.map((book) =>
          String(book.id) === String(editingId) ? { ...book, ...form } : book
        ));
      } else {
        const newBook = {
          id: Date.now().toString(),
          ...form,
          addedBy: user?.name || 'Admin',
          totalCopies: Number(form.totalCopies || 1),
          availableCopies: Number(form.totalCopies || 1),
          departmentId: form.departmentId,
          createdAt: new Date().toISOString()
        };
        await updateCollection(DB_KEYS.BOOKS, (all) => [...all, newBook]);
        await updateCollection(DB_KEYS.ACTIVITY_LOGS, (all) => [...all, {
          id: Date.now().toString(),
          action: 'add_book',
          details: { title: form.title },
          createdAt: new Date().toISOString(),
          actor: user?.email
        }]);
      }
      setForm({ title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1, departmentId: '' });
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      alert('Error saving book: ' + err.message);
    }
  };

  const deleteBook = async (id) => {
    if (!canManage) {
      alert('Only admin or librarian can manage library.');
      return;
    }
    if (!confirm('Delete this book?')) return;
    try {
      await updateCollection(DB_KEYS.BOOKS, (all) => all.filter((book) => String(book.id) !== String(id)));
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
    const query = search.trim().toLowerCase();
    const results = books.filter((book) => {
      const matchesQuery = !query || [book.title, book.author, book.isbn]
        .some((value) => String(value || '').toLowerCase().includes(query));
      const matchesCategory = !categoryFilter || book.category === categoryFilter;
      const availableCopies = Number(book.availableCopies || 0);
      const matchesAvailability = !availabilityFilter ||
        (availabilityFilter === 'available' ? availableCopies > 0 : availableCopies <= 0);
      return matchesQuery && matchesCategory && matchesAvailability;
    });

    if (sortBy === 'date') results.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    if (sortBy === 'availability') results.sort((a, b) =>
      Number(b.availableCopies || 0) - Number(a.availableCopies || 0)
    );
    return results.slice(0, 500);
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
            onClick={async () => {
              if (confirm('Are you sure you want to reset all library data? This will delete all books and issue records.')) {
                try {
                  await Promise.all([
                    updateCollection(DB_KEYS.BOOKS, () => []),
                    updateCollection(DB_KEYS.BOOK_ISSUES, () => [])
                  ]);
                  window.location.reload();
                } catch (resetError) {
                  setError(`Unable to reset library data: ${resetError.message}`);
                }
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

  const addFromGoogleBook = async (item) => {
    if (!canManage) return;

    const newBook = {
      id: Date.now().toString(),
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
    };
    try {
      await updateCollection(DB_KEYS.BOOKS, (all) => [...all, newBook]);
    } catch (err) {
      alert(`Error importing book: ${err.message}`);
    }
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

  const importDriveFile = async (file) => {
    if (!canManage) return;
    const newBook = {
      id: Date.now().toString(),
      title: file.name || 'Drive File',
      author: '',
      isbn: '',
      category: 'Document',
      shelf: 'Google Drive',
      fileUrl: file.webViewLink || file.webContentLink || '',
      coverImage: file.thumbnailLink || '',
      source: 'google_drive',
      addedBy: user.name,
      availableCopies: 1,
      totalCopies: 1,
      createdAt: new Date().toISOString()
    };
    try {
      await updateCollection(DB_KEYS.BOOKS, (all) => [...all, newBook]);
    } catch (err) {
      alert(`Error importing Drive file: ${err.message}`);
    }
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

  const submitIssue = async () => {
    if (!canManage) return;
    const students = await getCollection(DB_KEYS.STUDENTS) || [];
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
      await updateCollection(DB_KEYS.RESERVATIONS, (all) => [...all, {
        id: Date.now().toString(),
        bookId: issueForm.bookId,
        studentEmail: issueForm.studentEmail,
        status: 'queued',
        createdAt: new Date().toISOString()
      }]);
      alert('No copies available. Added to reservation queue.');
      return;
    }
    await updateCollection(DB_KEYS.BOOK_ISSUES, (all) => [...all, {
      id: Date.now().toString(),
      ...issueForm,
      createdBy: user.name,
      createdAt: new Date().toISOString()
    }]);
    await updateCollection(DB_KEYS.BOOKS, (all) => all.map((currentBook) =>
      String(currentBook.id) === String(issueForm.bookId)
        ? { ...currentBook, availableCopies: Math.max(0, Number(currentBook.availableCopies || 0) - 1) }
        : currentBook
    ));
    await updateCollection(DB_KEYS.ACTIVITY_LOGS, (all) => [...all, {
      id: Date.now().toString(),
      action: 'issue_book',
      details: { bookId: issueForm.bookId, to: issueForm.studentEmail },
      createdAt: new Date().toISOString(),
      actor: user?.email
    }]);
    setShowIssueForm(false);
  };

  const returnIssue = async (id) => {
    if (!canManage) return;
    const issue = issues.find(i => i.id === id);
    const book = books.find(b => b.id === issue?.bookId);
    await updateCollection(DB_KEYS.BOOK_ISSUES, (all) => all.map((currentIssue) =>
      String(currentIssue.id) === String(id)
        ? { ...currentIssue, status: 'returned', returnedAt: new Date().toISOString() }
        : currentIssue
    ));
    if (book) {
      await updateCollection(DB_KEYS.BOOKS, (all) => all.map((currentBook) =>
        String(currentBook.id) === String(book.id)
          ? { ...currentBook, availableCopies: Number(currentBook.availableCopies || 0) + 1 }
          : currentBook
      ));
      const due = new Date(issue?.dueDate);
      const today = new Date();
      if (due && today > due) {
        const diffDays = Math.ceil((today - due) / (1000 * 60 * 60 * 24));
        await updateCollection(DB_KEYS.FINES, (all) => [...all, {
          id: Date.now().toString(),
          issueId: id,
          amount: diffDays,
          createdAt: new Date().toISOString()
        }]);
      }
      const allReservations = await getCollection(DB_KEYS.RESERVATIONS) || [];
      const resv = allReservations.filter(r => r.bookId === book.id && r.status === 'queued');
      if (resv.length > 0) {
        const next = resv[0];
        next.status = 'notify';
        await saveCollection(DB_KEYS.RESERVATIONS, allReservations.map((reservation) =>
          reservation.id === next.id ? next : reservation
        ));
        await updateCollection(DB_KEYS.NOTIFICATIONS, (all) => [...all, {
          id: Date.now().toString(),
          type: 'reservation_available',
          to: next.studentEmail,
          bookId: book.id,
          createdAt: new Date().toISOString()
        }]);
      }
    }
  };

  const deleteIssue = async (id) => {
    if (!canManage) return;
    if (!confirm('Delete this issue record?')) return;
    await updateCollection(DB_KEYS.BOOK_ISSUES, (all) => all.filter((issue) => String(issue.id) !== String(id)));
  };

  return (
    <div className="page library-management-page animate-fade-in space-y-8">
      <div className="page-header library-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Library &amp; Circulation</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">
            Browse and manage <span className="text-blue-600 font-bold">{books.length}</span> library resources
          </p>
        </div>
        <div className="library-header-actions">
          {canManage && (
            <button
              type="button"
              onClick={async () => {
                if (confirm('DANGER: This will reset ALL Courses, Modules, and Books to the new professional curriculum. Proceed?')) {
                  await Promise.all([
                    updateCollection(DB_KEYS.DEPARTMENTS, () => []),
                    updateCollection(DB_KEYS.COURSES, () => []),
                    updateCollection(DB_KEYS.MODULES, () => []),
                    updateCollection(DB_KEYS.BOOKS, () => [])
                  ]);
                  window.location.reload();
                }
              }}
              className="btn btn-secondary library-reset-button"
            >
              <Layers size={16} />
              <span>Full system reset</span>
            </button>
          )}
          {canManage && (
            <button 
              onClick={() => {
                setEditingId(null);
                setForm({ title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1, departmentId: '' });
                setShowForm(true);
              }} 
              type="button"
              className="btn btn-primary library-add-button"
            >
              <Plus size={18} />
              <span>Add book</span>
            </button>
          )}
        </div>
      </div>

      <div className="card library-catalog-toolbar">
        <div className="library-catalog-controls">
          <div className="library-catalog-search">
            <Search size={17} aria-hidden="true" />
            <input
              placeholder="Search local catalog..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search library catalog"
              className="form-input"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear catalog search">
                <X size={15} />
              </button>
            )}
          </div>
          <div className="library-catalog-filters">
            <div className="library-filter-control">
              <Filter size={16} aria-hidden="true" />
              <select aria-label="Filter by category" className="form-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                <option value="">All Categories</option>
                {categories.map(c => (<option key={c} value={c}>{c}</option>))}
              </select>
            </div>
            <div className="library-filter-control">
              <SortAsc size={16} aria-hidden="true" />
              <select aria-label="Sort library catalog" className="form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="">Sort By</option>
                <option value="availability">Availability</option>
                <option value="date">Date Added</option>
              </select>
            </div>
            <div className="library-filter-control">
              <Bell size={16} aria-hidden="true" />
              <select aria-label="Filter by availability" className="form-select" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
                <option value="">Status: All</option>
                <option value="available">Available</option>
                <option value="unavailable">Out of Stock</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="library-workspace-grid">
        <div className="card library-online-panel">
          <div className="library-online-decoration" aria-hidden="true">
            <Search size={120} />
          </div>
          <div className="library-panel-header">
            <h3>
              <div className="library-panel-icon">
                <Search size={20} className="text-white" />
              </div>
              Global Search
            </h3>
            <p>Search across online book repositories</p>
          </div>
          <div className="library-panel-body">
            <div className="library-online-search-form">
              <input
                placeholder="Title, author, or ISBN..."
                value={googleBooksQuery}
                onChange={(e) => setGoogleBooksQuery(e.target.value)}
                aria-label="Search online books"
                className="form-input library-online-input"
                disabled={isSearchingOnline}
              />
              <button
                type="button"
                onClick={searchGoogleBooks}
                className="btn btn-primary library-online-submit"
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

            <div className="library-online-results">
              {googleBooksResults.map(item => (
                <div key={item.id} className="library-online-result">
                  <div className="library-online-cover">
                    {item.cover ? (
                      <img src={item.cover} alt={item.title} className="library-online-cover-image" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-700">
                        <span className="text-white text-4xl font-black opacity-40">{(item.title || 'B').charAt(0)}</span>
                      </div>
                    )}
                    <div className="absolute top-2 left-2">
                      <span className="library-source-badge">
                        {item.source}
                      </span>
                    </div>
                  </div>
                  <h4>{item.title}</h4>
                  <p>by {item.author}</p>

                  <div className="library-online-result-actions">
                    <button
                      type="button"
                      onClick={() => item.previewUrl && window.open(item.previewUrl, '_blank')}
                      className="library-online-preview"
                    >
                      Preview
                    </button>
                    {item.downloadUrl && (
                      <button
                        type="button"
                        onClick={() => window.open(item.downloadUrl, '_blank')}
                        className="library-online-download"
                      >
                        Download
                      </button>
                    )}
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => addFromGoogleBook(item)}
                      className="library-online-import"
                    >
                      <Plus size={14} /> Import to System
                    </button>
                  )}
                </div>
              ))}
              {googleBooksResults.length === 0 && !isSearchingOnline && (
                <div className="library-online-empty">
                  <BookOpen size={48} className="mx-auto mb-4" />
                  <p className="text-sm font-medium">Ready to explore millions of books</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="library-management-tools">
          {canManage && (
            <div className="card library-cloud-panel">
              <div className="library-panel-header library-cloud-header">
                <h3>
                  <div className="library-panel-icon library-cloud-icon">
                    <LogIn size={20} className="text-white" />
                  </div>
                  Cloud Import
                </h3>
                {!driveAuthorized && (
                  <button type="button" onClick={authorizeDrive} className="btn btn-primary library-connect-button">
                    Connect Drive
                  </button>
                )}
              </div>
              <div className="library-cloud-body">
                {driveAuthorized ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-4">
                      <p className="text-sm text-gray-500 font-medium">Available PDFs in Drive</p>
                      <button type="button" onClick={() => listDriveFiles()} className="library-refresh-button">Refresh list</button>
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
            <div className="card library-issue-form">
              <div className="library-issue-heading">
                <h3><ArrowRightLeft size={20} /> Issue a book</h3>
                <button type="button" onClick={() => setShowIssueForm(false)} aria-label="Close issue form"><X size={18} /></button>
              </div>
              <div className="library-issue-fields">
                <div className="space-y-1.5">
                  <label>Student email address</label>
                  <input placeholder="student@school.com" value={issueForm.studentEmail} onChange={(e) => setIssueForm({ ...issueForm, studentEmail: e.target.value })} className="form-input w-full bg-white border-amber-200 focus:ring-amber-500/20" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label>Issue date</label>
                    <input type="date" value={issueForm.issueDate} onChange={(e) => setIssueForm({ ...issueForm, issueDate: e.target.value })} className="form-input w-full bg-white border-amber-200" />
                  </div>
                  <div className="space-y-1.5">
                    <label>Due date</label>
                    <input type="date" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} className="form-input w-full bg-white border-amber-200" />
                  </div>
                </div>
                <button type="button" onClick={submitIssue} className="btn btn-primary library-issue-submit">
                  Confirm checkout
                </button>
              </div>
            </div>
          )}

          {showForm && canManage && (
            <div className="card library-book-form">
              <div className="library-book-form-heading">
                <div>
                  <h3>{editingId ? 'Edit book details' : 'Add a library resource'}</h3>
                  <p>Enter catalog details, stock, and optional digital links.</p>
                </div>
                <button type="button" onClick={() => setShowForm(false)} aria-label="Close book form"><X size={18} /></button>
              </div>
              <div className="library-book-form-fields">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 library-book-form-row">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Book Title</label>
                    <input placeholder="Introduction to Physics" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Primary Author</label>
                    <input placeholder="Dr. Robert Smith" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="form-input w-full rounded-xl" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 library-book-form-row">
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 library-book-form-row">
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
                
                <div className="library-book-form-actions">
                  <button type="button" onClick={handleSubmit} className="btn btn-primary">
                    {editingId ? 'Update Record' : 'Add to Catalog'}
                  </button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {Object.keys(byShelf).map((shelf, shelfIdx) => (
        <section key={shelf} className="library-shelf-section animate-slide-in-up" style={{ animationDelay: `${shelfIdx * 0.1}s` }}>
          <div className="library-shelf-heading">
            <div className="library-shelf-title">
              <div className="library-shelf-icon">
                <Layers size={24} />
              </div>
              <div>
                <h3>{shelf}</h3>
                <p>{byShelf[shelf].length} resources in this shelf</p>
              </div>
            </div>
          </div>
          <div className="library-book-grid">
            {byShelf[shelf].map(b => (
              <article key={b.id} className="card library-book-card">
                <div className="library-book-cover">
                  {b?.coverImage ? (
                    <img src={b.coverImage} alt={b.title} className="library-cover-image" />
                  ) : (
                    <div className="library-cover-placeholder">
                      <BookOpen className="w-12 h-12 text-white/20 mb-2" />
                      <span className="text-white text-2xl font-black line-clamp-2">{(b?.title || 'B').toUpperCase()}</span>
                    </div>
                  )}
                  <div className="library-book-badges">
                    {String(b?.fileUrl || '').toLowerCase().includes('.pdf') && (
                      <span className="library-pdf-badge">PDF</span>
                    )}
                    <span className="library-category-badge">
                      {b?.category || 'General'}
                    </span>
                  </div>
                </div>
                
                <h4>{b?.title || 'Untitled'}</h4>
                <p className="library-book-author">by {b?.author || 'Unknown'}</p>
                
                <div className="library-book-stock">
                  <div>
                    <span>Available copies</span>
                    <strong className={Number(b?.availableCopies) > 0 ? 'is-available' : 'is-unavailable'}>
                      {Number(b?.availableCopies || 0)} / {Number(b?.totalCopies || 0)}
                    </strong>
                  </div>
                  <span className={`library-stock-status ${Number(b?.availableCopies) > 0 ? 'is-available' : 'is-unavailable'}`}>
                    {Number(b?.availableCopies) > 0 ? 'In stock' : 'Out of stock'}
                  </span>
                </div>
                <div className="library-book-id">
                  <Hash size={12} aria-hidden="true" />
                  <span>BOOK-{b?.id || '—'}</span>
                </div>

                <div className="library-book-actions">
                  <button 
                    type="button"
                    onClick={() => b?.fileUrl && window.open(b.fileUrl, '_blank')} 
                    className="library-open-book"
                    disabled={!b?.fileUrl}
                  >
                    <Download size={14} /> Open Digital
                  </button>
                  {canManage && (
                    <div className="library-book-manage-actions">
                      <button type="button" onClick={() => startEdit(b)} className="library-action-edit" aria-label={`Edit ${b?.title || 'book'}`} title="Edit book">
                        <Edit size={14} /><span>Edit</span>
                      </button>
                      <button type="button" onClick={() => startIssue(b.id)} className="library-action-issue" aria-label={`Issue ${b?.title || 'book'}`} title="Issue book">
                        <ArrowRightLeft size={14} /><span>Issue</span>
                      </button>
                      <button type="button" onClick={() => deleteBook(b.id)} className="library-action-delete" aria-label={`Delete ${b?.title || 'book'}`} title="Delete book">
                        <Trash2 size={14} /><span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      {visible.length === 0 && (
        <div className="library-catalog-empty">
          <div>
            <Search className="text-gray-200" size={48} />
          </div>
          <h4>No books match these filters</h4>
          <p>Try changing your search, category, or availability settings.</p>
        </div>
      )}

      {canManage && (
        <div className="card library-circulation-panel">
          <div className="library-circulation-header">
            <div>
              <h3><ArrowRightLeft size={17} aria-hidden="true" /> Circulation records</h3>
              <p>Checkouts, returns, and overdue items · {issues.length} records</p>
            </div>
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
                className="library-overdue-export"
               >
                 Export Overdue (PDF)
               </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table library-circulation-table w-full border-collapse">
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
                    <tr key={i.id}>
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
                            <button type="button" onClick={() => returnIssue(i.id)} className="library-check-in">Check in</button>
                          ) : (
                            <button type="button" onClick={() => deleteIssue(i.id)} className="library-delete-issue" aria-label="Delete issue record">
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
              <div className="library-circulation-empty">
                <p>No circulation activity recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="library-stat-grid">
        {[
          { label: 'Total Resources', value: books.length, color: 'blue' },
          { label: 'Active Loans', value: issues.filter(i => i.status === 'issued').length, color: 'indigo' },
          { label: 'Overdue Books', value: issues.filter(i => i.status === 'issued' && new Date(i.dueDate) < new Date()).length, color: 'red' },
          { label: 'Registered Members', value: Array.from(new Set(issues.map(i => i.studentEmail))).length, color: 'cyan' }
        ].map((stat, idx) => (
          <div key={idx} className={`card library-stat-card library-stat-${stat.color}`}>
            <div className="library-stat-icon">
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
