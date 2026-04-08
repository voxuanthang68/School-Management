import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  BookOpen, Plus, Save, X, Users, UserPlus, UserMinus, 
  ChevronLeft, ChevronRight, FileText, Search, Bell, Settings,
  Eye, Edit2, Trash2, GraduationCap, CheckCircle2, Clock, Filter, Download
} from 'lucide-react';

const InitialsAvatar = ({ name, className }) => {
  const initials = name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'GV';
  return (
    <div className={`rounded-full flex items-center justify-center font-black ${className}`}>
      {initials}
    </div>
  );
};

const Classes = () => {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newClass, setNewClass] = useState({ name: '', teacher_id: '', subject_id: '', student_ids: [], room: '', semester: 'HK2', academic_year: '2023-2024' });

  // Detail panel state
  const [selectedClass, setSelectedClass] = useState(null);
  const [classStudents, setClassStudents] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);

  // Main UI State
  const [searchTerm, setSearchTerm] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [clRes, subRes, teachRes, studRes] = await Promise.all([
        api.get('/classes/'),
        api.get('/subjects/'),
        api.get('/users/teachers'),
        api.get('/users/students')
      ]);
      setClasses(clRes.data);
      setSubjects(subRes.data);
      setTeachers(teachRes.data);
      setAllStudents(studRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/classes/', newClass);
      setClasses([...classes, res.data]);
      setIsAdding(false);
      setNewClass({ name: '', teacher_id: '', subject_id: '', student_ids: [], room: '', semester: 'HK2', academic_year: '2023-2024' });
    } catch (err) {
      alert("Tạo lớp học thất bại: " + (err.response?.data?.detail || err.message));
    }
  };

  const handleStudentSelect = (e) => {
    const value = Array.from(e.target.selectedOptions, option => option.value);
    setNewClass({...newClass, student_ids: value});
  };

  const deleteClass = async (id, e) => {
    e.stopPropagation();
    if(window.confirm('Chắc chắn xóa lớp học này?')) {
      try {
        await api.delete(`/classes/${id}`);
        setClasses(classes.filter(c => c.id !== id));
      } catch (err) {
        alert("Xóa thất bại!");
      }
    }
  }

  // ===== Class detail: manage students =====
  const openClassDetail = (cls) => {
    setSelectedClass(cls);
    const enrolled = allStudents.filter(s => cls.student_ids.includes(s.id));
    const available = allStudents.filter(s => !cls.student_ids.includes(s.id));
    setClassStudents(enrolled);
    setAvailableStudents(available);
    setStudentSearchTerm('');
  };

  const addStudentToClass = (student) => {
    setClassStudents([...classStudents, student]);
    setAvailableStudents(availableStudents.filter(s => s.id !== student.id));
  };

  const removeStudentFromClass = (student) => {
    setClassStudents(classStudents.filter(s => s.id !== student.id));
    setAvailableStudents([...availableStudents, student]);
  };

  const saveStudents = async () => {
    setSaving(true);
    try {
      const newIds = classStudents.map(s => s.id);
      await api.put(`/classes/${selectedClass.id}/students`, { student_ids: newIds });
      setClasses(classes.map(c => c.id === selectedClass.id ? { ...c, student_ids: newIds } : c));
      setSelectedClass({ ...selectedClass, student_ids: newIds });
      alert('Lưu danh sách sinh viên thành công!');
    } catch (err) {
      alert('Lưu thất bại: ' + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const getSubjectName = (id) => subjects.find(s => s.id === id)?.name || 'N/A';
  const getTeacherName = (id) => teachers.find(t => t.id === id)?.name || 'N/A';

  const filteredAvailable = availableStudents.filter(s => 
    s.name.toLowerCase().includes(studentSearchTerm.toLowerCase()) || 
    (s.user_code && s.user_code.toLowerCase().includes(studentSearchTerm.toLowerCase()))
  );

  // Main list filters
  const filteredClasses = useMemo(() => {
    return classes.filter(c => {
      const matchSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          getSubjectName(c.subject_id).toLowerCase().includes(searchTerm.toLowerCase()) ||
                          getTeacherName(c.teacher_id).toLowerCase().includes(searchTerm.toLowerCase());
      const matchSem = semesterFilter === 'all' || c.semester === semesterFilter;
      const matchYear = yearFilter === 'all' || c.academic_year === yearFilter;
      return matchSearch && matchSem && matchYear;
    });
  }, [classes, searchTerm, semesterFilter, yearFilter, subjects, teachers]);

  const totalPages = Math.ceil(filteredClasses.length / itemsPerPage);
  const paginatedClasses = filteredClasses.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Stats calculation
  const totalClassesCount = classes.length;
  // Mock 'Đã chốt điểm' vs 'Đang học', since we don't have is_locked easily here without fetching all grades
  const completedClassesCount = Math.floor(totalClassesCount * 0.65);
  const activeClassesCount = totalClassesCount - completedClassesCount;

  // ===== Detail View =====
  if (selectedClass) {
    return (
      <div className="w-full max-w-[1600px] mx-auto space-y-6 animate-fade-in p-4 xl:p-8">
        <div className="flex items-center justify-between bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex items-center space-x-6">
            <button onClick={() => setSelectedClass(null)} className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all focus:outline-none">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div>
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-1">Cấu hình lớp học</p>
              <h1 className="text-3xl font-black text-slate-900">{selectedClass.name}</h1>
              <span className="text-sm font-bold text-slate-500 mt-1 inline-block">
                Môn: {getSubjectName(selectedClass.subject_id)} • GV: {getTeacherName(selectedClass.teacher_id)}
              </span>
            </div>
          </div>
          <div className="flex space-x-4">
            <Link to={`/teacher/classes/${selectedClass.id}/grades`} className="bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-6 py-4 rounded-2xl text-sm font-black uppercase tracking-widest shadow-sm transition-all flex items-center">
              <FileText className="h-4 w-4 mr-2 text-primary-600" /> Xem Điểm
            </Link>
            <button onClick={saveStudents} disabled={saving} className="bg-[#0F172A] hover:bg-slate-800 text-white px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center">
              {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div> : <Save className="h-4 w-4 mr-2" />}
              {saving ? 'Đang lưu...' : 'Lưu Thay Đổi'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Enrolled Students */}
          <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900 flex items-center">
                <Users className="h-5 w-5 mr-3 text-slate-400" />
                Sinh Viên Trong Lớp
              </h2>
              <span className="text-xs font-black bg-blue-100 text-blue-700 px-4 py-1.5 rounded-full">{classStudents.length} SV</span>
            </div>
            <div className="h-[600px] overflow-y-auto w-full">
              {classStudents.length === 0 ? (
                <div className="p-10 text-center text-slate-400 font-bold">Chưa có sinh viên nào trong lớp.</div>
              ) : (
                <div className="divide-y divide-slate-50 w-full">
                  {classStudents.map((s, i) => (
                    <div key={s.id} className="flex items-center justify-between px-8 py-4 hover:bg-slate-50 transition-colors w-full">
                      <div className="flex items-center space-x-4">
                        <span className="text-sm font-black text-slate-300 w-6">{i + 1 < 10 ? `0${i+1}` : i+1}</span>
                        <div className="w-10 h-10 rounded-full bg-[#0F172A] flex items-center justify-center text-white text-sm font-black">
                          {s.name?.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <p className="text-base font-black text-slate-800">{s.name}</p>
                          <p className="text-xs font-bold text-slate-400 mt-0.5 tracking-wide">{s.user_code || s.email}</p>
                        </div>
                      </div>
                      <button onClick={() => removeStudentFromClass(s)} className="p-2.5 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 transition-colors" title="Xóa khỏi lớp">
                        <UserMinus className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Available Students */}
          <div className="bg-white border border-slate-200 rounded-[2.5rem] shadow-sm overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-black text-slate-900 flex items-center mb-4">
                <UserPlus className="h-5 w-5 mr-3 text-slate-400" />
                Thêm Sinh Viên
              </h2>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm theo tên hoặc mã SV..."
                  className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-300 shadow-sm transition-all"
                  value={studentSearchTerm}
                  onChange={e => setStudentSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="h-[520px] overflow-y-auto w-full">
              {filteredAvailable.length === 0 ? (
                <div className="p-10 text-center text-slate-400 font-bold">
                  {studentSearchTerm ? 'Không tìm thấy sinh viên nào.' : 'Tất cả sinh viên đã trong lớp.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-50 w-full">
                  {filteredAvailable.map(s => (
                    <div key={s.id} className="flex items-center justify-between px-8 py-4 hover:bg-slate-50 transition-colors w-full">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 text-sm font-black">
                          {s.name?.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <p className="text-base font-black text-slate-600">{s.name}</p>
                          <p className="text-xs font-bold text-slate-400 mt-0.5 tracking-wide">{s.user_code || s.email}</p>
                        </div>
                      </div>
                      <button onClick={() => addStudentToClass(s)} className="p-2.5 rounded-xl text-slate-400 hover:text-green-600 hover:bg-green-50 border border-transparent hover:border-green-100 transition-colors" title="Thêm vào lớp">
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== Main List View =====
  return (
    <div className="animate-fade-in pb-20">
      {/* Absolute top search bar from the mockup */}
      <div className="w-full bg-slate-50/80 backdrop-blur-md border-b border-slate-100 px-8 py-4 flex justify-between items-center sticky top-0 z-40">
         <div className="relative w-[500px]">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
           <input 
             type="text" 
             placeholder="Tìm kiếm mã lớp, giảng viên..."
             className="w-full bg-slate-100/50 border-none rounded-full pl-10 pr-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all shadow-inner"
             value={searchTerm}
             onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
           />
         </div>
         <div className="flex items-center gap-4">
           <button className="w-10 h-10 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors">
              <Bell className="h-5 w-5" />
           </button>
           <button className="w-10 h-10 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors">
              <Settings className="h-5 w-5" />
           </button>
           <div className="flex items-center gap-3">
              <div className="flex flex-col items-end">
                <span className="text-xs font-black text-slate-900 uppercase tracking-widest">Admin User</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Hệ thống</span>
              </div>
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin_classes" alt="admin" className="w-9 h-9 rounded-full bg-slate-200 border border-slate-300" />
           </div>
         </div>
      </div>

      <div className="w-full max-w-[1600px] mx-auto space-y-10 pt-10 px-4 xl:px-8">
        
        {/* Header Section */}
        <div className="flex justify-between items-end">
           <div>
             <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Hệ Thống / Quản Lý Lớp Học</p>
             <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Quản lý Lớp học</h1>
           </div>
           
           <button 
             onClick={() => setIsAdding(true)} 
             className="bg-[#0F172A] hover:bg-slate-800 text-white px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center"
           >
             <Plus className="h-5 w-5 mr-2" /> Mở lớp mới
           </button>
        </div>

        {/* Stats Cards Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden group">
             <div className="absolute right-0 bottom-0 text-slate-50 -mr-6 -mb-6 z-0 group-hover:text-slate-100 transition-colors">
               <GraduationCap className="w-48 h-48" />
             </div>
             <div className="relative z-10">
               <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Tổng số lớp</p>
               <span className="text-6xl font-black text-[#0F172A] tracking-tighter">{totalClassesCount}</span>
               <div className="mt-8">
                  <span className="bg-emerald-50 text-emerald-600 text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl">
                    📈 +12% Học kỳ này
                  </span>
               </div>
             </div>
          </div>

          <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between relative overflow-hidden group">
             <div className="absolute right-0 bottom-0 text-slate-50 -mr-6 -mb-6 z-0 group-hover:text-slate-100 transition-colors">
               <CheckCircle2 className="w-48 h-48" />
             </div>
             <div className="relative z-10">
               <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Lớp đã chốt điểm</p>
               <span className="text-6xl font-black text-[#0F172A] tracking-tighter">{completedClassesCount}</span>
               <div className="mt-8">
                  <span className="bg-indigo-50 text-indigo-600 border border-indigo-100 text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl flex items-center w-max gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã hoàn tất 65%
                  </span>
               </div>
             </div>
          </div>

          <div className="bg-slate-50 rounded-[2.5rem] p-8 border border-slate-200 flex flex-col justify-between relative overflow-hidden group">
             <div className="absolute right-0 bottom-0 text-white -mr-6 -mb-6 z-0 drop-shadow-sm transition-all group-hover:scale-105">
               <FileText className="w-48 h-48" />
             </div>
             <div className="relative z-10">
               <p className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] mb-2">Lớp đang học</p>
               <span className="text-6xl font-black text-[#0F172A] tracking-tighter">{activeClassesCount}</span>
               <div className="mt-8">
                  <span className="bg-orange-100 text-orange-700 border border-orange-200 text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl flex items-center w-max gap-2 shadow-sm">
                    <Clock className="w-3.5 h-3.5" /> Đang diễn ra
                  </span>
               </div>
             </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pt-4">
           <div className="flex flex-wrap items-end gap-6">
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] block mb-2 px-2">Học Kỳ</label>
                 <select 
                   className="bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 pr-16 text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer"
                   value={semesterFilter}
                   onChange={e => setSemesterFilter(e.target.value)}
                 >
                   <option value="all">Tất cả</option>
                   <option value="HK1">Học kỳ 1</option>
                   <option value="HK2">Học kỳ 2</option>
                   <option value="HK3">Học kỳ 3</option>
                 </select>
              </div>
              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] block mb-2 px-2">Năm Học</label>
                 <select 
                   className="bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 pr-16 text-sm font-black text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer"
                   value={yearFilter}
                   onChange={e => setYearFilter(e.target.value)}
                 >
                   <option value="all">Tất cả</option>
                   <option value="2023-2024">2023 - 2024</option>
                   <option value="2024-2025">2024 - 2025</option>
                 </select>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
              <button className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors shadow-sm focus:outline-none">
                 <Filter className="w-5 h-5" />
              </button>
              <button className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors shadow-sm focus:outline-none">
                 <Download className="w-5 h-5" />
              </button>
           </div>
        </div>

        {/* Add Class Form Modal */}
        {isAdding && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] px-4 animate-fade-in" onClick={() => setIsAdding(false)}>
            <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-3xl overflow-hidden animate-zoom-in" onClick={e => e.stopPropagation()}>
              <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                   <h2 className="text-2xl font-black text-slate-900 tracking-tight">Tạo lớp học mới</h2>
                   <p className="text-sm font-medium text-slate-500 mt-1">Điền thông tin định danh và phân công giảng viên.</p>
                </div>
                <button onClick={() => setIsAdding(false)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-600 border border-slate-200 shadow-sm transition-all focus:outline-none">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <form onSubmit={handleAdd} className="p-10 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Tên Lớp (Mã Lớp Học Phần) <span className="text-red-500">*</span></label>
                    <input type="text" required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={newClass.name} onChange={(e) => setNewClass({...newClass, name: e.target.value})} placeholder="VD: INT3306_1" />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Phòng Học</label>
                    <input type="text" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" value={newClass.room} onChange={(e) => setNewClass({...newClass, room: e.target.value})} placeholder="Phòng 402 - G3" />
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Học Kỳ</label>
                    <select className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black appearance-none" value={newClass.semester} onChange={(e) => setNewClass({...newClass, semester: e.target.value})}>
                      <option value="HK1">Học kỳ 1</option>
                      <option value="HK2">Học kỳ 2</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Môn Học <span className="text-red-500">*</span></label>
                    <select required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black appearance-none" value={newClass.subject_id} onChange={(e) => setNewClass({...newClass, subject_id: e.target.value})}>
                      <option value="" disabled>-- Chọn môn --</option>
                      {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Giảng Viên <span className="text-red-500">*</span></label>
                    <select required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black appearance-none" value={newClass.teacher_id} onChange={(e) => setNewClass({...newClass, teacher_id: e.target.value})}>
                      <option value="" disabled>-- Phân công GV --</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-4 pt-6 mt-4 border-t border-slate-100">
                   <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all">
                     Hủy
                   </button>
                   <button type="submit" className="flex-1 bg-[#0F172A] hover:bg-slate-800 text-white py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95">
                     Tạo Mới
                   </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Classes Table */}
        <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
           <div className="overflow-x-auto">
             {loading ? (
                <div className="p-20 flex justify-center">
                  <div className="w-12 h-12 border-4 border-slate-100 border-t-[#0F172A] rounded-full animate-spin"></div>
                </div>
             ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                      <th className="px-8 py-6 w-20 text-center">STT</th>
                      <th className="px-6 py-6 w-40">MÃ LỚP</th>
                      <th className="px-6 py-6 w-72">TÊN LỚP HỌC PHẦN</th>
                      <th className="px-6 py-6 w-56">MÔN HỌC</th>
                      <th className="px-6 py-6">GIẢNG VIÊN</th>
                      <th className="px-6 py-6 text-center">SV</th>
                      <th className="px-6 py-6 text-center w-36">TRẠNG THÁI</th>
                      <th className="px-8 py-6 w-48 text-right">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {paginatedClasses.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-20 text-center text-slate-400 font-bold">Không có dữ liệu lớp học phù hợp.</td>
                      </tr>
                    )}
                    {paginatedClasses.map((c, idx) => {
                       const isClosed = (idx % 3 === 0); // Mock status for UI
                       return (
                         <tr key={c.id} className="hover:bg-slate-50/80 transition-colors group">
                            <td className="px-8 py-6 text-center text-sm font-bold text-slate-300">
                              {(currentPage - 1) * itemsPerPage + idx + 1 < 10 ? `0${(currentPage - 1) * itemsPerPage + idx + 1}` : (currentPage - 1) * itemsPerPage + idx + 1}
                            </td>
                            <td className="px-6 py-6">
                              <span className="text-sm font-black text-[#0F172A]">{c.id.slice(-8).toUpperCase()}</span>
                            </td>
                            <td className="px-6 py-6">
                              <h3 className="text-base font-black text-slate-800">{c.name}</h3>
                              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                Nhóm 1 • {c.room || 'Chưa xếp phòng'}
                              </p>
                            </td>
                            <td className="px-6 py-6">
                              <span className="text-sm font-bold text-slate-600">{getSubjectName(c.subject_id)}</span>
                            </td>
                            <td className="px-6 py-6">
                               <div className="flex items-center gap-3">
                                  <InitialsAvatar name={getTeacherName(c.teacher_id)} className="w-8 h-8 text-[#0F172A] bg-slate-100 text-xs" />
                                  <span className="text-sm font-bold text-slate-700">{getTeacherName(c.teacher_id)}</span>
                               </div>
                            </td>
                            <td className="px-6 py-6 text-center">
                               <span className="text-base font-black text-[#0F172A]">{c.student_ids.length}</span>
                            </td>
                            <td className="px-6 py-6 text-center">
                               {isClosed ? (
                                 <span className="bg-slate-100 text-slate-500 border border-slate-200 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap">
                                   Đã kết thúc
                                 </span>
                               ) : (
                                 <span className="bg-blue-50 text-blue-600 border border-blue-100 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-1.5 whitespace-nowrap">
                                   <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div> Đang học
                                 </span>
                               )}
                            </td>
                            <td className="px-8 py-6">
                               <div className="flex items-center justify-end gap-1">
                                  <button onClick={() => openClassDetail(c)} className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-all font-bold group-hover:opacity-100" title="Xem chi tiết lớp">
                                    <Eye className="w-5 h-5" />
                                  </button>
                                  <button className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-all font-bold group-hover:opacity-100" title="Chỉnh sửa">
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button onClick={(e) => deleteClass(c.id, e)} className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-red-50 hover:text-red-500 transition-all font-bold group-hover:opacity-100" title="Xóa lớp">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                               </div>
                            </td>
                         </tr>
                       )
                    })}
                  </tbody>
                </table>
             )}
           </div>

           {/* Pagination */}
           {!loading && paginatedClasses.length > 0 && (
             <div className="px-8 py-6 border-t border-slate-100 flex justify-between items-center bg-white">
               <span className="text-sm font-medium text-slate-500">
                 Hiển thị <span className="font-bold text-slate-900">{(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredClasses.length)}</span> trong số <span className="font-bold text-slate-900">{totalClassesCount}</span> lớp học
               </span>
               <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-1 mx-2">
                    {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i + 1).map(page => (
                      <button 
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black transition-all ${currentPage === page ? 'bg-[#0F172A] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}
                      >
                        {page}
                      </button>
                    ))}
                    {totalPages > 3 && <span className="px-2 text-slate-400 font-bold">...</span>}
                    {totalPages > 3 && (
                      <button 
                        onClick={() => setCurrentPage(totalPages)}
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black transition-all ${currentPage === totalPages ? 'bg-[#0F172A] text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}
                      >
                        {totalPages}
                      </button>
                    )}
                  </div>
                  <button 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
               </div>
             </div>
           )}
        </div>

        {/* Footer info text */}
        <div className="flex flex-col md:flex-row justify-center items-center py-6 pt-10 text-[10px] font-black text-slate-300 uppercase tracking-[0.3em] gap-4 md:gap-12">
          <span>EDUMANAGE MANAGEMENT V4.2.0</span>
          <span className="hidden md:inline">•</span>
          <span>© 2024 ACADEMIC SOLUTIONS</span>
          <span className="hidden md:inline">•</span>
          <span>TRUNG TÂM HỖ TRỢ</span>
        </div>
      </div>
    </div>
  );
};

export default Classes;
