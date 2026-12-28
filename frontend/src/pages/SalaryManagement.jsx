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
  Save,
  Search,
  Trash2,
  UserRound,
  Users,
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
  userId: '',
  amount: '',
  month: getLocalDate().slice(0, 7),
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

const formatMonth = (value) => {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return value || '—';
  const date = new Date(`${value}-01T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
};

const csvCell = (value) => {
  const text = String(value ?? '');
  const safeText = /^[\t\r ]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
};

const SalaryManagement = () => {
  const { user } = useAuth();
  const [staff, setStaff] = useState([]);
  const [salaries, setSalaries] = useState([]);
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

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCollections([DB_KEYS.USERS, DB_KEYS.SALARIES]);
      if (!Array.isArray(data[DB_KEYS.USERS]) || !Array.isArray(data[DB_KEYS.SALARIES])) {
        throw new Error('Staff or salary data is not a valid collection.');
      }
      setStaff(data[DB_KEYS.USERS].filter((person) => !['admin', 'student'].includes(person.role)));
      setSalaries(data[DB_KEYS.SALARIES]);
    } catch (loadError) {
      console.error('Unable to load salary data:', loadError);
      setError('We could not load salary records. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const resetForm = () => {
    setForm(createEmptyForm());
    setFormError('');
    setEditingId(null);
  };

  const openNewSalaryForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const findStaffMember = (userId) =>
    staff.find((person) => String(person.id) === String(userId));

  const handleSubmit = async () => {
    const amount = Number(form.amount);
    if (!form.userId || !form.month) {
      setFormError('Choose a staff member and payroll month.');
      return;
    }
    if (!findStaffMember(form.userId)) {
      setFormError('The selected staff member is no longer available. Choose a staff member again.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Enter an amount greater than zero.');
      return;
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(form.month)) {
      setFormError('Choose a valid payroll month.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    setError('');
    try {
      const allSalaries = await getCollection(DB_KEYS.SALARIES);
      if (!Array.isArray(allSalaries)) {
        throw new Error('Salary data is not a valid collection.');
      }
      const staffMember = findStaffMember(form.userId);
      const salaryDetails = {
        ...form,
        userId: String(form.userId),
        amount,
        userName: staffMember?.name || 'Unknown',
        userRole: staffMember?.role || 'Unknown',
      };
      const updatedSalaries = editingId !== null
        ? allSalaries.map((salary) =>
          salary.id === editingId ? { ...salary, ...salaryDetails } : salary
        )
        : [
          ...allSalaries,
          {
            id: Date.now().toString(),
            ...salaryDetails,
            recordedBy: user.id,
            recordedByName: user.name,
            createdAt: new Date().toISOString(),
          },
        ];

      await saveCollection(DB_KEYS.SALARIES, updatedSalaries);
      setSalaries(updatedSalaries);
      setShowForm(false);
      resetForm();
    } catch (saveError) {
      console.error('Unable to save salary record:', saveError);
      setFormError('The salary record could not be saved. Check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const editSalary = (salary) => {
    setForm({
      userId: String(salary.userId ?? ''),
      amount: String(salary.amount ?? ''),
      month: salary.month || getLocalDate().slice(0, 7),
      description: salary.description || '',
      paymentDate: salary.paymentDate || getLocalDate(),
      status: ['completed', 'pending', 'failed'].includes(salary.status) ? salary.status : 'completed',
    });
    setEditingId(salary.id);
    setFormError('');
    setShowForm(true);
  };

  const deleteSalary = async (id) => {
    if (!confirm('Delete this salary record? This action cannot be undone.')) return;
    setDeletingId(id);
    setError('');
    try {
      const allSalaries = await getCollection(DB_KEYS.SALARIES);
      if (!Array.isArray(allSalaries)) {
        throw new Error('Salary data is not a valid collection.');
      }
      const updatedSalaries = allSalaries.filter((salary) => salary.id !== id);
      await saveCollection(DB_KEYS.SALARIES, updatedSalaries);
      setSalaries(updatedSalaries);
    } catch (deleteError) {
      console.error('Unable to delete salary record:', deleteError);
      setError('The salary record could not be deleted. Check your connection and try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const currentMonth = getLocalDate().slice(0, 7);
  const totals = salaries.reduce((result, salary) => {
    const amount = Number(salary.amount) || 0;
    if (salary.status === 'completed') {
      result.paid += amount;
      if (salary.month === currentMonth) result.thisMonth += amount;
    }
    if (salary.status === 'pending') result.pending += amount;
    if (salary.status === 'failed') result.failed += amount;
    return result;
  }, { paid: 0, thisMonth: 0, pending: 0, failed: 0 });

  const normalizedSearch = search.trim().toLowerCase();
  const filteredSalaries = salaries
    .filter((salary) => statusFilter === 'all' || salary.status === statusFilter)
    .filter((salary) =>
      [salary.userName, salary.userRole, salary.description, formatMonth(salary.month)]
        .some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
    )
    .sort((a, b) =>
      new Date(b.paymentDate || b.createdAt || 0).getTime() - new Date(a.paymentDate || a.createdAt || 0).getTime()
    );

  const exportCsv = () => {
    if (!filteredSalaries.length) return;
    const rows = [
      ['Payment date', 'Staff member', 'Role', 'Payroll month', 'Description', 'Status', 'Amount', 'Recorded by'],
      ...filteredSalaries.map((salary) => [
        salary.paymentDate || '',
        salary.userName || 'Unknown',
        salary.userRole || '',
        salary.month || '',
        salary.description || '',
        salary.status || '',
        Number(salary.amount) || 0,
        salary.recordedByName || '',
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `salary-register-${getLocalDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page salary-page animate-fade-in" aria-busy={isLoading}>
      <header className="page-header salary-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Salary management</h2>
          <p className="page-subtitle">Track staff payroll, payment status, and monthly totals.</p>
        </div>
        <div className="salary-header-actions">
          <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!filteredSalaries.length}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={showForm ? closeForm : openNewSalaryForm}>
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? 'Close form' : 'Record salary'}
          </button>
        </div>
      </header>

      {error && <div className="salary-error" role="alert">{error}<button type="button" onClick={refreshData}>Retry</button></div>}

      <section className="salary-summary-grid" aria-label="Payroll summary">
        <article className="card salary-summary-card tone-paid">
          <div className="salary-summary-icon"><CheckCircle2 size={19} /></div>
          <div><span>Total paid</span><strong>{formatCurrency(totals.paid)}</strong><small>Completed payroll records</small></div>
        </article>
        <article className="card salary-summary-card tone-month">
          <div className="salary-summary-icon"><CalendarDays size={19} /></div>
          <div><span>This month</span><strong>{formatCurrency(totals.thisMonth)}</strong><small>{formatMonth(currentMonth)}</small></div>
        </article>
        <article className="card salary-summary-card tone-pending">
          <div className="salary-summary-icon"><Clock3 size={19} /></div>
          <div><span>Pending</span><strong>{formatCurrency(totals.pending)}</strong><small>Awaiting completion</small></div>
        </article>
        <article className="card salary-summary-card tone-failed">
          <div className="salary-summary-icon"><CircleX size={19} /></div>
          <div><span>Failed</span><strong>{formatCurrency(totals.failed)}</strong><small>Unsuccessful payroll records</small></div>
        </article>
      </section>

      <section className="card salary-payroll-overview" aria-label="Payroll status overview">
        <div className="salary-overview-heading">
          <div className="salary-overview-icon"><Wallet size={18} /></div>
          <div><h3>Payroll overview</h3><p>Salary totals grouped by payment status</p></div>
          <span className="salary-staff-count"><Users size={14} /> {staff.length} staff members</span>
        </div>
        <div className="salary-overview-grid">
          {[
            { key: 'paid', label: 'Completed', value: totals.paid, tone: 'is-paid' },
            { key: 'pending', label: 'Pending', value: totals.pending, tone: 'is-pending' },
            { key: 'failed', label: 'Failed', value: totals.failed, tone: 'is-failed' },
          ].map((item) => {
            const maxAmount = Math.max(totals.paid, totals.pending, totals.failed, 1);
            return (
              <div className="salary-overview-item" key={item.key}>
                <div className="salary-overview-label"><span>{item.label}</span><strong>{formatCurrency(item.value)}</strong></div>
                <div className="salary-overview-track"><span className={item.tone} style={{ width: `${(item.value / maxAmount) * 100}%` }} /></div>
              </div>
            );
          })}
        </div>
      </section>

      {showForm && (
        <section className="card salary-form-card" aria-labelledby="salary-form-title">
          <div className="salary-form-heading">
            <div className="salary-form-icon"><FileText size={19} /></div>
            <div>
              <h3 id="salary-form-title">{editingId !== null ? 'Edit salary record' : 'Record a salary payment'}</h3>
              <p>Assign a staff member, payroll period, and payment details.</p>
            </div>
            <button type="button" onClick={closeForm} aria-label="Close salary form"><X size={18} /></button>
          </div>

          {formError && <p className="salary-form-error" role="alert">{formError}</p>}

          <div className="salary-form-grid">
            <div className="salary-form-field">
              <label htmlFor="salary-staff">Staff member</label>
              <div className="salary-input-with-icon">
                <UserRound size={16} aria-hidden="true" />
                <select id="salary-staff" value={form.userId} onChange={(event) => setForm({ ...form, userId: event.target.value })} disabled={editingId !== null}>
                  <option value="">{staff.length ? 'Select staff member' : 'No eligible staff available'}</option>
                  {staff.map((person) => (
                    <option key={person.id} value={person.id}>{person.name || 'Unnamed staff member'} · {person.role}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="salary-form-field">
              <label htmlFor="salary-month">Payroll month</label>
              <div className="salary-input-with-icon"><CalendarDays size={16} aria-hidden="true" /><input id="salary-month" type="month" value={form.month} onChange={(event) => setForm({ ...form, month: event.target.value })} /></div>
            </div>
            <div className="salary-form-field">
              <label htmlFor="salary-amount">Amount</label>
              <div className="salary-amount-input"><span>$</span><input id="salary-amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" /></div>
            </div>
            <div className="salary-form-field">
              <label htmlFor="salary-payment-date">Payment date</label>
              <div className="salary-input-with-icon"><CalendarDays size={16} aria-hidden="true" /><input id="salary-payment-date" type="date" value={form.paymentDate} onChange={(event) => setForm({ ...form, paymentDate: event.target.value })} /></div>
            </div>
            <div className="salary-form-field salary-form-field-wide">
              <label htmlFor="salary-description">Description <span>Optional</span></label>
              <input id="salary-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Base salary, overtime, or allowance" maxLength={140} />
            </div>
            <div className="salary-form-field">
              <label htmlFor="salary-status">Payment status</label>
              <select id="salary-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="salary-form-actions">
            <button type="button" className="btn btn-secondary" onClick={closeForm} disabled={isSaving}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={handleSubmit} disabled={isSaving || !staff.length}>
              <Save size={16} />{isSaving ? 'Saving…' : editingId !== null ? 'Save changes' : 'Record salary'}
            </button>
          </div>
        </section>
      )}

      <section className="salary-ledger-section" aria-label="Salary records">
        <div className="salary-ledger-heading">
          <div><h3>Payroll register</h3><p>Search and manage staff salary records.</p></div>
          <span>{filteredSalaries.length} {filteredSalaries.length === 1 ? 'record' : 'records'}</span>
        </div>

        <div className="card salary-toolbar">
          <label className="salary-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search staff, role, or payroll month" aria-label="Search salary records" />
            {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <label className="salary-status-filter">
            <span>Status</span>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by salary status">
              <option value="all">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </label>
        </div>

        {isLoading && !salaries.length ? (
          <div className="card salary-empty-state"><span className="salary-loading-mark" /><p>Loading salary records…</p></div>
        ) : filteredSalaries.length === 0 ? (
          <div className="card salary-empty-state">
            <div className="salary-empty-icon"><Receipt size={20} /></div>
            <h4>{error && !salaries.length ? 'Salary records unavailable' : salaries.length ? 'No matching records' : 'No salary records yet'}</h4>
            <p>{error && !salaries.length ? 'Retry loading the payroll register before adding a record.' : salaries.length ? 'Try adjusting your search or status filter.' : 'Record your first staff salary payment to begin the payroll register.'}</p>
            {!error && !salaries.length && staff.length > 0 && <button type="button" onClick={openNewSalaryForm} className="btn btn-primary"><Plus size={15} /> Record first salary</button>}
          </div>
        ) : (
          <div className="card salary-ledger-card">
            <div className="salary-table-scroll">
              <table className="salary-table">
                <thead>
                  <tr><th>Payment date</th><th>Staff member</th><th>Role</th><th>Payroll month</th><th>Description</th><th>Status</th><th className="is-numeric">Amount</th><th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {filteredSalaries.map((salary) => (
                    <tr key={salary.id}>
                      <td><span className="salary-date-cell">{formatDate(salary.paymentDate)}</span></td>
                      <td><strong className="salary-staff-cell">{salary.userName || 'Unknown staff member'}</strong></td>
                      <td><span className="salary-role-chip">{salary.userRole || '—'}</span></td>
                      <td><span className="salary-month-cell">{formatMonth(salary.month)}</span></td>
                      <td><span className="salary-description-cell">{salary.description || '—'}</span></td>
                      <td>
                        <span className={`salary-status-badge is-${salary.status || 'unknown'}`}>
                          {salary.status === 'completed' ? <CheckCircle2 size={13} /> : salary.status === 'pending' ? <Clock3 size={13} /> : <CircleX size={13} />}
                          {salary.status ? salary.status[0].toUpperCase() + salary.status.slice(1) : 'Unknown'}
                        </span>
                      </td>
                      <td className="salary-amount-cell">{formatCurrency(salary.amount)}</td>
                      <td>
                        <div className="salary-row-actions">
                          <button type="button" onClick={() => editSalary(salary)} aria-label={`Edit salary for ${salary.userName || 'staff member'}`} title="Edit salary"><Edit size={16} /></button>
                          <button type="button" onClick={() => deleteSalary(salary.id)} aria-label={`Delete salary for ${salary.userName || 'staff member'}`} title="Delete salary" disabled={deletingId === salary.id}>
                            {deletingId === salary.id ? <span className="salary-loading-mark" /> : <Trash2 size={16} />}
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

export default SalaryManagement;
