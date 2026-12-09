import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MasterControl from './pages/MasterControl';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import SiteLockdown from './components/SiteLockdown';
import ProtectedRoute from './components/ProtectedRoute';
import TouchEmergency from './components/TouchEmergency';
import Home from './pages/Home';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Pending from './pages/Pending';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Skills from './pages/Skills';
import Admin from './pages/Admin';
import Premium from './pages/Premium';
import Profile from './pages/Profile';
import CustomPage from './pages/CustomPage';
import AICenter from './pages/AICenter';
import Suspended from './pages/Suspended';
import Verify from './pages/Verify';
import SocialNexus from './pages/SocialNexus';

export default function App() {
  useEffect(() => {
    // Right-click disabled globally
    const handleContextMenu = (e) => e.preventDefault();

    // Anti-screenshot key detection
    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        navigator.clipboard.writeText('Screenshots are disabled for security reasons.');
        alert('Screenshots are strictly prohibited on this platform.');
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        alert('Saving is disabled.');
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <TouchEmergency user={user} />
        <SiteLockdown />
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/pending" element={<Pending />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/dashboard" element={<ProtectedRoute premium><Dashboard /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/projects" element={<ProtectedRoute premium><Projects /></ProtectedRoute>} />
            <Route path="/projects/:id" element={<ProtectedRoute premium><ProjectDetail /></ProtectedRoute>} />
            <Route path="/skills" element={<ProtectedRoute premium><Skills /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />`n            <Route path="/ai" element={<ProtectedRoute premium><AICenter /></ProtectedRoute>} />`n            <Route path="/social-nexus" element={<SocialNexus />} />
            <Route path="/suspended" element={<Suspended />} />
            <Route path="/page/:slug" element={<ProtectedRoute><CustomPage /></ProtectedRoute>} />
            <Route path="/master" element={<MasterControl />} />
      </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}




