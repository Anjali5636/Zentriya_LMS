import React, { useState, useEffect } from 'react';
import { Bell, GraduationCap, Layout, BookOpen, Clock, LogOut, CheckSquare, Award, Menu, X, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation, useNavigate, Routes, Route, Navigate } from 'react-router-dom';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import AdminDashboard from './components/AdminDashboard';
import TrainerDashboard from './components/TrainerDashboard';
import StudentDashboard from './components/StudentDashboard';
import CertificateModal from './components/CertificateModal';
import PublicVerifyScreen from './components/PublicVerifyScreen';
import { Certificate, Notification } from './types';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  // Session authentication states
  const [token, setToken] = useState<string | null>(localStorage.getItem('zentriya_lms_token'));
  const [user, setUser] = useState<any | null>(null);
  const [viewingRole, setViewingRole] = useState<'admin' | 'trainer' | 'student'>('student');
  const [profileTrigger, setProfileTrigger] = useState(0);
  
  // App navigation state
  const [currentTab, setCurrentTab] = useState('dashboard');

  // Sync active path with tab state
  useEffect(() => {
    if (!token || !user) return;
    
    const pathParts = location.pathname.split('/');
    // e.g. /dashboard/students -> subtab is "students"
    const subtab = pathParts[2] || 'dashboard';
    
    // Redirect bare "/" to nested dashboard
    if (location.pathname === '/' || location.pathname === '' || location.pathname === '/dashboard') {
      navigate('/dashboard/dashboard', { replace: true });
    } else {
      setCurrentTab(subtab);
    }
  }, [location.pathname, token, user, navigate]);

  const handleTabChange = (tabId: string) => {
    navigate(`/dashboard/${tabId}`);
  };
  
  // Live notifications state
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Active certificate display state
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);

  // System branding configurations and dynamic favicon
  const [systemSettings, setSystemSettings] = useState<any>(null);

  useEffect(() => {
    const fetchBrandingSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setSystemSettings(data);
          
          // Dynamically update browser tab favicon
          if (data && data.favicon) {
            let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
            if (!link) {
              link = document.createElement('link');
              link.rel = 'icon';
              document.getElementsByTagName('head')[0].appendChild(link);
            }
            link.href = data.favicon;
          }
        }
      } catch (e) {
        console.error('Failed to load branding settings:', e);
      }
    };
    fetchBrandingSettings();
  }, []);

  // Fetch current profile and notifications on mount or token changes
  useEffect(() => {
    if (!token) {
      setUser(null);
      setNotifications([]);
      return;
    }

    const loadProfile = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const response = await fetch('/api/auth/me', { headers });
        if (response.ok) {
          const u = await response.json();
          setUser(u);
          setViewingRole(u.role);
          localStorage.setItem('zentriya_lms_token', token);
          
          // Fetch notifications
          const notRes = await fetch('/api/notifications', { headers });
          if (notRes.ok) {
            const list: Notification[] = await notRes.json();
            setNotifications(list);
            setUnreadCount(list.filter((n) => !n.read).length);
          }
        } else {
          // Token is expired or invalid
          handleLogout();
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      }
    };

    loadProfile();
  }, [token, profileTrigger]);

  // Periodic notification polling (every 10 seconds for simulated real-time triggers)
  useEffect(() => {
    if (!token || !user) return;
    const interval = setInterval(async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const res = await fetch('/api/notifications', { headers });
        if (res.ok) {
          const list: Notification[] = await res.json();
          setNotifications(list);
          setUnreadCount(list.filter((n) => !n.read).length);
        }
      } catch (e) {
        // Silent error
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [token, user]);

  const handleLoginSuccess = (newToken: string, loggedUser: any) => {
    setToken(newToken);
    setUser(loggedUser);
    setViewingRole(loggedUser.role);
    navigate('/dashboard/dashboard');
  };

  const handleProfileUpdate = (newToken?: string) => {
    if (newToken) {
      setToken(newToken);
      localStorage.setItem('zentriya_lms_token', newToken);
    }
    setProfileTrigger((p) => p + 1);
  };

  const handleLogout = () => {
    setToken(null);
    setUser(null);
    setViewingRole('student');
    setNotifications([]);
    setUnreadCount(0);
    localStorage.removeItem('zentriya_lms_token');
  };

  const markNotificationsAsRead = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/notifications/read-all', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Public verification bypass
  const isVerifyPath = location.pathname.startsWith('/verify/');
  if (isVerifyPath) {
    return <PublicVerifyScreen />;
  }

  // If session is unauthenticated, render Login / Register panel
  if (!token || !user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100 font-sans">
      
      {/* Dynamic Sidebar navigation */}
      <Sidebar
        userRole={viewingRole}
        userName={user.name}
        userEmail={user.email}
        userAvatar={user.profile?.avatar}
        currentTab={currentTab}
        setCurrentTab={handleTabChange}
        onLogout={handleLogout}
        unreadNotificationsCount={unreadCount}
        originalRole={user.role}
        onChangeRole={(role) => {
          setViewingRole(role);
          navigate('/dashboard/dashboard');
        }}
      />

      {/* Main viewport area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        
        {/* Top Control Bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex justify-between items-center px-6 shrink-0 relative z-10 select-none">
          <div className="flex items-center gap-3">
            {systemSettings?.globalLogo ? (
              <img 
                src={systemSettings.globalLogo} 
                alt="Global LMS Logo" 
                className="max-h-8 object-contain" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="bg-brand-600 p-1.5 rounded-lg text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold font-display tracking-tight text-slate-900">
                  ZENTRIYA <span className="text-brand-600 font-medium text-[10px]">LMS</span>
                </span>
              </div>
            )}
            <div className="h-4 w-[1px] bg-slate-200 mx-1"></div>
            <h2 className="text-sm font-bold font-display uppercase tracking-wider text-slate-900 capitalize">
              {currentTab === 'dashboard' ? 'Overview' : currentTab.replace('-', ' ')}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Live Notifications bell dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  if (!showNotifications && unreadCount > 0) {
                    markNotificationsAsRead();
                  }
                }}
                className="p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-700 rounded-xl transition-all cursor-pointer relative"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 bg-brand-600 rounded-full animate-bounce"></span>
                )}
              </button>

              {/* Notification drop menu */}
              <AnimatePresence>
                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowNotifications(false)}></div>
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl z-40 p-4 max-h-[400px] overflow-y-auto"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                        <span className="text-xs font-bold text-slate-900 font-display">Broadcast Ledger</span>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                          {notifications.length} alerts
                        </span>
                      </div>
                      <div className="space-y-3">
                        {notifications.map((n) => (
                          <div key={n._id} className={`p-2.5 rounded-xl border text-xs leading-normal ${n.read ? 'bg-slate-50/50 border-slate-50 text-slate-600' : 'bg-indigo-50/30 border-indigo-50/50 text-slate-900'}`}>
                            <strong className="block font-bold mb-0.5">{n.title}</strong>
                            <p className="text-slate-500 font-medium text-[11px]">{n.message}</p>
                          </div>
                        ))}
                        {notifications.length === 0 && (
                          <div className="text-center py-6 text-slate-400 font-semibold">No notifications on this node.</div>
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Simulated Live UTC Clock (Enterprise requirement) */}
            <div className="hidden sm:flex flex-col items-end text-xs font-mono text-slate-500 font-medium">
              <span className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Node Time</span>
              <span className="mt-0.5 font-bold text-slate-800">
                {new Date().toISOString().substring(11, 19)} UTC
              </span>
            </div>
          </div>
        </header>

        {/* Admin Viewing Sandbox Banner */}
        {user.role === 'admin' && viewingRole !== 'admin' && (
          <div className="bg-amber-500 text-slate-950 px-6 py-2.5 flex justify-between items-center text-xs font-bold animate-fade-in shrink-0 shadow-sm border-b border-amber-600/30">
            <span className="flex items-center gap-2">
              <span className="bg-slate-950 text-amber-400 rounded px-1.5 py-0.5 text-[9px] font-mono tracking-wider">SANDBOX PREVIEW MODE</span>
              <span>Viewing Zentriya LMS as a <span className="underline font-extrabold">{viewingRole === 'trainer' ? 'Training Instructor' : 'Enrolled Student'}</span>. You can test workflows seamlessly!</span>
            </span>
            <button
              onClick={() => {
                setViewingRole('admin');
                navigate('/dashboard/dashboard');
              }}
              className="bg-slate-950 text-white px-3 py-1 rounded-lg text-[10px] uppercase font-bold hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Return to Admin View
            </button>
          </div>
        )}

        {/* Dynamic Inner Dashboard container */}
        <main className="flex-1 overflow-hidden flex flex-col">
          <Routes>
            <Route path="/dashboard/*" element={
              viewingRole === 'admin' ? <AdminDashboard token={token} onProfileUpdate={handleProfileUpdate} user={user} /> :
              viewingRole === 'trainer' ? <TrainerDashboard token={token} onProfileUpdate={handleProfileUpdate} user={user} /> :
              <StudentDashboard token={token} onOpenCertificate={setSelectedCertificate} onProfileUpdate={handleProfileUpdate} user={user} />
            } />
            <Route path="*" element={<Navigate to="/dashboard/dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {/* Verified gold credentials print overlay */}
      {selectedCertificate && (
        <CertificateModal
          certificate={selectedCertificate}
          onClose={() => setSelectedCertificate(null)}
        />
      )}
    </div>
  );
}
