import React, { useState, useEffect } from 'react';
import { Book, Building, Layers, Search, BookOpen, Bookmark } from 'lucide-react';
import { getBooksAcrossDepartments, searchBooks } from '../utils/api';

const BooksByDepartment = () => {
  const [books, setBooks] = useState([]);
  const [departmentBooks, setDepartmentBooks] = useState({});
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    getBooksAcrossDepartments()
      .then(setBooks)
      .catch((error) => console.error('Unable to load books:', error));
  }, []);

  useEffect(() => {
    const allBooks = searchBooks(searchTerm, {}, books);
    const grouped = allBooks.reduce((acc, book) => {
      const deptName = book.department?.name || 'General';
      if (!acc[deptName]) acc[deptName] = [];
      acc[deptName].push(book);
      return acc;
    }, {});
    setDepartmentBooks(grouped);
  }, [searchTerm, books]);

  return (
    <div className="page animate-fade-in space-y-8">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="page-title gradient-text-blue text-4xl font-black tracking-tight">Departmental Resources</h2>
          <p className="page-subtitle text-gray-500 font-medium mt-1">Browse and search academic literature by faculty and program</p>
        </div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
          <input
            type="text"
            placeholder="Search titles or authors..."
            className="form-input pl-12 pr-4 py-3 rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 w-full md:w-80 transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-12 mt-8">
        {Object.keys(departmentBooks).length === 0 ? (
          <div className="text-center py-32 bg-gray-50/30 rounded-3xl border-2 border-dashed border-gray-100">
            <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm">
              <Search className="text-gray-200" size={48} />
            </div>
            <h4 className="text-xl font-bold text-gray-800 mb-2">No literature discovered</h4>
            <p className="text-gray-400 font-medium max-w-xs mx-auto">Try refining your search to find academic resources across departments.</p>
          </div>
        ) : (
          Object.entries(departmentBooks).map(([deptName, books], idx) => (
            <div key={deptName} className="animate-slide-in-up" style={{ animationDelay: `${idx * 0.1}s` }}>
              <div className="flex items-center gap-4 mb-6 border-b border-gray-100 pb-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl shadow-sm">
                  <Building size={28} />
                </div>
                <div>
                  <h3 className="text-2xl font-black text-gray-800 tracking-tight">{deptName}</h3>
                  <p className="text-gray-400 text-sm font-medium">{books.length} academic resources available</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {books.map(book => (
                  <div key={book.id} className="group card border-none shadow-xl shadow-gray-200/40 rounded-3xl p-5 bg-white hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
                    <div className="flex gap-5">
                      <div className="w-24 h-32 rounded-2xl overflow-hidden shadow-lg group-hover:scale-105 transition-transform duration-500 flex-shrink-0 bg-gray-100 relative">
                        {book.coverImage ? (
                          <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-blue-600 to-indigo-700 flex flex-col items-center justify-center p-2 text-center">
                            <BookOpen className="text-white/30 mb-1" size={24} />
                            <span className="text-white text-[10px] font-black leading-tight uppercase">{(book.title || 'B').charAt(0)}</span>
                          </div>
                        )}
                        <div className="absolute top-1 left-1">
                          <Bookmark size={14} className="text-blue-400 fill-blue-400/20" />
                        </div>
                      </div>
                      
                      <div className="flex-1 flex flex-col justify-between py-1">
                        <div>
                          <h4 className="font-black text-gray-800 text-sm mb-1 line-clamp-2 leading-tight group-hover:text-blue-600 transition-colors">
                            {book.title}
                          </h4>
                          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-2">by {book.author}</p>
                        </div>
                        
                        <div className="space-y-2">
                          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-[9px] font-black uppercase tracking-wider border border-blue-100 block w-fit">
                            {book.category || 'General'}
                          </span>
                          <div className="flex items-center gap-1.5 text-gray-400">
                            <Layers size={12} className="text-blue-300" />
                            <span className="text-[10px] font-black uppercase tracking-widest">{book.shelf || 'N/A'}</span>
                          </div>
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

export default BooksByDepartment;
