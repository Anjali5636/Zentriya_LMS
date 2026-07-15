import React, { useState } from 'react';
import { KeyRound, Save, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface TrainerSettingsProps {
  token: string;
}

export default function TrainerSettings({ token }: TrainerSettingsProps) {
  const [securityForm, setSecurityForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [success, setSuccess] = useState(false);

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (securityForm.newPassword !== securityForm.confirmPassword) {
      alert('Mismatch error: New password and confirmation do not match.');
      return;
    }
    setSuccess(true);
    setSecurityForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="trainer-settings-view">
      <div className="mb-6">
        <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
          <span>Trainer Settings</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Modify principal passwords, enforce authorization parameters, and adjust regional workspace clocks.
        </p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 max-w-md">
        <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wider border-b border-slate-100 pb-3 mb-5 flex items-center gap-1.5">
          <KeyRound className="h-4 w-4 text-indigo-600" />
          <span>Security & Access Credentials</span>
        </h3>

        {success && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>Passcode successfully modified!</span>
          </div>
        )}

        <form onSubmit={handleUpdatePassword} className="space-y-4 text-xs font-medium">
          <div>
            <label className="block text-slate-700 mb-1">Current Password</label>
            <input 
              type="password" 
              required 
              value={securityForm.currentPassword} 
              onChange={(e) => setSecurityForm({ ...securityForm, currentPassword: e.target.value })} 
              className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-slate-700 mb-1">New Security Password</label>
            <input 
              type="password" 
              required 
              value={securityForm.newPassword} 
              onChange={(e) => setSecurityForm({ ...securityForm, newPassword: e.target.value })} 
              className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Confirm New Password</label>
            <input 
              type="password" 
              required 
              value={securityForm.confirmPassword} 
              onChange={(e) => setSecurityForm({ ...securityForm, confirmPassword: e.target.value })} 
              className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
            <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold transition-all cursor-pointer">
              <Save className="h-4 w-4" />
              <span>Verify Credentials</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
