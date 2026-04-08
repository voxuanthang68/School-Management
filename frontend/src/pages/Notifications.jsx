import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Bell, 
  CheckCircle2, 
  Clock, 
  ArrowLeft, 
  Trash2, 
  MailOpen,
  Filter,
  Inbox,
  AlertCircle,
  ChevronRight,
  Search
} from 'lucide-react';

const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.get('/notifications/my');
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      if (selectedNotif?.id === id) {
        setSelectedNotif(prev => ({ ...prev, is_read: true }));
      }
    } catch (err) {
      console.error("Error marking as read:", err);
    }
  };

  const filteredNotifs = notifications.filter(n => {
    if (filter === 'unread') return !n.is_read;
    if (filter === 'read') return n.is_read;
    return true;
  }).filter(n => 
    n.message.toLowerCase().includes(searchTerm.toLowerCase()) || 
    n.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getNotifIcon = (type, isRead) => {
    switch (type) {
      case 'grade_update': return <CheckCircle2 className={`h-5 w-5 ${isRead ? 'text-slate-400' : 'text-emerald-500'}`} />;
      case 'system': return <AlertCircle className={`h-5 w-5 ${isRead ? 'text-slate-400' : 'text-primary-500'}`} />;
      case 'forum': return <MailOpen className={`h-5 w-5 ${isRead ? 'text-slate-400' : 'text-blue-500'}`} />;
      default: return <Bell className={`h-5 w-5 ${isRead ? 'text-slate-400' : 'text-amber-500'}`} />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in px-4 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-slate-900 hover:shadow-md transition-all active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Hộp thư</h1>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">
              {notifications.filter(n => !n.is_read).length} thông báo chưa đọc
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm thông báo..." 
              className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-500 transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <div className="col-span-12 lg:col-span-3 space-y-4">
          <div className="bg-white border border-slate-100 rounded-[2rem] p-5 shadow-sm">
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 px-2">Bộ lọc</h3>
             <div className="space-y-1">
                {[
                  { id: 'all', label: 'Tất cả', icon: Inbox, count: notifications.length },
                  { id: 'unread', label: 'Chưa đọc', icon: Bell, count: notifications.filter(n => !n.is_read).length },
                  { id: 'read', label: 'Đã đọc', icon: MailOpen, count: notifications.filter(n => n.is_read).length },
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setFilter(item.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${filter === item.id ? 'bg-[#0a1d37] text-white shadow-lg' : 'text-slate-600 hover:bg-slate-50'}`}
                  >
                    <div className="flex items-center gap-3 text-sm font-bold">
                       <item.icon className="h-4 w-4" />
                       {item.label}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${filter === item.id ? 'bg-white/20' : 'bg-slate-100 text-slate-400'}`}>
                       {item.count}
                    </span>
                  </button>
                ))}
             </div>
          </div>
          
          <div className="bg-[#0a1d37] rounded-[2rem] p-6 text-white text-center relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-16 -mt-16 group-hover:scale-110 transition-transform"></div>
             <p className="text-[10px] font-black text-blue-300 uppercase tracking-widest mb-2 relative z-10">Mẹo nhỏ</p>
             <p className="text-sm font-medium text-slate-300 relative z-10 leading-relaxed">
               Nhấn vào bất kỳ thông báo nào để xem chi tiết nội dung.
             </p>
          </div>
        </div>

        {/* Notifs List */}
        <div className="col-span-12 lg:col-span-9">
          {loading ? (
             <div className="space-y-4">
                {[1,2,3,4].map(i => <div key={i} className="h-24 bg-white border border-slate-100 rounded-2xl animate-pulse"></div>)}
             </div>
          ) : filteredNotifs.length === 0 ? (
             <div className="bg-white border border-slate-100 rounded-[2rem] p-20 text-center shadow-sm">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                   <Inbox className="h-10 w-10 text-slate-200" />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">Không tìm thấy thông báo</h3>
                <p className="text-slate-400 max-w-xs mx-auto">
                   {searchTerm ? 'Không tìm thấy kết quả phù hợp với tìm kiếm của bạn.' : 'Bạn hiện không có thông báo nào trong hộp thư này.'}
                </p>
             </div>
          ) : (
            <div className="bg-white border border-slate-100 rounded-[2rem] shadow-sm overflow-hidden divide-y divide-slate-50">
              {filteredNotifs.map((n) => (
                <div 
                  key={n.id}
                  onClick={() => {
                    setSelectedNotif(n);
                    if (!n.is_read) markAsRead(n.id);
                  }}
                  className={`group flex items-start gap-5 p-6 cursor-pointer transition-all hover:bg-slate-50 ${!n.is_read ? 'bg-blue-50/20' : ''}`}
                >
                  <div className={`mt-1 p-3 rounded-2xl transition-colors ${!n.is_read ? 'bg-white shadow-sm' : 'bg-slate-50'}`}>
                    {getNotifIcon(n.type, n.is_read)}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-black uppercase tracking-widest ${n.is_read ? 'text-slate-300' : 'text-primary-600'}`}>
                        {n.type === 'grade_update' ? 'Cập nhật điểm' : n.type === 'system' ? 'Hệ thống' : 'Thông báo'}
                      </span>
                      <div className="flex items-center gap-2 text-slate-300">
                        <Clock className="h-3 w-3" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{new Date(n.created_at).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </div>
                    <h4 className={`text-base leading-tight mb-2 ${n.is_read ? 'text-slate-500 font-medium' : 'text-slate-900 font-bold'}`}>
                      {n.message}
                    </h4>
                    {!n.is_read && <span className="inline-block w-2.5 h-2.5 bg-blue-500 rounded-full"></span>}
                  </div>
                  <ChevronRight className={`h-5 w-5 mt-4 transition-all ${n.is_read ? 'text-slate-200' : 'text-slate-400 group-hover:translate-x-1 group-hover:text-primary-500'}`} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedNotif && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm animate-fade-in" onClick={() => setSelectedNotif(null)}></div>
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-zoom-in">
             <div className="p-10">
                <div className="flex justify-between items-start mb-8">
                   <div className={`p-4 rounded-2xl ${selectedNotif.is_read ? 'bg-slate-50 text-slate-400' : 'bg-primary-50 text-primary-600'}`}>
                      {getNotifIcon(selectedNotif.type, false)}
                   </div>
                   <button onClick={() => setSelectedNotif(null)} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors">
                      <Trash2 className="h-5 w-5" />
                   </button>
                </div>
                
                <h2 className="text-2xl font-black text-slate-900 mb-4 leading-tight">Chi tiết thông báo</h2>
                <div className="bg-slate-50 rounded-2xl p-6 mb-8">
                   <p className="text-slate-700 text-lg font-medium leading-relaxed italic">
                     "{selectedNotif.message}"
                   </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-10">
                   <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Thời gian</p>
                      <p className="text-sm font-bold text-slate-800">{new Date(selectedNotif.created_at).toLocaleString('vi-VN')}</p>
                   </div>
                   <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Trạng thái</p>
                      <p className="text-sm font-bold text-slate-800">{selectedNotif.is_read ? 'Đã đọc' : 'Chưa đọc'}</p>
                   </div>
                </div>

                <button 
                  onClick={() => setSelectedNotif(null)}
                  className="w-full bg-[#0a1d37] text-white py-5 rounded-2xl font-black uppercase tracking-widest shadow-xl transition-all active:scale-95 hover:shadow-2xl"
                >
                  Đóng
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
