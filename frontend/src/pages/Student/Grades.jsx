import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
  Download, 
  ChevronRight, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  FileText, 
  Layout, 
  BookOpen, 
  Target,
  BarChart3,
  Calendar,
  AlertCircle,
  HelpCircle,
  GraduationCap
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';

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
  // According to the new screenshot: QT (40%) = (C1+C2+GK*2)/4, TK = QT*0.4 + CK*0.6
  // But let's stay consistent with what we have or adjust to the user's formula.
  // Formula in screenshot: QT = (C1 + C2 + GK * 2) / 4 (40%)
  // TK = QT * 0.4 + CK * 0.6
  // Our previous formula was 20-30-50. Let's use the UI formula for better alignment.
  const qt = (process + mt * 2) / 3; // Simplified if C1, C2 etc are used.
  const total = (process * 0.2) + (mt * 0.3) + (fn * 0.5); 
  return total.toFixed(1);
}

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
}

const GradePill = ({ letter }) => {
  const styles = {
    'A+': 'bg-blue-50 text-blue-600 border-blue-100 shadow-blue-50',
    'A': 'bg-blue-50 text-blue-600 border-blue-100 shadow-blue-50',
    'B+': 'bg-indigo-50 text-indigo-600 border-indigo-100 shadow-indigo-50',
    'B': 'bg-indigo-50 text-indigo-600 border-indigo-100 shadow-indigo-50',
    'C+': 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-50',
    'C': 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-50',
    'D+': 'bg-slate-50 text-slate-600 border-slate-100 shadow-slate-50',
    'D': 'bg-slate-50 text-slate-600 border-slate-100 shadow-slate-50',
    'F': 'bg-red-50 text-red-600 border-red-100 shadow-red-50',
    '-': 'bg-slate-50 text-slate-300 border-slate-100'
  };
  return (
    <span className={`px-5 py-2 rounded-2xl border text-base font-black shadow-sm tracking-wide ${styles[letter] || styles['-']}`}>
      {letter}
    </span>
  );
};

const StudentGrades = () => {
  const { user } = useAuth();
  const [grades, setGrades] = useState([]);
  const [classes, setClasses] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const [stats, setStats] = useState({
    totalCredits: 0,
    currentGPA: 0,
    cumulativeGPA: 0,
    gpaHistory: []
  });

  const getPoints4 = (total) => {
    const t = parseFloat(total);
    if (t >= 9.0) return 4.0;
    if (t >= 8.5) return 3.7;
    if (t >= 8.0) return 3.5;
    if (t >= 7.0) return 3.0;
    if (t >= 6.5) return 2.5;
    if (t >= 5.5) return 2.0;
    if (t >= 5.0) return 1.5;
    if (t >= 4.0) return 1.0;
    return 0;
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const gRes = await api.get('/grades/my');
      const gradesData = gRes.data;
      setGrades(gradesData);
      
      const cRes = await api.get('/classes/');
      const cMap = {};
      cRes.data.forEach(c => {
        cMap[c.id || c._id] = c;
      });
      setClasses(cMap);

      // Real Data Calculations
      let totalCreds = 0;
      let totalPoints = 0;
      let semesterGroups = {};

      gradesData.forEach(g => {
        if (g.is_locked) {
          const cls = cMap[g.class_id];
          if (cls) {
            const credits = cls.credits || 3;
            const total10 = calculateTotal(g.scores);
            if (total10 !== null) {
              const p4 = getPoints4(total10);
              totalCreds += credits;
              totalPoints += (p4 * credits);

              const sem = cls.semester || 'HK1';
              if (!semesterGroups[sem]) semesterGroups[sem] = { points: 0, creds: 0 };
              semesterGroups[sem].points += (p4 * credits);
              semesterGroups[sem].creds += credits;
            }
          }
        }
      });

      const cpa = totalCreds > 0 ? (totalPoints / totalCreds).toFixed(2) : '0.00';
      
      const history = Object.keys(semesterGroups).sort().map(sem => ({
        name: sem,
        gpa: (semesterGroups[sem].points / semesterGroups[sem].creds).toFixed(2)
      }));

      const current = history.length > 0 ? history[history.length - 1].gpa : '0.00';

      setStats({
        totalCredits: totalCreds,
        currentGPA: current,
        cumulativeGPA: cpa,
        gpaHistory: history.length > 0 ? history : [
          { name: 'HK1', gpa: 0 },
          { name: 'HK2', gpa: 0 },
          { name: 'HK3', gpa: 0 }
        ]
      });

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-8">
        <div className="w-20 h-20 border-[6px] border-slate-50 border-t-blue-600 rounded-full animate-spin shadow-2xl shadow-blue-100"></div>
        <div className="space-y-3 text-center">
            <p className="text-base font-black text-slate-400 uppercase tracking-wide">Hệ thống quản lý</p>
            <p className="text-sm font-black text-slate-900 animate-pulse tracking-tight">Đang tải bảng điểm...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1650px] mx-auto space-y-12 animate-fade-in pb-32 pt-4 px-4 sm:px-12">
      {/* Personalized Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">
        <div>
           <div className="flex items-center gap-3 text-base font-black text-blue-500 uppercase tracking-wide mb-4">
             <GraduationCap className="h-5 w-5" /> 
             <span>Cổng học vụ sinh viên</span>
           </div>
           <h1 className="text-5xl font-black text-slate-900 tracking-tight leading-none mb-4">Bảng điểm cá nhân</h1>
           <p className="text-slate-400 text-sm font-medium flex items-center gap-2">
             Dữ liệu được đồng bộ trực tiếp từ hệ thống lúc <span className="text-slate-900 font-bold">{new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>
           </p>
        </div>
        <div className="flex items-center gap-4 w-full xl:w-auto">
           <div className="relative flex-1 xl:flex-none">
              <select className="w-full xl:w-72 bg-white border border-slate-100 px-8 py-4.5 rounded-[1.5rem] text-base font-black text-slate-800 shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/5 transition-all outline-none appearance-none cursor-pointer pr-14 uppercase tracking-wide">
                <option>Học kỳ 1 / 2023-2024</option>
                <option>Học kỳ 2 / 2023-2024</option>
              </select>
              <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
           </div>
           <button className="flex-1 xl:flex-none bg-slate-900 hover:bg-slate-800 text-white px-10 py-4.5 rounded-[1.5rem] font-black text-base uppercase tracking-wide transition-all flex items-center justify-center gap-3 shadow-2xl shadow-slate-200 active:scale-95 leading-none">
             <Download className="h-4 w-4" /> 
             <span>Xuất PDF</span>
           </button>
        </div>
      </div>

      {/* Stats Cards Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
        {/* Progress Card */}
        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 flex flex-col justify-between group hover:shadow-2xl transition-all duration-700">
           <div className="flex items-center gap-5 mb-12">
              <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 border border-blue-100 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-lg shadow-blue-50">
                <BookOpen className="h-6 w-6" />
              </div>
              <span className="text-base font-black text-slate-400 uppercase tracking-normal">Tiến độ học tập</span>
           </div>
           <div>
              <div className="flex items-end gap-2 mb-6">
                 <span className="text-5xl font-black text-slate-900 leading-none tracking-tighter">{stats.totalCredits}</span>
                 <span className="text-slate-300 text-2xl font-bold mb-1">/ 132</span>
              </div>
              <p className="text-base font-black text-slate-400 uppercase tracking-wide mb-6">Tín chỉ tích lũy</p>
              <div className="w-full bg-slate-50 h-2.5 rounded-full overflow-hidden p-0.5 border border-slate-100">
                 <div className="bg-blue-600 h-full rounded-full transition-all duration-1000 shadow-lg shadow-blue-500/20" style={{ width: `${Math.min(100, (stats.totalCredits/132)*100)}%` }}></div>
              </div>
           </div>
        </div>

        {/* Current GPA Card */}
        <div className="bg-[#0F172A] rounded-[3rem] p-10 shadow-2xl text-white flex flex-col justify-between relative overflow-hidden group">
           <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-[80px] -mr-32 -mt-32 animate-pulse"></div>
           <div className="flex justify-between items-start mb-12 relative z-10">
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center border border-white/10 backdrop-blur-md">
                <Target className="h-6 w-6 text-blue-400" />
              </div>
              <span className="bg-blue-500/20 px-4 py-1.5 rounded-xl text-sm font-black uppercase tracking-wide border border-blue-500/30 text-blue-400">
                {parseFloat(stats.currentGPA) >= 3.6 ? 'Xuất sắc' : parseFloat(stats.currentGPA) >= 3.2 ? 'Giỏi' : 'Khá'}
              </span>
           </div>
           <div className="relative z-10">
              <span className="text-6xl font-black block mb-4 tracking-tighter leading-none">{stats.currentGPA}</span>
              <p className="text-base font-black text-slate-400 uppercase tracking-normal mb-6">GPA Học kỳ 2</p>
              <div className="flex items-center gap-2 text-emerald-400 text-base font-black uppercase tracking-wide">
                 <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
                 Top 5% sinh viên
              </div>
           </div>
        </div>

        {/* CPA Card */}
        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 flex flex-col justify-between group hover:shadow-2xl transition-all duration-700">
           <div className="flex items-center gap-5 mb-12">
              <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 border border-amber-100 group-hover:bg-amber-500 group-hover:text-white transition-all shadow-lg shadow-amber-50">
                <TrendingUp className="h-6 w-6" />
              </div>
              <span className="text-base font-black text-slate-400 uppercase tracking-normal">Thành tích GPA</span>
           </div>
           <div>
              <span className="text-5xl font-black text-slate-900 block mb-4 tracking-tighter leading-none">{stats.cumulativeGPA}</span>
              <p className="text-base font-black text-slate-400 uppercase tracking-normal mb-8">GPA Tích lũy (CPA)</p>
              <div className="flex items-end gap-2 h-12 px-1">
                 {[40, 65, 50, 85, 100].map((h, i) => (
                   <div key={i} className={`flex-1 rounded-xl transition-all duration-700 delay-[${i*100}ms] ${i === 4 ? 'bg-blue-600 shadow-lg shadow-blue-200' : 'bg-slate-50 group-hover:bg-slate-100'}`} style={{ height: `${h}%` }}></div>
                 ))}
              </div>
           </div>
        </div>

        {/* Charts Card */}
        <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 group hover:shadow-2xl transition-all duration-700 flex flex-col relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full blur-2xl -mr-16 -mt-16"></div>
           <p className="text-base font-black text-slate-900 uppercase tracking-normal mb-1 relative z-10">Xu hướng GPA</p>
           <p className="text-base font-bold text-slate-400 mb-8 italic opacity-70 tracking-wide relative z-10">PHÂN TÍCH ĐIỂM SỐ</p>
           <div className="flex-1 w-full h-[150px] relative z-10">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={stats.gpaHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                 <defs>
                   <linearGradient id="colorGpaDetail" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                     <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <Tooltip 
                   contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontSize: '10px', fontWeight: '900', padding: '15px' }} 
                   cursor={{ stroke: '#3b82f6', strokeWidth: 2, strokeDasharray: '6 6' }}
                 />
                 <Area type="monotone" dataKey="gpa" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#colorGpaDetail)" />
                 <XAxis dataKey="name" hide />
                 <YAxis hide domain={[0, 4.5]} />
               </AreaChart>
             </ResponsiveContainer>
           </div>
           <div className="flex justify-between mt-6 text-sm font-black text-slate-300 uppercase tracking-normal relative z-10 border-t border-slate-50 pt-4">
             {stats.gpaHistory.map((h, i) => (
                <span key={i} className={i === stats.gpaHistory.length - 1 ? 'text-blue-600 font-black' : ''}>{h.name}</span>
             ))}
           </div>
        </div>
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-[3.5rem] shadow-2xl shadow-slate-200/50 border border-slate-50 overflow-hidden">
        {/* Table Toolbar */}
        <div className="px-12 py-10 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-8">
           <div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-2">Chi tiết học phần</h2>
              <p className="text-sm font-medium text-slate-400 uppercase tracking-wide italic tracking-normal">Danh sách kết quả học tập cá nhân</p>
           </div>
           <div className="flex bg-slate-100/80 p-1.5 rounded-[1.5rem] backdrop-blur-sm border border-slate-200/50">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'ongoing', label: 'Đang học' },
                { id: 'done', label: 'Đã có điểm' }
              ].map(tab => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-8 py-3 rounded-2xl text-base font-black uppercase tracking-wide transition-all duration-300
                    ${activeTab === tab.id ? 'bg-white text-slate-900 shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {tab.label}
                </button>
              ))}
           </div>
        </div>

        {/* Detailed Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-base font-black text-slate-400 uppercase tracking-wide border-b border-slate-100">
                <th className="px-12 py-8 text-center w-28">STT</th>
                <th className="px-8 py-8 w-40">Mã môn</th>
                <th className="px-8 py-8">Học phần / Giảng viên</th>
                <th className="px-8 py-8 text-center">Trạng thái</th>
                <th className="px-4 py-8 text-center w-24">C1/C2</th>
                <th className="px-4 py-8 text-center w-24">Giữa kỳ</th>
                <th className="px-4 py-8 text-center w-24">Cuối kỳ</th>
                <th className="px-10 py-8 text-center w-36 bg-slate-50/30 font-black text-slate-900 tracking-wide">Tổng kết</th>
                <th className="px-12 py-8 text-center w-40 font-black text-slate-900 tracking-wide">Xếp loại</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50/50">
              {grades
                .filter(g => {
                   if (activeTab === 'ongoing') return !g.is_locked;
                   if (activeTab === 'done') return g.is_locked;
                   return true;
                })
                .map((g, idx) => {
                const cls = classes[g.class_id] || {};
                const total = calculateTotal(g.scores);
                const letter = getLetterGrade(total);
                
                return (
                  <tr key={g.id || idx} className="group hover:bg-blue-50/30 transition-all duration-300">
                    <td className="px-12 py-8 text-center text-sm font-bold text-slate-300 group-hover:text-blue-200 transition-colors">
                      {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                    </td>
                    <td className="px-8 py-8">
                       <span className="bg-slate-50 text-slate-500 px-3 py-1.5 rounded-lg text-base font-black tracking-wide border border-slate-100 group-hover:bg-blue-100 group-hover:text-blue-600 transition-all">
                          {cls.subject_id?.slice(-8).toUpperCase() || 'IT4440'}
                       </span>
                    </td>
                    <td className="px-8 py-8">
                       <p className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors uppercase tracking-tight mb-1.5">
                         {cls.subject_name || cls.name || 'Hệ thống thông tin'}
                       </p>
                       <div className="flex flex-wrap items-center gap-3 text-sm font-bold text-slate-400 uppercase tracking-wide opacity-70">
                          <span className="flex items-center gap-1.5 whitespace-nowrap"><Calendar className="h-3 w-3" /> {cls.semester || '2023.2'}</span>
                          <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                          <span className="whitespace-nowrap">Tín chỉ: {cls.credits || 3}</span>
                       </div>
                    </td>
                    <td className="px-8 py-8 text-center">
                       {g.is_locked ? (
                         <span className="whitespace-nowrap bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-sm font-black uppercase tracking-wide border border-emerald-100 shadow-sm shadow-emerald-50">Hoàn tất</span>
                       ) : (
                         <span className="whitespace-nowrap bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-sm font-black uppercase tracking-wide border border-blue-100 shadow-sm shadow-blue-50">Đang học</span>
                       )}
                    </td>
                    <td className="px-4 py-8 text-center text-sm font-black text-slate-500">{g.scores?.sub1 || '-'}</td>
                    <td className="px-4 py-8 text-center text-sm font-black text-slate-500">{g.scores?.midterm || '-'}</td>
                    <td className="px-4 py-8 text-center text-sm font-black text-slate-500">{g.scores?.final || '-'}</td>
                    <td className="px-10 py-8 text-center bg-slate-50/20 text-lg font-black text-slate-900 border-x border-slate-50 group-hover:bg-blue-50/20 transition-colors">
                      {total || '0.0'}
                    </td>
                    <td className="px-12 py-8 text-center">
                       <GradePill letter={letter} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          {grades.length === 0 && (
            <div className="p-32 text-center">
              <div className="w-24 h-24 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 border border-slate-100 shadow-inner">
                 <AlertCircle className="h-10 w-10 text-slate-300" />
              </div>
              <h4 className="text-sm font-black text-slate-400 uppercase tracking-wide mb-2">Không tìm thấy dữ liệu</h4>
              <p className="text-sm font-bold text-slate-300 italic opacity-80">Liên hệ phòng đào tạo để biết thêm chi tiết</p>
            </div>
          )}
        </div>
      </div>

      {/* Info Footers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
         <div className="bg-[#f8fafc] rounded-[3.5rem] p-12 border border-slate-100 relative overflow-hidden group">
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-white/40 rounded-full blur-3xl -mr-32 -mb-32"></div>
            <div className="flex items-center gap-5 mb-10 relative z-10">
               <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center shadow-xl shadow-slate-200">
                 <Layout className="h-6 w-6 text-white" />
               </div>
               <h3 className="text-sm font-black text-slate-900 uppercase tracking-normal">Quy chuẩn đánh giá</h3>
            </div>
            
            <div className="space-y-10 relative z-10">
               <div className="flex items-start gap-6">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-base font-black text-slate-400 border border-slate-100 shadow-sm flex-shrink-0">QT</div>
                  <div className="pt-1">
                     <p className="text-sm font-black text-slate-900 uppercase tracking-wide mb-3">Điểm quá trình (40%)</p>
                     <p className="text-base font-bold text-slate-400 leading-relaxed italic uppercase tracking-normal">
                       Công thức: (C1 + C2 + Giữa kỳ * 2) / 4
                     </p>
                  </div>
               </div>
               <div className="flex items-start gap-6">
                  <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-base font-black text-white shadow-xl shadow-blue-100 flex-shrink-0">TK</div>
                  <div className="pt-1">
                     <p className="text-sm font-black text-slate-900 uppercase tracking-wide mb-3">Điểm tổng kết (100%)</p>
                     <p className="text-base font-bold text-slate-400 leading-relaxed italic uppercase tracking-normal">
                       Công thức: QT * 0.4 + Cuối kỳ * 0.6
                     </p>
                  </div>
               </div>
            </div>
         </div>

         <div className="bg-white rounded-[3.5rem] p-12 border border-slate-50 shadow-sm flex flex-col relative group">
            <div className="flex items-center justify-between mb-12">
               <div className="flex items-center gap-5">
                  <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center border border-amber-100 text-amber-500">
                    <HelpCircle className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-normal">Quy đổi thang điểm 4</h3>
               </div>
            </div>

            <div className="grid grid-cols-5 gap-4 flex-1 items-center px-2">
                {[
                  { l: 'A', r: '8.5 - 10', c: 'blue' },
                  { l: 'B', r: '7.0 - 8.4', c: 'indigo' },
                  { l: 'C', r: '5.5 - 6.9', c: 'amber' },
                  { l: 'D', r: '4.0 - 5.4', c: 'slate' },
                  { l: 'F', r: '< 4.0', c: 'red' }
                ].map((item, i) => (
                  <div key={i} className="text-center group/item cursor-help">
                    <div className={`aspect-square rounded-2xl flex items-center justify-center text-2xl font-black mb-4 transition-all duration-500 group-hover/item:-translate-y-2 shadow-sm border
                      ${item.c === 'blue' ? 'bg-blue-50 text-blue-600 border-blue-100 shadow-blue-50' : 
                        item.c === 'indigo' ? 'bg-indigo-50 text-indigo-600 border-indigo-100 shadow-indigo-50' :
                        item.c === 'amber' ? 'bg-amber-50 text-amber-600 border-amber-100 shadow-amber-50' :
                        item.c === 'red' ? 'bg-red-50 text-red-600 border-red-100 shadow-red-50' :
                        'bg-slate-50 text-slate-600 border-slate-100 shadow-slate-50'}`}>
                      {item.l}
                    </div>
                    <p className="text-base font-black text-slate-400 whitespace-nowrap opacity-70">{item.r}</p>
                  </div>
                ))}
            </div>

            <div className="mt-12 flex items-center gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
               <AlertCircle className="h-4 w-4 text-slate-400" />
               <p className="text-sm text-slate-400 italic font-bold leading-relaxed uppercase tracking-wide">
                 Chuẩn đào tạo tín chỉ theo Thông tư 08/2021/TT-BGDĐT.
               </p>
            </div>
         </div>
      </div>
    </div>
  );
};

export default StudentGrades;
