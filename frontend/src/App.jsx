import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';

import UsersAdmin from './pages/Admin/Users';
import ClassesAdmin from './pages/Admin/Classes';
import SubjectsAdmin from './pages/Admin/Subjects';
import TeacherClasses from './pages/Teacher/Classes';
import TeacherGrades from './pages/Teacher/Grades';
import TeacherGradeEntry from './pages/Teacher/GradeEntry';
import StudentGrades from './pages/Student/Grades';
import Forum from './pages/Forum/Forum';
import Dashboard from './pages/Dashboard';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Notifications from './pages/Notifications';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            {/* Default redirect based on role could be handled in Layout or AuthContext, for now we let it mount Layout and users navigate */}
            <Route index element={<Dashboard />} />
            
            {/* Admin Routes */}
            <Route path="admin/users" element={<ProtectedRoute roles={['admin']}><UsersAdmin /></ProtectedRoute>} />
            <Route path="admin/teachers" element={<ProtectedRoute roles={['admin']}><UsersAdmin filterRole="teacher" /></ProtectedRoute>} />
            <Route path="admin/students" element={<ProtectedRoute roles={['admin']}><UsersAdmin filterRole="student" /></ProtectedRoute>} />
            <Route path="admin/classes" element={<ProtectedRoute roles={['admin']}><ClassesAdmin /></ProtectedRoute>} />
            <Route path="admin/subjects" element={<ProtectedRoute roles={['admin']}><SubjectsAdmin /></ProtectedRoute>} />
            
            {/* Teacher Routes */}
            <Route path="teacher/classes" element={<ProtectedRoute roles={['teacher']}><TeacherClasses /></ProtectedRoute>} />
            <Route path="teacher/classes/:classId/grades" element={<ProtectedRoute roles={['teacher', 'admin']}><TeacherGrades /></ProtectedRoute>} />
            <Route path="teacher/classes/:classId/grade-entry" element={<ProtectedRoute roles={['teacher', 'admin']}><TeacherGradeEntry /></ProtectedRoute>} />
            
            {/* Student Routes */}
            <Route path="student/grades" element={<ProtectedRoute roles={['student']}><StudentGrades /></ProtectedRoute>} />
            
            {/* Forum */}
            <Route path="forum" element={<ProtectedRoute><Forum /></ProtectedRoute>} />
            
            {/* Notifications */}
            <Route path="notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          </Route>
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
