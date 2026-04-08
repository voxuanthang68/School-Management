import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { 
  BookOpen, 
  Users, 
  ArrowRight, 
  Search, 
  Calendar, 
  MapPin, 
  Filter, 
  Plus,
  Clock,
  Layers,
  Code,
  Database,
  Cpu,
  X,
  Save
} from 'lucide-react';

const TeacherClasses = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalStudents: 0, avgGrade: 0 });
  
  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('Tất cả');
  const [yearFilter, setYearFilter] = useState('Tất cả');
  const [showFilters, setShowFilters] = useState(false);

  // Derive unique years for filter
  const availableYears = ['Tất cả', ...new Set(classes.map(c => c.academic_year))].sort((a, b) => b.localeCompare(a));

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newClass, setNewClass] = useState({
    name: '',
    subject_id: '',
    semester: 'Tất cả',
    academic_year: '2023-2024',
    room: 'C.201',
    schedule: 'Thứ 2 (7:00 - 11:30)',
    student_ids: []
  });

  useEffect(() => {
    fetchData();
    fetchSubjects();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [classesRes, statsRes] = await Promise.all([
        api.get('/classes/'),
        api.get('/grades/stats/summary')
      ]);
      
      const teacherClasses = classesRes.data || [];
      setClasses(teacherClasses);

      // Calculate simple average from distribution for the banner
      const s = statsRes.data || { A:0, B:0, C:0, D:0, F:0, total: 0 };
      const total = s.total || 0;
      const passing = (s.A + s.B + s.C + s.D) || 0;
      const passRate = total > 0 ? Math.round((passing / total) * 100) : 0;
      
      const totalStudents = teacherClasses.reduce((acc, c) => acc + (c.student_ids?.length || 0), 0);
      
      setStats({
        totalStudents,
        avgGrade: passRate
      });

    } catch (err) {
      console.error("Error fetching data for TeacherClasses:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await api.get('/subjects/');
      setSubjects(res.data || []);
    } catch (err) {
      console.error("Error fetching subjects:", err);
    }
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!newClass.subject_id) {
      alert("Vui lòng chọn môn học");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...newClass,
        teacher_id: user.id
      };
      const res = await api.post('/classes/', payload);
      setClasses(prev => [res.data, ...prev]);
      setIsModalOpen(false);
      setNewClass({
        name: '',
        subject_id: '',
        semester: 'Tất cả',
        academic_year: '2023-2024',
        room: 'C.201',
        schedule: 'Thứ 2 (7:00 - 11:30)',
        student_ids: []
      });
      alert("Tạo lớp học thành công!");
    } catch (err) {
      alert("Tạo lớp thất bại: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const getCourseIcon = (name) => {
    const n = name.toLowerCase();
    if (n.includes('web') || n.includes('lập trình')) return <Code className="h-6 w-6 text-indigo-500" />;
    if (n.includes('dữ liệu') || n.includes('cơ sở')) return <Database className="h-6 w-6 text-emerald-500" />;
    if (n.includes('máy tính') || n.includes('kiến trúc') || n.includes('hệ điều hành')) return <Cpu className="h-6 w-6 text-amber-500" />;
    return <BookOpen className="h-6 w-6 text-primary-500" />;
  };

  const filteredClasses = classes.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         (c.subject_name && c.subject_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesSemester = semesterFilter === 'Tất cả' || c.semester === semesterFilter;
    const matchesYear = yearFilter === 'Tất cả' || c.academic_year === yearFilter;
    
    return matchesSearch && matchesSemester && matchesYear;
  });

  const getStatusBadge = (idx) => {
    if (idx === 0) return <span className="text-base font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Đang diễn ra</span>;
    if (idx === 1) return <span className="text-base font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Đang diễn ra</span>;
    return <span className="text-base font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full uppercase tracking-wider">Sắp kết thúc</span>;
  };

  return (
    <>
    <div className="max-w-[1600px] mx-auto space-y-12 animate-fade-in pb-20">
      {/* Top Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 px-4">
        <div>
          <p className="text-base font-black text-slate-400 uppercase tracking-[0.3em] mb-3">
            {semesterFilter === 'Tất cả' ? 'Toàn bộ học kỳ' : semesterFilter} <span className="mx-2 text-slate-200">|</span> {yearFilter === 'Tất cả' ? 'Tất cả năm học' : `Niên khóa ${yearFilter}`}
          </p>
          <h1 className="text-5xl font-black text-[#0F172A] tracking-tighter">
            Trang Quản Lý <span className="text-blue-600">Lớp Học</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group hidden lg:block">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
            <input 
              type="text" 
              placeholder="TÌM KIẾM LỚP HỌC PHẦN..." 
              className="bg-white border border-slate-100 rounded-2xl pl-14 pr-6 py-4 text-base font-black uppercase tracking-[0.2em] focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 w-80 shadow-sm transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="relative">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-3 px-6 py-4 rounded-2xl text-base font-black tracking-widest uppercase transition-all border ${showFilters ? 'bg-[#0F172A] border-[#0F172A] text-white shadow-xl shadow-blue-900/20' : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50 shadow-sm'}`}
            >
              <Filter className="h-4 w-4" /> 
              Bộ lọc
            </button>
            
            {showFilters && (
              <div className="absolute right-0 mt-4 w-80 bg-white border border-slate-50 rounded-[2.5rem] shadow-2xl p-8 z-50 animate-slide-up border-t-4 border-t-blue-500">
                <div className="space-y-6">
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Học kỳ đào tạo</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-black text-slate-700 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all uppercase tracking-widest"
                      value={semesterFilter}
                      onChange={e => setSemesterFilter(e.target.value)}
                    >
                      <option>Tất cả</option>
                      <option>Học kỳ I</option>
                      <option>Học kỳ II</option>
                      <option>Học kỳ Hè</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Năm học</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 text-sm font-black text-slate-700 focus:ring-4 focus:ring-blue-500/5 outline-none transition-all uppercase tracking-widest"
                      value={yearFilter}
                      onChange={e => setYearFilter(e.target.value)}
                    >
                      {availableYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                  <button 
                    onClick={() => setShowFilters(false)}
                    className="w-full bg-[#0F172A] text-white py-4 rounded-xl text-base font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg active:scale-95"
                  >
                    Xác nhận lọc
                  </button>
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-2xl text-base font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 transition-all active:scale-95 border border-blue-500"
          >
            <Plus className="h-4 w-4" /> Tạo lớp mới
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="h-64 bg-slate-100 animate-pulse rounded-3xl"></div>)}
        </div>
      ) : filteredClasses.length === 0 ? (
        <div className="glass-panel p-20 text-center flex flex-col items-center justify-center">
          <div className="bg-slate-50 p-6 rounded-full mb-6">
            <Search className="h-12 w-12 text-slate-300" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Không tìm thấy kết quả</h3>
          <p className="text-slate-500 max-w-sm">
            Không tìm thấy lớp học nào khớp với tiêu chí tìm kiếm hoặc bộ lọc của bạn.
          </p>
          {(searchTerm || semesterFilter !== 'Tất cả' || yearFilter !== 'Tất cả') && (
            <button 
              onClick={() => {setSearchTerm(''); setSemesterFilter('Tất cả'); setYearFilter('Tất cả');}}
              className="mt-6 text-primary-600 font-bold hover:underline"
            >
              Xóa tất cả bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 px-4">
          {filteredClasses.map((c, idx) => (
            <div key={c.id || c._id} className="group bg-white rounded-[3rem] p-10 border border-slate-50 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 relative overflow-hidden flex flex-col h-full">
              {/* Card Link — Overlay for whole card */}
              <Link 
                to={String(c.id || c._id) + "/grades"} 
                className="absolute inset-0 z-10" 
              />

              {/* Card Header */}
              <div className="flex justify-between items-start mb-10">
                <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-blue-50 transition-colors border border-slate-100 shadow-sm">
                  {getCourseIcon(c.subject_name || c.name)}
                </div>
                <div className="flex flex-col items-end gap-2">
                   <div className="px-5 py-2 bg-blue-50 text-blue-600 rounded-xl text-base font-black uppercase tracking-widest border border-blue-100 shadow-sm">
                     {c.semester === 'Học kỳ Hè' ? 'HK Hè' : c.semester === 'Học kỳ I' ? 'HK1' : 'HK2'}
                   </div>
                </div>
              </div>

              {/* Course Info */}
              <div className="space-y-3 mb-8">
                <p className="text-base font-black text-slate-300 uppercase tracking-[0.3em]">{(c.id || c._id)?.toString().slice(-8).toUpperCase()}</p>
                <h3 className="text-2xl font-black text-[#0F172A] group-hover:text-blue-600 transition-colors line-clamp-2 leading-[1.2] tracking-tighter uppercase">
                  {c.subject_name || c.name}
                </h3>
              </div>

              {/* Details List */}
              <div className="space-y-5 mb-10">
                <div className="flex items-center text-base font-black text-slate-500 uppercase tracking-widest">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center mr-4 border border-slate-100 text-slate-400">
                    <Users size={14} />
                  </div>
                  {c.student_ids?.length || 0} Sinh viên
                </div>
                <div className="flex items-center text-base font-black text-slate-500 uppercase tracking-widest">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center mr-4 border border-slate-100 text-slate-400">
                    <Clock size={14} />
                  </div>
                  {c.schedule || `Thứ ${idx + 2} (7:00 - 11:30)`}
                </div>
                <div className="flex items-center text-base font-black text-slate-500 uppercase tracking-widest">
                  <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center mr-4 border border-slate-100 text-slate-400">
                    <MapPin size={14} />
                  </div>
                  Phòng {c.room || `C.${201 + idx}`}
                </div>
              </div>

              {/* Footer Part */}
              <div className="mt-auto pt-8 border-t border-slate-50 flex items-center justify-between relative z-20">
                <div className="flex -space-x-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="w-10 h-10 rounded-2xl border-4 border-white bg-slate-100 flex items-center justify-center overflow-hidden shadow-sm group-hover:scale-110 transition-transform cursor-pointer">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${(c.id || c._id)}${i}`} alt="student" className="w-full h-full object-cover" />
                    </div>
                  ))}
                  <div className="w-10 h-10 rounded-2xl border-4 border-white bg-slate-50 flex items-center justify-center text-base font-black text-slate-300 shadow-sm border border-slate-100">
                    +{Math.max(0, (c.student_ids?.length || 0) - 3)}
                  </div>
                </div>
                <div 
                  className="flex items-center gap-3 text-base font-black text-[#0F172A] hover:text-blue-600 transition-all group/link uppercase tracking-widest"
                >
                  Chi tiết <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-2 text-blue-500" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Overall Stats Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10 pt-16 px-4">
        <div className="lg:col-span-3 bg-[#0F172A] rounded-[3.5rem] p-12 relative overflow-hidden flex flex-col md:flex-row items-center gap-12 shadow-2xl shadow-blue-900/20 border border-slate-800">
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] -mr-48 -mt-48"></div>
          
          <div className="relative z-10 flex-1">
            <p className="text-base font-black text-blue-400 uppercase tracking-[0.4em] mb-6">Báo cáo học thuật</p>
            <h2 className="text-4xl font-black text-white mb-6 tracking-tighter leading-tight">Phân tích hiệu suất <br/><span className="text-blue-500">Toàn bộ lớp học</span></h2>
            <p className="text-slate-400 text-sm font-bold leading-relaxed max-w-md uppercase tracking-wider opacity-60">
              Hệ thống ghi nhận sự cải thiện {stats.avgGrade}% trong kết quả học tập so với cùng kỳ năm ngoái.
            </p>
          </div>

          <div className="relative z-10 flex gap-8">
            <div className="bg-white/5 backdrop-blur-xl border border-white/5 rounded-[2.5rem] p-10 min-w-40 text-center shadow-2xl">
              <div className="text-5xl font-black text-white mb-2 tracking-tighter">{stats.totalStudents}</div>
              <div className="text-sm font-black text-blue-400/60 uppercase tracking-[0.2em] leading-tight mt-4">Sinh viên quản lý</div>
            </div>
            <div className="bg-blue-600 rounded-[2.5rem] p-10 min-w-40 text-center shadow-2xl shadow-blue-600/20 border border-blue-500">
              <div className="text-5xl font-black text-white mb-2 tracking-tighter">{stats.avgGrade}%</div>
              <div className="text-sm font-black text-blue-200 uppercase tracking-[0.2em] leading-tight mt-4">Tỷ lệ hoàn thành</div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-100 rounded-[3.5rem] p-10 flex flex-col items-center justify-center text-center group hover:shadow-2xl transition-all duration-500 shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mb-8 border border-slate-100 shadow-inner group-hover:scale-110 transition-transform">
            <Layers className="h-8 w-8 text-blue-600" />
          </div>
          <h4 className="text-lg font-black text-[#0F172A] mb-4 uppercase tracking-tighter">Kho lưu trữ</h4>
          <p className="text-base text-slate-300 font-black mb-8 uppercase tracking-widest leading-relaxed">Truy cập dữ liệu các lớp học cũ</p>
          <button className="bg-slate-50 px-8 py-4 rounded-2xl text-base font-black text-[#0F172A] uppercase tracking-widest hover:bg-[#0F172A] hover:text-white transition-all shadow-sm active:scale-95 border border-slate-100">
            Khám phá
          </button>
        </div>
      </div>
    </div>

      {/* Create Class Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl relative z-10 overflow-hidden animate-zoom-in border border-slate-50">
            <div className="bg-[#0F172A] px-10 py-8 text-white flex justify-between items-center border-b border-white/5">
              <div>
                <p className="text-base font-black text-blue-400 uppercase tracking-[0.4em] mb-2">Hệ thống quản trị</p>
                <h3 className="text-2xl font-black tracking-tight">Thành lập <span className="text-blue-400">Lớp học phần</span></h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-white/10 rounded-2xl transition-all border border-transparent hover:border-white/5">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleCreateClass} className="p-10 space-y-8">
              <div className="space-y-6">
                <div>
                  <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Tên lớp học định danh</label>
                  <input 
                    type="text"
                    required
                    placeholder="VD: LẬP TRÌNH MẠNG - NHÓM 01"
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none uppercase placeholder:text-slate-200"
                    value={newClass.name}
                    onChange={e => setNewClass({...newClass, name: e.target.value})}
                  />
                </div>

                <div>
                  <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Lựa chọn học phần đào tạo</label>
                  <div className="relative">
                    <select 
                      required
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none appearance-none uppercase tracking-widest"
                      value={newClass.subject_id}
                      onChange={e => setNewClass({...newClass, subject_id: e.target.value})}
                    >
                      <option value="">-- CHỌN MÔN HỌC --</option>
                      {subjects.map(s => <option key={s.id} value={s.id}>{s.name.toUpperCase()} ({s.code})</option>)}
                    </select>
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
                      <ArrowRight size={14} className="rotate-90" />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Học kỳ</label>
                    <select 
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none"
                      value={newClass.semester}
                      onChange={e => setNewClass({...newClass, semester: e.target.value})}
                    >
                      <option>Học kỳ I</option>
                      <option>Học kỳ II</option>
                      <option>Học kỳ Hè</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Năm học</label>
                    <input 
                      type="text"
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none uppercase placeholder:text-slate-200"
                      value={newClass.academic_year}
                      onChange={e => setNewClass({...newClass, academic_year: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Phòng học (Room)</label>
                    <input 
                      type="text"
                      required
                      placeholder="VD: C.201"
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none uppercase placeholder:text-slate-200"
                      value={newClass.room}
                      onChange={e => setNewClass({...newClass, room: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-black text-slate-300 uppercase tracking-widest block mb-3">Lịch giảng dạy</label>
                    <input 
                      type="text"
                      required
                      placeholder="VD: THỨ 2 (7:00 - 11:30)"
                      className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-black text-[#0F172A] focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none uppercase placeholder:text-slate-200"
                      value={newClass.schedule}
                      onChange={e => setNewClass({...newClass, schedule: e.target.value})}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button 
                  type="submit" 
                  disabled={saving}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-5 rounded-2xl text-base font-black uppercase tracking-[0.2em] shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50 border border-blue-500"
                >
                  {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save className="h-4 w-4" />}
                  Khởi tạo lớp học
                </button>
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-10 py-5 border border-slate-100 rounded-2xl text-base font-black text-slate-400 hover:bg-slate-50 transition-all uppercase tracking-widest"
                >
                  Bỏ qua
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default TeacherClasses;
