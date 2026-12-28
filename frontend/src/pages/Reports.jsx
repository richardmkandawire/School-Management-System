import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Building2,
  Download,
  GraduationCap,
  Home,
  Library,
  RefreshCw,
  Users,
} from 'lucide-react';
import { getCollections, DB_KEYS } from '../utils/api';

const Reports = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalBooks: 0,
    totalHostels: 0,
    totalDepartments: 0
  });

  const loadReportData = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getCollections([
        DB_KEYS.STUDENTS,
        DB_KEYS.TEACHERS,
        DB_KEYS.CLASSES,
        DB_KEYS.BOOKS,
        DB_KEYS.HOSTELS,
        DB_KEYS.DEPARTMENTS,
      ]);

      const count = (key) => {
        const collection = data[key];
        if (!Array.isArray(collection)) {
          throw new Error(`The ${key} report data is not a valid collection.`);
        }
        return collection.length;
      };

      setStats({
        totalStudents: count(DB_KEYS.STUDENTS),
        totalTeachers: count(DB_KEYS.TEACHERS),
        totalClasses: count(DB_KEYS.CLASSES),
        totalBooks: count(DB_KEYS.BOOKS),
        totalHostels: count(DB_KEYS.HOSTELS),
        totalDepartments: count(DB_KEYS.DEPARTMENTS),
      });
      setLastUpdated(new Date());
      setHasLoaded(true);
    } catch (loadError) {
      console.error('Unable to load report data:', loadError);
      setError('We could not load the latest report data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  const metrics = [
    { key: 'totalStudents', label: 'Students', description: 'Registered learners', icon: Users, tone: 'blue' },
    { key: 'totalTeachers', label: 'Teachers', description: 'Teaching staff', icon: GraduationCap, tone: 'violet' },
    { key: 'totalClasses', label: 'Classes', description: 'Academic groups', icon: Building2, tone: 'teal' },
    { key: 'totalBooks', label: 'Books', description: 'Library collection', icon: Library, tone: 'amber' },
    { key: 'totalHostels', label: 'Hostels', description: 'Residence facilities', icon: Home, tone: 'rose' },
    { key: 'totalDepartments', label: 'Departments', description: 'Academic departments', icon: BookOpen, tone: 'indigo' },
  ];
  const largestCount = Math.max(1, ...metrics.map((metric) => stats[metric.key]));
  const ratios = [
    {
      label: 'Students per teacher',
      value: stats.totalTeachers ? (stats.totalStudents / stats.totalTeachers).toFixed(1) : '—',
      description: 'Learners for each teaching staff member',
    },
    {
      label: 'Books per student',
      value: stats.totalStudents ? (stats.totalBooks / stats.totalStudents).toFixed(1) : '—',
      description: 'Library collection relative to enrollment',
    },
    {
      label: 'Classes per department',
      value: stats.totalDepartments ? (stats.totalClasses / stats.totalDepartments).toFixed(1) : '—',
      description: 'Academic groups across departments',
    },
  ];

  const exportReport = () => {
    if (!hasLoaded) return;
    const rows = [
      ['School management report', ''],
      ['Generated at', lastUpdated?.toLocaleString() || ''],
      [],
      ['Metric', 'Total'],
      ...metrics.map((metric) => [metric.label, stats[metric.key]]),
      ...ratios.map((ratio) => [ratio.label, ratio.value]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `school-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="page reports-page animate-fade-in" aria-busy={isLoading}>
      <header className="page-header reports-page-header">
        <div>
          <h2 className="page-title gradient-text-blue">Reports &amp; analytics</h2>
          <p className="page-subtitle">A clear snapshot of your school’s core operations.</p>
        </div>
        <div className="reports-header-actions">
          <button type="button" className="btn btn-secondary" onClick={loadReportData} disabled={isLoading}>
            <RefreshCw size={16} className={isLoading ? 'reports-spinning' : ''} />
            {isLoading ? 'Refreshing…' : 'Refresh'}
          </button>
          <button type="button" className="btn btn-primary" onClick={exportReport} disabled={!hasLoaded || isLoading}>
            <Download size={16} /> Export CSV
          </button>
        </div>
      </header>

      {error && (
        <div className="reports-error" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={loadReportData} disabled={isLoading}>Retry</button>
        </div>
      )}

      <section className="reports-stat-grid" aria-label="School totals">
        {metrics.map((metric) => (
          <article className={`card reports-stat-card tone-${metric.tone}`} key={metric.key}>
            <div className="reports-stat-top">
              <span className="reports-stat-icon">{React.createElement(metric.icon, { size: 19 })}</span>
              <span className="reports-stat-label">{metric.label}</span>
            </div>
            <strong className="reports-stat-value">{isLoading && !hasLoaded ? '—' : stats[metric.key].toLocaleString()}</strong>
            <span className="reports-stat-description">{metric.description}</span>
          </article>
        ))}
      </section>

      <div className="reports-overview-grid">
        <section className="card reports-chart-card">
          <div className="reports-section-heading">
            <div className="reports-section-icon"><BarChart3 size={18} /></div>
            <div>
              <h3>Records by area</h3>
              <p>Current totals across core school operations</p>
            </div>
          </div>
          <div className="reports-bars">
            {metrics.map(({ key, label, tone }) => {
              const value = stats[key];
              const width = value ? Math.max((value / largestCount) * 100, 2) : 0;
              return (
                <div className="reports-bar-row" key={key}>
                  <div className="reports-bar-label"><span>{label}</span><strong>{isLoading && !hasLoaded ? '—' : value.toLocaleString()}</strong></div>
                  <div className="reports-bar-track" role="img" aria-label={`${label}: ${value}`}>
                    <span className={`tone-${tone}`} style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card reports-ratios-card">
          <div className="reports-section-heading">
            <div className="reports-section-icon is-violet"><BookOpen size={18} /></div>
            <div>
              <h3>At a glance</h3>
              <p>Simple ratios from current totals</p>
            </div>
          </div>
          <div className="reports-ratio-list">
            {ratios.map((ratio) => (
              <div className="reports-ratio-row" key={ratio.label}>
                <div><strong>{ratio.label}</strong><span>{ratio.description}</span></div>
                <b>{isLoading && !hasLoaded ? '—' : ratio.value}</b>
              </div>
            ))}
          </div>
          <div className="reports-updated">
            <span className={`reports-live-dot ${isLoading ? 'is-loading' : ''}`} />
            {lastUpdated ? `Last refreshed ${lastUpdated.toLocaleTimeString()}` : 'Waiting for report data'}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Reports;
