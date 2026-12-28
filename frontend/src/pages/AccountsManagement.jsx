import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Download,
  Edit,
  FileText,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
  Save,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCollection, saveCollection, DB_KEYS } from '../utils/api';

const getLocalDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const createEmptyForm = () => ({
  description: '',
  amount: '',
  type: 'income',
  category: '',
  date: getLocalDate(),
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

const AccountsManagement = () => {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [form, setForm] = useState(createEmptyForm);

  const loadAccounts = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const allAccounts = await getCollection(DB_KEYS.ACCOUNTS);
      if (!Array.isArray(allAccounts)) {
        throw new Error('Account data is not a valid collection.');
      }
      setAccounts(allAccounts);
    } catch (loadError) {
      console.error('Unable to load account entries:', loadError);
      setError('We could not load account entries. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const resetForm = () => {
    setForm(createEmptyForm());
    setFormError('');
    setEditingId(null);
  };

  const openNewEntryForm = () => {
    resetForm();
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    resetForm();
  };

  const handleSubmit = async () => {
    const description = form.description.trim();
    const category = form.category.trim();
    const amount = Number(form.amount);
    if (!description || !category || !form.date) {
      setFormError('Add a description, category, amount, and date to continue.');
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
      const allAccounts = await getCollection(DB_KEYS.ACCOUNTS);
      if (!Array.isArray(allAccounts)) {
        throw new Error('Account data is not a valid collection.');
      }

      const entryDetails = { ...form, description, category, amount };
      const updatedAccounts = editingId !== null
        ? allAccounts.map((account) => account.id === editingId ? { ...account, ...entryDetails } : account)
        : [
          ...allAccounts,
          {
            id: Date.now().toString(),
            ...entryDetails,
            recordedBy: user.id,
            recordedByName: user.name,
            createdAt: new Date().toISOString(),
          },
        ];

      await saveCollection(DB_KEYS.ACCOUNTS, updatedAccounts);
      setAccounts(updatedAccounts);
      setShowForm(false);
      resetForm();
    } catch (saveError) {
      console.error('Unable to save account entry:', saveError);
      setFormError('The entry could not be saved. Check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const editAccount = (account) => {
    setForm({
      description: account.description || '',
      amount: String(account.amount ?? ''),
      type: account.type === 'expense' ? 'expense' : 'income',
      category: account.category || '',
      date: account.date || getLocalDate(),
    });
    setFormError('');
    setEditingId(account.id);
    setShowForm(true);
  };

  const deleteAccount = async (id) => {
    if (!confirm('Delete this account entry? This action cannot be undone.')) return;
    setDeletingId(id);
    setError('');
    try {
      const allAccounts = await getCollection(DB_KEYS.ACCOUNTS);
      if (!Array.isArray(allAccounts)) {
        throw new Error('Account data is not a valid collection.');
      }
      const updatedAccounts = allAccounts.filter((account) => account.id !== id);
      await saveCollection(DB_KEYS.ACCOUNTS, updatedAccounts);
      setAccounts(updatedAccounts);
    } catch (deleteError) {
      console.error('Unable to delete account entry:', deleteError);
      setError('The entry could not be deleted. Check your connection and try again.');
    } finally {
      setDeletingId(null);
    }
  };

  const totalIncome = accounts
    .filter((account) => account.type === 'income')
    .reduce((sum, account) => sum + (Number(account.amount) || 0), 0);
  const totalExpense = accounts
    .filter((account) => account.type === 'expense')
    .reduce((sum, account) => sum + (Number(account.amount) || 0), 0);
  const balance = totalIncome - totalExpense;
  const maxFlow = Math.max(totalIncome, totalExpense, 1);
  const normalizedSearch = search.trim().toLowerCase();
  const filteredAccounts = accounts
    .filter((account) => typeFilter === 'all' || account.type === typeFilter)
    .filter((account) =>
      [account.description, account.category, account.recordedByName]
        .some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
    )
    .sort((a, b) =>
      new Date(b.date || b.createdAt || 0).getTime() - new Date(a.date || a.createdAt || 0).getTime()
    );

  const exportCsv = () => {
    if (filteredAccounts.length === 0) return;
    const rows = [
      ['Date', 'Description', 'Category', 'Type', 'Amount', 'Recorded by'],
      ...filteredAccounts.map((account) => [
        account.date || '',
        account.description || '',
        account.category || '',
        account.type || '',
        Number(account.amount) || 0,
        account.recordedByName || '',
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `accounts-${getLocalDate()}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page accounts-page animate-fade-in" aria-busy={isLoading}>
      <header className="page-header accounts-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Accounts</h2>
          <p className="page-subtitle">Track income, expenses, and your school’s running balance.</p>
        </div>
        <div className="accounts-header-actions">
          <button type="button" className="btn btn-secondary" onClick={exportCsv} disabled={!filteredAccounts.length}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={showForm ? closeForm : openNewEntryForm}>
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? 'Close form' : 'Add entry'}
          </button>
        </div>
      </header>

      {error && <div className="accounts-error" role="alert">{error}<button type="button" onClick={loadAccounts}>Retry</button></div>}

      <section className="accounts-summary-grid" aria-label="Account summary">
        <article className="card accounts-summary-card tone-income">
          <div className="accounts-summary-icon"><TrendingUp size={19} /></div>
          <div><span>Total income</span><strong>{formatCurrency(totalIncome)}</strong></div>
          <ArrowDownLeft className="accounts-summary-mark" size={18} />
        </article>
        <article className="card accounts-summary-card tone-expense">
          <div className="accounts-summary-icon"><TrendingDown size={19} /></div>
          <div><span>Total expenses</span><strong>{formatCurrency(totalExpense)}</strong></div>
          <ArrowUpRight className="accounts-summary-mark" size={18} />
        </article>
        <article className={`card accounts-summary-card ${balance >= 0 ? 'tone-balance' : 'tone-negative'}`}>
          <div className="accounts-summary-icon"><Wallet size={19} /></div>
          <div><span>Net balance</span><strong>{formatCurrency(balance)}</strong></div>
          <span className="accounts-entry-count">{accounts.length} entries</span>
        </article>
      </section>

      <section className="card accounts-flow-card" aria-label="Income and expense comparison">
        <div className="accounts-flow-heading">
          <div className="accounts-flow-icon"><Wallet size={18} /></div>
          <div><h3>Cash flow overview</h3><p>Income compared with recorded expenses</p></div>
        </div>
        <div className="accounts-flow-rows">
          <div className="accounts-flow-row">
            <div className="accounts-flow-label"><span>Income</span><strong>{formatCurrency(totalIncome)}</strong></div>
            <div className="accounts-flow-track"><span className="is-income" style={{ width: `${(totalIncome / maxFlow) * 100}%` }} /></div>
          </div>
          <div className="accounts-flow-row">
            <div className="accounts-flow-label"><span>Expenses</span><strong>{formatCurrency(totalExpense)}</strong></div>
            <div className="accounts-flow-track"><span className="is-expense" style={{ width: `${(totalExpense / maxFlow) * 100}%` }} /></div>
          </div>
        </div>
      </section>

      {showForm && (
        <section className="card accounts-form-card" aria-labelledby="accounts-form-title">
          <div className="accounts-form-heading">
            <div className="accounts-form-icon"><FileText size={19} /></div>
            <div>
              <h3 id="accounts-form-title">{editingId !== null ? 'Edit account entry' : 'Add account entry'}</h3>
              <p>Record a clear description and categorize the transaction.</p>
            </div>
            <button type="button" onClick={closeForm} aria-label="Close account form"><X size={18} /></button>
          </div>

          {formError && <p className="accounts-form-error" role="alert">{formError}</p>}

          <div className="accounts-form-grid">
            <div className="accounts-form-field accounts-form-field-wide">
              <label htmlFor="account-description">Description</label>
              <input id="account-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="e.g. Term 2 tuition collection" maxLength={140} />
            </div>
            <div className="accounts-form-field">
              <label htmlFor="account-amount">Amount</label>
              <div className="accounts-amount-input"><span>$</span><input id="account-amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" /></div>
            </div>
            <div className="accounts-form-field">
              <label htmlFor="account-type">Transaction type</label>
              <select id="account-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div className="accounts-form-field">
              <label htmlFor="account-category">Category</label>
              <input id="account-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="e.g. Tuition, salaries, supplies" maxLength={80} />
            </div>
            <div className="accounts-form-field">
              <label htmlFor="account-date">Transaction date</label>
              <div className="accounts-date-input"><CalendarDays size={16} aria-hidden="true" /><input id="account-date" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></div>
            </div>
          </div>

          <div className="accounts-form-actions">
            <button type="button" onClick={closeForm} className="btn btn-secondary" disabled={isSaving}>Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary" disabled={isSaving}>
              <Save size={16} />{isSaving ? 'Saving…' : editingId !== null ? 'Save changes' : 'Create entry'}
            </button>
          </div>
        </section>
      )}

      <section className="accounts-ledger-section" aria-label="Account entries">
        <div className="accounts-ledger-heading">
          <div><h3>Transaction ledger</h3><p>Review and manage recorded transactions.</p></div>
          <span>{filteredAccounts.length} {filteredAccounts.length === 1 ? 'entry' : 'entries'}</span>
        </div>

        <div className="card accounts-toolbar">
          <label className="accounts-search">
            <Search size={17} aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search description, category, or recorder" aria-label="Search account entries" />
            {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <label className="accounts-type-filter">
            <span>Type</span>
            <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter by transaction type">
              <option value="all">All entries</option>
              <option value="income">Income</option>
              <option value="expense">Expenses</option>
            </select>
          </label>
        </div>

        <div className="card accounts-ledger-card">
          {isLoading && !accounts.length ? (
            <div className="accounts-empty-state"><span className="accounts-loading-mark" /><p>Loading account entries…</p></div>
          ) : filteredAccounts.length === 0 ? (
            <div className="accounts-empty-state">
              <div className="accounts-empty-icon"><FileText size={20} /></div>
              <h4>{error && !accounts.length ? 'Entries unavailable' : accounts.length ? 'No matching entries' : 'No account entries yet'}</h4>
              <p>{error && !accounts.length ? 'Retry loading the ledger before creating a new entry.' : accounts.length ? 'Try another search or transaction type.' : 'Add your first income or expense to start the ledger.'}</p>
              {!error && !accounts.length && <button type="button" onClick={openNewEntryForm} className="btn btn-primary"><Plus size={15} /> Add first entry</button>}
            </div>
          ) : (
            <div className="accounts-table-scroll">
              <table className="accounts-table">
                <thead>
                  <tr>
                    <th>Date</th><th>Description</th><th>Category</th><th>Type</th><th className="is-numeric">Amount</th><th>Recorded by</th><th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((account) => (
                    <tr key={account.id}>
                      <td><span className="accounts-date-cell">{formatDate(account.date)}</span></td>
                      <td><strong className="accounts-description-cell">{account.description || 'Untitled entry'}</strong></td>
                      <td><span className="accounts-category-chip">{account.category || 'Uncategorized'}</span></td>
                      <td>
                        <span className={`accounts-type-badge ${account.type === 'income' ? 'is-income' : 'is-expense'}`}>
                          {account.type === 'income' ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                          {account.type === 'income' ? 'Income' : 'Expense'}
                        </span>
                      </td>
                      <td className={`accounts-amount-cell ${account.type === 'income' ? 'is-income' : 'is-expense'}`}>
                        {account.type === 'income' ? '+' : '−'}{formatCurrency(account.amount)}
                      </td>
                      <td className="accounts-recorder-cell">{account.recordedByName || '—'}</td>
                      <td>
                        <div className="accounts-row-actions">
                          <button type="button" onClick={() => editAccount(account)} aria-label={`Edit ${account.description || 'entry'}`} title="Edit entry"><Edit size={16} /></button>
                          <button type="button" onClick={() => deleteAccount(account.id)} aria-label={`Delete ${account.description || 'entry'}`} title="Delete entry" disabled={deletingId === account.id}>
                            {deletingId === account.id ? <span className="accounts-loading-mark" /> : <Trash2 size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default AccountsManagement;
