import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, User, BookOpen, Users, FileText, MessageSquare, Bell, Check, LayoutDashboard } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import api from '../services/api';

const Topbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notifRef = useRef();

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications/my');
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50 h-16 flex items-center">
      {/* Logo area — same width as sidebar for alignment */}
      <div className="w-72 flex-shrink-0 flex items-center px-6 border-r border-slate-200 h-full">
        <Link to="/" className="flex items-center text-primary-600 font-bold text-xl">
          <BookOpen className="h-6 w-6 mr-2" />
          EduManage
        </Link>
      </div>

      {/* Center title */}
      <div className="flex-1 flex items-center justify-center">
        <h1 className="text-base font-semibold text-slate-600 tracking-wide">Hệ Thống Quản Lý Điểm Sinh Viên</h1>
      </div>

      {/* Top right area */}
      <div className="flex items-center justify-end px-6 space-x-4">
        {user && (
          <>
            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-slate-500 hover:text-primary-600 transition-colors focus:outline-none rounded-lg hover:bg-slate-100"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden z-50">
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                    <h3 className="text-sm font-semibold text-slate-800">Thông báo</h3>
                    <span className="text-xs text-primary-600 bg-primary-50 px-2 py-1 rounded-full font-medium">{unreadCount} mới</span>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-sm text-slate-500">Chưa có thông báo nào.</div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {notifications.map(n => (
                          <div key={n.id} className={`p-4 hover:bg-slate-50 transition-colors flex gap-3 ${!n.is_read ? 'bg-blue-50/30' : ''}`}>
                            <div className={`mt-1 flex-shrink-0 w-2 h-2 rounded-full ${!n.is_read ? 'bg-blue-500' : 'bg-transparent'}`}></div>
                            <div className="flex-1">
                              <p className={`text-sm ${!n.is_read ? 'text-slate-800 font-medium' : 'text-slate-600'}`}>{n.message}</p>
                              <p className="text-xs text-slate-400 mt-1">{new Date(n.created_at).toLocaleString('vi-VN')}</p>
                            </div>
                            {!n.is_read && (
                              <button onClick={() => markAsRead(n.id)} className="text-slate-400 hover:text-primary-600 focus:outline-none" title="Đánh dấu đã đọc">
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Separator */}
            <div className="h-8 w-px bg-slate-200"></div>

            {/* User Profile Dropdown */}
            <div className="relative group">
              <button className="flex items-center space-x-3 px-3 py-1.5 rounded-xl border-2 border-transparent hover:border-slate-200 hover:bg-slate-50 transition-all focus:outline-none">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-white font-bold text-sm shadow-sm overflow-hidden border-2 border-white">
                  {user.role === 'teacher' ? (
                    <img src="https://i.pravatar.cc/100?u=teacher" alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-bold text-slate-800 leading-tight">
                    {user.role === 'teacher' ? `TS. ${user.name}` : user.name}
                  </p>
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest leading-tight">
                    {user.role === 'admin' ? 'Quản trị hệ thống' : user.role === 'teacher' ? 'Giảng viên cao cấp' : 'Sinh viên tiêu chuẩn'}
                  </p>
                </div>
              </button>

              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 overflow-hidden">
                <div className="px-5 py-4 bg-slate-50 border-b border-slate-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center font-bold text-base shadow-sm overflow-hidden border-2 border-white">
                      {user.role === 'teacher' ? (
                        <img src="https://i.pravatar.cc/100?u=teacher" alt="avatar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{user.name}</p>
                      <p className="text-xs text-slate-500 font-medium">{user.email}</p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className={`inline-flex items-center px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-lg
                      ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                        user.role === 'teacher' ? 'bg-blue-100 text-blue-700' :
                        'bg-green-100 text-green-700'}`}>
                      {user.role === 'admin' ? 'Admin Access' : user.role === 'teacher' ? 'Faculty Member' : 'Student'}
                    </span>
                  </div>
                </div>
                <div className="p-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center px-4 py-3 text-sm font-medium text-red-600 rounded-xl hover:bg-red-50 transition-all group/logout"
                  >
                    <LogOut className="h-4 w-4 mr-3 group-hover/logout:animate-pulse" />
                    Đăng xuất
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
};

const SidebarLink = ({ to, icon: Icon, label, isActive }) => (
  <Link 
    to={to} 
    className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-xl border transition-all cursor-pointer
      ${isActive 
        ? 'border-primary-400 bg-primary-50 text-primary-700 shadow-sm' 
        : 'border-slate-100 bg-white text-slate-700 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700'
      }`}
  >
    <Icon className="h-[18px] w-[18px] mr-3 flex-shrink-0" /> {label}
  </Link>
);

const Sidebar = () => {
  const { user } = useAuth();
  const location = useLocation();
  
  if (!user) return null;

  const adminLinks = [
    { to: '/admin/users', icon: Users, label: 'Người Dùng' },
    { to: '/admin/teachers', icon: User, label: 'Giáo Viên' },
    { to: '/admin/students', icon: User, label: 'Sinh Viên' },
    { to: '/admin/subjects', icon: BookOpen, label: 'Môn Học' },
    { to: '/admin/classes', icon: FileText, label: 'Lớp Học' },
  ];

  const teacherLinks = [
    { to: '/teacher/classes', icon: FileText, label: 'Lớp Phụ Trách' },
  ];

  const studentLinks = [
    { to: '/student/grades', icon: FileText, label: 'Bảng Điểm' },
  ];

  const links = user.role === 'admin' ? adminLinks : user.role === 'teacher' ? teacherLinks : studentLinks;
  const sectionTitle = user.role === 'admin' ? 'QUẢN LÝ' : user.role === 'teacher' ? 'GIẢNG DẠY' : 'HỌC TẬP';

  return (
    <aside className="w-72 flex-shrink-0 bg-white border-r border-slate-200 h-full flex flex-col overflow-y-auto">
      {/* Dashboard — always on top */}
      <div className="px-3 pt-4 pb-2">
        <p className="px-4 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">TỔNG QUAN</p>
        <SidebarLink to="/" icon={LayoutDashboard} label="Tổng Quan Hệ Thống" isActive={location.pathname === '/'} />
      </div>

      {/* Divider */}
      <div className="mx-5 border-t border-slate-100"></div>

      {/* Section Label */}
      <div className="px-6 pt-4 pb-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{sectionTitle}</p>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 space-y-1">
        {links.map(link => (
          <SidebarLink key={link.to} to={link.to} icon={link.icon} label={link.label} isActive={location.pathname === link.to} />
        ))}
      </nav>

      {/* Divider */}
      <div className="mx-5 border-t border-slate-100"></div>

      {/* Forum — Bottom Section */}
      <div className="px-3 py-4 mt-auto">
        <p className="px-4 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">CỘNG ĐỒNG</p>
        <SidebarLink to="/forum" icon={MessageSquare} label="Diễn Đàn" isActive={location.pathname === '/forum'} />
      </div>
    </aside>
  );
};

const Layout = () => {
  const { user } = useAuth();
  
  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">
      <Topbar />
      <div className="flex flex-1 overflow-hidden">
        {user && <Sidebar />}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 animate-fade-in bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;

