import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import StudentPage from './pages/StudentPage';
import MentorPage from './pages/MentorPage';
import AdminPage from './pages/AdminPage';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route
        path="/login"
        element={user ? <Navigate to={`/${user.role.toLowerCase()}`} replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to={`/${user.role.toLowerCase()}`} replace /> : <Register />}
      />

      {/* Protected routes */}
      <Route
        path="/student"
        element={user?.role === 'STUDENT' ? <StudentPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/mentor"
        element={user?.role === 'MENTOR' || user?.role === 'ADMIN' ? <MentorPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/admin"
        element={user?.role === 'ADMIN' ? <AdminPage /> : <Navigate to="/login" replace />}
      />

      {/* Default redirect */}
      <Route
        path="/"
        element={
          user ? (
            <Navigate to={`/${user.role.toLowerCase()}`} replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}

export default App;


