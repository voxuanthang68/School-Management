import { useState, useEffect } from 'react';
import api from '../../services/api';
import { MessageSquare, Send, User, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const Forum = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [commentInputs, setCommentInputs] = useState({});
  const { user } = useAuth();

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await api.get('/posts/');
      setPosts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    try {
      const res = await api.post('/posts/', { title: newTitle, content: newContent });
      setPosts([res.data, ...posts]); // Add new post at top
      setNewTitle('');
      setNewContent('');
    } catch (err) {
      alert("Tạo bài viết thất bại.");
    }
  };

  const handleAddComment = async (postId) => {
    const comment = commentInputs[postId];
    if (!comment || !comment.trim()) return;
    try {
      const res = await api.post(`/posts/${postId}/comments`, null, {
        params: { content: comment } // In fastapi query param
      });
      // Replace updated post in state
      setPosts(posts.map(p => p.id === postId ? res.data : p));
      setCommentInputs({ ...commentInputs, [postId]: '' });
    } catch (err) {
      alert("Thêm bình luận thất bại.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center">
          <MessageSquare className="h-6 w-6 mr-2 text-primary-600" />
          Diễn Đàn Thảo Luận Chung
        </h1>
      </div>

      <div className="glass-panel p-6 mb-8">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Bắt đầu cuộc thảo luận mới</h3>
        <form onSubmit={handleCreatePost} className="space-y-4">
          <input
            type="text"
            placeholder="Tiêu đề bài viết"
            className="input-field font-medium text-lg"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <textarea
            placeholder="Bạn đang nghĩ gì?"
            className="input-field min-h-[100px] resize-y"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-primary flex items-center">
              <Send className="h-4 w-4 mr-2" /> Đăng bài
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="text-center text-slate-500 py-8">Đang tải bài viết...</div>
      ) : posts.length === 0 ? (
        <div className="glass-panel p-8 text-center text-slate-500">
          Chưa có cuộc thảo luận nào. Hãy là người đầu tiên đăng tải!
        </div>
      ) : (
        <div className="space-y-6">
          {posts.map(post => (
            <div key={post.id} className="glass-panel overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-xl font-bold text-slate-900 mb-2">{post.title}</h2>
                <p className="text-slate-700 whitespace-pre-wrap">{post.content}</p>
                <div className="flex items-center text-xs text-slate-500 mt-4 space-x-4">
                  <span className="flex items-center"><User className="h-3 w-3 mr-1" /> {post.author_name}</span>
                  <span className="flex items-center"><Clock className="h-3 w-3 mr-1" /> {new Date(post.created_at).toLocaleString()}</span>
                </div>
              </div>
              
              <div className="bg-slate-50 p-6 space-y-4">
                <h4 className="text-sm font-semibold text-slate-700">Bình luận ({post.comments.length})</h4>
                {post.comments.length > 0 ? (
                  <div className="space-y-3">
                    {post.comments.map((comment, idx) => (
                      <div key={idx} className="bg-white p-3 rounded-xl shadow-sm border border-slate-100">
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-sm font-semibold text-slate-800">{comment.author_name}</span>
                          <span className="text-xs text-slate-400">{new Date(comment.created_at).toLocaleString()}</span>
                        </div>
                        <p className="text-sm text-slate-600">{comment.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">Chưa có bình luận nào.</p>
                )}
                
                <div className="mt-4 flex space-x-2">
                  <input
                    type="text"
                    placeholder="Viết bình luận..."
                    className="input-field py-2 text-sm flex-1"
                    value={commentInputs[post.id] || ''}
                    onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                    onKeyPress={(e) => { if (e.key === 'Enter') handleAddComment(post.id); }}
                  />
                  <button 
                    onClick={() => handleAddComment(post.id)}
                    className="btn-primary py-2 px-3 text-sm flex-shrink-0"
                  >
                    Trả lời
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Forum;
