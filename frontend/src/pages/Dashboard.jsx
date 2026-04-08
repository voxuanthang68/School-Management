import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Users, BookOpen, FileText, Activity, GraduationCap, Clock, Award, TrendingUp, Bell, MessageSquare, Search, Database, Plus, ArrowRight } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#f472b6', '#3b82f6', '#10b981', '#fbbf24', '#8b5cf6'];

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ users: 0, teachers: 0, students: 0, subjects: 0, classes: 0 });
  const [gradeStats, setGradeStats] = useState({ A: 0, B: 0, C: 0, D: 0, F: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [semesterStats, setSemesterStats] = useState({});

  const [myGrades, setMyGrades] = useState([]);
  const [selectedSemester, setSelectedSemester] = useState('HK2');

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [gradeRes, notifRes] = await Promise.all([
        api.get('/grades/stats/summary'),
        api.get('/notifications/my')
      ]);
      setGradeStats(gradeRes.data);
      setNotifications(notifRes.data);

      if (user.role === 'admin') {
        const statsRes = await api.get('/users/stats');
        setStats(statsRes.data);
      } else if (user.role === 'teacher') {
        const [classesRes, semStatsRes] = await Promise.all([
          api.get('/classes/'),
          api.get('/grades/stats/semesters')
        ]);
        setClasses(classesRes.data);
        setSemesterStats(semStatsRes.data);
      } else {
        const [classesRes, gradesRes] = await Promise.all([
          api.get('/classes/'),
          api.get('/grades/my')
        ]);
        setClasses(classesRes.data);
        setMyGrades(gradesRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotal = (scores) => {
    if (!scores) return 0;
    const mt = parseFloat(scores.midterm || 0);
    const fn = parseFloat(scores.final || 0);
    const subScores = [
      parseFloat(scores.sub1 || 0),
      parseFloat(scores.sub2 || 0),
      parseFloat(scores.sub3 || 0)
    ].filter(s => s !== undefined);
    
    const process = subScores.length > 0 ? (subScores.reduce((a, b) => a + b, 0) / subScores.length) : 0;
    return (process * 0.2 + mt * 0.3 + fn * 0.5).toFixed(1);
  };

  const getLetterGrade = (score) => {
    if (score >= 8.5) return 'A';
    if (score >= 7.0) return 'B';
    if (score >= 5.5) return 'C';
    if (score >= 4.0) return 'D';
    return 'F';
  };

  const getSemesterGrades = (semesterName) => {
    // semesterName might be 'HK1', 'HK2', etc.
    // In our DB, semester might be '2023.1', '2023.2' or 'Học kỳ I'
    // We'll normalize for the chart
    const filtered = myGrades.filter(g => {
       const cls = classes.find(c => (c.id || c._id) === g.class_id);
       if (!cls) return false;
       return (semesterName === 'HK1' && (cls.semester === '2023.1' || cls.semester === 'Học kỳ I')) ||
              (semesterName === 'HK2' && (cls.semester === '2023.2' || cls.semester === 'Học kỳ II')) ||
              (semesterName === 'HK3' && (cls.semester === 'Học kỳ Hè'));
    });

    const s = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    filtered.forEach(g => {
       const total = calculateTotal(g.scores);
       const letter = getLetterGrade(total);
       s[letter]++;
    });
    return [
      { name: 'A', count: s.A },
      { name: 'B', count: s.B },
      { name: 'C', count: s.C },
      { name: 'D', count: s.D },
      { name: 'F', count: s.F },
    ];
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Đang tải dữ liệu...</div>;

  const pieData = [
    { name: 'Loại A', value: gradeStats.A || 0, percent: gradeStats.total ? Math.round((gradeStats.A / gradeStats.total) * 100) : 0 },
    { name: 'Loại B', value: gradeStats.B || 0, percent: gradeStats.total ? Math.round((gradeStats.B / gradeStats.total) * 100) : 0 },
    { name: 'Loại C', value: gradeStats.C || 0, percent: gradeStats.total ? Math.round((gradeStats.C / gradeStats.total) * 100) : 0 },
    { name: 'Khác', value: (gradeStats.D || 0) + (gradeStats.F || 0), percent: gradeStats.total ? Math.round(((gradeStats.D + gradeStats.F) / gradeStats.total) * 100) : 0 },
  ].filter(d => d.value > 0);

  const displayPieData = pieData.length > 0 ? pieData : [{ name: 'Chưa có dữ liệu', value: 1, percent: 0 }];

  const gradeChartData = [
    { name: 'A', count: gradeStats.A || 0 },
    { name: 'B', count: gradeStats.B || 0 },
    { name: 'C', count: gradeStats.C || 0 },
    { name: 'D', count: gradeStats.D || 0 },
    { name: 'F', count: gradeStats.F || 0 },
  ];

  const unreadNotifs = notifications.filter(n => !n.is_read);
  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Chào mừng trở lại' : now.getHours() < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  // ===== ADMIN DASHBOARD =====
  if (user.role === 'admin') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center mb-2">
          <h1 className="text-2xl font-bold text-slate-900 flex items-center">
            <Activity className="h-6 w-6 mr-2 text-primary-600" />
            Tổng Quan Hệ Thống
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div onClick={() => navigate('/admin/users')} className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm hover:border-primary-400 hover:shadow-md transition-all flex items-center cursor-pointer active:scale-95">
            <div className="p-4 bg-primary-100 rounded-xl mr-4 text-primary-600"><Users className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Tổng Người Dùng</p>
              <p className="text-2xl font-bold text-slate-900">{stats.users}</p>
            </div>
          </div>
          <div onClick={() => navigate('/admin/students')} className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm hover:border-blue-400 hover:shadow-md transition-all flex items-center cursor-pointer active:scale-95">
            <div className="p-4 bg-blue-100 rounded-xl mr-4 text-blue-600"><Users className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Sinh Viên</p>
              <p className="text-2xl font-bold text-slate-900">{stats.students}</p>
            </div>
          </div>
          <div onClick={() => navigate('/admin/classes')} className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm hover:border-green-400 hover:shadow-md transition-all flex items-center cursor-pointer active:scale-95">
            <div className="p-4 bg-green-100 rounded-xl mr-4 text-green-600"><BookOpen className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Lớp Học</p>
              <p className="text-2xl font-bold text-slate-900">{stats.classes}</p>
            </div>
          </div>
          <div onClick={() => navigate('/admin/subjects')} className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm hover:border-purple-400 hover:shadow-md transition-all flex items-center cursor-pointer active:scale-95">
            <div className="p-4 bg-purple-100 rounded-xl mr-4 text-purple-600"><FileText className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-medium text-slate-500">Môn Học</p>
              <p className="text-2xl font-bold text-slate-900">{stats.subjects}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6 text-center">Tỉ Lệ Xếp Loại (Hệ Thống)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={displayPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value" label>
                    {displayPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-800 mb-6 text-center">Phổ Điểm Toàn Hệ Thống</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeChartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: '#f1f5f9'}} />
                  <Bar dataKey="count" fill="#f472b6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== TEACHER DASHBOARD =====
  if (user.role === 'teacher') {
    return (
      <div className="min-h-screen bg-[#f8fafc] -m-8 p-10 animate-fade-in pb-20">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
           <div className="relative group flex-1 max-w-xl">
             <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
             <input 
               type="text" 
               placeholder="TÌM KIẾM HỌC LIỆU, LỚP HỌC PHẦN..." 
               className="w-full bg-white border border-slate-100 rounded-2xl pl-16 pr-6 py-4 text-base font-black uppercase tracking-[0.2em] shadow-sm focus:ring-4 focus:ring-blue-500/5 focus:border-blue-200 transition-all outline-none" 
             />
           </div>
           <div className="flex items-center gap-8">
              <div className="flex gap-4 border-r pr-8 border-slate-200">
                 <button onClick={() => navigate('/notifications')} className="relative p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all border border-transparent hover:border-blue-100">
                   <Bell className="h-5 w-5" />
                   {unreadNotifs.length > 0 && <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>}
                 </button>
                 <button className="p-3 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all border border-transparent hover:border-blue-100 uppercase tracking-widest">
                   <MessageSquare className="h-5 w-5" />
                 </button>
              </div>
              <div className="flex items-center gap-4 cursor-pointer group" onClick={() => navigate('/profile')}>
                 <div className="text-right">
                    <p className="text-base font-black text-[#0F172A] uppercase tracking-widest leading-none mb-1">{user.name}</p>
                    <p className="text-sm font-black text-blue-500 uppercase tracking-[0.3em]">Giảng viên cao cấp</p>
                 </div>
                 <div className="w-12 h-12 rounded-2xl bg-[#0F172A] flex items-center justify-center border-4 border-white shadow-xl shadow-blue-900/10 overflow-hidden transform group-hover:scale-105 transition-transform">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`} alt="avatar" className="w-full h-full object-cover" />
                 </div>
              </div>
           </div>
        </div>

        <div className="grid grid-cols-12 gap-10">
          <div className="col-span-12 xl:col-span-9 space-y-10">
            <div className="relative bg-[#0F172A] rounded-[3.5rem] p-12 overflow-hidden shadow-2xl border border-white/5">
              <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-[120px] -mr-48 -mt-48 animate-pulse"></div>
              <div className="relative z-10 max-w-2xl">
                <div className="flex items-center gap-3 mb-8">
                  <span className="w-10 h-[2px] bg-blue-500/50"></span>
                  <span className="text-blue-400 text-base font-black uppercase tracking-[0.4em]">Quản trị học thuật</span>
                </div>
                <h1 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tighter leading-[1.1]">
                   {greeting}, <br/><span className="text-blue-500">Thầy {user.name.split(' ').pop()}!</span>
                </h1>
                <p className="text-slate-400 text-lg font-bold leading-relaxed max-w-lg mb-10 uppercase tracking-wider opacity-60">
                   Hệ thống ghi nhận sự ổn định trong lộ trình giảng dạy tuần này. Bạn có {classes.length} lớp học cần theo dõi.
                </p>
                <div className="flex gap-4">
                   <button onClick={() => navigate('/teacher/classes')} className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-5 rounded-2xl text-base font-black uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20 active:scale-95 border border-blue-500">
                      Quản lý lớp học
                   </button>
                   <button className="bg-white/5 hover:bg-white/10 text-white px-10 py-5 rounded-2xl text-base font-black uppercase tracking-widest transition-all border border-white/10 backdrop-blur-xl">
                      Lịch giảng dạy
                   </button>
                </div>
              </div>
              <div className="absolute right-0 top-0 h-full w-[35%] bg-blue-500/5 hidden lg:block border-l border-white/5">
                 <div className="absolute inset-0 flex items-center justify-center opacity-10">
                    <Database className="w-64 h-64 text-white" />
                 </div>
              </div>
            </div>

            <div className="bg-white rounded-[3.5rem] p-12 shadow-sm border border-slate-50 relative overflow-hidden">
               <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full blur-3xl -mr-32 -mt-32"></div>
               <div className="relative z-10">
                  <div className="flex justify-between items-end mb-12">
                     <div>
                        <h3 className="text-3xl font-black text-[#0F172A] tracking-tighter uppercase mb-2">Học phần <span className="text-blue-600">Phụ trách</span></h3>
                        <p className="text-base font-black text-slate-300 uppercase tracking-widest">Danh sách lớp học trong học kỳ hiện tại</p>
                     </div>
                     <button onClick={() => navigate('/teacher/classes')} className="bg-slate-50 px-8 py-4 rounded-2xl text-base font-black text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 uppercase tracking-widest transition-all border border-slate-100">Xem tất cả</button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                     {classes.slice(0, 4).map((c, idx) => (
                       <div 
                         key={c.id || c._id} 
                         onClick={() => navigate(`/teacher/classes/${c.id || c._id}/grades`)}
                         className="group bg-[#fcfdfe] p-8 rounded-[2.5rem] border border-slate-100 hover:border-blue-100 hover:bg-blue-50/20 transition-all cursor-pointer relative overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1"
                       >
                         <div className="flex justify-between items-start mb-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 border-white shadow-lg ${idx % 2 === 0 ? 'bg-blue-600 text-white' : 'bg-[#0F172A] text-white'}`}>
                               {idx % 2 === 0 ? <Activity size={24} /> : <BookOpen size={24} />}
                            </div>
                            <div className="px-5 py-2 bg-white text-sm font-black text-slate-400 rounded-xl uppercase tracking-widest border border-slate-50 shadow-sm">
                               {c.semester?.replace('Học kỳ ', 'HK')}
                            </div>
                         </div>
                         <h4 className="text-xl font-black text-[#0F172A] mb-2 uppercase tracking-tighter group-hover:text-blue-600 transition-colors line-clamp-1">{c.subject_name || 'Học Phần'}</h4>
                         <p className="text-base font-black text-slate-300 uppercase tracking-widest mb-8">{c.name}</p>
                         
                         <div className="flex items-center justify-between pt-6 border-t border-slate-100">
                            <div className="flex -space-x-3">
                               {[1, 2, 3].map(j => (
                                 <div key={j} className="w-10 h-10 rounded-2xl bg-white border-2 border-slate-50 flex items-center justify-center overflow-hidden shadow-sm">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${c.id}${j}`} alt="avatar" />
                                 </div>
                               ))}
                               <div className="w-10 h-10 rounded-2xl bg-slate-50 border-2 border-white flex items-center justify-center text-base font-black text-slate-300 shadow-sm">
                                  +{Math.max(0, (c.student_ids?.length || 0) - 3)}
                               </div>
                            </div>
                            <span className="text-base font-black text-blue-600 uppercase tracking-widest flex items-center gap-3">
                               CHI TIẾT <ArrowRight size={14} className="group-hover:translate-x-2 transition-transform" />
                            </span>
                         </div>
                       </div>
                     ))}
                  </div>
               </div>
            </div>
          </div>

          <div className="col-span-12 xl:col-span-3 space-y-10">
            <div className="bg-[#0F172A] rounded-[3.5rem] p-10 shadow-2xl border border-white/5 relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
               <h3 className="text-base font-black text-blue-400 uppercase tracking-[0.4em] mb-10">Trung tâm điều hành</h3>
               <div className="grid grid-cols-2 gap-5">
                  <button onClick={() => navigate('/teacher/classes')} className="bg-white/5 hover:bg-white/10 p-8 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all group border border-white/5 relative z-10 shadow-sm">
                     <FileText className="h-7 w-7 text-slate-400 group-hover:text-blue-400 transition-colors" />
                     <span className="text-sm font-black text-slate-400 group-hover:text-white uppercase tracking-widest">Ghi điểm</span>
                  </button>
                  <button onClick={() => navigate('/forum')} className="bg-white/5 hover:bg-white/10 p-8 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all group border border-white/5 relative z-10 shadow-sm">
                     <MessageSquare className="h-7 w-7 text-slate-400 group-hover:text-blue-400 transition-colors" />
                     <span className="text-sm font-black text-slate-400 group-hover:text-white uppercase tracking-widest">Thảo luận</span>
                  </button>
                  <button className="bg-white/5 hover:bg-white/10 p-8 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all group border border-white/5 relative z-10 shadow-sm">
                     <Clock className="h-7 w-7 text-slate-400 group-hover:text-blue-400 transition-colors" />
                     <span className="text-sm font-black text-slate-400 group-hover:text-white uppercase tracking-widest">Tiến độ</span>
                  </button>
                  <button onClick={() => navigate('/notifications')} className="bg-white/5 hover:bg-white/10 p-8 rounded-[2rem] flex flex-col items-center justify-center gap-4 transition-all group border border-white/5 relative z-10 shadow-sm">
                     <Bell className="h-7 w-7 text-slate-400 group-hover:text-blue-400 transition-colors" />
                     <span className="text-sm font-black text-slate-400 group-hover:text-white uppercase tracking-widest">Tin nhắn</span>
                  </button>
               </div>
            </div>

            <div className="bg-white rounded-[3.5rem] p-10 shadow-sm border border-slate-50">
               <h3 className="text-base font-black text-slate-900 uppercase tracking-[0.3em] mb-10">Hiệu suất học thuật</h3>
               <div className="space-y-10">
                  <div>
                    <div className="flex justify-between items-end mb-4">
                       <p className="text-base font-black text-slate-300 uppercase tracking-widest">Loại xuất sắc (A)</p>
                       <p className="text-xl font-black text-[#0F172A] tracking-tighter">{gradeStats.A || 0} SV</p>
                    </div>
                    <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100 flex shadow-inner">
                       <div className="bg-blue-500 h-full rounded-full shadow-lg shadow-blue-500/20" style={{width: `${gradeStats.total ? (gradeStats.A / gradeStats.total * 100) : 0}%`}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-end mb-4">
                       <p className="text-base font-black text-slate-300 uppercase tracking-widest">Loại khá (B)</p>
                       <p className="text-xl font-black text-[#0F172A] tracking-tighter">{gradeStats.B || 0} SV</p>
                    </div>
                    <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100 flex shadow-inner">
                       <div className="bg-indigo-500 h-full rounded-full shadow-lg shadow-indigo-500/20" style={{width: `${gradeStats.total ? (gradeStats.B / gradeStats.total * 100) : 0}%`}}></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between items-end mb-4">
                       <p className="text-base font-black text-slate-300 uppercase tracking-widest">Tỷ lệ qua môn</p>
                       <p className="text-xl font-black text-blue-600 tracking-tighter">{gradeStats.total ? Math.round(((gradeStats.total - (gradeStats.F || 0)) / gradeStats.total) * 100) : 0}%</p>
                    </div>
                    <div className="h-3 bg-slate-50 rounded-full overflow-hidden border border-slate-100 flex shadow-inner">
                       <div className="bg-emerald-500 h-full rounded-full shadow-lg shadow-emerald-500/20" style={{width: `${gradeStats.total ? ((gradeStats.total - (gradeStats.F || 0)) / gradeStats.total * 100) : 0}%`}}></div>
                    </div>
                  </div>
               </div>
            </div>

            <div className="bg-[#f8fafc] p-8 rounded-[3rem] flex flex-col gap-6 border border-slate-100 shadow-sm text-center">
                <div className="flex items-center justify-center gap-3">
                   <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shadow-xl shadow-emerald-500/50"></div>
                   <span className="text-base font-black text-slate-400 uppercase tracking-[0.2em]">Trạng thái hệ thống</span>
                </div>
                <span className="text-base font-black text-emerald-600 uppercase tracking-widest">Hoạt động tốt</span>
                <button className="bg-white border border-slate-100 text-base font-black text-[#0F172A] py-4 rounded-2xl uppercase tracking-widest hover:bg-[#0F172A] hover:text-white transition-all active:scale-95 shadow-sm">
                   Báo cáo sự cố
                </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ===== STUDENT DASHBOARD =====
  return (
    <div className="min-h-screen bg-[#f8fafc] -m-8 p-8 animate-fade-in font-sans">
      {/* Top Navbar Simulation */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
         <div className="relative group flex-1 max-w-xl">
           <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300 group-focus-within:text-blue-500 transition-colors" />
           <input 
             type="text" 
             placeholder="Tìm kiếm tài liệu, môn học..." 
             className="w-full bg-white border border-slate-100 rounded-2xl pl-12 pr-4 py-3.5 text-sm shadow-sm focus:ring-4 focus:ring-blue-500/5 transition-all outline-none" 
           />
         </div>
         <div className="flex items-center gap-6">
            <div className="flex gap-2 border-r pr-6 border-slate-200">
               <button className="relative p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                 <Bell className="h-5 w-5" />
                 {unreadNotifs.length > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>}
               </button>
               <button className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                 <MessageSquare className="h-5 w-5" />
               </button>
            </div>
            <button 
              onClick={() => {
                localStorage.removeItem('token');
                navigate('/login');
              }}
              className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3.5 rounded-2xl font-black text-base uppercase tracking-widest transition-all shadow-lg active:scale-95"
            >
              Đăng xuất
            </button>
         </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* Banner Section */}
        <div className="col-span-12">
           <div className="relative bg-[#0F172A] rounded-[3rem] p-12 md:p-16 overflow-hidden shadow-2xl border border-white/5">
              <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[100px] -mr-48 -mt-48 animate-pulse"></div>
              <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-[80px] -ml-24 -mb-24"></div>
              
              <div className="relative z-10 max-w-3xl">
                 <div className="flex items-center gap-2 mb-8">
                    <span className="w-10 h-[2px] bg-blue-500/50"></span>
                    <span className="text-blue-400 text-base font-black uppercase tracking-[0.4em]">{greeting}</span>
                 </div>
                 <h1 className="text-4xl md:text-6xl font-black text-white mb-6 leading-[1.1] tracking-tight">
                    {user.name.split(' ').slice(-1)[0]}! <span className="text-slate-500 font-medium">Học kỳ mới đã bắt đầu.</span>
                 </h1>
                 <p className="text-slate-400 text-lg md:text-xl font-medium mb-12 max-w-xl leading-relaxed">
                    Bạn đang tham gia {classes.length} lớp học. Hệ thống đã ghi nhận 03 thông báo mới dành riêng cho lộ trình của bạn.
                 </p>
                 <div className="flex flex-wrap gap-5">
                    <button className="bg-blue-600 hover:bg-blue-500 text-white px-10 py-4.5 rounded-2xl font-black text-base uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20 active:scale-95">
                       Xem lịch học
                    </button>
                    <button className="bg-white/5 hover:bg-white/10 text-white px-10 py-4.5 rounded-2xl font-black text-base uppercase tracking-widest transition-all border border-white/10 backdrop-blur-md">
                       Làm bài tập
                    </button>
                 </div>
              </div>
              <div className="absolute right-20 top-1/2 -translate-y-1/2 opacity-10 hidden xl:block">
                 <GraduationCap className="w-[400px] h-[400px] text-white" />
              </div>
           </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="col-span-12 grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-50 relative overflow-hidden group hover:shadow-xl transition-all">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-50 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
              <div className="relative z-10">
                 <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 mb-8 border border-blue-100">
                    <Database className="h-6 w-6" />
                 </div>
                 <p className="text-base font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Lớp đang học</p>
                 <p className="text-4xl font-black text-slate-900">{classes.length.toString().padStart(2, '0')}</p>
              </div>
           </div>
           <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-50 relative overflow-hidden group hover:shadow-xl transition-all">
              <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
              <div className="relative z-10">
                 <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 mb-8 border border-indigo-100">
                    <BookOpen className="h-6 w-6" />
                 </div>
                 <p className="text-base font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Môn học</p>
                 <p className="text-4xl font-black text-slate-900">12</p>
              </div>
           </div>
           <div className="bg-white rounded-[2.5rem] p-10 shadow-sm border border-slate-50 relative overflow-hidden group hover:shadow-xl transition-all">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-50 rounded-bl-[4rem] group-hover:scale-110 transition-transform"></div>
              <div className="relative z-10">
                 <div className="w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 mb-8 border border-amber-100">
                    <Bell className="h-6 w-6" />
                 </div>
                 <p className="text-base font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Thông báo mới</p>
                 <p className="text-4xl font-black text-slate-900">{unreadNotifs.length.toString().padStart(2, '0')}</p>
              </div>
           </div>
        </div>

        {/* Charts Section */}
        <div className="col-span-12 lg:col-span-4">
           <div className="bg-white rounded-[3rem] p-12 shadow-sm border border-slate-50 flex flex-col items-center h-full">
              <div className="w-full flex justify-between items-center mb-12">
                 <h3 className="text-base font-black text-slate-900 uppercase tracking-[0.2em]">Tỉ lệ xếp loại cá nhân</h3>
                 <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 text-slate-400" />
                 </div>
              </div>
              
              <div className="relative w-full aspect-square max-w-[260px] flex items-center justify-center mb-12">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                       <Pie
                          data={displayPieData}
                          innerRadius={90}
                          outerRadius={120}
                          paddingAngle={8}
                          dataKey="value"
                       >
                          {displayPieData.map((entry, index) => (
                             <Cell key={`cell-${index}`} fill={['#1e293b', '#3b82f6', '#f59e0b', '#f1f5f9'][index % 4]} cornerRadius={8} />
                          ))}
                       </Pie>
                    </PieChart>
                 </ResponsiveContainer>
                 <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <p className="text-5xl font-black text-slate-900 tracking-tighter">3.6</p>
                    <p className="text-base font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">CPA</p>
                 </div>
              </div>

              <div className="w-full space-y-5">
                 {displayPieData.map((d, i) => (
                   <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50/50 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                         <div className="w-3 h-3 rounded-full shadow-sm" style={{backgroundColor: ['#1e293b', '#3b82f6', '#f59e0b', '#f1f5f9'][i % 4]}}></div>
                         <span className="text-base font-black text-slate-600 uppercase tracking-widest">{d.name}</span>
                      </div>
                      <span className="text-xs font-black text-slate-900">{d.percent}%</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>

        <div className="col-span-12 lg:col-span-8">
           <div className="bg-white rounded-[3rem] p-12 shadow-sm border border-slate-50 h-full flex flex-col relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50/50 rounded-full blur-3xl -mr-32 -mt-32"></div>
              
              <div className="relative z-10 flex flex-col h-full">
                 <div className="flex justify-between items-center mb-12">
                    <h3 className="text-base font-black text-slate-900 uppercase tracking-[0.2em]">Phân bổ điểm cá nhân</h3>
                    <div className="flex bg-slate-100/80 p-1 rounded-2xl backdrop-blur-sm">
                       <button 
                         onClick={() => setSelectedSemester('HK1')}
                         className={`px-6 py-2 rounded-xl text-sm font-black uppercase tracking-[0.2em] transition-all ${selectedSemester === 'HK1' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                       >
                         HK 1
                       </button>
                       <button 
                         onClick={() => setSelectedSemester('HK2')}
                         className={`px-6 py-2 rounded-xl text-sm font-black uppercase tracking-[0.2em] transition-all ${selectedSemester === 'HK2' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                       >
                         HK 2
                       </button>
                    </div>
                 </div>
                 <div className="flex-1 min-h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={getSemesterGrades(selectedSemester)} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 11, fontWeight: 900}} dy={15} />
                          <YAxis hide />
                          <Tooltip cursor={{fill: '#f8fafc'}} content={({ active, payload }) => {
                             if (active && payload && payload.length) {
                                return (
                                  <div className="bg-white p-5 rounded-[2rem] shadow-2xl border border-slate-50">
                                     <p className="text-base font-black text-slate-400 uppercase tracking-widest mb-2">Loại xếp loại</p>
                                     <p className="text-2xl font-black text-slate-900">{payload[0].payload.name} <span className="text-xs text-slate-400 font-medium ml-2">{payload[0].value} Môn học</span></p>
                                  </div>
                                );
                             }
                             return null;
                          }} />
                          <Bar dataKey="count" fill="#3b82f6" radius={[12, 12, 12, 12]} barSize={40}>
                             {getSemesterGrades(selectedSemester).map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={index === 0 ? '#1e293b' : '#3b82f6'} />
                             ))}
                          </Bar>
                       </BarChart>
                    </ResponsiveContainer>
                 </div>
                 <div className="absolute bottom-8 right-8 hidden xl:block">
                    <button className="bg-slate-900 text-white p-5 rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all">
                       <Plus className="h-6 w-6" />
                    </button>
                 </div>
              </div>
           </div>
        </div>

        {/* Bottom Area */}
        <div className="col-span-12 xl:col-span-8">
           <div className="bg-white rounded-[3rem] shadow-sm border border-slate-50 overflow-hidden">
              <div className="px-12 py-10 border-b border-slate-50 flex justify-between items-center">
                 <h3 className="text-lg font-black text-slate-900 tracking-tight">Các lớp đang học</h3>
                 <button onClick={() => navigate('/student/grades')} className="text-base font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest transition-all">Xem toàn bộ bảng điểm</button>
              </div>
              <div className="overflow-x-auto">
                 <table className="w-full text-left border-collapse">
                    <thead>
                       <tr className="text-base font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-50">
                          <th className="px-12 py-6">Thông tin lớp</th>
                          <th className="px-6 py-6">Mã môn</th>
                          <th className="px-6 py-6">Học kỳ</th>
                          <th className="px-6 py-6">Sĩ số</th>
                          <th className="px-12 py-6 text-right">Trạng thái</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50/50">
                       {classes.length === 0 ? (
                         <tr><td colSpan="5" className="px-12 py-12 text-center text-sm font-bold text-slate-300">Hiện không có lớp học nào đang diễn ra.</td></tr>
                       ) : classes.slice(0, 3).map((c, i) => (
                         <tr key={c.id || i} className="group hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => navigate('/student/grades')}>
                            <td className="px-12 py-8">
                               <p className="text-sm font-black text-slate-800 group-hover:text-blue-600 transition-colors uppercase tracking-tight">{c.subject_name || c.name}</p>
                               <p className="text-base font-bold text-slate-400 mt-1 uppercase tracking-widest">{c.teacher_name || 'Giảng viên'}</p>
                            </td>
                            <td className="px-6 py-8">
                               <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-base font-black tracking-widest uppercase">
                                  {c.subject_id?.slice(-6) || 'IT4440'}
                               </span>
                            </td>
                            <td className="px-6 py-8">
                               <p className="text-xs font-black text-slate-900 tracking-widest">{c.semester || '2023.2'}</p>
                            </td>
                            <td className="px-6 py-8 text-center">
                               <div className="flex -space-x-3 items-center">
                                  {[1, 2, 3].map(j => (
                                    <div key={j} className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white flex items-center justify-center text-base font-bold text-slate-500">
                                       {j === 3 ? '+' : ''}
                                    </div>
                                  ))}
                                  <span className="ml-4 text-base font-black text-slate-400">{c.student_ids?.length || 0}</span>
                               </div>
                            </td>
                            <td className="px-12 py-8 text-right">
                               <span className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-base font-black uppercase tracking-widest border border-emerald-100/50">Đang học</span>
                            </td>
                         </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-8">
           {/* Notifications */}
           <div className="bg-white rounded-[3rem] p-12 shadow-sm border border-slate-50">
              <div className="flex justify-between items-center mb-12">
                 <h3 className="text-base font-black text-slate-900 uppercase tracking-[0.2em]">Thông báo</h3>
                 <button onClick={() => navigate('/notifications')} className="text-base font-black text-slate-300 hover:text-slate-900 transition-colors tracking-widest uppercase">Xem hết</button>
              </div>
              <div className="space-y-10 relative after:absolute after:left-[7px] after:top-[12px] after:bottom-[10px] after:w-[1px] after:bg-slate-100">
                 {notifications.slice(0, 3).map((n, i) => (
                   <div key={n.id || i} className="relative pl-10 group cursor-pointer" onClick={() => navigate('/notifications')}>
                      <div className={`absolute left-0 top-1.5 w-4 h-4 rounded-full border-4 border-white z-10 shadow-sm transition-all group-hover:scale-125 ${i === 0 ? 'bg-blue-600' : 'bg-amber-400'}`}></div>
                      <p className="text-sm font-black text-slate-800 mb-2 leading-relaxed transition-colors group-hover:text-blue-600">{n.message}</p>
                      <div className="flex items-center gap-2 text-base font-bold text-slate-400 uppercase tracking-widest">
                         <Clock className="h-3 w-3" />
                         {Math.floor((new Date() - new Date(n.created_at)) / (60 * 60 * 1000))} giờ trước
                      </div>
                   </div>
                 ))}
                 {notifications.length === 0 && <p className="text-sm font-bold text-slate-300 italic">Chưa có thông báo mới chào bạn.</p>}
              </div>
           </div>

           {/* Quick Links */}
           <div className="grid grid-cols-2 gap-6">
              <button onClick={() => navigate('/student/grades')} className="bg-white hover:bg-slate-50 p-10 rounded-[3rem] border border-slate-50 shadow-sm transition-all flex flex-col items-center gap-5 group hover:shadow-xl hover:-translate-y-1">
                 <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-blue-100 shadow-lg">
                    <FileText className="h-6 w-6" />
                 </div>
                 <span className="text-base font-black text-slate-900 uppercase tracking-[0.2em]">Bảng điểm</span>
              </button>
              <button onClick={() => navigate('/forum')} className="bg-white hover:bg-slate-50 p-10 rounded-[3rem] border border-slate-50 shadow-sm transition-all flex flex-col items-center gap-5 group hover:shadow-xl hover:-translate-y-1">
                 <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-indigo-100 shadow-lg">
                    <MessageSquare className="h-6 w-6" />
                 </div>
                 <span className="text-base font-black text-slate-900 uppercase tracking-[0.2em]">Diễn đàn</span>
              </button>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
