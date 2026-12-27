// Picks the page from the address after the #. Everyone signs in first.
import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useAccount } from './hooks/useAccount.jsx';
import LessonEditorPage from './pages/editor/LessonEditorPage.jsx';
import HomePage from './pages/home/HomePage.jsx';
import LessonPage from './pages/lesson/LessonPage.jsx';
import CannotLoad from './pages/login/CannotLoad.jsx';
import LoginPage from './pages/login/LoginPage.jsx';
import UnfinishedAccount from './pages/login/UnfinishedAccount.jsx';
import ClassesPage from './pages/teacher/ClassesPage.jsx';
import ClassPage from './pages/teacher/ClassPage.jsx';
import StudentPage from './pages/teacher/StudentPage.jsx';
import UnitPage from './pages/unit/UnitPage.jsx';

export default function App() {
  const { status, isTeacher } = useAccount();
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);

  if (status === 'loading') return <p className="starting">Loading…</p>;
  if (status === 'signedOut') return <LoginPage />;
  if (status === 'unfinished') return <UnfinishedAccount />;
  if (status === 'failed') return <CannotLoad />;
  return (
    <Routes key={pathname}>{/* a new address always starts a fresh page */}
      <Route path="/" element={<HomePage />} />
      <Route path="/:unitId" element={<UnitPage />} />
      <Route path="/:unitId/:slug/:classId?" element={<LessonPage />} />
      {isTeacher && <>
        <Route path="/teacher" element={<ClassesPage />} />
        <Route path="/teacher/class/:classId/:unitId?/:slug?" element={<ClassPage />} />
        <Route path="/teacher/class/:classId/:unitId/:slug/edit" element={<LessonEditorPage />} />
        <Route path="/teacher/student/:uid/:unitId?/:slug?/:from?/:stepId?" element={<StudentPage />} />
      </>}
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
}
