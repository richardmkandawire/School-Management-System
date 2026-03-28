import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Eye, X, Clock, Mail, Bell, Send } from 'lucide-react';
import emailjs from '@emailjs/browser';
import { useAuth } from '../context/AuthContext';
import { getData, saveData, DB_KEYS } from '../utils/database';

/* ================= EMAIL CONFIG ================= */
const EMAIL_SERVICE_ID = 'service_x8k2abc';
const EMAIL_TEMPLATE_ID = 'template_r92kd9a';
const EMAIL_PUBLIC_KEY = 'wX8sK9aPQM1abcD';

/* ================================================= */

const AnnouncementsManagement = () => {
  const { user } = useAuth();

  const [announcements, setAnnouncements] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState(null);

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
    loadAnnouncements();
    processScheduledAnnouncements();
  }, []);

  const loadAnnouncements = () => {
    setAnnouncements(getData(DB_KEYS.ANNOUNCEMENTS) || []);
  };

  /* ================= RECIPIENTS ================= */
  const getRecipientEmails = (sentTo) => {
    const users = getData(DB_KEYS.USERS) || [];
    return users
      .filter(u => sentTo.includes(u.role) || sentTo.includes('all'))
      .map(u => u.email)
      .filter(Boolean);
  };

  /* ================= EMAIL ================= */
  const sendEmail = async (announcement) => {
    try {
      const emails = getRecipientEmails(announcement.sentTo);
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

  /* ================= SMS (BACKEND HOOK) ================= */
  const sendSMS = async () => {
    // 🔴 Requires backend + Twilio
    return 'pending';
  };

  /* ================= NOTIFICATIONS ================= */
  const createNotifications = (announcement) => {
    const users = getData(DB_KEYS.USERS) || [];
    const notifications = getData(DB_KEYS.NOTIFICATIONS) || [];

    users.forEach(u => {
      if (announcement.sentTo.includes(u.role) || announcement.sentTo.includes('all')) {
        notifications.push({
          id: Date.now() + Math.random(),
          userId: u.id,
          message: `📢 ${announcement.title}`,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    });

    saveData(DB_KEYS.NOTIFICATIONS, notifications);
  };

  /* ================= SUBMIT ================= */
  const handleSubmit = async () => {
    if (!form.title || !form.content || !form.sentTo.length) {
      alert('Fill all fields');
      return;
    }

    const newAnnouncement = {
      id: Date.now().toString(),
      title: form.title,
      content: form.content,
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

    const all = getData(DB_KEYS.ANNOUNCEMENTS) || [];

    if (!form.scheduleAt) {
      if (form.sendEmail) {
        newAnnouncement.delivery.email = await sendEmail(newAnnouncement);
        newAnnouncement.emailHistory.push({
          date: new Date().toISOString(),
          status: newAnnouncement.delivery.email
        });
      }

      if (form.sendSMS) {
        newAnnouncement.delivery.sms = await sendSMS();
      }

      createNotifications(newAnnouncement);
    }

    all.push(newAnnouncement);
    saveData(DB_KEYS.ANNOUNCEMENTS, all);
    setShowForm(false);
    setForm({ title: '', content: '', sentTo: [], sendEmail: true, sendSMS: false, scheduleAt: '' });
    loadAnnouncements();
  };

  /* ================= SCHEDULER ================= */
  const processScheduledAnnouncements = async () => {
    const all = getData(DB_KEYS.ANNOUNCEMENTS) || [];
    let updated = false;

    for (let a of all) {
      if (a.status === 'scheduled' && new Date(a.scheduleAt) <= new Date()) {
        if (a.channels.email) {
          a.delivery.email = await sendEmail(a);
          a.emailHistory.push({ date: new Date().toISOString(), status: a.delivery.email });
        }
        createNotifications(a);
        a.status = 'sent';
        updated = true;
      }
    }

    if (updated) saveData(DB_KEYS.ANNOUNCEMENTS, all);
  };

  /* ================= DELETE ================= */
  const deleteAnnouncement = (id) => {
    if (!confirm('Delete announcement?')) return;
    saveData(DB_KEYS.ANNOUNCEMENTS, announcements.filter(a => a.id !== id));
    loadAnnouncements();
  };

  /* ================= UI ================= */
  return (
    <div className="page space-y-6">

      {/* Header */}
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">Announcements</h2>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-indigo-600 px-4 py-2 rounded-lg text-white"
        >
          <Plus size={18} /> New
        </button>
      </div>

      {/* Create */}
      {showForm && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
          <input
            className="w-full bg-black/30 border border-white/10 rounded p-2 text-white"
            placeholder="Title"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
          />

          <textarea
            className="w-full bg-black/30 border border-white/10 rounded p-2 text-white"
            rows="4"
            placeholder="Content"
            value={form.content}
            onChange={e => setForm({ ...form, content: e.target.value })}
          />

          <input
            type="datetime-local"
            className="bg-black/30 border border-white/10 rounded p-2 text-white"
            onChange={e => setForm({ ...form, scheduleAt: e.target.value })}
          />

          <div className="flex gap-4 text-sm text-gray-300">
            <label><input type="checkbox" checked={form.sendEmail} onChange={() => setForm({ ...form, sendEmail: !form.sendEmail })}/> Email</label>
            <label><input type="checkbox" checked={form.sendSMS} onChange={() => setForm({ ...form, sendSMS: !form.sendSMS })}/> SMS</label>
          </div>

          <button onClick={handleSubmit} className="bg-green-600 px-4 py-2 rounded text-white">
            <Send size={16} /> Publish
          </button>
        </div>
      )}

      {/* List */}
      {announcements.map(a => (
        <div key={a.id} className="bg-white/5 border border-white/10 rounded-xl p-4">
          <div className="flex justify-between">
            <div>
              <h3 className="font-semibold text-white">{a.title}</h3>
              <p className="text-xs text-gray-400">{a.status} • {new Date(a.createdAt).toLocaleString()}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setView(a)}><Eye size={16} /></button>
              <button onClick={() => deleteAnnouncement(a.id)}><Trash2 size={16} /></button>
            </div>
          </div>
        </div>
      ))}

      {/* View */}
      {view && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
          <div className="bg-slate-900 p-6 rounded-xl max-w-xl w-full">
            <button onClick={() => setView(null)} className="float-right"><X /></button>
            <h3 className="text-xl text-white">{view.title}</h3>
            <p className="text-gray-300 mt-2">{view.content}</p>

            <div className="mt-4 text-sm text-gray-400">
              <p>Email Status: {view.delivery.email}</p>
              <p>SMS Status: {view.delivery.sms}</p>
            </div>

            <div className="mt-4">
              <h4 className="font-semibold text-white">Email History</h4>
              {view.emailHistory.map((h, i) => (
                <p key={i} className="text-xs text-gray-400">
                  {new Date(h.date).toLocaleString()} — {h.status}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnouncementsManagement;
