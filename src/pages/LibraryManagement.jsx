import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Download, Search, Layers, BookOpen, LogIn, Filter, SortAsc, BarChart3, Bell, QrCode } from 'lucide-react';
import { DB_KEYS, listBooks, addBook, deleteBookById, updateBookById, listBookIssues, addBookIssue, updateBookIssueById, deleteBookIssueById, getData, saveData } from '../utils/database';
import { useAuth } from '../context/AuthContext';
import { jsPDF } from 'jspdf';

const LibraryManagement = () => {
  const { user } = useAuth();
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1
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
    setBooks(listBooks());
    setIssues(listBookIssues());
  }, []);

  const handleSubmit = () => {
    const isAdmin = (user?.role || '').toLowerCase() === 'admin';
    if (!isAdmin) {
      alert('Only admin can manage library.');
      return;
    }
    if (editingId) {
      updateBookById(editingId, { ...form });
    } else {
      addBook({ ...form, addedBy: user.name, totalCopies: Number(form.totalCopies || 1), availableCopies: Number(form.totalCopies || 1) });
      try {
        const logs = getData(DB_KEYS.ACTIVITY_LOGS) || [];
        logs.push({ id: Date.now().toString(), action: 'add_book', details: { title: form.title }, createdAt: new Date().toISOString(), actor: user?.email });
        saveData(DB_KEYS.ACTIVITY_LOGS, logs);
      } catch {}
    }
    setForm({ title: '', author: '', isbn: '', category: '', shelf: '', fileUrl: '', coverImage: '', totalCopies: 1 });
    setShowForm(false);
    setEditingId(null);
    setBooks(listBooks());
  };

  const deleteBook = (id) => {
    const isAdmin = (user?.role || '').toLowerCase() === 'admin';
    if (!isAdmin) {
      alert('Only admin can manage library.');
      return;
    }
    if (!confirm('Delete this book?')) return;
    deleteBookById(id);
    setBooks(listBooks());
  };

  const startEdit = (book) => {
    const isAdmin = (user?.role || '').toLowerCase() === 'admin';
    if (!isAdmin) {
      alert('Only admin can manage library.');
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
      coverImage: book.coverImage || ''
    });
    setShowForm(true);
  };

  const filtered = books.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase()) ||
    b.author.toLowerCase().includes(search.toLowerCase())
  );

  const [categoryFilter, setCategoryFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');
  const [sortBy, setSortBy] = useState('');
  const categories = Array.from(new Set(books.map(b => b.category || '').filter(Boolean)));
  let visible = filtered
    .filter(b => !categoryFilter || (b.category || '') === categoryFilter)
    .filter(b => !availabilityFilter || (availabilityFilter === 'available' ? (Number(b.availableCopies || 0) > 0) : (Number(b.availableCopies || 0) === 0)));
  if (sortBy === 'date') {
    visible = visible.slice().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } else if (sortBy === 'availability') {
    visible = visible.slice().sort((a, b) => Number(b.availableCopies || 0) - Number(a.availableCopies || 0));
  } else if (sortBy === 'popularity') {
    const issuesAll = listBookIssues();
    const countMap = new Map();
    issuesAll.forEach(i => countMap.set(i.bookId, (countMap.get(i.bookId) || 0) + 1));
    visible = visible.slice().sort((a, b) => (countMap.get(b.id) || 0) - (countMap.get(a.id) || 0));
  }

  const byShelf = visible.reduce((acc, b) => {
    const shelf = b.shelf || 'Uncategorized';
    if (!acc[shelf]) acc[shelf] = [];
    acc[shelf].push(b);
    return acc;
  }, {});

  const canManage = (user?.role || '').toLowerCase() === 'admin';

  const searchGoogleBooks = async () => {
    const q = googleBooksQuery.trim();
    if (!q) return;
    try {
      const key = import.meta.env.VITE_GOOGLE_API_KEY;
      const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12${key ? `&key=${key}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      setGoogleBooksResults(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      console.error('Google Books search error:', err);
      alert('Failed to search Google Books.');
    }
  };

  const addFromGoogleBook = (item) => {
    if (!canManage) return;
    const info = item.volumeInfo || {};
    const title = info.title || '';
    const author = Array.isArray(info.authors) ? info.authors[0] : '';
    const isbn =
      (info.industryIdentifiers || []).find(x => (x.type || '').includes('ISBN'))?.identifier || '';
    const cover =
      info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
    addBook({
      title,
      author,
      isbn,
      category: info.categories?.[0] || '',
      shelf: 'Google Books',
      fileUrl: '',
      coverImage: cover,
      source: 'google_books',
      addedBy: user.name
    });
    setBooks(listBooks());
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
    } catch {}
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
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Library ({books.length} books)</h2>
        {canManage && (
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">
            <Plus size={20} /><span>Add Book</span>
          </button>
        )}
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 text-gray-400" size={20} />
          <input
            placeholder="Search books..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-input pl-10"
          />
        </div>
        <div className="flex gap-3 mt-3">
          <div className="flex items-center gap-2">
            <Filter size={16} />
            <select className="form-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map(c => (<option key={c} value={c}>{c}</option>))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <SortAsc size={16} />
            <select className="form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="">Sort</option>
              <option value="availability">Availability</option>
              <option value="date">Date Added</option>
              <option value="popularity">Popularity</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Bell size={16} />
            <select className="form-select" value={availabilityFilter} onChange={(e) => setAvailabilityFilter(e.target.value)}>
              <option value="">All</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div className="card">
            <div className="card-header">
              <h3 className="text-xl font-semibold text-white">Search Google Books</h3>
            </div>
            <div className="card-body">
              <div className="flex gap-2">
                <input
                  placeholder="Title, author, or keywords"
                  value={googleBooksQuery}
                  onChange={(e) => setGoogleBooksQuery(e.target.value)}
                  className="form-input flex-1"
                />
                <button onClick={searchGoogleBooks} className="btn btn-primary">Search</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                {googleBooksResults.map(item => {
                  const info = item.volumeInfo || {};
                  return (
                    <div key={item.id} className="card">
                      {info.imageLinks?.thumbnail ? (
                        <img src={info.imageLinks.thumbnail} alt={info.title} className="w-full h-40 object-cover rounded-lg mb-2" />
                      ) : (
                        <div className="w-full h-40 rounded-lg mb-2 bg-gradient-to-br from-blue-700 to-indigo-700 flex items-center justify-center">
                          <span className="text-white text-3xl font-bold">{(info.title || 'B').charAt(0).toUpperCase()}</span>
                        </div>
                      )}
                      <h4 className="font-bold text-white text-sm line-clamp-2">{info.title}</h4>
                      <p className="text-xs text-gray-400">by {(info.authors || [])[0] || 'Unknown'}</p>
                      <button onClick={() => addFromGoogleBook(item)} className="btn btn-primary btn-sm mt-2">Add</button>
                    </div>
                  );
                })}
                {googleBooksResults.length === 0 && (
                  <p className="text-gray-400">Search to see Google Books results.</p>
                )}
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h3 className="text-xl font-semibold text-white">Import from Google Drive (PDF)</h3>
              {!driveAuthorized && (
                <button onClick={authorizeDrive} className="btn btn-secondary">
                  <LogIn size={16} /><span>Authorize</span>
                </button>
              )}
            </div>
            <div className="card-body">
              {driveAuthorized ? (
                <>
                  <button onClick={() => listDriveFiles()} className="btn btn-primary mb-3">Refresh List</button>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {driveFiles.map(f => (
                      <div key={f.id} className="card">
                        <div className="w-full h-32 rounded-lg mb-2 bg-gradient-to-br from-blue-700 to-indigo-700 flex items-center justify-center">
                          <span className="text-white text-sm font-semibold">{f.name}</span>
                        </div>
                        <button onClick={() => importDriveFile(f)} className="btn btn-primary btn-sm">Add to Library</button>
                      </div>
                    ))}
                    {driveFiles.length === 0 && <p className="text-gray-400">No files found. Ensure PDF files exist in your Drive.</p>}
                  </div>
                </>
              ) : (
                <p className="text-gray-400">Authorize with Google to list PDF files from your Drive.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {canManage && showIssueForm && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">Issue Book</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Student Email" value={issueForm.studentEmail} onChange={(e) => setIssueForm({ ...issueForm, studentEmail: e.target.value })} className="form-input" />
              <input type="date" placeholder="Issue Date" value={issueForm.issueDate} onChange={(e) => setIssueForm({ ...issueForm, issueDate: e.target.value })} className="form-input" />
              <input type="date" placeholder="Due Date" value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} className="form-input" />
            </div>
            <div className="modal-footer px-0">
              <button onClick={submitIssue} className="btn btn-primary">Confirm Issue</button>
              <button onClick={() => setShowIssueForm(false)} className="btn btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showForm && canManage && (
        <div className="card mb-6">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">{editingId ? 'Edit Book' : 'Add New Book'}</h3>
          </div>
          <div className="card-body">
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="form-input" />
              <input placeholder="Author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="form-input" />
              <input placeholder="ISBN" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} className="form-input" />
              <input placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="form-input" />
              <input placeholder="Shelf (e.g., A1)" value={form.shelf} onChange={(e) => setForm({ ...form, shelf: e.target.value })} className="form-input" />
              <input type="number" min="1" placeholder="Total Copies" value={form.totalCopies} onChange={(e) => setForm({ ...form, totalCopies: Number(e.target.value) })} className="form-input" />
              <input placeholder="File URL (PDF)" value={form.fileUrl} onChange={(e) => setForm({ ...form, fileUrl: e.target.value })} className="form-input" />
              <input placeholder="Cover Image URL" value={form.coverImage} onChange={(e) => setForm({ ...form, coverImage: e.target.value })} className="form-input col-span-2" />
            </div>
            {form.coverImage || form.title ? (
              <div className="mt-4">
                {form.coverImage ? (
                  <img src={form.coverImage} alt={form.title || 'Cover'} className="w-full h-48 object-cover rounded-lg" />
                ) : (
                  <div className="w-full h-48 rounded-lg bg-gradient-to-br from-cyan-600 to-blue-700 flex items-center justify-center">
                    <span className="text-white text-5xl font-bold">{(form.title || 'B').charAt(0).toUpperCase()}</span>
                  </div>
                )}
              </div>
            ) : null}
            <div className="modal-footer px-0">
              <button onClick={handleSubmit} className="btn btn-primary">{editingId ? 'Update Book' : 'Add Book'}</button>
              <button onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {Object.keys(byShelf).map(shelf => (
        <div key={shelf} className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="text-cyan-400" size={24} />
            <h3 className="text-xl font-bold text-white">Shelf: {shelf}</h3>
            <span className="badge badge-primary">{byShelf[shelf].length} books</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {byShelf[shelf].map(b => (
              <div key={b.id} className="card hover:shadow-xl transition">
                {b.coverImage ? (
                  <img src={b.coverImage} alt={b.title} className="w-full h-48 object-cover rounded-lg mb-3" />
                ) : (
                  <div className="w-full h-48 rounded-lg mb-3 bg-gradient-to-br from-blue-700 to-indigo-700 flex items-center justify-center relative">
                    <div className="absolute top-2 left-2 px-2 py-1 rounded bg-white/10 text-white text-xs backdrop-blur-sm">
                      {String(b.fileUrl || '').toLowerCase().includes('.pdf') ? 'PDF' : 'Book'}
                    </div>
                    <div className="flex flex-col items-center justify-center">
                      <BookOpen className="w-10 h-10 text-white/90" />
                      <span className="text-white text-4xl font-extrabold mt-1">{(b.title || 'B').charAt(0).toUpperCase()}</span>
                    </div>
                  </div>
                )}
                <h4 className="font-bold mb-1 line-clamp-2 text-white">{b.title}</h4>
                <p className="text-sm text-gray-400 mb-1">by {b.author}</p>
                <p className="text-xs text-gray-500 mb-2">ISBN: {b.isbn}</p>
                <span className="badge badge-info text-xs mb-3 bg-blue-900/30 text-blue-400">{b.category}</span>
                <div className="flex items-center justify-between mb-3">
                  <span className="badge">{Number(b.availableCopies || 0)} / {Number(b.totalCopies || 1)} available</span>
                  <button className="btn btn-secondary btn-sm" onClick={() => alert(`QR: BOOK-${b.id}`)}><QrCode size={14} />QR</button>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => window.open(b.fileUrl, '_blank')} className="flex-1 btn btn-primary btn-sm justify-center">
                    <Download size={16} /><span>Download</span>
                  </button>
                  {canManage && (
                    <>
                      <button onClick={() => startEdit(b)} className="btn btn-secondary btn-sm">
                        Edit
                      </button>
                      <button onClick={() => startIssue(b.id)} className="btn btn-secondary btn-sm">
                        Issue
                      </button>
                      <button onClick={() => deleteBook(b.id)} className="btn btn-danger btn-sm">
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {filtered.length === 0 && <div className="no-data">No books found</div>}

      {canManage && (
        <div className="card mt-8">
          <div className="card-header">
            <h3 className="text-xl font-semibold text-white">Book Issues</h3>
          </div>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th className="text-gray-300">Book</th>
                  <th className="text-gray-300">Student Email</th>
                  <th className="text-gray-300">Issue Date</th>
                  <th className="text-gray-300">Due Date</th>
                  <th className="text-gray-300">Status</th>
                  <th className="text-gray-300">Fine</th>
                  <th className="text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody>
                {issues.map(i => {
                  const book = books.find(b => b.id === i.bookId);
                  const due = new Date(i.dueDate);
                  const today = new Date();
                  const fine = today > due ? Math.ceil((today - due) / (1000 * 60 * 60 * 24)) : 0;
                  return (
                    <tr key={i.id}>
                      <td className="text-white">{book?.title || 'Unknown'}</td>
                      <td className="text-gray-400">{i.studentEmail}</td>
                      <td className="text-gray-400">{i.issueDate}</td>
                      <td className="text-gray-400">{i.dueDate}</td>
                      <td className="text-gray-400">{i.status}</td>
                      <td className="text-gray-400">${fine}</td>
                      <td>
                        {i.status === 'issued' ? (
                          <button onClick={() => returnIssue(i.id)} className="btn btn-primary btn-sm">Return</button>
                        ) : (
                          <span className="text-green-400 text-sm">Returned</span>
                        )}
                        <button onClick={() => deleteIssue(i.id)} className="btn btn-danger btn-sm ml-2">Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {issues.length === 0 && <div className="no-data">No issue records</div>}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-8">
        <div className="card">
          <p className="text-sm text-gray-500">Total Books</p>
          <p className="text-3xl font-bold">{books.length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Issued</p>
          <p className="text-3xl font-bold">{issues.filter(i => i.status === 'issued').length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Overdue</p>
          <p className="text-3xl font-bold">{issues.filter(i => i.status === 'issued' && new Date(i.dueDate) < new Date()).length}</p>
        </div>
        <div className="card">
          <p className="text-sm text-gray-500">Active Members</p>
          <p className="text-3xl font-bold">{Array.from(new Set(issues.map(i => i.studentEmail))).length}</p>
        </div>
      </div>

      {canManage && (
        <div className="card mt-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={20} />
            <h3 className="text-lg font-semibold">Reports & Analytics</h3>
          </div>
          <div className="flex gap-3">
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const byCount = new Map();
                issues.forEach(i => byCount.set(i.bookId, (byCount.get(i.bookId) || 0) + 1));
                const top = Array.from(byCount.entries()).sort((a, b) => b[1] - a[1]).slice(0, 10);
                const doc = new jsPDF();
                doc.setFontSize(16);
                doc.text('Most Borrowed Books', 20, 20);
                let y = 30;
                top.forEach(([bookId, count], idx) => {
                  const title = books.find(b => b.id === bookId)?.title || 'Unknown';
                  doc.text(`${idx + 1}. ${title} — ${count} times`, 20, y);
                  y += 8;
                });
                doc.save('most_borrowed.pdf');
              }}
            >
              Export Most Borrowed (PDF)
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const doc = new jsPDF();
                doc.setFontSize(16);
                doc.text('Overdue Books Report', 20, 20);
                let y = 30;
                issues.filter(i => i.status === 'issued' && new Date(i.dueDate) < new Date()).forEach(i => {
                  const title = books.find(b => b.id === i.bookId)?.title || 'Unknown';
                  doc.text(`${title} • ${i.studentEmail} • Due ${i.dueDate}`, 20, y);
                  y += 8;
                });
                doc.save('overdue_books.pdf');
              }}
            >
              Export Overdue (PDF)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryManagement;
