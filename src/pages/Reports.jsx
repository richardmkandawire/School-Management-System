import React, { useState, useEffect } from 'react';
import { FileText, Users, BookOpen, Home } from 'lucide-react';
import { getData, DB_KEYS } from '../utils/database';

const StatCard = ({ icon: Icon, title, value, color }) => (
  <div className="card">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-gray-400 text-sm font-semibold">{title}</p>
        <p className="text-4xl font-bold text-white mt-2">{value}</p>
      </div>
      <div className={`w-14 h-14 rounded-full flex items-center justify-center ${color} shadow-lg`}>
        <Icon className="text-white" size={28} />
      </div>
    </div>
  </div>
);

const Reports = () => {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalClasses: 0,
    totalBooks: 0,
    totalHostels: 0,
    totalDepartments: 0
  });

  useEffect(() => {
    const students = getData(DB_KEYS.STUDENTS);
    const teachers = getData(DB_KEYS.TEACHERS);
    const classes = getData(DB_KEYS.CLASSES);
    const books = getData(DB_KEYS.BOOKS);
    const hostels = getData(DB_KEYS.HOSTELS);
    const departments = getData(DB_KEYS.DEPARTMENTS);

    setStats({
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalClasses: classes.length,
      totalBooks: books.length,
      totalHostels: hostels.length,
      totalDepartments: departments.length
    });
  }, []);

  

  return (
    <div className="page">
      <div className="page-header">
        <h2 className="page-title gradient-text-blue">System Reports & Analytics</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard icon={Users} title="Total Students" value={stats.totalStudents} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
        <StatCard icon={Users} title="Total Teachers" value={stats.totalTeachers} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
        <StatCard icon={BookOpen} title="Total Classes" value={stats.totalClasses} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
        <StatCard icon={FileText} title="Total Books" value={stats.totalBooks} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
        <StatCard icon={Home} title="Total Hostels" value={stats.totalHostels} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
        <StatCard icon={BookOpen} title="Total Departments" value={stats.totalDepartments} color="bg-gradient-to-r from-cyan-600 to-blue-600" />
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="text-xl font-semibold text-white">Quick Insights</h3>
        </div>
        <div className="card-body\">
          <ul className="space-y-3 text-gray-300\">
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Total registered students:</strong> {stats.totalStudents}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Total teaching staff:</strong> {stats.totalTeachers}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Active classes:</strong> {stats.totalClasses}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Library collection:</strong> {stats.totalBooks} books</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Hostel facilities:</strong> {stats.totalHostels}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-cyan-400 font-bold mt-1\">•</span>
              <span><strong>Total departments:</strong> {stats.totalDepartments}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Reports;
