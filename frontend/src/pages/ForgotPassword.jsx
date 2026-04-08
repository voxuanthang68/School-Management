import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { BookOpen, Mail, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setMessage('');
    setResetToken('');

    try {
      const res = await api.post('/users/forgot-password', { email });
      setMessage(res.data.message);
      if (res.data.reset_token) {
        setResetToken(res.data.reset_token);
      }
      setIsSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Gửi yêu cầu thất bại');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full glass-panel p-8 space-y-8 animate-slide-up">
        <div className="text-center">
          <BookOpen className="mx-auto h-12 w-12 text-primary-600" />
          <h2 className="mt-6 text-3xl font-extrabold text-slate-900">Quên mật khẩu?</h2>
          <p className="mt-2 text-sm text-slate-600">
            Hãy nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu.
          </p>
        </div>

        {isSubmitted ? (
          <div className="space-y-6">
            <div className="bg-green-50 text-green-700 p-4 rounded-xl flex items-start shadow-sm">
              <CheckCircle className="h-5 w-5 mr-3 mt-0.5 flex-shrink-0" />
              <p className="text-sm font-medium">{message}</p>
            </div>

            {resetToken && (
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl space-y-2 animate-pulse">
                <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Chế độ thử nghiệm:</p>
                <p className="text-sm text-amber-800">Bấm vào link bên dưới để đặt lại mật khẩu ngay (không cần check mail):</p>
                <Link
                  to={`/reset-password?token=${resetToken}`}
                  className="block p-2 bg-white border border-amber-200 rounded text-xs font-mono text-amber-600 break-all hover:bg-amber-100 transition-colors"
                >
                  {window.location.origin}/reset-password?token={resetToken}
                </Link>
              </div>
            )}

            <div className="text-center">
              <p className="text-sm text-slate-500 mb-4">
                Nếu không thấy email trong vài phút, hãy kiểm tra thư mục Spam hoặc thử lại.
              </p>
              <Link to="/login" className="btn-primary w-full inline-block text-center">
                Quay lại Đăng nhập
              </Link>
            </div>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-center shadow-sm">
                <AlertCircle className="h-5 w-5 mr-2" />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">Địa chỉ Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="h-5 w-5" />
                  </span>
                  <input
                    id="email"
                    type="email"
                    required
                    className="input-field pl-10"
                    placeholder="you@school.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="btn-primary w-full py-3 flex justify-center items-center"
              >
                {isLoading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                ) : (
                  'Gửi yêu cầu'
                )}
              </button>
            </div>

            <div className="text-center">
              <Link to="/login" className="text-sm font-medium text-slate-500 hover:text-primary-600 flex items-center justify-center transition-colors">
                <ArrowLeft className="h-4 w-4 mr-1" /> Quay lại Đăng nhập
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
