import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Save, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface StudentProfileProps {
  token: string;
  onProfileUpdate: (newToken?: string) => void;
}

export default function StudentProfile({ token, onProfileUpdate }: StudentProfileProps) {
  const [profile, setProfile] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    specialization: 'Full Stack Engineer',
    bio: '',
    phone: '+91 99988 88811',
    skills: 'React, Node, TypeScript, MongoDB',
    avatar: ''
  });
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/auth/me', { headers });
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          setFormData({
            name: data.name,
            specialization: data.profile?.specialization || 'Full Stack Engineer',
            bio: data.profile?.bio || 'Aspiring software developer studying full stack web architectures.',
            phone: data.profile?.phone || '+91 99988 88811',
            skills: data.profile?.skills?.join(', ') || 'React, Node, TypeScript, MongoDB',
            avatar: data.profile?.avatar || ''
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...headers
        },
        body: JSON.stringify({
          name: formData.name,
          specialization: formData.specialization,
          bio: formData.bio,
          phone: formData.phone,
          skills: formData.skills,
          avatar: formData.avatar
        })
      });

      if (res.ok) {
        setSuccess(true);
        const data = await res.json();
        onProfileUpdate(data.token);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const errData = await res.json();
        alert(errData.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error('Failed to save profile:', err);
      alert('An error occurred while saving the profile.');
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full min-h-[300px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans" id="student-profile-view">
      <div className="mb-6">
        <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2">
          <span>Student Profile Desk</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">
          Manage your student card details, technical skills, and contact credentials.
        </p>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 max-w-2xl">
        <div className="flex items-center gap-4 mb-6 border-b border-slate-100 pb-5">
          {formData.avatar ? (
            <img 
              src={formData.avatar} 
              alt={formData.name} 
              className="h-16 w-16 rounded-full object-cover border border-slate-200"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="h-16 w-16 rounded-full bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center font-bold text-xl font-display uppercase">
              {formData.name.charAt(0)}
            </div>
          )}
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-snug">{formData.name}</h2>
            <span className="text-xs text-slate-400 font-semibold block mt-0.5">Role: Certified Student Graduate</span>
          </div>
        </div>

        {success && (
          <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>Profile details updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs font-medium">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 mb-1">Full Name</label>
              <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
            </div>
            <div>
              <label className="block text-slate-700 mb-1">Specialization Focus</label>
              <input type="text" required value={formData.specialization} onChange={(e) => setFormData({ ...formData, specialization: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 mb-1">Phone</label>
              <input type="text" required value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
            </div>
            <div>
              <label className="block text-slate-700 mb-1">Technical Skills (comma-separated)</label>
              <input type="text" required value={formData.skills} onChange={(e) => setFormData({ ...formData, skills: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Profile Photo URL</label>
            <input type="text" placeholder="https://images.unsplash.com/... or any photo URL" value={formData.avatar} onChange={(e) => setFormData({ ...formData, avatar: e.target.value })} className="w-full border rounded-xl p-2.5 outline-none focus:ring-1 focus:ring-brand-500" />
          </div>

          <div>
            <label className="block text-slate-700 mb-1">Student Bio</label>
            <textarea required value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} className="w-full border rounded-xl p-2.5 h-24 outline-none focus:ring-1 focus:ring-brand-500" />
          </div>

          <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
            <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow transition-colors cursor-pointer">
              <Save className="h-4 w-4" />
              <span>Save Student Profile</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
