import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mail,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import emailjs from '@emailjs/browser';
import { useAuth } from '../context/AuthContext';
import { getCollection, getCollections, saveCollection, DB_KEYS, USER_ROLES } from '../utils/api';

/* ================= EMAIL CONFIG ================= */
const EMAIL_SERVICE_ID = 'service_x8k2abc';
const EMAIL_TEMPLATE_ID = 'template_r92kd9a';
const EMAIL_PUBLIC_KEY = 'wX8sK9aPQM1abcD';

/* ================================================= */

const RECIPIENT_ROLES = [
  { value: 'all', label: 'Everyone' },
  { value: 'admin', label: 'Administrators' },
  ...USER_ROLES,
];

const formatDate = (value) => {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString();
};

const formatRole = (role) =>
  RECIPIENT_ROLES.find((option) => option.value === role)?.label || String(role || 'Unknown');

const getRecipientEmails = (users, sentTo = []) =>
  users
    .filter((recipient) => sentTo.includes(recipient.role) || sentTo.includes('all'))
    .map((recipient) => recipient.email)
    .filter(Boolean);

const sendAnnouncementEmail = async (announcement, users) => {
  try {
    const emails = getRecipientEmails(users, announcement.sentTo || []);
    if (!emails.length) return 'failed';

    await emailjs.send(
      EMAIL_SERVICE_ID,
      EMAIL_TEMPLATE_ID,
      {
        title: announcement.title,
        content: announcement.content,
        sender: announcement.createdByName,
        to_email: emails.join(',')
      },
      EMAIL_PUBLIC_KEY
    );

    return 'sent';
  } catch {
    return 'failed';
  }
};

const sendAnnouncementSMS = async () => 'pending';

const createAnnouncementNotifications = async (announcement) => {
  const [users, notifications] = await getCollections([DB_KEYS.USERS, DB_KEYS.NOTIFICATIONS]);

  users.forEach((recipient) => {
    if (announcement.sentTo?.includes(recipient.role) || announcement.sentTo?.includes('all')) {
      notifications.push({
        id: Date.now() + Math.random(),
        userId: recipient.id,
        message: `📢 ${announcement.title}`,
        read: false,
        createdAt: new Date().toISOString()
      });
    }
  });

  await saveCollection(DB_KEYS.NOTIFICATIONS, notifications);
};

const processScheduledAnnouncements = async (announcements, users) => {
  let updated = false;

  for (const announcement of announcements) {
    if (announcement.status === 'scheduled' && new Date(announcement.scheduleAt) <= new Date()) {
      announcement.delivery = announcement.delivery || { email: 'pending', sms: 'pending' };
      announcement.emailHistory = Array.isArray(announcement.emailHistory) ? announcement.emailHistory : [];
      if (announcement.channels?.email) {
        announcement.delivery.email = await sendAnnouncementEmail(announcement, users);
        announcement.emailHistory.push({ date: new Date().toISOString(), status: announcement.delivery.email });
      }
      if (announcement.channels?.sms) {
        announcement.delivery.sms = await sendAnnouncementSMS();
      }
      await createAnnouncementNotifications(announcement);
      announcement.status = 'sent';
      updated = true;
    }
  }

  if (updated) await saveCollection(DB_KEYS.ANNOUNCEMENTS, announcements);
  return announcements;
};

const AnnouncementsManagement = () => {
  const { user } = useAuth();

  const [announcements, setAnnouncements] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    title: '',
    content: '',
    sentTo: [],
    sendEmail: true,
    sendSMS: false,
    scheduleAt: ''
  });

  /* ================= LOAD ================= */
  useEffect(() => {
    const loadAnnouncements = async () => {
      const data = await getCollections([DB_KEYS.ANNOUNCEMENTS, DB_KEYS.USERS]);
      setUsers(data[DB_KEYS.USERS]);
      setAnnouncements(data[DB_KEYS.ANNOUNCEMENTS]);
      const processed = await processScheduledAnnouncements(data[DB_KEYS.ANNOUNCEMENTS], data[DB_KEYS.USERS]);
      setAnnouncements(processed);
    };

    loadAnnouncements().catch((error) => console.error('Unable to load announcements:', error));
  }, []);

  const toggleRecipient = (role) => {
    setForm((current) => {
      if (role === 'all') {
        return { ...current, sentTo: current.sentTo.includes('all') ? [] : ['all'] };
      }
      if (current.sentTo.includes('all')) {
        return {
          ...current,
          sentTo: RECIPIENT_ROLES
            .filter((option) => option.value !== 'all' && option.value !== role)
            .map((option) => option.value),
        };
      }
      const selected = current.sentTo.filter((item) => item !== 'all');
      return {
        ...current,
        sentTo: selected.includes(role)
          ? selected.filter((item) => item !== role)
          : [...selected, role],
      };
    });
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async () => {
    const title = form.title.trim();
    const content = form.content.trim();
    if (!title || !content || !form.sentTo.length) {
      alert('Enter a title and message, then choose at least one audience.');
      return;
    }

    if (form.scheduleAt && (!Number.isFinite(new Date(form.scheduleAt).getTime()) || new Date(form.scheduleAt) <= new Date())) {
      alert('Choose a valid date and time in the future.');
      return;
    }

    const newAnnouncement = {
      id: Date.now().toString(),
      title,
      content,
      sentTo: form.sentTo,
      channels: {
        email: form.sendEmail,
        sms: form.sendSMS,
        inApp: true
      },
      scheduleAt: form.scheduleAt || null,
      status: form.scheduleAt ? 'scheduled' : 'sent',
      delivery: {
        email: 'pending',
        sms: 'pending'
      },
      emailHistory: [],
      createdBy: user.id,
      createdByName: user.name,
      createdAt: new Date().toISOString()
    };

    const all = await getCollection(DB_KEYS.ANNOUNCEMENTS);

    if (!form.scheduleAt) {
      if (form.sendEmail) {
        newAnnouncement.delivery.email = await sendAnnouncementEmail(newAnnouncement, users);
        newAnnouncement.emailHistory.push({
          date: new Date().toISOString(),
          status: newAnnouncement.delivery.email
        });
      }

      if (form.sendSMS) {
        newAnnouncement.delivery.sms = await sendAnnouncementSMS();
      }

      await createAnnouncementNotifications(newAnnouncement);
    }

    all.push(newAnnouncement);
    await saveCollection(DB_KEYS.ANNOUNCEMENTS, all);
    setAnnouncements(all);
    setShowForm(false);
    setForm({ title: '', content: '', sentTo: [], sendEmail: true, sendSMS: false, scheduleAt: '' });
  };

  /* ================= DELETE ================= */
  const deleteAnnouncement = async (id) => {
    if (!confirm('Delete this announcement? This action cannot be undone.')) return;
    const updated = announcements.filter(a => a.id !== id);
    await saveCollection(DB_KEYS.ANNOUNCEMENTS, updated);
    setAnnouncements(updated);
    if (view?.id === id) setView(null);
  };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredAnnouncements = announcements
    .filter((announcement) => statusFilter === 'all' || announcement.status === statusFilter)
    .filter((announcement) =>
      [announcement.title, announcement.content, ...(announcement.sentTo || []).map(formatRole)]
        .some((value) => String(value || '').toLowerCase().includes(normalizedSearch))
    )
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  const scheduledCount = announcements.filter((announcement) => announcement.status === 'scheduled').length;
  const sentCount = announcements.filter((announcement) => announcement.status === 'sent').length;

  return (
    <div className="page announcements-page animate-fade-in">
      <header className="page-header announcements-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Announcements</h2>
          <p className="page-subtitle">Share timely updates with your school community.</p>
        </div>
        <button type="button" onClick={() => setShowForm((open) => !open)} className="btn btn-primary announcement-create-button">
          {showForm ? <X size={17} /> : <Plus size={17} />}
          {showForm ? 'Close form' : 'New announcement'}
        </button>
      </header>

      <section className="announcement-summary-grid" aria-label="Announcement summary">
        <article className="card announcement-summary-card">
          <div className="announcement-summary-icon is-blue"><Megaphone size={19} /></div>
          <div><span>Total announcements</span><strong>{announcements.length}</strong></div>
        </article>
        <article className="card announcement-summary-card">
          <div className="announcement-summary-icon is-green"><CheckCircle2 size={19} /></div>
          <div><span>Published</span><strong>{sentCount}</strong></div>
        </article>
        <article className="card announcement-summary-card">
          <div className="announcement-summary-icon is-amber"><Clock size={19} /></div>
          <div><span>Scheduled</span><strong>{scheduledCount}</strong></div>
        </article>
      </section>

      {showForm && (
        <section className="card announcement-form-card" aria-labelledby="announcement-form-title">
          <div className="announcement-form-heading">
            <div className="announcement-form-icon"><FileText size={19} /></div>
            <div>
              <h3 id="announcement-form-title">Compose announcement</h3>
              <p>Write your update, choose who should receive it, and select delivery options.</p>
            </div>
            <button type="button" onClick={() => setShowForm(false)} aria-label="Close announcement form"><X size={18} /></button>
          </div>

          <div className="announcement-fields">
            <div className="announcement-field announcement-field-full">
              <label htmlFor="announcement-title">Announcement title</label>
              <input
                id="announcement-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Campus will close early on Friday"
                maxLength={140}
                required
              />
            </div>
            <div className="announcement-field announcement-field-full">
              <label htmlFor="announcement-content">Message</label>
              <textarea
                id="announcement-content"
                value={form.content}
                onChange={(event) => setForm({ ...form, content: event.target.value })}
                placeholder="Share the details your audience needs to know…"
                rows={5}
                required
              />
            </div>
          </div>

          <fieldset className="announcement-audience">
            <legend>Audience <span>Choose at least one group</span></legend>
            <div className="announcement-role-grid">
              {RECIPIENT_ROLES.map((role) => {
                const checked = form.sentTo.includes(role.value)
                  || (role.value !== 'all' && form.sentTo.includes('all'));
                return (
                  <label key={role.value} className={`announcement-role-option ${checked ? 'is-selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRecipient(role.value)}
                      aria-label={role.label}
                    />
                    <span>{role.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="announcement-delivery-grid">
            <section className="announcement-delivery-panel">
              <h4>Delivery channels</h4>
              <p>In-app notifications are always included.</p>
              <div className="announcement-channel-options">
                <label className={`announcement-channel-option ${form.sendEmail ? 'is-selected' : ''}`}>
                  <input type="checkbox" checked={form.sendEmail} onChange={() => setForm({ ...form, sendEmail: !form.sendEmail })} />
                  <Mail size={17} />
                  <span>Email</span>
                </label>
                <label className={`announcement-channel-option ${form.sendSMS ? 'is-selected' : ''}`}>
                  <input type="checkbox" checked={form.sendSMS} onChange={() => setForm({ ...form, sendSMS: !form.sendSMS })} />
                  <MessageSquare size={17} />
                  <span>SMS</span>
                </label>
              </div>
              {form.sendSMS && <small className="announcement-delivery-note"><AlertCircle size={14} /> SMS delivery is pending backend integration.</small>}
            </section>

            <div className="announcement-field announcement-schedule-field">
              <label htmlFor="announcement-schedule">Schedule for later <span>Optional</span></label>
              <div className="announcement-date-control">
                <CalendarDays size={17} aria-hidden="true" />
                <input
                  id="announcement-schedule"
                  type="datetime-local"
                  value={form.scheduleAt}
                  onChange={(event) => setForm({ ...form, scheduleAt: event.target.value })}
                />
              </div>
              <small>Leave blank to send now.</small>
            </div>
          </div>

          <div className="announcement-form-actions">
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
            <button type="button" onClick={handleSubmit} className="btn btn-primary" disabled={!form.title.trim() || !form.content.trim() || !form.sentTo.length}>
              {form.scheduleAt ? <Clock size={16} /> : <Send size={16} />}
              {form.scheduleAt ? 'Schedule announcement' : 'Publish announcement'}
            </button>
          </div>
        </section>
      )}

      <section className="card announcement-toolbar" aria-label="Search and filter announcements">
        <label className="announcement-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search announcements"
            aria-label="Search announcements"
          />
          {search && <button type="button" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
        </label>
        <label className="announcement-status-filter">
          <span>Status</span>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="sent">Published</option>
            <option value="scheduled">Scheduled</option>
          </select>
        </label>
        <span className="announcement-result-count">{filteredAnnouncements.length} {filteredAnnouncements.length === 1 ? 'announcement' : 'announcements'}</span>
      </section>

      <section className="announcement-list" aria-label="Announcements">
        {filteredAnnouncements.map((announcement) => {
          const recipients = announcement.sentTo?.includes('all')
            ? 'Everyone'
            : (announcement.sentTo || []).map(formatRole).join(', ') || 'No audience selected';
          return (
            <article key={announcement.id} className="card announcement-card">
              <div className="announcement-card-main">
                <div className="announcement-card-icon"><Bell size={18} /></div>
                <div className="announcement-card-copy">
                  <div className="announcement-card-title-row">
                    <h3>{announcement.title || 'Untitled announcement'}</h3>
                    <span className={`announcement-status-badge ${announcement.status === 'scheduled' ? 'is-scheduled' : 'is-sent'}`}>
                      {announcement.status === 'scheduled' ? <Clock size={13} /> : <CheckCircle2 size={13} />}
                      {announcement.status === 'scheduled' ? 'Scheduled' : 'Published'}
                    </span>
                  </div>
                  <p>{announcement.content || 'No message content.'}</p>
                  <div className="announcement-card-meta">
                    <span><Users size={14} />{recipients}</span>
                    <span><CalendarDays size={14} />{announcement.status === 'scheduled' ? formatDate(announcement.scheduleAt) : formatDate(announcement.createdAt)}</span>
                    {announcement.channels?.email && <span><Mail size={14} />Email</span>}
                    {announcement.channels?.sms && <span><MessageSquare size={14} />SMS</span>}
                  </div>
                </div>
              </div>
              <div className="announcement-card-actions">
                <button type="button" onClick={() => setView(announcement)} aria-label={`View ${announcement.title || 'announcement'}`} title="View details"><Eye size={17} /></button>
                <button type="button" onClick={() => deleteAnnouncement(announcement.id)} aria-label={`Delete ${announcement.title || 'announcement'}`} title="Delete announcement"><Trash2 size={17} /></button>
              </div>
            </article>
          );
        })}
        {filteredAnnouncements.length === 0 && (
          <div className="announcement-empty-state">
            <div className="announcement-empty-icon"><Megaphone size={21} /></div>
            <h3>{announcements.length ? 'No matching announcements' : 'No announcements yet'}</h3>
            <p>{announcements.length ? 'Try adjusting your search or status filter.' : 'Create an announcement to share important updates with your school community.'}</p>
            {!announcements.length && (
              <button type="button" onClick={() => setShowForm(true)} className="btn btn-primary"><Plus size={16} /> Create announcement</button>
            )}
          </div>
        )}
      </section>

      {view && (
        <div className="announcement-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setView(null); }}>
          <section className="card announcement-detail-modal" role="dialog" aria-modal="true" aria-labelledby="announcement-detail-title">
            <div className="announcement-detail-heading">
              <div className="announcement-form-icon"><Megaphone size={19} /></div>
              <div>
                <span className={`announcement-status-badge ${view.status === 'scheduled' ? 'is-scheduled' : 'is-sent'}`}>
                  {view.status === 'scheduled' ? 'Scheduled' : 'Published'}
                </span>
                <h3 id="announcement-detail-title">{view.title || 'Untitled announcement'}</h3>
                <p>{formatDate(view.createdAt)} · By {view.createdByName || 'School administration'}</p>
              </div>
              <button type="button" onClick={() => setView(null)} aria-label="Close announcement details"><X size={19} /></button>
            </div>

            <div className="announcement-detail-content">{view.content || 'No message content.'}</div>

            <div className="announcement-detail-grid">
              <div><span>Audience</span><strong>{view.sentTo?.includes('all') ? 'Everyone' : (view.sentTo || []).map(formatRole).join(', ') || 'Not specified'}</strong></div>
              <div><span>Scheduled for</span><strong>{view.scheduleAt ? formatDate(view.scheduleAt) : 'Sent immediately'}</strong></div>
              <div><span>Email delivery</span><strong>{view.channels?.email ? (view.delivery?.email || 'Pending') : 'Not selected'}</strong></div>
              <div><span>SMS delivery</span><strong>{view.channels?.sms ? (view.delivery?.sms || 'Pending') : 'Not selected'}</strong></div>
            </div>

            <div className="announcement-history">
              <h4>Email history</h4>
              {Array.isArray(view.emailHistory) && view.emailHistory.length > 0
                ? view.emailHistory.map((entry, index) => (
                  <p key={`${entry.date}-${index}`}><span>{formatDate(entry.date)}</span><strong>{entry.status}</strong></p>
                ))
                : <p className="announcement-history-empty">No email delivery attempts recorded.</p>}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default AnnouncementsManagement;
