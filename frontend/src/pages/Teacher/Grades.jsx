import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
  Save, 
  Lock, 
  FileText, 
  Download, 
  RotateCcw, 
  Unlock, 
  ChevronRight, 
  Search, 
  FileUp, 
  AlertTriangle,
  ChevronLeft,
  MoreVertical,
  TrendingUp,
  CheckCircle2,
  Clock,
  Layers,
  Users,
  Calendar,
  UserPlus,
  X,
  UserMinus,
  Plus,
  AlertCircle
} from 'lucide-react';

const calculateTotal = (scores) => {
  if (!scores) return null;
  const mt = parseFloat(scores.midterm) || 0;
  const fn = parseFloat(scores.final) || 0;
  let subTotal = 0;
  let subCount = 0;
  ['sub1', 'sub2', 'sub3'].forEach(sf => {
    if (scores[sf] !== undefined && scores[sf] !== null && scores[sf] !== '') {
      subTotal += parseFloat(scores[sf]);
      subCount++;
    }
  });
  if (mt === 0 && fn === 0 && subCount === 0) return null;
  const process = subCount > 0 ? subTotal / subCount : 0;
  const total = (process * 0.2) + (mt * 0.3) + (fn * 0.5);
  return total.toFixed(1);
};

const getLetterGrade = (total) => {
  if (total === null) return '-';
  const t = parseFloat(total);
  if (t >= 9.0) return 'A+';
  if (t >= 8.5) return 'A';
  if (t >= 8.0) return 'B+';
  if (t >= 7.0) return 'B';
  if (t >= 6.5) return 'C+';
  if (t >= 5.5) return 'C';
  if (t >= 5.0) return 'D+';
  if (t >= 4.0) return 'D';
  return 'F';
};

const TeacherGrades = () => {
  const { user } = useAuth();
  const { classId } = useParams();
  const navigate = useNavigate();
  const [classInfo, setClassInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Student management state
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [allGlobalStudents, setAllGlobalStudents] = useState([]);
  const [searchTermModal, setSearchTermModal] = useState('');
  const [tempStudentIds, setTempStudentIds] = useState([]);

  useEffect(() => {
    console.log("TeacherGrades mounted with classId:", classId);
    fetchData();
  }, [classId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const classRes = await api.get(`/classes/${classId}`);
      const classData = classRes.data;
      setClassInfo(classData);
      
      const gradesRes = await api.get(`/grades/class/${classId}`);
      const gradesData = {};
      
      if (Array.isArray(gradesRes.data)) {
        gradesRes.data.forEach(g => {
          if (g.student_id) {
            gradesData[g.student_id] = { ...g.scores, is_locked: g.is_locked };
          }
        });
      }

      const allStudRes = await api.get('/users/students');
      const allStudents = allStudRes.data || [];
      setAllGlobalStudents(allStudents);
      
      const studIds = classData.student_ids || [];
      const classStudents = allStudents.filter(s => {
        const studentId = String(s.id || s._id).trim();
        return studIds.some(sid => {
          const classStudentId = typeof sid === 'object' && sid?.$oid ? sid.$oid : String(sid).trim();
          return classStudentId === studentId;
        });
      });
      
      console.log("Debug Grades:", {
        classId,
        studIdsCount: studIds.length,
        allStudentsCount: allStudents.length,
        matchedCount: classStudents.length
      });

      setStudents(classStudents);
      
      classStudents.forEach(s => {
        if (!gradesData[s.id]) {
          gradesData[s.id] = { midterm: '', final: '', sub1: '', sub2: '', sub3: '', is_locked: false };
        }
      });
      
      setGrades(gradesData);
    } catch (err) {
      console.error("Error fetching data for TeacherGrades:", err);
    } finally {
      setLoading(false);
    }
  };

  const saveStudentChanges = async () => {
    console.log("DEBUG: saveStudentChanges called for classId:", classId);
    console.log("DEBUG: Payload tempStudentIds:", tempStudentIds);
    setSaving(true);
    try {
      // Using POST fallback to bypass potential PUT network issues
      const resp = await api.post(`/classes/${classId}/students-update`, { student_ids: tempStudentIds });
      console.log("DEBUG: Save students response:", resp.data);
      await fetchData();
      setIsStudentModalOpen(false);
      alert("Cập nhật danh sách sinh viên thành công!");
    } catch (err) {
      console.error("DEBUG: Save students ERROR:", err);
      if (err.response) {
        console.error("DEBUG: Error response data:", err.response.data);
        console.error("DEBUG: Error response status:", err.response.status);
      }
      alert("Cập nhật thất bại: " + (err.response?.data?.detail || err.message));
    } finally {
      setSaving(false);
    }
  };

  const toggleStudent = (sid) => {
    setTempStudentIds(prev => 
      prev.includes(sid) ? prev.filter(id => id !== sid) : [...prev, sid]
    );
  };

  const addAllFiltered = () => {
    const filteredIds = allGlobalStudents
      .filter(s => 
        s.name.toLowerCase().includes(searchTermModal.toLowerCase()) || 
        s.id.toLowerCase().includes(searchTermModal.toLowerCase())
      )
      .map(s => s.id);
    
    setTempStudentIds(prev => {
      const newSet = new Set([...prev, ...filteredIds]);
      return Array.from(newSet);
    });
  };



  const handleExportExcel = async () => {
    try {
      const response = await api.get(`/grades/export/xlsx/${classId}`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `BangDiem_${classInfo?.name || classId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error("Export failed:", err);
      alert("Xuất file thất bại");
    }
  };

  const anyLocked = Object.values(grades).some(g => g.is_locked);
  
  // Stats Calculation
  const totalStudents = students.length;
  const completedCount = students.filter(s => {
    const g = grades[s.id];
    return g && g.final !== '' && g.midterm !== '';
  }).length;
  const completionRate = totalStudents > 0 ? Math.round((completedCount / totalStudents) * 100) : 0;
  
  const allTotals = students.map(s => parseFloat(calculateTotal(grades[s.id]))).filter(t => !isNaN(t));
  const avgGrade = allTotals.length > 0 ? (allTotals.reduce((a, b) => a + b, 0) / allTotals.length).toFixed(1) : '0.0';

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <div className="max-w-[1400px] mx-auto space-y-8 animate-fade-in pb-12">
      {/* Breadcrumbs */}
      <nav className="flex items-center text-sm font-medium text-slate-400">
        <Link to="/teacher/classes" className="hover:text-primary-600 transition-colors">Danh sách lớp</Link>
        <ChevronRight className="h-4 w-4 mx-2" />
        <span className="text-slate-600">Chi tiết lớp & Nhập điểm</span>
      </nav>

      {/* Main Header Banner */}
      <div className="bg-[#0F172A] rounded-[2.5rem] p-10 md:p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] -mr-64 -mt-64 animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-[80px] -ml-48 -mb-48"></div>
        
        <div className="relative z-10 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-10">
          <div className="space-y-6">
            <div className="flex items-center gap-3 text-base font-black text-blue-400 uppercase tracking-wide mb-2">
               <Layers className="h-4 w-4" /> Hệ thống quản lý học phần
            </div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight max-w-3xl">
              {classInfo?.subject_name ? `${classInfo.subject_name}` : 'Đang tải...'}
              <span className="block text-xl md:text-2xl text-white/40 mt-2 font-bold italic tracking-normal">
                 Lớp: {classInfo?.name || '---'}
              </span>
            </h1>
            <div className="flex flex-wrap gap-4">
              <span className="bg-white/5 backdrop-blur-xl px-5 py-2 rounded-[1.25rem] text-base font-black uppercase tracking-wide flex items-center gap-3 border border-white/10 hover:bg-white/10 transition-colors">
                <Users className="h-4 w-4 text-blue-400" /> {totalStudents} Sinh viên
              </span>
              <span className="bg-white/5 backdrop-blur-xl px-5 py-2 rounded-[1.25rem] text-base font-black uppercase tracking-wide flex items-center gap-3 border border-white/10 hover:bg-white/10 transition-colors">
                <Calendar className="h-4 w-4 text-amber-400" /> {classInfo?.academic_year || '2023-2024'}
              </span>
              <span className="bg-white/5 backdrop-blur-xl px-5 py-2 rounded-[1.25rem] text-base font-black uppercase tracking-wide flex items-center gap-3 border border-white/10 hover:bg-white/10 transition-colors text-blue-300">
                Mã lớp: {classId.slice(-6).toUpperCase()}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full xl:w-auto">
            <button 
              onClick={() => navigate(`/teacher/classes/${classId}/grade-entry`)}
              className="flex-1 xl:flex-none group bg-white hover:bg-slate-100 text-[#0F172A] px-10 py-5 rounded-[1.5rem] font-black transition-all flex items-center justify-center gap-4 shadow-2xl shadow-blue-900/20 active:scale-95 leading-none text-sm uppercase tracking-wide"
            >
              <Plus className="h-5 w-5 text-blue-600 group-hover:rotate-90 transition-transform duration-500" />
              Cập nhật điểm
            </button>
            <button className="bg-white/5 hover:bg-white/10 p-5 rounded-[1.5rem] transition-all border border-white/10 backdrop-blur-md">
              <MoreVertical className="h-6 w-6 text-white/60" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-50 group hover:shadow-2xl transition-all duration-700 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 mb-10">
               <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-100">
                 <CheckCircle2 className="h-6 w-6" />
               </div>
               <p className="text-base font-black text-slate-400 uppercase tracking-wide">Tiến độ nhập điểm</p>
            </div>
            <div className="flex items-end gap-3 mb-6">
              <span className="text-5xl font-black text-slate-900 tracking-tighter">{completionRate}%</span>
              <span className="text-lg font-bold text-slate-300 mb-1">hoàn tất</span>
            </div>
          </div>
          <div className="w-full bg-slate-50 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-100">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-1000 ease-out shadow-lg shadow-blue-100" 
              style={{ width: `${completionRate}%` }}
            ></div>
          </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-50 group hover:shadow-2xl transition-all duration-700 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-4 mb-10">
               <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 border border-amber-100">
                 <TrendingUp className="h-6 w-6" />
               </div>
               <p className="text-base font-black text-slate-400 uppercase tracking-wide">Hiệu suất học tập</p>
            </div>
            <div className="flex items-center gap-4 mb-6">
              <span className="text-5xl font-black text-slate-900 tracking-tighter">{avgGrade}</span>
              <div className="flex flex-col">
                 <span className="text-emerald-500 text-base font-black flex items-center uppercase tracking-wide">
                   +0.2 <TrendingUp className="h-3 w-3 ml-1" />
                 </span>
                 <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wide">vs K64</span>
              </div>
            </div>
          </div>
          <div className="flex gap-1.5 h-8">
             {[30, 45, 35, 70, 60, 85, 100].map((h, i) => (
               <div key={i} className="flex-1 bg-slate-50 group-hover:bg-amber-50 rounded-md transition-colors" style={{ height: `${h}%` }}>
                  <div className="w-full bg-slate-100 group-hover:bg-amber-200/50 rounded-md" style={{ height: `${h}%` }}></div>
               </div>
             ))}
          </div>
        </div>

        <div className="bg-[#f8fafc] rounded-[2.5rem] p-10 border border-slate-100 flex items-center gap-8 shadow-sm group hover:bg-white hover:shadow-2xl transition-all duration-700">
          <div className="bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200 border border-slate-50 group-hover:scale-110 transition-transform duration-500">
            <AlertTriangle className="h-8 w-8 text-red-500 animate-pulse" />
          </div>
          <div className="flex-1">
            <h4 className="text-base font-black text-slate-400 uppercase tracking-normal mb-2">Hành động cần thiết</h4>
            <p className="text-sm text-slate-900 leading-tight font-black uppercase tracking-tight">
               <span className="text-red-500 text-lg mr-1">{totalStudents - completedCount}</span> học sinh
               <span className="block text-base font-bold text-slate-400 mt-1 lowercase italic tracking-normal">Chưa có kết quả cuối kỳ</span>
            </p>
            <button className="text-sm font-black text-blue-600 mt-4 uppercase tracking-normal hover:text-blue-700 transition-all flex items-center gap-2">
               Gửi thông báo nhắc nhở <ChevronRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-[3.5rem] shadow-2xl shadow-slate-200/50 border border-slate-50 overflow-hidden animate-slide-up">
        <div className="px-12 py-10 border-b border-slate-50 flex flex-col xl:flex-row justify-between items-center gap-8 bg-white/50 backdrop-blur-xl">
           <div className="flex flex-col md:flex-row items-center gap-8 w-full xl:w-auto">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight whitespace-nowrap">Danh sách điểm</h2>
              <div className="relative group w-full md:w-80">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="MSSV, Họ tên hoặc lớp..." 
                  className="w-full bg-slate-50 border border-slate-100 rounded-[1.5rem] pl-14 pr-6 py-4 text-sm font-black uppercase tracking-wide focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 shadow-inner transition-all placeholder:text-slate-300"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
           </div>

          <div className="flex flex-wrap items-center justify-center gap-8">
            <button 
              onClick={handleExportExcel}
              className="flex items-center gap-3 text-base font-black text-slate-400 hover:text-blue-600 transition-all uppercase tracking-wide border-b-2 border-transparent hover:border-blue-600 pb-1"
            >
              <Download className="h-4 w-4" /> Xuất Excel
            </button>
            <button 
              onClick={() => {
                setTempStudentIds(classInfo?.student_ids || []);
                setIsStudentModalOpen(true);
              }}
              className="flex items-center gap-3 text-base font-black text-slate-400 hover:text-blue-600 transition-all uppercase tracking-wide border-b-2 border-transparent hover:border-blue-600 pb-1"
            >
              <UserPlus className="h-4 w-4" /> Quản lý SV
            </button>
            <div className="h-8 w-px bg-slate-100 hidden md:block"></div>
            <button 
              disabled={user?.role !== 'admin'}
              className="flex items-center gap-3 bg-slate-50 text-slate-400 px-6 py-3 rounded-2xl text-base font-black uppercase tracking-wide hover:bg-slate-100 transition-all disabled:opacity-30 border border-slate-100"
            >
              <Lock className="h-4 w-4" /> Mở khóa (Admin)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-base font-black text-slate-400 uppercase tracking-wide border-b border-slate-100">
                <th className="px-12 py-8 text-center w-28">STT</th>
                <th className="px-8 py-8 w-40">Mã SV</th>
                <th className="px-8 py-8">Thông tin Sinh viên</th>
                <th className="px-4 py-8 text-center w-20 text-blue-500">QT 1</th>
                <th className="px-4 py-8 text-center w-20 text-blue-500">QT 2</th>
                <th className="px-4 py-8 text-center w-20 text-blue-500">QT 3</th>
                <th className="px-4 py-8 text-center w-24 text-amber-500">Giữa Kỳ</th>
                <th className="px-4 py-8 text-center w-24 text-amber-500">Cuối Kỳ</th>
                <th className="px-10 py-8 text-center w-36 bg-slate-50/30 text-slate-900 border-x border-slate-50/50">Tổng Kết</th>
                <th className="px-12 py-8 text-center w-40">Xếp Loại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredStudents.map((s, idx) => {
                const total = calculateTotal(grades[s.id]);
                const letter = getLetterGrade(total);
                const isLocked = grades[s.id]?.is_locked;
                
                return (
                  <tr key={s.id} className="hover:bg-blue-50/30 transition-all duration-300 group">
                    <td className="px-12 py-8 text-center text-sm font-bold text-slate-300 group-hover:text-blue-300 transition-colors">
                       {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </td>
                    <td className="px-8 py-8">
                       <span className="bg-slate-50 text-slate-500 px-3 py-1.5 rounded-xl text-base font-black tracking-wide border border-slate-100 group-hover:bg-white group-hover:text-blue-600 transition-all shadow-sm">
                          {s.id.slice(-6).toUpperCase()}
                       </span>
                    </td>
                    <td className="px-8 py-8">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 rounded-2xl border-2 border-white shadow-xl bg-white flex items-center justify-center text-sm font-black text-blue-600 overflow-hidden group-hover:scale-110 transition-transform">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${s.id}`} alt="avatar" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 leading-none mb-2 uppercase tracking-tight">{s.name}</p>
                          <div className="flex items-center gap-2">
                             {isLocked ? (
                               <span className="text-[11px] font-black bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded-lg uppercase tracking-normal border border-emerald-100">Đã chốt</span>
                             ) : (
                               <span className="text-[11px] font-black bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg uppercase tracking-normal border border-blue-100">Đang nhập</span>
                             )}
                          </div>
                        </div>
                      </div>
                    </td>
                    {['sub1', 'sub2', 'sub3'].map(field => (
                      <td key={field} className="px-4 py-8 text-center text-sm font-black text-slate-400 group-hover:text-slate-600 transition-colors">
                        {grades[s.id]?.[field] || '-'}
                      </td>
                    ))}
                    {['midterm', 'final'].map(field => (
                      <td key={field} className="px-4 py-8 text-center text-sm font-black text-slate-900">
                         {grades[s.id]?.[field] || (
                           <span className="text-slate-200">--</span>
                         )}
                      </td>
                    ))}
                    <td className="px-10 py-8 text-center bg-slate-50/20 group-hover:bg-blue-50/20 transition-colors">
                       <span className="text-lg font-black text-slate-900">{total !== null ? total : '-'}</span>
                    </td>
                    <td className="px-12 py-8 text-center">
                       <span className={`px-5 py-2.5 rounded-2xl border text-sm font-black shadow-sm tracking-normal
                        ${letter.includes('A') ? 'text-blue-600 bg-blue-50 border-blue-100 shadow-blue-50' :
                        letter.includes('B') ? 'text-indigo-600 bg-indigo-50 border-indigo-100 shadow-indigo-50' :
                        letter.includes('C') ? 'text-amber-600 bg-amber-50 border-amber-100 shadow-amber-50' :
                        letter.includes('D') ? 'text-slate-600 bg-slate-50 border-slate-100 shadow-slate-50' :
                        letter === '-' ? 'text-slate-200 bg-white border-slate-50' : 'text-red-500 bg-red-50 border-red-100 shadow-red-50'
                      }`}>
                        {letter}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {filteredStudents.length === 0 && (
            <div className="p-32 text-center">
              <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 border border-slate-100">
                 <AlertCircle className="h-10 w-10 text-slate-200" />
              </div>
              <p className="text-sm font-black text-slate-300 uppercase tracking-wide italic">Không tìm thấy kết quả phù hợp</p>
            </div>
          )}
        </div>
        
        <div className="px-12 py-8 border-t border-slate-50 bg-slate-50/30 flex flex-col md:flex-row justify-between items-center gap-6">
           <span className="text-base font-black text-slate-400 uppercase tracking-wide">Hiển thị {filteredStudents.length} / {totalStudents} hồ sơ sinh viên</span>
           <div className="flex gap-3">
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:bg-white hover:text-blue-600 hover:shadow-lg transition-all"><ChevronLeft size={16} /></button>
             <button className="w-10 h-10 rounded-xl bg-[#0F172A] text-white font-black text-sm shadow-xl shadow-blue-900/20">1</button>
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:bg-white hover:text-blue-600 hover:shadow-lg transition-all font-black text-sm">2</button>
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-400 hover:bg-white hover:text-blue-600 hover:shadow-lg transition-all"><ChevronRight size={16} /></button>
           </div>
        </div>
      </div>
      {/* Diagnostic Overlay (Visible for debugging) */}
      <div className="text-base text-slate-300 font-mono mt-8 p-4 border border-dashed border-slate-200 rounded-lg">
        DEBUG: ClassID: {classId} | StudIds: {classInfo?.student_ids?.length || 0} | MatchedStudents: {students.length} | GradesObjSize: {Object.keys(grades).length}
      </div>
    </div>

      {/* Student Management Modal */}
      {isStudentModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-fade-in" onClick={() => setIsStudentModalOpen(false)}></div>
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden animate-zoom-in h-[85vh] flex flex-col">
            <div className="bg-[#0F172A] px-10 py-8 text-white flex justify-between items-center relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
               <div className="relative z-10">
                 <h3 className="text-2xl font-black tracking-tight mb-1 uppercase tracking-wide">Danh sách sinh viên</h3>
                 <p className="text-base text-blue-400/60 font-black uppercase tracking-wide">{classInfo?.name}</p>
               </div>
               <button onClick={() => setIsStudentModalOpen(false)} className="relative z-10 p-3 bg-white/5 hover:bg-white/10 rounded-2xl transition-all border border-white/10">
                 <X className="h-6 w-6 text-white/40" />
               </button>
            </div>
            
            <div className="p-10 pb-6 flex items-center gap-5">
              <div className="relative group flex-1">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="TÌM KIẾM SINH VIÊN..." 
                  className="w-full bg-slate-50/50 border border-slate-100 rounded-[1.5rem] pl-16 pr-6 py-5 text-base font-black uppercase tracking-normal text-slate-700 shadow-inner focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all placeholder:text-slate-300"
                  value={searchTermModal}
                  onChange={e => setSearchTermModal(e.target.value)}
                />
              </div>
              <button 
                onClick={addAllFiltered}
                className="bg-blue-50 text-blue-600 px-8 py-5 rounded-[1.5rem] text-base font-black uppercase tracking-normal hover:bg-blue-600 hover:text-white transition-all shadow-lg shadow-blue-100 border border-blue-100"
              >
                Ghi danh lọc
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-10 py-4 custom-scrollbar">
              <div className="grid grid-cols-1 gap-4 pb-8">
                {allGlobalStudents
                  .filter(s => 
                    s.name.toLowerCase().includes(searchTermModal.toLowerCase()) || 
                    s.id.toLowerCase().includes(searchTermModal.toLowerCase())
                  )
                  .map(s => {
                    const isAdded = tempStudentIds.includes(s.id);
                    return (
                      <div 
                        key={s.id} 
                        onClick={() => toggleStudent(s.id)}
                        className={`flex items-center justify-between p-6 rounded-[2rem] border-2 transition-all duration-300 cursor-pointer group
                          ${isAdded ? 'border-blue-500 bg-blue-50 shadow-xl shadow-blue-900/5' : 'border-slate-50 bg-white hover:border-blue-200 hover:shadow-lg'}`}
                      >
                        <div className="flex items-center gap-5">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg shadow-sm border transition-all
                            ${isAdded ? 'bg-blue-600 text-white border-blue-500 group-hover:scale-110' : 'bg-slate-50 text-slate-300 border-slate-100 group-hover:bg-blue-50'}`}>
                            {s.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-800 uppercase tracking-tight mb-1">{s.name}</p>
                            <p className="text-sm font-black text-slate-400 uppercase tracking-wide">{s.id.slice(-6).toUpperCase()}</p>
                          </div>
                        </div>
                        {isAdded ? (
                          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 border border-blue-200">
                             <CheckCircle2 className="h-5 w-5" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-200 group-hover:bg-blue-50 group-hover:text-blue-300 border border-slate-100 transition-colors">
                             <Plus className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                    );
                  })
                }
              </div>
            </div>

            <div className="p-10 border-t border-slate-50 bg-slate-50/5 backdrop-blur-md flex gap-5">
              <button 
                onClick={saveStudentChanges}
                disabled={saving}
                className="flex-1 bg-[#0F172A] hover:bg-slate-800 text-white py-5 rounded-[1.5rem] text-base font-black uppercase tracking-wide shadow-2xl shadow-blue-900/20 transition-all active:scale-95 flex items-center justify-center gap-4 disabled:opacity-50"
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  <>
                    <Save className="h-5 w-5 text-blue-400" />
                    Lưu cấu hình ({tempStudentIds.length})
                  </>
                )}
              </button>
              <button 
                onClick={() => setIsStudentModalOpen(false)}
                className="px-10 py-5 border border-slate-200 rounded-[1.5rem] text-base font-black uppercase tracking-wide text-slate-400 hover:bg-white hover:text-slate-900 transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TeacherGrades;
