import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  CircleX,
  Clock3,
  Download,
  Edit,
  FileText,
  Plus,
  Receipt,
  RefreshCw,
  Save,
  Search,
  Trash2,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCollection, getCollections, saveCollection, DB_KEYS } from '../utils/api';

const getLocalDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const createEmptyForm = () => ({
  studentId: '',
  amount: '',
  description: '',
  paymentDate: getLocalDate(),
  status: 'completed',
});

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return 'Date unavailable';
  const date = new Date(String(value).length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString();
};

const csvCell = (value) => {
  const text = String(value ?? '');
  const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

const FeesManagement = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState(createEmptyForm);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCollections([DB_KEYS.STUDENTS, DB_KEYS.FEES]);
      if (!Array.isArray(data[DB_KEYS.STUDENTS]) || !Array.isArray(data[DB_KEYS.FEES])) {
        throw new Error('Fee or student data is not a valid collection.');
      }
      setStudents(data[DB_KEYS.STUDENTS]);
      setPayments(data[DB_KEYS.FEES]);
    } catch (loadError) {
      console.error('Unable to load fee records:', loadError);
      setError('We could not load fee records. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetForm = () => {
    setForm(createEmptyForm());
    setFormError('');
    setEditingId(null);
  };

  const openNewPaymentForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const findStudent = (studentId) =>
    students.find((student) => String(student.id) === String(studentId));
  const studentName = (studentId) => {
    const student = findStudent(studentId);
    return student?.name || student?.fullName || 'Unknown student';
  };

  const handleSubmit = async () => {
    const description = form.description.trim();
    const amount = Number(form.amount);
    if (!form.studentId || !description || !form.paymentDate) {
      setFormError('Choose a student and enter a description, amount, and payment date.');
      return;
    }
    if (!findStudent(form.studentId)) {
      setFormError('The selected student is no longer available. Choose a student again.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    setError('');
    try {
      const allPayments = await getCollection(DB_KEYS.FEES);
      if (!Array.isArray(allPayments)) {
        throw new Error('Fee data is not a valid collection.');
      }
      const paymentDetails = {
        ...form,
        studentId: String(form.studentId),
        studentName: studentName(form.studentId),
        description,
        amount,
      };
      const updatedPayments = editingId !== null
        ? allPayments.map((payment) =>
          payment.id === editingId ? { ...payment, ...paymentDetails } : payment
        )
        : [
          ...allPayments,
          {
            id: Date.now().toString(),
            ...paymentDetails,
            recordedBy: user.id,
            recordedByName: user.name,
            createdAt: new Date().toISOString(),
          },
        ];

      await saveCollection(DB_KEYS.FEES, updatedPayments);
      setPayments(updatedPayments);
      setShowForm(false);
      resetForm();
    } catch (saveError) {
      console.error('Unable to save fee record:', saveError);
      setFormError('The payment could not be saved. Check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const editPayment = (payment) => {
    setForm({
      studentId: String(payment.studentId ?? ''),
      amount: String(payment.amount ?? ''),
      description: payment.description || '',
      paymentDate: payment.paymentDate || getLocalDate(),
      status: ['completed', 'pending', 'failed'].includes(payment.status) ? payment.status : 'completed',
    });
    setEditingId(payment.id);
    setFormError('');
    setShowForm(true);
  };

  const deletePayment = async (id) => {
    if (!confirm('Delete this payment record? This action cannot be undone.')) return;
    setDeletingId(id);
    setError('');
    try {
      const allPayments = await getCollection(DB_KEYS.FEES);
      if (!Array.isArray(allPayments)) {
        throw new Error('Fee data is not a valid collection.');
      }
      const updatedPayments = allPayments.filter((payment) => payment.id !== id);
      await saveCollection(DB_KEYS.FEES, updatedPayments);
      setPayments(updatedPayments);
    } catch (deleteError) {
      console.error('Unable to delete fee record:', deleteError);
      setError('The payment could not be deleted. Check your connection and try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const totals = payments.reduce((result, payment) => {
    const amount = Number(payment.amount) || 0;
    if (payment.status === 'completed') result.collected += amount;
    if (payment.status === 'pending') result.pending += amount;
    if (payment.status === 'failed') result.failed += amount;
    return result;
  }, { collected: 0, pending: 0, failed: 0 });

  const normalizedSearch = search.trim().toLowerCase();
  const filteredPayments = payments
    .filter((payment) => statusFilter === 'all' || payment.status === statusFilter)
    .filter((payment) =>
      [payment.studentName, studentName(payment.studentId), payment.description]
        .some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
    )
    .sort((a, b) =>
      new Date(b.paymentDate || b.createdAt || 0).getTime() - new Date(a.paymentDate || a.createdAt || 0).getTime()
    );

  const exportCsv = () => {
    if (!filteredPayments.length) return;
    const rows = [
      ['Payment date', 'Student', 'Description', 'Status', 'Amount', 'Recorded by'],
      ...filteredPayments.map((payment) => [
        payment.paymentDate || '',
        payment.studentName || studentName(payment.studentId),
        payment.description || '',
        payment.status || '',
        Number(payment.amount) || 0,
        payment.recordedByName || '',
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `fee-payments-${getLocalDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page fees-page animate-fade-in" aria-busy={isLoading}>
      <header className="page-header fees-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Fees management</h2>
          <p className="page-subtitle">Track student payments and collection status.</p>
        </div>
        <div className="fees-header-actions">
          <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!filteredPayments.length}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={showForm ? closeForm : openNewPaymentForm}>
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? 'Close form' : 'Record payment'}
          </button>
        </div>
      </header>

      {error && <div className="fees-error" role="alert">{error}<button type="button" onClick={loadData}>Retry</button></div>}

      <section className="fees-summary-grid" aria-label="Fee payment summary">
        <article className="card fees-summary-card tone-collected">
          <div className="fees-summary-icon"><CheckCircle2 size={19} /></div>
          <div><span>Collected</span><strong>{formatCurrency(totals.collected)}</strong><small>Completed payments</small></div>
        </article>
        <article className="card fees-summary-card tone-pending">
          <div className="fees-summary-icon"><Clock3 size={19} /></div>
          <div><span>Pending</span><strong>{formatCurrency(totals.pending)}</strong><small>Awaiting completion</small></div>
        </article>
        <article className="card fees-summary-card tone-failed">
          <div className="fees-summary-icon"><CircleX size={19} /></div>
          <div><span>Failed</span><strong>{formatCurrency(totals.failed)}</strong><small>Unsuccessful payments</small></div>
        </article>
        <article className="card fees-summary-card tone-records">
          <div className="fees-summary-icon"><Receipt size={19} /></div>
          <div><span>Payment records</span><strong>{payments.length.toLocaleString()}</strong><small>All statuses</small></div>
        </article>
      </section>

      <section className="card fees-collection-overview" aria-label="Payment status overview">
        <div className="fees-overview-heading">
          <div className="fees-overview-icon"><Wallet size={18} /></div>
          <div><h3>Collection overview</h3><p>Payment totals by status</p></div>
        </div>
        <div className="fees-overview-grid">
          <div className="fees-overview-item">
            <div className="fees-overview-label"><span>Completed</span><strong>{formatCurrency(totals.collected)}</strong></div>
            <div className="fees-overview-track"><span className="is-completed" style={{ width: `${(totals.collected / Math.max(totals.collected, totals.pending, totals.failed, 1)) * 100}%` }} /></div>
          </div>
          <div className="fees-overview-item">
            <div className="fees-overview-label"><span>Pending</span><strong>{formatCurrency(totals.pending)}</strong></div>
            <div className="fees-overview-track"><span className="is-pending" style={{ width: `${(totals.pending / Math.max(totals.collected, totals.pending, totals.failed, 1)) * 100}%` }} /></div>
          </div>
          <div className="fees-overview-item">
            <div className="fees-overview-label"><span>Failed</span><strong>{formatCurrency(totals.failed)}</strong></div>
            <div className="fees-overview-track"><span className="is-failed" style={{ width: `${(totals.failed / Math.max(totals.collected, totals.pending, totals.failed, 1)) * 100}%` }} /></div>
          </div>
        </div>
      </section>

      {showForm && (
        <section className="card fees-form-card" aria-labelledby="fees-form-title">
          <div className="fees-form-heading">
            <div className="fees-form-icon"><FileText size={19} /></div>
            <div>
              <h3 id="fees-form-title">{editingId !== null ? 'Edit payment' : 'Record a payment'}</h3>
              <p>Enter the student, amount, and payment details.</p>
            </div>
            <button type="button" onClick={closeForm} aria-label="Close payment form"><X size={18} /></button>
          </div>

          {formError && <p className="fees-form-error" role="alert">{formError}</p>}

          <div className="fees-form-grid">
            <div className="fees-form-field">
              <label htmlFor="fee-student">Student</label>
              <div className="fees-input-with-icon">
                <UserRound size={16} aria-hidden="true" />
                <select id="fee-student" value={form.studentId} onChange={(event) => setForm({ ...form, studentId: event.target.value })} disabled={editingId !== null}>
                  <option value="">{students.length ? 'Select a student' : 'No students available'}</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name || student.fullName || 'Unnamed student'} ({student.id})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="fees-form-field">
              <label htmlFor="fee-amount">Amount</label>
              <div className="fees-amount-input"><span>$</span><input id="fee-amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" /></div>
            </div>
            <div className="fees-form-field fees-form-field-wide">
              <label htmlFor="fee-description">Payment description</label>
              <input id="fee-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Term 1 tuition" maxLength={140} />
            </div>
            <div className="fees-form-field">
              <label htmlFor="fee-date">Payment date</label>
              <div className="fees-input-with-icon"><CalendarDays size={16} aria-hidden="true" /><input id="fee-date" type="date" value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })} /></div>
            </div>
            <div className="fees-form-field">
              <label htmlFor="fee-status">Payment status</label>
              <select id="fee-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="fees-form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={isSaving}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={isSaving || !students.length}>
              <Save size={16} />{isSaving ? 'Saving…' : editingId !== null ? 'Save changes' : 'Record payment'}
            </button>
          </div>
        </section>
      )}

      <section className="fees-ledger-section" aria-label="Fee payment records">
        <div className="fees-ledger-heading">
          <div><h3>Payment ledger</h3><p>Search and review individual student payments.</p></div>
          <span>{filteredPayments.length} {filteredPayments.length === 1 ? 'payment' : 'payments'}</span>
        </div>

        <div className="card fees-toolbar">
          <label className="fees-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search student or description" aria-label="Search payments" />
            {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <label className="fees-status-filter">
            <span>Status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by payment status">
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>

        {isLoading && !payments.length ? (
          <div className="card fees-empty-state"><span className="fees-loading-mark" /><p>Loading fee records…</p></div>
        ) : filteredPayments.length === 0 ? (
          <div className="card fees-empty-state">
            <div className="fees-empty-icon"><Receipt size={20} /></div>
            <h4>{error && !payments.length ? 'Payment records unavailable' : payments.length ? 'No matching payments' : 'No payments recorded yet'}</h4>
            <p>{error && !payments.length ? 'Retry loading the records before adding a payment.' : payments.length ? 'Try adjusting your search or status filter.' : 'Record your first student payment to begin the ledger.'}</p>
            {!error && !payments.length && <button type="button" onClick={openNewPaymentForm} className="btn btn-primary"><Plus size={15} /> Record first payment</button>}
          </div>
        ) : (
          <div className="card fees-ledger-card">
            <div className="fees-table-scroll">
              <table className="fees-table">
                <thead>
                  <tr><th>Date</th><th>Student</th><th>Description</th><th>Status</th><th className="is-numeric">Amount</th><th>Recorded by</th><th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td><span className="fees-date-cell">{formatDate(payment.paymentDate)}</span></td>
                      <td><strong className="fees-student-cell">{payment.studentName || studentName(payment.studentId)}</strong></td>
                      <td><span className="fees-description-cell">{payment.description || '—'}</span></td>
                      <td>
                        <span className={`fees-status-badge is-${payment.status || 'unknown'}`}>
                          {payment.status === 'completed' ? <CheckCircle2 size={13} /> : payment.status === 'pending' ? <Clock3 size={13} /> : <CircleX size={13} />}
                          {payment.status ? payment.status[0].toUpperCase() + payment.status.slice(1) : 'Unknown'}
                        </span>
                      </td>
                      <td className="fees-amount-cell">{formatCurrency(payment.amount)}</td>
                      <td className="fees-recorder-cell">{payment.recordedByName || '—'}</td>
                      <td>
                        <div className="fees-row-actions">
                          <button type="button" onClick={() => editPayment(payment)} aria-label={`Edit payment for ${payment.studentName || studentName(payment.studentId)}`} title="Edit payment"><Edit size={16} /></button>
                          <button type="button" onClick={() => deletePayment(payment.id)} aria-label={`Delete payment for ${payment.studentName || studentName(payment.studentId)}`} title="Delete payment" disabled={deletingId === payment.id}>
                            {deletingId === payment.id ? <span className="fees-loading-mark" /> : <Trash2 size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default FeesManagement;
