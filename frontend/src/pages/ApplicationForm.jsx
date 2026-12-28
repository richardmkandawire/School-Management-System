import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FileText } from 'lucide-react';
import { getPublicCatalog, submitApplication } from '../utils/api';
import { jsPDF } from 'jspdf';

const SCHOOL_INFO = { schoolName: 'School Management System' };

const SUBJECTS = [
  'Agriculture',
  'Biology',
  'Physics',
  'Chemistry',
  'Chichewa',
  'English',
  'Mathematics',
  'Additional Mathematics',
  'Social & Life',
  'Geography',
  'History',
  'Computer Studies',
  'Home Economics',
  'French'
];
const SUBJECTS_SORTED = [...SUBJECTS].sort((a, b) => a.localeCompare(b));

// Utility to generate random application ID
const generateApplicationId = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(100000 + Math.random() * 900000); // 6 digits
  return `APP-${year}-${random}`;
};

// This component is STRICTLY for students/parents applying to ONE school
const ApplicationFormManagement = () => {
  // Fixed school reference (certain school)

  const [submitted, setSubmitted] = useState(false);

  // 1. FIX: Initialize state correctly. 
  // We need to generate the ID once and store it so it doesn't change on re-renders.
  const [applicationId] = useState(generateApplicationId());

  const [formData, setFormData] = useState({
    applicationId: applicationId,
    firstName: '',
    lastName: '',
    studentEmail: '',
    studentPhone: '',
    gender: '',
    dateOfBirth: '',
    courseId: '',
    courseName: '',
    parentName: '',
    parentPhone: '',
    guardianEmail: '',
    status: 'Pending',
    appliedAt: new Date().toISOString(),
    subjects: [],
    totalPoints: 0
  });

  // Courses come from the system (created elsewhere by admin)
  const [courses, setCourses] = useState([]);
  const [catalogError, setCatalogError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState({});
  const selectedCount = Object.keys(selectedSubjects).length;
  const totalPoints = Object.values(selectedSubjects).reduce((a, b) => a + (parseInt(b, 10) || 0), 0);
  const isEligible = selectedCount === 6 && totalPoints <= 36;

  useEffect(() => {
    getPublicCatalog()
      .then(({ courses: catalogCourses }) => setCourses(catalogCourses))
      .catch((error) => setCatalogError(error.message));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Special handling for course selection
    if (name === 'courseId') {
      const selectedCourse = courses.find(c => c.id === String(value)); // Ensure type safety
      setFormData({
        ...formData,
        courseId: value,
        courseName: selectedCourse ? selectedCourse.courseName : '',
      });
      return;
    }
    setFormData({ ...formData, [name]: value });
  };

  const toggleSubject = (name) => {
    const next = { ...selectedSubjects };
    if (next[name] !== undefined) {
      delete next[name];
    } else {
      if (Object.keys(next).length < 6) {
        next[name] = 1;
      }
    }
    setSelectedSubjects(next);
  };

  const setPoints = (name, value) => {
    const v = Math.max(1, Math.min(9, parseInt(value || '1', 10)));
    if (selectedSubjects[name] === undefined) return;
    setSelectedSubjects({ ...selectedSubjects, [name]: v });
  };

  const generatePDF = () => {
    const doc = new jsPDF();

    // Header
    doc.setFontSize(22);
    doc.setTextColor(0, 102, 204); // Blue
    doc.text(SCHOOL_INFO.schoolName, 105, 20, { align: 'center' });

    doc.setFontSize(16);
    doc.setTextColor(40, 40, 40);
    doc.text('Application for Admission', 105, 35, { align: 'center' });

    doc.setLineWidth(0.5);
    doc.line(20, 40, 190, 40);

    // Application Details
    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);

    let y = 60;
    const lineHeight = 12;

    doc.setFont(undefined, 'bold');
    doc.text(`Application ID: ${applicationId}`, 20, y);
    y += lineHeight * 1.5;

    doc.text('Applicant Details:', 20, y);
    y += lineHeight;

    doc.setFont(undefined, 'normal');
    doc.text(`Name: ${formData.firstName} ${formData.lastName}`, 30, y);
    y += lineHeight;
    doc.text(`Gender: ${formData.gender}`, 30, y);
    y += lineHeight;
    doc.text(`Date of Birth: ${formData.dateOfBirth}`, 30, y);
    y += lineHeight;
    doc.text(`Student Email: ${formData.studentEmail}`, 30, y);
    y += lineHeight;
    doc.text(`Student Phone: ${formData.studentPhone || '-'}`, 30, y);
    y += lineHeight;

    y += lineHeight; // spacer

    doc.setFont(undefined, 'bold');
    doc.text('Academic Interest:', 20, y);
    y += lineHeight;

    doc.setFont(undefined, 'normal');
    doc.text(`Course Applied: ${formData.courseName}`, 30, y);
    y += lineHeight;

    y += lineHeight; // spacer

    doc.setFont(undefined, 'bold');
    doc.text('Guardian Information:', 20, y);
    y += lineHeight;

    doc.setFont(undefined, 'normal');
    doc.text(`Parent/Guardian: ${formData.parentName}`, 30, y);
    y += lineHeight;
    doc.text(`Phone: ${formData.parentPhone}`, 30, y);
    y += lineHeight;
    doc.text(`Guardian Email: ${formData.guardianEmail || '-'}`, 30, y);
    y += lineHeight;
    // Removed guardian phone per requirement

    y += lineHeight;
    doc.setFont(undefined, 'bold');
    doc.text('Selected Subjects:', 20, y);
    y += lineHeight;
    doc.setFont(undefined, 'normal');
    Object.entries(selectedSubjects).sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, points]) => {
      doc.text(`${name}: ${points} points`, 30, y);
      y += lineHeight;
    });
    doc.text(`Total Points: ${totalPoints}`, 30, y);
    y += lineHeight;

    // Footer
    y += 40;
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('This document is computer generated and serves as a provisional application record.', 105, y, { align: 'center' });
    doc.text(`Date Generated: ${new Date().toLocaleDateString()}`, 105, y + 6, { align: 'center' });

    doc.save(`Application_${applicationId}.pdf`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    // Ensure the timestamp is set at the moment of submission, not initialization
    const finalData = {
      ...formData,
      appliedAt: new Date().toISOString(),
      subjects: Object.entries(selectedSubjects).map(([name, points]) => ({ name, points })),
      totalPoints
    };

    if (!isEligible) {
      alert('Select exactly 6 subjects and ensure total points are 36 or less.');
      return;
    }
    try {
      await submitApplication(finalData);
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error.message || 'Application submission failed.');
    }
  };

  // Confirmation screen after submission
  if (submitted) {
    return (
      <div className="page" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: '960px', width: '100%' }}>
          <div className="flex" style={{ gap: '1.5rem' }}>
            <div style={{ flex: 1 }}>
              <h2 className="text-3xl font-bold mb-2">Application Submitted!</h2>
              <p className="text-gray-600 mb-6">
                Thank you for applying to <span className="font-semibold">{SCHOOL_INFO.schoolName}</span>.
              </p>
              <div className="card" style={{ maxWidth: '320px' }}>
                <p className="text-xs text-gray-600 uppercase mb-2">Your Application ID</p>
                <p className="text-2xl font-mono" style={{ color: 'var(--color-primary)', fontWeight: 700 }}>{applicationId}</p>
              </div>
              <p className="text-sm text-gray-600 mt-6" style={{ maxWidth: '320px' }}>
                Please save your Application ID. You will need it to track your admission status.
              </p>
              <div className="mt-6">
                <Link to="/login" className="btn">
                  <ArrowLeft size={16} />
                  Return to Home
                </Link>
              </div>
            </div>
            <div style={{ width: '360px' }}>
              <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <FileText />
                Application Form
              </h3>
              <div className="card mb-4" style={{ height: '220px' }}>
                <div className="flex items-center justify-center" style={{ height: '100%' }}>
                  <div className="spinner"></div>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Download your official application letter for your records.
              </p>
              <button onClick={generatePDF} className="btn btn-primary w-full">
                <Download size={18} />
                Download PDF
              </button>
              <button onClick={() => window.location.reload()} className="btn w-full" style={{ marginTop: '0.75rem' }}>
                Start New Application
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2 className="page-title">Student Application Form</h2>
          <p className="page-subtitle">Applying to <span className="font-semibold">{SCHOOL_INFO.schoolName}</span></p>
        </div>
        <Link to="/login" className="btn btn-secondary">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Login
        </Link>
      </div>
      <div style={{ maxWidth: '768px', margin: '0 auto' }}>
        {(catalogError || submitError) && (
          <div className="alert alert-error mb-4" role="alert">
            {catalogError || submitError}
          </div>
        )}
        <form onSubmit={handleSubmit} className="card grid grid-cols-2 gap-4">
          {/* Application ID */}
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="label">Application ID</label>
            <input
              value={applicationId}
              disabled
              className="field"
              readOnly
            />
          </div>

          <input
            name="firstName"
            placeholder="First Name"
            value={formData.firstName}
            onChange={handleChange}
            className="field"
            required
          />
          <input
            name="lastName"
            placeholder="Last Name"
            value={formData.lastName}
            onChange={handleChange}
            className="field"
            required
          />
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="field"
            required
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
          <input
            type="date"
            name="dateOfBirth"
            value={formData.dateOfBirth}
            onChange={handleChange}
            className="field"
            required
          />

          <select
            name="courseId"
            value={formData.courseId}
            onChange={handleChange}
            className="field"
            required
          >
            <option value="">Select Course</option>
            {courses.length === 0 ? (
              <option disabled value="">No courses available</option>
            ) : (
              // 2. FIX: Syntax error fixed here (missing closing parenthesis)
              courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.courseName}
                </option>
              ))
            )}
          </select>

          <div style={{ gridColumn: '1 / -1' }}>
            <h4 className="text-sm font-semibold mb-2">Select Subjects (Choose 6)</h4>
            <p className="text-xs mb-3" style={{ color: isEligible ? '#16a34a' : '#dc2626' }}>
              Selected: {selectedCount}/6 • Total Points: {totalPoints} (≤ 36 required)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUBJECTS_SORTED.map((s) => {
                const selected = selectedSubjects[s] !== undefined;
                const points = selectedSubjects[s] || 1;
                return (
                  <div key={s} className="flex items-center justify-between border rounded p-3">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleSubject(s)}
                      />
                      <span className="text-sm">{s}</span>
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={9}
                      value={points}
                      onChange={(e) => setPoints(s, e.target.value)}
                      disabled={!selected}
                      className="field"
                      style={{ width: '5rem' }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <input
            type="email"
            name="studentEmail"
            placeholder="Student Email"
            value={formData.studentEmail}
            onChange={handleChange}
            className="field"
            style={{ gridColumn: '1 / -1' }}
            required
          />
          <input
            type="tel"
            name="studentPhone"
            placeholder="Student Phone Number"
            value={formData.studentPhone}
            onChange={handleChange}
            className="field"
            style={{ gridColumn: '1 / -1' }}
          />
          <input
            name="parentName"
            placeholder="Parent / Guardian Name"
            value={formData.parentName}
            onChange={handleChange}
            className="field"
            required
          />
          <input
            name="parentPhone"
            placeholder="Parent Phone Number"
            value={formData.parentPhone}
            onChange={handleChange}
            className="field"
            style={{ gridColumn: '1 / -1' }}
            required
          />
          <input
            type="email"
            name="guardianEmail"
            placeholder="Guardian Email"
            value={formData.guardianEmail}
            onChange={handleChange}
            className="field"
            style={{ gridColumn: '1 / -1' }}
          />
          
          <div className="flex justify-end" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" disabled={!isEligible} className="btn btn-primary" style={{ opacity: isEligible ? 1 : 0.5, cursor: isEligible ? 'pointer' : 'not-allowed' }}>
              Submit Application
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplicationFormManagement;
