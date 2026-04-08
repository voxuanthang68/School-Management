import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../services/api';
import { 
  Save, 
  Send, 
  ChevronLeft, 
  ChevronRight,
  Users, 
  CheckCircle2, 
  AlertCircle, 
  Calendar,
  X,
  Search,
  Filter,
  Download,
  FileText,
  RotateCcw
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

const GradeEntry = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [classInfo, setClassInfo] = useState(null);
  const [students, setStudents] = useState([]);
  const [grades, setGrades] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    fetchData();
  }, [classId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const classRes = await api.get(`/classes/${classId}`);
      setClassInfo(classRes.data);
      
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
      const studIds = classRes.data.student_ids || [];
      const classStudents = allStudents.filter(s => studIds.includes(s.id));
      
      setStudents(classStudents);
      
      classStudents.forEach(s => {
        if (!gradesData[s.id]) {
          gradesData[s.id] = { midterm: '', final: '', sub1: '', sub2: '', sub3: '', is_locked: false };
        }
      });
      setGrades(gradesData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGradeChange = (studentId, field, value) => {
    if (grades[studentId]?.is_locked) return;
    setGrades(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value
      }
    }));
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      const promises = students.map(st => {
        const payload = {
          student_id: st.id,
          class_id: classId,
          scores: {
            midterm: parseFloat(grades[st.id].midterm) || null,
            final: parseFloat(grades[st.id].final) || null,
            sub1: parseFloat(grades[st.id].sub1) || null,
            sub2: parseFloat(grades[st.id].sub2) || null,
            sub3: parseFloat(grades[st.id].sub3) || null,
          },
          is_locked: false
        };
        return api.post('/grades/', payload);
      });
      await Promise.all(promises);
      setLastSaved(new Date().toLocaleTimeString('vi-VN'));
    } catch (err) {
      alert("Lưu nháp thất bại");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn gửi duyệt điểm không? Sau khi gửi, điểm sẽ bị khóa.")) return;
    setSaving(true);
    try {
      await saveDraft();
      await api.post('/grades/lock', { class_id: classId });
      alert("Gửi duyệt điểm thành công!");
      navigate(`/teacher/classes/${classId}/grades`);
    } catch (err) {
      alert("Gửi duyệt thất bại");
    } finally {
      setSaving(false);
    }
  };

  const totalStudents = students.length;
  const enteredCount = students.filter(s => {
    const g = grades[s.id];
    return g && g.final !== '' && g.midterm !== '';
  }).length;

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-[#0F172A] rounded-full animate-spin"></div>
        <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Đang tải cấu hình...</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto space-y-10 animate-fade-in pb-32 min-h-screen pt-4">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-4">
        <div>
           <Link to={`/teacher/classes/${classId}/grades`} className="flex items-center gap-2 text-base font-black text-slate-400 hover:text-slate-900 transition-colors uppercase tracking-[0.3em] mb-4">
             <ChevronLeft className="h-4 w-4" /> Quay lại xem điểm
           </Link>
           <h1 className="text-4xl font-black text-[#0F172A] tracking-tight mb-2">Nhập điểm học phần</h1>
           <p className="text-slate-400 text-sm font-bold italic opacity-80 uppercase tracking-widest">
             Hệ thống tự động tính điểm tổng kết dựa trên trọng số môn học.
           </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="bg-white border border-slate-100 rounded-2xl px-6 py-4 flex items-center gap-4 shadow-sm">
             <div className="text-right">
               <p className="text-sm font-black text-slate-300 uppercase tracking-widest mb-1">Lớp học phần hiện tại</p>
               <p className="text-sm font-black text-[#0F172A]">{classInfo?.name} <span className="text-blue-500 ml-2">#{classId.slice(-6).toUpperCase()}</span></p>
             </div>
             <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 border border-slate-100 italic font-black text-sm">
               {classInfo?.academic_year?.slice(-2) || '24'}
             </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 px-4">
        <div className="bg-white rounded-[2.5rem] p-10 border border-slate-50 shadow-sm flex flex-col justify-between group hover:shadow-2xl transition-all duration-500">
           <p className="text-base font-black text-slate-400 uppercase tracking-widest mb-6">Tổng số sinh viên</p>
           <div className="flex items-center justify-between">
             <span className="text-5xl font-black text-[#0F172A] tracking-tighter">{totalStudents}</span>
             <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-100 group-hover:scale-110 transition-transform">
               <Users className="h-6 w-6" />
             </div>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 border border-slate-50 shadow-sm flex flex-col justify-between group hover:shadow-2xl transition-all duration-500">
           <p className="text-base font-black text-slate-400 uppercase tracking-widest mb-6">Đã nhập điểm</p>
           <div className="flex items-center gap-4">
             <span className="text-5xl font-black text-[#0F172A] tracking-tighter">{enteredCount}</span>
             <span className="text-slate-200 text-2xl font-black mb-1">/ {totalStudents}</span>
           </div>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 border border-slate-50 shadow-sm group hover:shadow-2xl transition-all duration-500">
           <p className="text-base font-black text-slate-400 uppercase tracking-widest mb-6">Trạng thái lớp</p>
           <div className="flex items-center gap-3">
             <span className="bg-blue-50 text-blue-600 px-6 py-3 rounded-2xl text-base font-black uppercase tracking-widest border border-blue-100 shadow-sm">
                Đang thực hiện
             </span>
           </div>
        </div>

        <div className="bg-[#0F172A] rounded-[2.5rem] p-10 border border-slate-800 shadow-2xl flex flex-col justify-between group">
           <p className="text-base font-black text-blue-400/60 uppercase tracking-widest mb-6">Hạn chốt nhập</p>
           <div className="flex items-center gap-4">
             <span className="text-3xl font-black text-white tracking-widest">15 <span className="text-blue-400 mx-1">/</span> 06</span>
             <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center text-red-400 border border-white/5">
                <AlertCircle className="h-5 w-5" />
             </div>
           </div>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] shadow-2xl shadow-slate-200/50 border border-slate-50 overflow-hidden mx-4 animate-slide-up">
        {/* Table Toolbar */}
        <div className="p-10 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-8 bg-slate-50/20">
           <div className="flex items-center gap-6 w-full md:w-auto">
             <button className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-slate-100 text-base font-black text-slate-500 shadow-sm hover:bg-slate-50 hover:text-blue-600 transition-all uppercase tracking-widest">
               <Filter className="h-4 w-4" /> Lọc danh sách
             </button>
             <p className="text-sm font-black text-slate-300 italic tracking-[0.1em] uppercase">
               * Trọng số chuẩn: CC (10%) | BT (20%) | GK (20%) | CK (50%)
             </p>
           </div>
           <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-1 md:w-80 group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
                <input 
                  type="text" 
                  placeholder="TÌM THEO MSSV, HỌ TÊN..."
                  className="w-full bg-white border border-slate-100 rounded-2xl pl-14 pr-6 py-4 text-base font-black uppercase tracking-[0.2em] focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 shadow-sm transition-all placeholder:text-slate-200"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <button className="p-4 hover:bg-slate-50 rounded-2xl text-slate-300 hover:text-blue-600 transition-colors border border-transparent hover:border-slate-100 shadow-sm hover:shadow-md bg-white">
                <Download className="h-5 w-5" />
              </button>
           </div>
        </div>

        {/* Entry Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-base font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-100">
                <th className="px-10 py-8 text-center w-24">STT</th>
                <th className="px-6 py-8 w-40">Mã Số</th>
                <th className="px-6 py-8">Hồ sơ Sinh viên</th>
                <th className="px-4 py-8 text-center text-blue-500">QT 1</th>
                <th className="px-4 py-8 text-center text-blue-500">QT 2</th>
                <th className="px-4 py-8 text-center text-blue-500">QT 3</th>
                <th className="px-4 py-8 text-center text-amber-500">Giữa Kỳ</th>
                <th className="px-4 py-8 text-center text-amber-500">Cuối Kỳ</th>
                <th className="px-8 py-8 text-center bg-slate-50/30 text-slate-900 border-x border-slate-50/50 w-36">Tổng Kết</th>
                <th className="px-10 py-8 text-center w-36">Xếp Loại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredStudents.map((s, idx) => {
                const total = calculateTotal(grades[s.id]);
                const letter = getLetterGrade(total);
                return (
                  <tr key={s.id} className="hover:bg-blue-50/30 transition-all duration-300 group">
                    <td className="px-10 py-6 text-center text-sm font-bold text-slate-200 group-hover:text-blue-300 transition-colors">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </td>
                    <td className="px-6 py-6">
                       <span className="bg-slate-50 text-slate-400 px-4 py-2 rounded-xl text-base font-black tracking-widest border border-slate-100 group-hover:bg-white group-hover:text-blue-600 transition-all shadow-sm">
                         {s.id.slice(-6).toUpperCase()}
                       </span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-5">
                        <div className="w-12 h-12 rounded-2xl border-2 border-white shadow-xl bg-white flex items-center justify-center text-sm font-black text-blue-600 overflow-hidden group-hover:scale-110 transition-transform">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${s.id}`} alt="avatar" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900 leading-none mb-2 uppercase tracking-tight">{s.name}</p>
                          <div className="flex items-center gap-2">
                             <span className="text-[11px] font-black bg-blue-50 text-blue-600 px-2 py-0.5 rounded-lg uppercase tracking-[0.2em] border border-blue-100">Đang thực hiện</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-6 text-center">
                      <input 
                        type="text"
                        className="w-16 h-14 bg-white border border-slate-100 rounded-2xl text-center font-black text-[#0F172A] shadow-inner focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all text-sm group-hover:bg-white"
                        value={grades[s.id]?.sub1 || ''}
                        onChange={e => handleGradeChange(s.id, 'sub1', e.target.value)}
                      />
                    </td>
                    <td className="px-4 py-6 text-center">
                      <input 
                        type="text"
                        className="w-16 h-14 bg-white border border-slate-100 rounded-2xl text-center font-black text-[#0F172A] shadow-inner focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all text-sm group-hover:bg-white"
                        value={grades[s.id]?.sub2 || ''}
                        onChange={e => handleGradeChange(s.id, 'sub2', e.target.value)}
                      />
                    </td>
                    <td className="px-4 py-6 text-center">
                      <input 
                        type="text"
                        className="w-16 h-14 bg-white border border-slate-100 rounded-2xl text-center font-black text-[#0F172A] shadow-inner focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all text-sm group-hover:bg-white"
                        value={grades[s.id]?.sub3 || ''}
                        onChange={e => handleGradeChange(s.id, 'sub3', e.target.value)}
                      />
                    </td>
                    <td className="px-4 py-6 text-center">
                      <input 
                        type="text"
                        className="w-16 h-14 bg-amber-50/30 border border-amber-100 rounded-2xl text-center font-black text-amber-600 shadow-inner focus:outline-none focus:ring-4 focus:ring-amber-500/5 focus:border-amber-200 transition-all text-sm group-hover:bg-amber-50/50"
                        value={grades[s.id]?.midterm || ''}
                        onChange={e => handleGradeChange(s.id, 'midterm', e.target.value)}
                      />
                    </td>
                    <td className="px-4 py-6 text-center">
                      <input 
                        type="text"
                        className={`w-16 h-14 border rounded-2xl text-center font-black shadow-inner focus:outline-none focus:ring-4 transition-all text-sm group-hover:shadow-md
                          ${grades[s.id]?.final === '' ? 'bg-slate-50 border-slate-100 text-slate-300 border-dashed' : 'bg-amber-50 border-amber-200 text-amber-700 focus:ring-amber-500/5 focus:border-amber-400'}`}
                        placeholder="--"
                        value={grades[s.id]?.final || ''}
                        onChange={e => handleGradeChange(s.id, 'final', e.target.value)}
                      />
                    </td>
                    <td className="px-8 py-6 text-center bg-slate-50/20 group-hover:bg-blue-50/20 transition-colors">
                       <span className={`text-lg font-black tracking-tighter ${
                         total === null ? 'text-slate-100' : 
                         parseFloat(total) < 4 ? 'text-red-500' :
                         parseFloat(total) < 8.5 ? 'text-blue-600' : 'text-blue-700'
                       }`}>
                          {total || '-'}
                       </span>
                    </td>
                    <td className="px-10 py-6 text-center">
                       <span className={`px-5 py-2.5 rounded-2xl border text-sm font-black shadow-sm tracking-[0.2em] transition-all
                        ${letter.includes('A') ? 'text-blue-600 bg-blue-50 border-blue-100 shadow-blue-50' :
                        letter.includes('B') ? 'text-indigo-600 bg-indigo-50 border-indigo-100 shadow-indigo-50' :
                        letter.includes('C') ? 'text-amber-600 bg-amber-50 border-amber-100 shadow-amber-50' :
                        letter.includes('D') ? 'text-slate-600 bg-slate-50 border-slate-100 shadow-slate-50' :
                        letter === '-' ? 'text-slate-100 bg-white border-slate-50' : 'text-red-500 bg-red-50 border-red-100 shadow-red-50'
                      }`}>
                        {letter}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="px-10 py-8 flex flex-col md:flex-row justify-between items-center bg-slate-50/20 text-base font-black text-slate-300 border-t border-slate-50 uppercase tracking-[0.3em]">
           <span>Bản ghi từ 01 - {filteredStudents.length} <span className="mx-2 text-slate-100">|</span> Tổng {totalStudents} sinh viên</span>
           <div className="flex gap-4">
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-200 hover:bg-white hover:text-blue-600 transition-all shadow-sm"><ChevronLeft size={16} /></button>
             <button className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-xl shadow-blue-900/20">1</button>
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-300 transition-colors font-black text-base">2</button>
             <button className="w-10 h-10 rounded-xl bg-white border border-slate-100 flex items-center justify-center text-slate-200 hover:bg-white hover:text-blue-600 transition-all shadow-sm"><ChevronRight size={16} /></button>
           </div>
        </div>
      </div>

      {/* Footer Submission Bar */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 w-[90%] max-w-6xl bg-[#0F172A] text-white rounded-[2.5rem] p-8 shadow-[0_35px_60px_-15px_rgba(15,23,42,0.4)] flex flex-col md:flex-row justify-between items-center gap-8 z-50 border border-slate-800 backdrop-blur-2xl bg-opacity-95 animate-slide-up">
         <div className="flex items-center gap-6">
            <div className="p-4 bg-blue-500/10 rounded-2xl border border-blue-500/20">
               <RotateCcw className="h-6 w-6 text-blue-400" />
            </div>
            <div>
               <p className="text-base font-black text-blue-400 uppercase tracking-[0.3em] mb-1">Trạng thái đồng bộ</p>
               <p className="text-sm font-bold text-white/40 italic">Đã tự động lưu nháp lúc <span className="text-white/80">{lastSaved || 'vừa xong'}</span></p>
            </div>
         </div>
         <div className="flex items-center gap-4 w-full md:w-auto">
            <button 
              onClick={saveDraft}
              disabled={saving}
              className="flex-1 md:flex-none px-12 py-5 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-black text-base transition-all uppercase tracking-[0.3em] active:scale-95 border border-white/10 disabled:opacity-50"
            >
              Lưu tạm thời
            </button>
            <button 
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 md:flex-none px-14 py-5 bg-blue-600 text-white rounded-2xl font-black text-base hover:bg-blue-700 shadow-2xl shadow-blue-500/30 transition-all flex items-center justify-center gap-4 uppercase tracking-[0.3em] active:scale-95 disabled:opacity-50 border border-blue-500"
            >
              <Send className="h-4 w-4 text-blue-200" /> Gửi duyệt điểm
            </button>
         </div>
      </div>
    </div>
  );
};

export default GradeEntry;
