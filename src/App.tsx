import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { UploadPDF } from './pages/UploadPDF';
import { QuestionsBank } from './pages/QuestionsBank';
import { MockTests } from './pages/MockTests';
import { QuizMode } from './pages/QuizMode';
import { Settings } from './pages/Settings';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">Loading...</div>;
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden text-cyan-50">
      {/* GLOBAL BACKGROUND */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <img 
          src="/chicken.jpg"
          className="w-full h-full object-cover"
          alt=""
        />
      </div>
      
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          <Route path="/" element={user ? <Layout user={user} /> : <Navigate to="/login" />}>
            <Route index element={<Dashboard />} />
            <Route path="upload" element={<UploadPDF />} />
            <Route path="questions" element={<QuestionsBank />} />
            <Route path="tests" element={<MockTests />} />
            <Route path="quiz/:id" element={<QuizMode />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
}
