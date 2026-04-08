import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { 
  BookOpen, Plus, Save, X, Search, Bell, Settings, 
  Library, Users, Filter, ChevronLeft, ChevronRight, 
  CheckCircle, FileText, Download, Activity, FileSpreadsheet
} from 'lucide-react';

const InitialsAvatar = ({ name, className }) => {
  const initials = name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'GV';
  return (
    <div className={`rounded-full flex items-center justify-center font-black ${className}`}>
      {initials}
    </div>
  );
};

const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: '', teacher_id: '', subject_code: '', credits: 3 });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  // UI States
  const [searchTerm, setSearchTerm] = useState('');
  const [creditFilter, setCreditFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subRes, teachRes] = await Promise.all([
        api.get('/subjects/'),
        api.get('/users/teachers')
      ]);
      setSubjects(subRes.data);
      setTeachers(teachRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const res = await api.post('/subjects/', newSubject);
      setSubjects([...subjects, res.data]);
      setIsAdding(false);
      setNewSubject({ name: '', teacher_id: '', subject_code: '', credits: 3 });
    } catch (err) {
      setFormError("Tạo môn học thất bại: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const getTeacher = (id) => teachers.find(t => t.id === id);

  // Statistics
  const uniqueTeachersCount = new Set(subjects.map(s => s.teacher_id)).size;
  const activePercent = subjects.length > 0 ? Math.round((subjects.length - 2) / subjects.length * 100) : 0; // Mock stat

  // Filters
  const filteredSubjects = useMemo(() => {
    return subjects.filter(sub => {
      const matchSearch = sub.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (sub.id?.toString().toLowerCase().includes(searchTerm.toLowerCase()));
      // Mock credit filtering as we don't store credits in Subject model, but we'll mock it for UI
      const mockCredits = (sub.name.length % 3) + 2; // Random 2,3,4
      const matchCredit = creditFilter === 'all' || mockCredits.toString() === creditFilter;
      
      return matchSearch && matchCredit;
    });
  }, [subjects, searchTerm, creditFilter]);

  const totalPages = Math.ceil(filteredSubjects.length / itemsPerPage);
  const paginatedSubjects = filteredSubjects.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getMockDepartment = (name) => {
    if (name.includes('Lập trình') || name.includes('Cấu trúc') || name.includes('Mạng')) return 'Khoa Công nghệ Thông tin';
    if (name.includes('Tiếng Anh')) return 'Viện Ngoại ngữ';
    if (name.includes('Kinh tế') || name.includes('Tài chính')) return 'Khoa Kinh tế & Quản lý';
    if (name.includes('Toán') || name.includes('Đại số')) return 'Viện Toán ứng dụng';
    return 'Khoa Khoa học Cơ bản';
  };

  const getMockCredit = (name) => {
    return (name.length % 3) + 2; // Returns 2, 3, or 4
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-10 animate-fade-in pb-20 pt-4 px-4 xl:px-8">
      
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 border-b border-slate-100 pb-6">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 w-full xl:w-auto">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Quản lý Môn học</h1>
          <div className="h-8 w-px bg-slate-200 hidden md:block"></div>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm nhanh mã môn, tên môn..." 
              className="w-full bg-slate-50 border-none rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white shadow-inner transition-all"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all focus:outline-none relative">
            <div className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></div>
            <Bell className="h-5 w-5" />
          </button>
          <button className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all focus:outline-none">
            <Settings className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 pl-4 pr-1 py-1 rounded-full shadow-sm">
             <div className="flex flex-col items-end">
               <span className="text-xs font-black text-slate-900 uppercase tracking-widest">Admin User</span>
               <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Hệ Thống</span>
             </div>
             <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin1" alt="admin" className="w-10 h-10 rounded-full bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#0F172A] rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden group">
           <div className="absolute top-10 right-0 w-32 h-40 bg-blue-500/10 rounded-2xl rotate-12 -mr-10 flex items-center justify-center border border-white/5 backdrop-blur-md">
             <BookOpen className="h-16 w-16 text-white/10" />
           </div>
           <div className="relative z-10 flex flex-col h-full justify-between">
              <div>
                <p className="text-xs font-black text-blue-400/80 uppercase tracking-[0.2em] mb-2">Tổng số môn học</p>
                <div className="text-6xl font-black text-white tracking-tighter">{subjects.length}</div>
              </div>
              <div className="mt-8">
                <span className="inline-flex items-center gap-2 bg-white/10 text-blue-200 text-xs font-black uppercase tracking-widest px-4 py-2 rounded-xl backdrop-blur-sm border border-white/5">
                  <Activity className="h-3 w-3 text-blue-400" /> +4 môn học mới kỳ này
                </span>
              </div>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl transition-all duration-300">
           <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Môn học đang mở</p>
                <div className="text-6xl font-black text-slate-900 tracking-tighter">{Math.max(0, subjects.length - 12)}</div>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100 text-blue-400">
                <Library className="h-5 w-5" />
              </div>
           </div>
           <div>
             <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-3">
               <div className="bg-[#0F172A] w-[65%] h-full rounded-full relative">
                 <div className="absolute inset-0 bg-white/20 w-full animate-shimmer"></div>
               </div>
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">65% tỷ lệ môn học hoạt động</p>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl transition-all duration-300">
           <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Giảng viên phụ trách</p>
                <div className="text-6xl font-black text-slate-900 tracking-tighter">{uniqueTeachersCount}</div>
              </div>
              <div className="w-12 h-12 bg-orange-50 rounded-2xl flex items-center justify-center border border-orange-100 text-orange-600">
                <Users className="h-5 w-5" />
              </div>
           </div>
           <div className="flex items-center -space-x-3">
             {teachers.slice(0, 3).map((t, i) => (
                <img key={t.id} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.id}`} alt="teacher" className="w-10 h-10 rounded-full border-2 border-white bg-slate-100 shadow-sm" />
             ))}
             {teachers.length > 3 && (
               <div className="w-10 h-10 rounded-full border-2 border-white bg-slate-50 flex items-center justify-center text-[10px] font-black text-slate-500 z-10 shadow-sm">
                 +{teachers.length - 3}
               </div>
             )}
           </div>
        </div>
      </div>

      {/* Main Table Toolbar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
         <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 bg-white border border-slate-200 pl-5 pr-2 py-2 rounded-2xl shadow-sm">
               <Filter className="h-4 w-4 text-slate-400" />
               <span className="text-sm font-bold text-slate-500">Khoa / Viện:</span>
               <select className="bg-transparent text-sm font-black text-slate-900 focus:outline-none w-32 cursor-pointer pr-4 appearance-none">
                 <option>Tất cả</option>
                 <option>Khoa CNTT</option>
                 <option>Khoa Kinh tế</option>
               </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 p-1.5 rounded-2xl">
               <span className="text-sm font-bold text-slate-500 px-4">Số tín chỉ:</span>
               {['all', '2', '3', '4'].map(c => (
                 <button 
                   key={c}
                   onClick={() => setCreditFilter(c)}
                   className={`px-4 py-2.5 rounded-xl text-sm font-black transition-all ${creditFilter === c ? 'bg-white shadow-sm border border-slate-200 text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
                 >
                   {c === 'all' ? 'All' : c}
                 </button>
               ))}
            </div>
         </div>
         <button 
           onClick={() => setIsAdding(true)}
           className="flex items-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white px-8 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 border border-slate-700"
         >
           <Plus className="h-5 w-5" /> Thêm môn học mới
         </button>
      </div>

      {/* Add Form Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100] px-4 animate-fade-in" onClick={() => setIsAdding(false)}>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-xl overflow-hidden animate-zoom-in" onClick={e => e.stopPropagation()}>
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
               <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">Thêm môn học mới</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">Cấu hình thông tin môn học và giảng viên phụ trách.</p>
               </div>
               <button onClick={() => setIsAdding(false)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-600 border border-slate-200 shadow-sm transition-all focus:outline-none">
                 <X className="h-5 w-5" />
               </button>
            </div>

            <form onSubmit={handleAdd} className="p-10 space-y-6">
              {formError && (
                <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-bold italic border border-red-100">
                  {formError}
                </div>
              )}

              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Tên Môn Học <span className="text-red-500">*</span></label>
                 <input 
                   required 
                   className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" 
                   value={newSubject.name} 
                   onChange={(e) => setNewSubject({...newSubject, name: e.target.value})} 
                   placeholder="Nhập tên môn học..." 
                 />
              </div>

              <div className="grid grid-cols-2 gap-6">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Mã Môn</label>
                    <input 
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" 
                      value={newSubject.subject_code} 
                      onChange={(e) => setNewSubject({...newSubject, subject_code: e.target.value})} 
                      placeholder="VD: IT4012" 
                    />
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Số tín chỉ</label>
                    <input 
                      type="number"
                      min="1"
                      max="10"
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all" 
                      value={newSubject.credits} 
                      onChange={(e) => setNewSubject({...newSubject, credits: parseInt(e.target.value) || 0})} 
                    />
                 </div>
              </div>

              <div className="relative">
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Giảng viên / Trưởng bộ môn <span className="text-red-500">*</span></label>
                 <select 
                   required 
                   className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 pr-12 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all appearance-none" 
                   value={newSubject.teacher_id} 
                   onChange={(e) => setNewSubject({...newSubject, teacher_id: e.target.value})}
                 >
                   <option value="" disabled>-- Chọn giảng viên --</option>
                   {teachers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                 </select>
                 <ChevronRight className="absolute right-6 top-10 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
              </div>

              <div className="flex gap-4 pt-6 mt-4 border-t border-slate-100">
                 <button type="button" onClick={() => setIsAdding(false)} className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all">
                   Hủy bỏ
                 </button>
                 <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-3">
                   {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save className="h-4 w-4" />}
                   Tạo môn học
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Table Content */}
      <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
             <div className="p-20 flex justify-center">
               <div className="w-12 h-12 border-4 border-slate-100 border-t-[#0F172A] rounded-full animate-spin"></div>
             </div>
          ) : paginatedSubjects.length === 0 ? (
             <div className="p-20 text-center text-slate-400">Không tìm thấy môn học nào phù hợp.</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-6 text-center w-24">STT</th>
                  <th className="px-6 py-6 w-40">MÃ MÔN</th>
                  <th className="px-6 py-6">TÊN MÔN HỌC</th>
                  <th className="px-6 py-6">GIẢNG VIÊN PHỤ TRÁCH</th>
                  <th className="px-6 py-6 w-32">TÍN CHỈ</th>
                  <th className="px-8 py-6 w-32">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {paginatedSubjects.map((sub, idx) => {
                  const teacher = getTeacher(sub.teacher_id);
                  const mockCode = sub.subject_code || `IT${4000 + idx}`;
                  const dept = getMockDepartment(sub.name);
                  const credit = sub.credits || getMockCredit(sub.name);
                  
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-8 py-6 text-center">
                        <span className="text-sm font-bold text-slate-300 group-hover:text-slate-500 transition-colors">
                          {(currentPage - 1) * itemsPerPage + idx + 1 < 10 
                            ? `0${(currentPage - 1) * itemsPerPage + idx + 1}` 
                            : (currentPage - 1) * itemsPerPage + idx + 1}
                        </span>
                      </td>
                      <td className="px-6 py-6">
                        <span className="text-base font-black text-[#0F172A]">{mockCode}</span>
                      </td>
                      <td className="px-6 py-6">
                        <h3 className="text-base font-black text-slate-800">{sub.name}</h3>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">{dept}</p>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-3">
                           {teacher ? (
                             <InitialsAvatar name={teacher.name} className="w-10 h-10 bg-[#0F172A] text-white" />
                           ) : (
                             <InitialsAvatar name="Unknown" className="w-10 h-10 bg-slate-100 text-slate-400" />
                           )}
                           <span className="text-sm font-bold text-slate-700">{teacher ? teacher.name : 'Chưa phân công'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-blue-100">
                          {credit} TC
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <button className="text-slate-400 hover:text-blue-600 transition-colors font-bold text-2xl mb-2 focus:outline-none">
                          ...
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Details */}
        {!loading && paginatedSubjects.length > 0 && (
          <div className="px-8 py-6 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center bg-white gap-4">
            <span className="text-sm font-medium text-slate-500">
              Hiển thị <span className="font-bold text-slate-900">{paginatedSubjects.length}</span> trong tổng số <span className="font-bold text-slate-900">{filteredSubjects.length}</span> môn học
            </span>
            <div className="flex items-center gap-3">
               <button 
                 onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                 disabled={currentPage === 1}
                 className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:hover:text-slate-400"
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
                 {totalPages > 3 && <span className="px-2 text-slate-400 font-bold tracking-widest">...</span>}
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
                 className="p-2 text-slate-400 hover:text-slate-700 disabled:opacity-30 disabled:hover:text-slate-400"
               >
                 <ChevronRight className="h-4 w-4" />
               </button>
            </div>
          </div>
        )}
      </div>

      {/* Info System Banner */}
      <div className="bg-slate-50 rounded-[2.5rem] p-8 md:p-10 border border-slate-100 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
         <div className="max-w-2xl">
            <h3 className="text-xl font-black text-slate-900 flex items-center gap-3 mb-3">
              <Activity className="h-6 w-6 text-blue-500" />
              Thông tin hệ thống
            </h3>
            <p className="text-slate-500 font-medium leading-relaxed">
              Bạn đang xem danh sách môn học của học kỳ 2023.2. Hệ thống đã tự động cập nhật số lượng giảng viên phụ trách mới nhất từ Khoa CNTT. Hãy nhớ kiểm tra định kỳ các môn học chưa có giảng viên để đảm bảo tiến độ đăng ký của sinh viên.
            </p>
         </div>
         <div className="flex flex-col sm:flex-row w-full lg:w-auto gap-4">
            <button className="bg-white border border-slate-200 hover:border-slate-300 text-slate-700 px-8 py-4.5 rounded-2xl text-sm font-black uppercase tracking-widest shadow-sm transition-all focus:outline-none flex items-center justify-center gap-3">
              Xuất báo cáo PDF
            </button>
            <button className="bg-[#1e293b] hover:bg-[#0f172a] text-white px-8 py-4.5 rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl shadow-slate-900/10 transition-all focus:outline-none flex items-center justify-center gap-3">
              Tải danh sách Excel
            </button>
         </div>
      </div>

    </div>
  );
};

export default Subjects;
