import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, AlertCircle } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin/users');
      else if (user.role === 'teacher') navigate('/teacher/classes');
      else navigate('/student/grades');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-50">
      <div className="glass-panel p-8 w-full max-w-md animate-fade-in">
        <div className="flex flex-col items-center mb-8">
          <div className="bg-primary-100 p-3 rounded-full mb-4">
            <LogIn className="h-8 w-8 text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">EduManage</h1>
          <p className="text-sm text-slate-500 font-medium">Hệ Thống Quản Lý Điểm Sinh Viên</p>
        </div>

        <form className="space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg flex items-center text-sm border border-red-100 italic">
              <AlertCircle className="h-4 w-4 mr-2" />
              {error === 'Incorrect email or password' ? 'Email hoặc mật khẩu không chính xác' : error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5" htmlFor="email">
                Email / Mã Số
              </label>
              <input
                id="email"
                type="text"
                required
                className="input-field"
                placeholder="vidu@edu.vn"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest" htmlFor="password">
                  Mật khẩu
                </label>
                <Link to="/forgot-password" size="sm" className="text-xs text-primary-600 font-bold hover:underline">
                  Quên mật khẩu?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                required
                className="input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary h-12 flex items-center justify-center font-bold"
          >
            {isLoading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div> : 'Đăng nhập'}
          </button>

          <div className="text-center pt-4 border-t border-slate-100">
            <span className="text-sm text-slate-400 font-medium italic">Bạn chưa có tài khoản? </span>
            <Link to="/register" className="text-sm text-primary-600 font-bold hover:underline">
              Đăng ký ngay
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
