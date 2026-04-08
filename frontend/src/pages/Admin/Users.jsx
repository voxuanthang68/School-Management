import { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { 
  Users as UsersIcon, Plus, X, Eye, EyeOff, 
  Search, Filter, BarChart3, GraduationCap, Shield, 
  ChevronLeft, ChevronRight, Settings, Bell,
  UserCircle, CheckCircle
} from 'lucide-react';

const InitialsAvatar = ({ name, colorClass }) => {
  const initials = name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';
  return (
    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-black shadow-sm ${colorClass}`}>
      {initials}
    </div>
  );
};

const Users = ({ filterRole }) => {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ users: 0, teachers: 0, students: 0, admins: 0 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState(filterRole || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: filterRole || 'student',
    user_code: '',
    gender: '',
    address: ''
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setRoleFilter(filterRole || 'all');
    setSearchTerm('');
    setCurrentPage(1);
    fetchData();
  }, [filterRole]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Allow overriding API to get all users for admin
      let endpoint = '/users/';
      if (filterRole === 'teacher') endpoint = '/users/teachers';
      else if (filterRole === 'student') endpoint = '/users/students';
      
      const [uRes, sRes] = await Promise.all([
        api.get(endpoint),
        api.get('/users/stats')
      ]);
      setUsers(uRes.data);
      setStats(sRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: filterRole || 'student',
      user_code: '',
      gender: '',
      address: ''
    });
    setFormError('');
    setShowPassword(false);
    setShowModal(true);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    
    const payload = { ...formData };
    if (!payload.gender) delete payload.gender;
    if (!payload.user_code) delete payload.user_code;
    if (!payload.address) delete payload.address;

    try {
      await api.post('/users/register', payload);
      setShowModal(false);
      fetchData();
    } catch (err) {
      const detail = err.response?.data?.detail;
      let errorMsg = 'Tạo tài khoản thất bại.';
      if (typeof detail === 'string') {
        if (detail === 'Email already registered') {
          errorMsg = 'Email này đã được đăng ký.';
        } else {
          errorMsg = detail;
        }
      } else if (Array.isArray(detail)) {
        errorMsg = 'Lỗi dữ liệu: ' + detail.map(d => d.msg).join(', ');
      }
      setFormError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  // Filter & Pagination
  const filteredUsers = useMemo(() => {
    return users.filter(u => {
      const matchSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (u.user_code && u.user_code.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      // We don't have a status in DB really, so we just mock statusFilter logic if needed
      return matchSearch && matchRole;
    });
  }, [users, searchTerm, roleFilter]);

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const paginatedUsers = filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const getRoleBadge = (role) => {
    if (role === 'admin') return <span className="whitespace-nowrap bg-red-50 text-red-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-red-100">Giáo vụ</span>;
    if (role === 'teacher') return <span className="whitespace-nowrap bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">Giảng viên</span>;
    return <span className="whitespace-nowrap bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-100">Sinh viên</span>;
  };

  const getAvatarColors = (role) => {
    if (role === 'admin') return 'bg-red-100 text-red-700 border border-red-200';
    if (role === 'teacher') return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
    return 'bg-blue-100 text-blue-700 border border-blue-200';
  };

  return (
    <div className="w-full max-w-[1500px] mx-auto space-y-10 animate-fade-in pb-20 pt-4 px-4 xl:px-8">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Quản lý Người dùng</h1>
          <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
            <span className="bg-slate-100 px-3 py-1 rounded-full font-bold text-slate-700">Tổng cộng {stats.users} người dùng</span>
            <span>Hoạt động trong 24 giờ qua: {Math.floor(stats.users * 0.4)}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all focus:outline-none">
            <Bell className="h-5 w-5" />
          </button>
          <button className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-blue-600 hover:border-blue-200 shadow-sm transition-all focus:outline-none">
            <Settings className="h-5 w-5" />
          </button>
          <button 
            onClick={openModal}
            className="flex items-center gap-2 bg-[#0F172A] hover:bg-slate-800 text-white px-6 py-3 rounded-2xl text-sm font-black uppercase tracking-wide transition-all shadow-xl shadow-slate-900/10 active:scale-95 border border-slate-700"
          >
            <Plus className="h-4 w-4" /> Thêm người dùng mới
          </button>
        </div>
      </div>

      {/* Stats Cards Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl transition-all duration-300 relative overflow-hidden">
           <div className="absolute top-0 right-0 p-6">
              <span className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">+12% Tháng này</span>
           </div>
           <div className="flex flex-col mb-4">
              <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 text-slate-600 mb-6 group-hover:bg-[#0F172A] group-hover:text-white transition-all">
                <BarChart3 className="h-5 w-5" />
              </div>
              <span className="text-sm font-black text-slate-400 uppercase tracking-wide mb-2">Sinh viên</span>
           </div>
           <span className="text-5xl font-black text-slate-900 tracking-tighter">{stats.students}</span>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl transition-all duration-300">
           <div className="flex flex-col mb-4">
              <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100 text-blue-600 mb-6 group-hover:bg-blue-600 group-hover:text-white transition-all">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-sm font-black text-slate-400 uppercase tracking-wide mb-2">Giảng viên</span>
           </div>
           <span className="text-5xl font-black text-slate-900 tracking-tighter">{stats.teachers}</span>
        </div>

        <div className="bg-white rounded-[2.5rem] p-8 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl transition-all duration-300">
           <div className="flex flex-col mb-4">
              <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center border border-purple-100 text-purple-600 mb-6 group-hover:bg-purple-600 group-hover:text-white transition-all">
                <Shield className="h-5 w-5" />
              </div>
              <span className="text-sm font-black text-slate-400 uppercase tracking-wide mb-2">Cán bộ / Giáo vụ</span>
           </div>
           <span className="text-5xl font-black text-slate-900 tracking-tighter">{stats.admins}</span>
        </div>
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-[3rem] shadow-sm border border-slate-100 overflow-hidden">
        
        {/* Table Controls */}
        <div className="p-8 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
           <div className="relative w-full md:w-96">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm theo tên, mã số hoặc email..." 
                className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-4 text-sm font-bold text-slate-700 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-300 shadow-sm transition-all"
                value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              />
           </div>
           <div className="flex items-center gap-4 w-full md:w-auto">
              {!filterRole && (
                <div className="relative">
                   <select 
                     className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 pr-12 text-sm font-black text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer"
                     value={roleFilter}
                     onChange={(e) => { setRoleFilter(e.target.value); setCurrentPage(1); }}
                   >
                     <option value="all">Tất cả vai trò</option>
                     <option value="student">Sinh viên</option>
                     <option value="teacher">Giảng viên</option>
                     <option value="admin">Giáo vụ</option>
                   </select>
                   <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
                </div>
              )}
              
              <div className="relative">
                 <select 
                   className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 pr-12 text-sm font-black text-slate-700 shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/10 appearance-none cursor-pointer"
                   value={statusFilter}
                   onChange={(e) => setStatusFilter(e.target.value)}
                 >
                   <option value="all">Trạng thái</option>
                   <option value="active">Hoạt động</option>
                   <option value="disabled">Khóa</option>
                 </select>
                 <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
              </div>

              <button className="bg-white border border-slate-200 p-4 rounded-2xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-sm">
                <Filter className="h-5 w-5" />
              </button>
           </div>
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          {loading ? (
             <div className="p-20 flex justify-center">
               <div className="w-12 h-12 border-4 border-slate-100 border-t-blue-600 rounded-full animate-spin"></div>
             </div>
          ) : paginatedUsers.length === 0 ? (
             <div className="p-20 text-center flex flex-col items-center gap-4">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                  <Search className="h-8 w-8 text-slate-300" />
                </div>
                <h3 className="text-xl font-black text-slate-700">Không tìm thấy người dùng</h3>
                <p className="text-sm font-medium text-slate-400">Thử thay đổi từ khóa hoặc bộ lọc tìm kiếm.</p>
             </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="px-8 py-6 text-center w-20">STT</th>
                  <th className="px-6 py-6 w-40">MÃ</th>
                  <th className="px-6 py-6 w-72">HỌ VÀ TÊN</th>
                  <th className="px-6 py-6">EMAIL & GIỚI TÍNH</th>
                  <th className="px-6 py-6">ĐỊA CHỈ</th>
                  <th className="px-8 py-6 w-32">VAI TRÒ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {paginatedUsers.map((u, idx) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-8 py-6 text-center text-sm font-bold text-slate-300">
                      {(currentPage - 1) * itemsPerPage + idx + 1 < 10 
                        ? `0${(currentPage - 1) * itemsPerPage + idx + 1}` 
                        : (currentPage - 1) * itemsPerPage + idx + 1}
                    </td>
                    <td className="px-6 py-6">
                      <span className="text-sm font-black text-slate-900">{u.user_code || '---'}</span>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex items-center gap-4">
                        {u.role === 'teacher' ? (
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`} alt="avatar" className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200" />
                        ) : (
                          <InitialsAvatar name={u.name} colorClass={getAvatarColors(u.role)} />
                        )}
                        <span className="text-base font-black text-slate-800">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-6">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-800">{u.email}</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                          {u.gender ? (u.gender === 'Nam' ? 'NAM' : 'NỮ') : 'N/A'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-6 text-sm font-medium text-slate-600">
                      {u.address || 'Vietnam'}
                    </td>
                    <td className="px-8 py-6">
                      {getRoleBadge(u.role)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && paginatedUsers.length > 0 && (
          <div className="px-8 py-6 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/30">
            <span className="text-sm font-medium text-slate-500">
              Hiển thị <span className="font-bold text-slate-900">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-bold text-slate-900">{Math.min(currentPage * itemsPerPage, filteredUsers.length)}</span> trong số <span className="font-bold text-slate-900">{filteredUsers.length}</span> người dùng
            </span>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setCurrentPage(1)} 
                disabled={currentPage === 1}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 disabled:opacity-50 transition-all font-black text-xs tracking-widest"
              >
                 I&lt;
              </button>
              <button 
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} 
                disabled={currentPage === 1}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-50 transition-all"
              >
                 <ChevronLeft className="h-5 w-5" />
              </button>
              
              <div className="flex items-center gap-1 mx-2">
                 {Array.from({ length: Math.min(3, totalPages) }, (_, i) => i + 1).map(page => (
                   <button 
                     key={page}
                     onClick={() => setCurrentPage(page)}
                     className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black transition-all ${currentPage === page ? 'bg-[#0F172A] text-white shadow-lg' : 'text-slate-600 hover:bg-slate-100'}`}
                   >
                     {page}
                   </button>
                 ))}
                 {totalPages > 3 && <span className="px-2 text-slate-400 font-bold">...</span>}
                 {totalPages > 3 && (
                   <button 
                     onClick={() => setCurrentPage(totalPages)}
                     className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black transition-all ${currentPage === totalPages ? 'bg-[#0F172A] text-white shadow-lg' : 'text-slate-600 hover:bg-slate-100'}`}
                   >
                     {totalPages}
                   </button>
                 )}
              </div>

              <button 
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} 
                disabled={currentPage === totalPages}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-50 transition-all"
              >
                 <ChevronRight className="h-5 w-5" />
              </button>
              <button 
                onClick={() => setCurrentPage(totalPages)} 
                disabled={currentPage === totalPages}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 disabled:opacity-50 transition-all font-black text-xs tracking-widest"
              >
                 &gt;I
              </button>
            </div>
          </div>
        )}
      </div>

      {/* New Glassmorphism Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[100] px-4 animate-fade-in" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-xl overflow-hidden animate-zoom-in" onClick={e => e.stopPropagation()}>
            <div className="px-10 py-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
               <div>
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight">Thêm thành viên mới</h2>
                  <p className="text-sm font-medium text-slate-500 mt-1">Cấp quyền truy cập vào hệ thống học vụ.</p>
               </div>
               <button onClick={() => setShowModal(false)} className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 hover:text-slate-600 border border-slate-200 shadow-sm transition-all focus:outline-none">
                 <X className="h-5 w-5" />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="p-10 space-y-6">
              {formError && (
                <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-sm font-bold italic flex items-center gap-2 border border-red-100">
                  <X className="h-4 w-4 bg-red-600 text-white rounded-full p-0.5" /> {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-6">
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Họ và Tên</label>
                    <input name="name" type="text" required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all" value={formData.name} onChange={handleChange} placeholder="VD: Nguyễn Văn A" />
                 </div>
                 <div>
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Mã định danh</label>
                    <input name="user_code" type="text" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all" value={formData.user_code} onChange={handleChange} placeholder="SV20250001" />
                 </div>
              </div>

              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Email</label>
                 <input name="email" type="email" required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all" value={formData.email} onChange={handleChange} placeholder="sinhvien@school.edu" />
              </div>

              <div className="relative">
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Mật khẩu</label>
                 <input name="password" type={showPassword ? "text" : "password"} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 pr-12 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all" value={formData.password} onChange={handleChange} placeholder="••••••••" />
                 <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-10 text-slate-400 hover:text-slate-600 focus:outline-none">
                   {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                 </button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                 <div className="relative">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Giới tính</label>
                    <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 pr-10 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all appearance-none">
                      <option value="">Chọn giới tính</option>
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                    <ChevronRight className="absolute right-4 top-10 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
                 </div>
                 {!filterRole ? (
                   <div className="relative">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Vai trò</label>
                      <select name="role" value={formData.role} onChange={handleChange} className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 pr-10 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all appearance-none">
                        <option value="student">Sinh viên</option>
                        <option value="teacher">Giảng viên</option>
                        <option value="admin">Giáo vụ / Admin</option>
                      </select>
                      <ChevronRight className="absolute right-4 top-10 h-4 w-4 text-slate-400 rotate-90 pointer-events-none" />
                   </div>
                 ) : (
                   <div>
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Vai trò</label>
                      <div className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 text-sm font-black text-slate-500">
                        {filterRole === 'teacher' ? 'Giảng viên' : 'Sinh viên'}
                      </div>
                   </div>
                 )}
              </div>

              <div>
                 <label className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Địa chỉ</label>
                 <input name="address" type="text" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 text-sm font-black focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white transition-all" value={formData.address} onChange={handleChange} placeholder="Quận/Huyện, Tỉnh/Thành phố" />
              </div>

              <div className="flex gap-4 pt-6">
                 <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 py-4 rounded-2xl text-sm font-black uppercase tracking-widest transition-all">
                   Hủy bỏ
                 </button>
                 <button type="submit" disabled={saving} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl text-sm font-black uppercase tracking-widest shadow-xl shadow-blue-500/20 transition-all active:scale-95 flex items-center justify-center gap-3">
                   {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <CheckCircle className="h-4 w-4" />}
                   Tạo thành viên
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
