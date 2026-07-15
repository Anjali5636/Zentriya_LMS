import React, { useState, useEffect } from 'react';
import { Shield, BookOpen, GraduationCap, Lock, Mail, UserPlus, ArrowRight, AlertCircle, Info } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginScreenProps {
  onLoginSuccess: (token: string, user: any) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [systemSettings, setSystemSettings] = useState<any>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.message) {
          setSystemSettings(data);
        }
      })
      .catch((err) => console.error('Failed to load settings in LoginScreen:', err));
  }, []);

  // Predefined accounts for quick login
  const demoAccounts = [
    {
      role: 'Admin',
      email: 'admin@zentriya.com',
      password: 'admin123',
      icon: Shield,
      color: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      desc: 'Srinivas Rao (CEO)'
    },
    {
      role: 'Trainer',
      email: 'trainer@zentriya.com',
      password: 'trainer123',
      icon: BookOpen,
      color: 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100',
      desc: 'Rajesh Kumar (MERN)'
    },
    {
      role: 'Student',
      email: 'student@zentriya.com',
      password: 'student123',
      icon: GraduationCap,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100',
      desc: 'Anjali Gupta (Intern)'
    }
  ];

  const handleDemoLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    triggerSubmit(demoEmail, demoPass);
  };

  const triggerSubmit = async (submitEmail: string, submitPass: string) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submitEmail, password: submitPass }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Login failed');
      }

      onLoginSuccess(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (isLogin) {
      await triggerSubmit(email, password);
    } else {
      if (!name || !email || !password) {
        setError('All fields are required.');
        return;
      }
      setLoading(true);
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Registration failed');
        }

        setSuccess('Registration successful! Logging you in...');
        setTimeout(() => {
          onLoginSuccess(data.token, data.user);
        }, 1500);
      } catch (err: any) {
        setError(err.message || 'Failed to register');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center items-center gap-3">
          <div className="bg-brand-600 p-2.5 rounded-xl shadow-md shadow-brand-500/20 text-white">
            <GraduationCap className="h-8 w-8" />
          </div>
          <span className="text-2xl font-bold font-display tracking-tight text-slate-900">
            ZENTRIYA <span className="text-brand-600 font-medium text-lg tracking-normal">IT SOLUTIONS</span>
          </span>
        </div>
        <h2 className="mt-6 text-center text-3xl font-bold font-display tracking-tight text-slate-900">
          {isLogin ? 'Sign in to your account' : 'Create student account'}
        </h2>
        <p className="mt-2 text-center text-sm text-slate-600">
          {isLogin ? 'Or ' : 'Already have an account? '}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
              setSuccess('');
            }}
            className="font-medium text-brand-600 hover:text-brand-500 underline focus:outline-none"
          >
            {isLogin ? 'register as a new student' : 'sign in to your dashboard'}
          </button>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-sm border border-slate-100 rounded-2xl sm:px-10">
          {/* Centered Login Logo above the Login Form */}
          <div className="flex justify-center mb-6" id="login-portal-logo-container">
            {systemSettings?.loginLogo ? (
              <img 
                src={systemSettings.loginLogo} 
                alt="Login Portal Logo" 
                className="max-h-16 object-contain" 
                referrerPolicy="no-referrer" 
              />
            ) : (
              <div className="flex items-center gap-2">
                <div className="bg-brand-600 p-2.5 rounded-xl text-white shadow-md shadow-brand-500/20">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <span className="text-xl font-bold font-display tracking-tight text-slate-900">
                  ZENTRIYA <span className="text-brand-600 font-medium text-xs tracking-normal">IT SOLUTIONS</span>
                </span>
              </div>
            )}
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 bg-red-50 border border-red-100 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 bg-emerald-50 border border-emerald-100 text-emerald-600 p-3 rounded-lg text-sm flex items-center gap-2"
            >
              <Info className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-700">Full Name</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm"
                    placeholder="Anjali Gupta"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700">Email Address</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm"
                  placeholder="student@zentriya.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 sm:text-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-brand-600 hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-500 transition-colors cursor-pointer"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
              </button>
            </div>
          </form>

          {isLogin && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <span className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 text-center">
                Quick Access Demo Portals
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {demoAccounts.map((account) => {
                  const Icon = account.icon;
                  return (
                    <button
                      key={account.role}
                      onClick={() => handleDemoLogin(account.email, account.password)}
                      className={`flex flex-col items-center p-3 border rounded-xl transition-all cursor-pointer text-center ${account.color}`}
                    >
                      <Icon className="h-5 w-5 mb-1" />
                      <span className="text-xs font-bold block">{account.role}</span>
                      <span className="text-[9px] text-slate-500 mt-0.5 font-medium leading-tight truncate w-full">
                        {account.desc.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex items-start gap-1.5 bg-indigo-50/50 border border-indigo-100/30 rounded-xl p-2.5">
                <Info className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                <span className="text-[10px] text-indigo-950 font-normal leading-relaxed">
                  Toggle roles dynamically by clicking on these quick options to view separate custom dashboards and capabilities.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
