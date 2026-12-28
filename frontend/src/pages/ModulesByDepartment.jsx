import React, { useState, useEffect } from 'react';
import { Layers, Building, BookOpen, Search, Filter, X } from 'lucide-react';
import { getModulesAcrossDepartments } from '../utils/api';

const ModulesByDepartment = () => {
  const [departmentModules, setDepartmentModules] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    getModulesAcrossDepartments()
      .then((allModules) => {
        const grouped = allModules.reduce((acc, mod) => {
          const deptName = mod.department?.name || 'General';
          if (!acc[deptName]) acc[deptName] = [];
          acc[deptName].push(mod);
          return acc;
        }, {});
        setDepartmentModules(grouped);
      })
      .catch((error) => console.error('Unable to load modules:', error));
  }, []);

  const filteredDepts = React.useMemo(() => {
    return Object.entries(departmentModules).reduce((acc, [deptName, modules]) => {
      const filtered = modules.filter(m =>
        m.moduleName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.moduleCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.courseName || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
      if (filtered.length > 0) acc[deptName] = filtered;
      return acc;
    }, {});
  }, [departmentModules, searchTerm]);

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Academic Curriculum</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">Cross-departmental module directory and faculty breakdown</p>
        </div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
          <input
            type="text"
            placeholder="Search across all faculties..."
            className="form-input pl-12 pr-4 py-3 rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 w-full md:w-80 transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-12 mt-8">
        {Object.keys(filteredDepts).length === 0 ? (
          <div className="text-center py-32 bg-gray-50/30 rounded-3xl border-2 border-dashed border-gray-100">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Search className="text-gray-200" size={48} />
            </div>
            <h4 className="text-xl font-bold text-gray-800 mb-2">No matching curriculum found</h4>
            <p className="text-gray-400 font-medium max-w-xs mx-auto">Try refining your search terms to explore available modules.</p>
          </div>
        ) : (
          Object.entries(filteredDepts).map(([deptName, modules], idx) => (
            <div key={deptName} className="animate-slide-in-up" style={{ animationDelay: `${idx * 0.1}s` }}>
              <div className="flex items-center gap-4 mb-6 border-b border-gray-100 pb-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shadow-sm">
                  <Building size={28} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-gray-800 tracking-tight">{deptName}</h3>
                  <p className="text-gray-400 text-sm font-medium">Hosting {modules.length} specialized modules</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {modules.map(mod => (
                  <div key={mod.id} className="group card border-none shadow-xl shadow-gray-200/40 rounded-3xl p-6 bg-white hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-16 h-16 bg-blue-50 rounded-bl-[40px] opacity-20 group-hover:bg-blue-600 group-hover:opacity-10 transition-all"></div>

                    <div className="flex items-start gap-4 mb-4">
                      <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-400 rounded-2xl shadow-lg shadow-blue-500/20 text-white">
                        <Layers size={20} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-black text-gray-800 text-sm mb-1 leading-tight group-hover:text-blue-600 transition-colors">{mod.moduleName}</h4>
                        <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-50 px-2 py-0.5 rounded-md mb-2 inline-block">
                          {mod.moduleCode}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-gray-400">
                        <BookOpen size={12} className="text-blue-400" />
                        <span className="text-xs font-bold line-clamp-1">{mod.courseName || 'General Program'}</span>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-gray-50">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider border border-indigo-100">
                          Semester {mod.semester}
                        </span>
                        <div className="flex flex-col items-end">
                          <span className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Weight</span>
                          <span className="text-xs font-black text-gray-700">{mod.credits} Credits</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ModulesByDepartment;
