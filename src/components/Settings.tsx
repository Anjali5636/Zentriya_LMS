import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, Building, ShieldCheck, KeyRound, BellRing, Palette, Save, 
  CheckCircle2, User, Globe, Mail, Phone, ShieldAlert, Database, UploadCloud, 
  DownloadCloud, Activity, HeartPulse, Search, Lock, RefreshCw, FileCode, Trash2, 
  Users, Check, X, Server, AlertCircle, HardDrive, Cpu, Terminal, FileText, Share2, Printer,
  Clock, Calendar
} from 'lucide-react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface SettingsProps {
  token: string;
  onProfileUpdate?: (newToken?: string) => void;
}

export default function Settings({ token, onProfileUpdate }: SettingsProps) {
  const [activeTab, setActiveTab] = useState<
    'profile' | 'activity' | 'health' | 'system' | 'branding' | 'permissions' | 'security' | 'email' | 'storage' | 'audit' | 'backup'
  >('profile');

  // Loading & Data States
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>({
    companyName: 'Zentriya IT Solutions',
    companyLogo: '',
    companyAddress: 'Zentriya Towers, Lane 4, HITEC City, Hyderabad, India',
    supportEmail: 'support@zentriya.com',
    supportPhone: '+91 88866 55544',
    websiteUrl: 'https://zentriya.com',
    timeZone: 'Asia/Kolkata',
    currency: 'INR',
    language: 'English',
    academicYear: '2026-2027',
    defaultTheme: 'light',
    footerCopyright: '© 2026 Zentriya IT Solutions. All rights reserved.',
    lmsLogo: '',
    loginScreenLogo: '',
    sidebarLogo: '',
    browserFavicon: '',
    homepageBannerImage: '',
    primaryColor: '#4f46e5',
    secondaryColor: '#4f46e5',
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecial: true,
    passwordExpiryDays: 90,
    maxLoginAttempts: 5,
    sessionTimeout: 30,
    autoLogout: true,
    rememberMeEnabled: true,
    smtpHost: 'smtp.zentriya.com',
    smtpPort: 587,
    smtpUser: 'smtp_user',
    smtpPass: 'smtp_pass',
    smtpSenderEmail: 'noreply@zentriya.com',
    smtpSenderName: 'Zentriya LMS',
    maxUploadSize: 50,
    allowedFileTypes: ['pdf', 'doc', 'docx', 'zip', 'png', 'jpg', 'jpeg']
  });

  const [permissions, setPermissions] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [health, setHealth] = useState<any>(null);
  const [activity, setActivity] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);

  // Feature 1 states: Logged-in user profile
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    password: '',
    bio: '',
    phone: '',
    department: '',
    skills: '',
    avatar: '',
    designation: '',
    experience: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  // Feature 2 states: Backup history list
  const [backupsList, setBackupsList] = useState<any[]>([]);
  const [backupsLoading, setBackupsLoading] = useState(false);

  // Feature 3 states: Audit Export Filters
  const [auditStartDate, setAuditStartDate] = useState('');
  const [auditEndDate, setAuditEndDate] = useState('');
  const [auditUserFilter, setAuditUserFilter] = useState('');
  const [auditModuleFilter, setAuditModuleFilter] = useState('');
  const [auditActionFilter, setAuditActionFilter] = useState('');
  const [auditStatusFilter, setAuditStatusFilter] = useState('');

  // Feature 4 states: Locked user & user status confirmation modal
  const [lockSearchQuery, setLockSearchQuery] = useState('');
  const [lockRoleFilter, setLockRoleFilter] = useState('');
  const [lockStatusFilter, setLockStatusFilter] = useState('');
  const [statusConfirm, setStatusConfirm] = useState<{
    isOpen: boolean;
    user: any;
    nextStatus: 'Active' | 'Locked' | 'Temporarily Disabled' | 'Blocked';
    reason?: string;
  } | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Local helper states
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testEmailStatus, setTestEmailStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const [testEmailLoading, setTestEmailLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [restoreStatus, setRestoreStatus] = useState<{ success?: boolean; message?: string } | null>(null);
  const [schedulerStatusMsg, setSchedulerStatusMsg] = useState<string | null>(null);

  const fetchCurrentUser = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentUser(data);
        setProfileForm({
          name: data.name || '',
          email: data.email || '',
          password: '',
          bio: data.profile?.bio || '',
          phone: data.profile?.phone || '',
          department: data.profile?.department || '',
          skills: Array.isArray(data.profile?.skills) ? data.profile.skills.join(', ') : '',
          avatar: data.profile?.avatar || '',
          designation: data.profile?.designation || '',
          experience: data.profile?.experience || ''
        });
      }
    } catch (err) {
      console.error('Error fetching current administrator profile:', err);
    }
  };

  const fetchBackups = async () => {
    try {
      setBackupsLoading(true);
      const response = await fetch('/api/admin/backups', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setBackupsList(data);
      }
    } catch (err) {
      console.error('Error loading backups list:', err);
    } finally {
      setBackupsLoading(false);
    }
  };

  // Fetch all administration datasets
  const fetchAllData = async () => {
    try {
      setLoading(true);
      const headers = { Authorization: `Bearer ${token}` };

      const [resSettings, resPerms, resLogs, resHealth, resActivity, resUsers] = await Promise.all([
        fetch('/api/admin/settings', { headers }).then(r => r.json()),
        fetch('/api/admin/permissions', { headers }).then(r => r.json()),
        fetch('/api/admin/audit-logs', { headers }).then(r => r.json()),
        fetch('/api/admin/system/health', { headers }).then(r => r.json()),
        fetch('/api/admin/activity-dashboard', { headers }).then(r => r.json()),
        fetch('/api/users', { headers }).then(r => r.json())
      ]);

      if (resSettings && !resSettings.message) {
        setSettings(resSettings);
      }
      if (Array.isArray(resPerms)) {
        setPermissions(resPerms);
      }
      if (Array.isArray(resLogs)) {
        setAuditLogs(resLogs);
      }
      if (resHealth && !resHealth.message) {
        setHealth(resHealth);
      }
      if (resActivity && !resActivity.message) {
        setActivity(resActivity);
      }
      if (Array.isArray(resUsers)) {
        setUsers(resUsers);
      }

      await Promise.all([
        fetchCurrentUser(),
        fetchBackups()
      ]);
    } catch (err) {
      console.error('Error loading admin settings data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchAllData();
    }
  }, [token]);

  // Real-time branding color applicator
  useEffect(() => {
    if (settings && settings.primaryColor) {
      document.documentElement.style.setProperty('--color-brand-600', settings.primaryColor);
      document.documentElement.style.setProperty('--color-brand-500', settings.primaryColor);
      document.documentElement.style.setProperty('--color-brand-700', settings.primaryColor);
      document.documentElement.style.setProperty('--brand-600', settings.primaryColor);
      document.documentElement.style.setProperty('--brand-500', settings.primaryColor);
      document.documentElement.style.setProperty('--brand-700', settings.primaryColor);
    }
  }, [settings?.primaryColor]);

  // File to base64 converter for logo uploads
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSettings((prev: any) => ({
        ...prev,
        [fieldName]: reader.result as string
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileForm((prev: any) => ({
        ...prev,
        avatar: reader.result as string
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProfileLoading(true);
      setProfileStatus({ message: 'Syncing profile state to database...' });
      const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      };
      
      const payload: any = {
        name: profileForm.name,
        email: profileForm.email,
        bio: profileForm.bio,
        phone: profileForm.phone,
        department: profileForm.department,
        avatar: profileForm.avatar,
        designation: profileForm.designation,
        experience: profileForm.experience,
        skills: profileForm.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
      };

      if (profileForm.password) {
        payload.password = profileForm.password;
      }

      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (response.ok) {
        setProfileStatus({ success: true, message: 'Profile updated successfully!' });
        fetchCurrentUser();
        if (onProfileUpdate) {
          onProfileUpdate(data.token);
        }
      } else {
        setProfileStatus({ success: false, message: data.message || 'Failed to update profile.' });
      }
    } catch (err: any) {
      setProfileStatus({ success: false, message: err.message || 'Error updating profile.' });
    } finally {
      setProfileLoading(false);
      setTimeout(() => setProfileStatus(null), 4000);
    }
  };

  const handleUpdateUserStatus = async (userId: string, nextStatus: string, reason?: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: nextStatus, reason })
      });
      if (response.ok) {
        setSaveStatus(`User security status updated successfully to ${nextStatus}!`);
        fetchAllData();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to update user security status.');
      }
    } catch (err: any) {
      alert(err.message || 'Error updating user status.');
    } finally {
      setStatusConfirm(null);
      setTimeout(() => setSaveStatus(null), 3500);
    }
  };

  // Submit system settings updates
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaveStatus('Saving changes...');
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(settings)
      });

      const data = await response.json();
      if (response.ok) {
        setSaveStatus('System configurations stored successfully!');
        setSettings(data);
        // Refresh logs to capture updated action
        fetch('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json())
          .then(data => { if (Array.isArray(data)) setAuditLogs(data); });
      } else {
        setSaveStatus(`Error: ${data.message || 'Could not store changes.'}`);
      }
    } catch (err) {
      setSaveStatus('Network error while saving settings.');
    } finally {
      setTimeout(() => setSaveStatus(null), 3500);
    }
  };

  // Send a test mail
  const handleTestEmail = async () => {
    if (!testEmailAddress) return;
    try {
      setTestEmailLoading(true);
      setTestEmailStatus(null);
      const response = await fetch('/api/admin/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ testEmail: testEmailAddress })
      });
      const data = await response.json();
      if (response.ok) {
        setTestEmailStatus({ success: true, message: data.message });
      } else {
        setTestEmailStatus({ success: false, message: data.message || 'SMTP Handshake failed.' });
      }
    } catch (err) {
      setTestEmailStatus({ success: false, message: 'Socket connection failed.' });
    } finally {
      setTestEmailLoading(false);
    }
  };

  // Toggle dynamic permissions inside the RBAC Matrix
  const handleTogglePermission = (roleIdx: number, moduleKey: string, permKey: string) => {
    const updatedPerms = [...permissions];
    const roleRecord = updatedPerms[roleIdx];
    
    if (roleRecord && roleRecord.permissions[moduleKey]) {
      roleRecord.permissions[moduleKey][permKey] = !roleRecord.permissions[moduleKey][permKey];
      setPermissions(updatedPerms);
    }
  };

  // Save modified permission matrix
  const handleSavePermissions = async () => {
    try {
      setSaveStatus('Syncing role permission matrix...');
      const adminPerm = permissions.find(p => p.role === 'admin');
      const trainerPerm = permissions.find(p => p.role === 'trainer');
      const studentPerm = permissions.find(p => p.role === 'student');

      const response = await fetch('/api/admin/permissions', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          admin: adminPerm,
          trainer: trainerPerm,
          student: studentPerm
        })
      });

      const data = await response.json();
      if (response.ok) {
        setSaveStatus('RBAC Authorization matrix successfully synchronized!');
        // Refresh audit logs
        fetch('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json())
          .then(data => { if (Array.isArray(data)) setAuditLogs(data); });
      } else {
        setSaveStatus(`Error: ${data.message}`);
      }
    } catch (err) {
      setSaveStatus('Error saving permissions matrix.');
    } finally {
      setTimeout(() => setSaveStatus(null), 3500);
    }
  };

  // Restore database upload
  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setRestoreStatus({ message: 'Parsing backup structure...' });
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          const response = await fetch('/api/admin/restore', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(parsed)
          });
          const data = await response.json();
          if (response.ok) {
            setRestoreStatus({ success: true, message: 'LMS database successfully restored! Reloading assets...' });
            fetchAllData();
          } else {
            setRestoreStatus({ success: false, message: data.message });
          }
        } catch (err) {
          setRestoreStatus({ success: false, message: 'Invalid JSON file structure.' });
        }
      };
      reader.readAsText(file);
    } catch (err) {
      setRestoreStatus({ success: false, message: 'File read error.' });
    }
  };

  // Download database backup
  const handleDownloadBackup = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/admin/backup/export', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to download backup: ${response.statusText}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.id = 'download-backup-temp-link';
      a.href = url;
      a.download = 'zentriya-lms-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      
      // Instantly refresh historical list so the new manual backup is visible
      fetchBackups();
    } catch (err: any) {
      alert(err.message || 'Error downloading backup JSON.');
    }
  };

  // Save custom scheduler settings
  const handleSaveBackupSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSchedulerStatusMsg('Saving scheduler configurations...');
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          autoBackupEnabled: settings.autoBackupEnabled,
          autoBackupFrequency: settings.autoBackupFrequency || 'daily',
          autoBackupTime: settings.autoBackupTime || '02:00',
          backupRetentionCount: settings.backupRetentionCount || 10
        })
      });

      const data = await response.json();
      if (response.ok) {
        setSchedulerStatusMsg('Backup scheduler settings saved successfully!');
        setSettings(data);
        // Refresh audit logs
        fetch('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } })
          .then(r => r.json())
          .then(logs => { if (Array.isArray(logs)) setAuditLogs(logs); });
      } else {
        setSchedulerStatusMsg(`Error: ${data.message || 'Failed to save configurations.'}`);
      }
    } catch (err) {
      setSchedulerStatusMsg('Network error while saving scheduler settings.');
    } finally {
      setTimeout(() => setSchedulerStatusMsg(null), 3500);
    }
  };

  // Restore snapshot from list
  const handleRestoreSnapshot = async (backupId: string, filename: string) => {
    if (!window.confirm(`CRITICAL WARNING: Are you sure you want to restore the entire LMS database to the state in backup "${filename}"? All current data will be overwritten and replaced!`)) {
      return;
    }
    try {
      setRestoreStatus({ message: `Restoring from snapshot ${filename}...` });
      const response = await fetch(`/api/admin/backups/${backupId}/restore`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setRestoreStatus({ success: true, message: `LMS database successfully restored to snapshot: ${filename}! Reloading settings...` });
        // Reload all data
        await fetchAllData();
      } else {
        setRestoreStatus({ success: false, message: data.message || 'Failed to restore snapshot.' });
      }
    } catch (err) {
      setRestoreStatus({ success: false, message: 'Network error during snapshot restoration.' });
    } finally {
      setTimeout(() => setRestoreStatus(null), 5000);
    }
  };

  // Permanent deletion of backup record
  const handleDeleteBackup = async (backupId: string, filename: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete the backup snapshot "${filename}"? This action cannot be undone.`)) {
      return;
    }
    try {
      const response = await fetch(`/api/admin/backups/${backupId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        alert('Backup record deleted successfully.');
        fetchBackups();
      } else {
        alert(data.message || 'Failed to delete backup record.');
      }
    } catch (err) {
      alert('Network error while deleting backup record.');
    }
  };

  // Download a specific historical snapshot
  const handleDownloadSnapshot = async (backupId: string, filename: string) => {
    try {
      const response = await fetch(`/api/admin/backups/${backupId}/download`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Failed to download: ${response.statusText}`);
      }
      const data = await response.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Error downloading backup snapshot.');
    }
  };

  // Trigger immediate manual backup inside history
  const handleTriggerManualBackup = async () => {
    try {
      setRestoreStatus({ message: 'Triggering manual system state database backup...' });
      const response = await fetch('/api/admin/backups/trigger', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setRestoreStatus({ success: true, message: 'Manual backup snapshot captured and stored successfully!' });
        fetchBackups();
      } else {
        setRestoreStatus({ success: false, message: data.message || 'Failed to generate manual backup.' });
      }
    } catch (err) {
      setRestoreStatus({ success: false, message: 'Network error while generating manual backup.' });
    } finally {
      setTimeout(() => setRestoreStatus(null), 5000);
    }
  };

  // Search logic
  const getSearchResults = () => {
    if (!searchQuery.trim()) return null;
    const q = searchQuery.toLowerCase();

    const matchedUsers = users.filter(u => 
      u.name?.toLowerCase().includes(q) || 
      u.email?.toLowerCase().includes(q) || 
      u.role?.toLowerCase().includes(q)
    );

    const matchedLogs = auditLogs.filter(l => 
      l.action?.toLowerCase().includes(q) || 
      l.module?.toLowerCase().includes(q) || 
      l.userName?.toLowerCase().includes(q) || 
      l.ipAddress?.toLowerCase().includes(q)
    );

    const matchedSettingsFields = Object.entries(settings)
      .filter(([key, val]) => 
        typeof val === 'string' && 
        (key.toLowerCase().includes(q) || val.toLowerCase().includes(q))
      )
      .map(([key, val]) => ({ field: key, value: val }));

    return {
      users: matchedUsers,
      logs: matchedLogs,
      fields: matchedSettingsFields
    };
  };

  const searchResults = getSearchResults();

  // Audit Logs Filtered Output & Export functions (Sprint 8)
  const getFilteredLogs = () => {
    return auditLogs.filter(log => {
      if (auditStartDate) {
        const start = new Date(auditStartDate);
        if (new Date(log.timestamp) < start) return false;
      }
      if (auditEndDate) {
        const end = new Date(auditEndDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(log.timestamp) > end) return false;
      }
      if (auditUserFilter && !log.userName?.toLowerCase().includes(auditUserFilter.toLowerCase())) {
        return false;
      }
      if (auditModuleFilter && log.module !== auditModuleFilter) {
        return false;
      }
      if (auditActionFilter && !log.action?.toLowerCase().includes(auditActionFilter.toLowerCase())) {
        return false;
      }
      if (auditStatusFilter && log.userRole !== auditStatusFilter) {
        return false;
      }
      return true;
    });
  };

  const filteredLogs = getFilteredLogs();
  const uniqueModules = Array.from(new Set(auditLogs.map(log => log.module).filter(Boolean)));

  const getFilteredLockUsers = () => {
    return users.filter(u => {
      if (lockSearchQuery && !u.name?.toLowerCase().includes(lockSearchQuery.toLowerCase()) && !u.email?.toLowerCase().includes(lockSearchQuery.toLowerCase())) {
        return false;
      }
      if (lockRoleFilter && u.role !== lockRoleFilter) {
        return false;
      }
      if (lockStatusFilter) {
        if (lockStatusFilter === 'Locked' && u.status !== 'Locked') return false;
        if (lockStatusFilter === 'Active' && u.status !== 'Active') return false;
        if (lockStatusFilter === 'Blocked' && u.status !== 'Blocked') return false;
        if (lockStatusFilter === 'Disabled' && u.status !== 'Temporarily Disabled') return false;
      }
      return true;
    });
  };

  const filteredLockUsers = getFilteredLockUsers();

  const handleExportCSV = () => {
    const headers = ['Timestamp', 'User', 'Role', 'Interaction/Action', 'Module', 'IP Address'];
    const rows = filteredLogs.map(log => [
      new Date(log.timestamp).toISOString(),
      log.userName || '',
      log.userRole || '',
      log.action || '',
      log.module || '',
      log.ipAddress || '127.0.0.1'
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.id = "csv-export-temp-link";
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `zentriya_audit_logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    const headers = ['Timestamp', 'User', 'Role', 'Interaction/Action', 'Module', 'IP Address'];
    const rows = filteredLogs.map(log => [
      new Date(log.timestamp).toISOString(),
      log.userName || '',
      log.userRole || '',
      log.action || '',
      log.module || '',
      log.ipAddress || '127.0.0.1'
    ]);
    
    const content = [headers.join('\t'), ...rows.map(e => e.join('\t'))].join('\r\n');
    const blob = new Blob([content], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.id = "excel-export-temp-link";
    link.href = url;
    link.setAttribute("download", `zentriya_audit_logs_${new Date().toISOString().split('T')[0]}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const rowsHtml = filteredLogs.map(log => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-family: monospace; font-size: 10px;">${new Date(log.timestamp).toLocaleString()}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-weight: bold;">${log.userName || ''}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-family: monospace; font-size: 10px;">${log.userRole || ''}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd;">${log.action || ''}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-family: monospace; color: #4f46e5;">${log.module || ''}</td>
        <td style="padding: 8px; border-bottom: 1px solid #ddd; font-family: monospace; font-size: 10px; color: #666;">${log.ipAddress || '127.0.0.1'}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Zentriya LMS - Immutable Security Audit Report</title>
          <style>
            body { font-family: Arial, sans-serif; color: #333; padding: 20px; }
            h1 { font-size: 18px; margin-bottom: 5px; }
            p { font-size: 11px; color: #666; margin-top: 0; margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; font-size: 11px; }
            th { background-color: #f3f4f6; padding: 10px; text-align: left; font-weight: bold; border-bottom: 2px solid #ddd; }
          </style>
        </head>
        <body>
          <h1>Zentriya LMS - Immutable Security Audit Report</h1>
          <p>Generated on ${new Date().toLocaleString()} | Filtered Count: ${filteredLogs.length} Events</p>
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User Account</th>
                <th>Role</th>
                <th>Logged Interaction / Action</th>
                <th>System Module</th>
                <th>Source IP</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml || '<tr><td colspan="6" style="padding: 20px; text-align: center;">No audit events found matching filters.</td></tr>'}
            </tbody>
          </table>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 bg-slate-50 min-h-screen">
        <RefreshCw className="h-8 w-8 animate-spin text-brand-600 mb-3" />
        <span className="text-sm font-semibold text-slate-600">Assembling administrative system dashboards...</span>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50 font-sans min-h-screen">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold font-display text-slate-900 tracking-tight flex items-center gap-2" id="settings-heading">
            <SettingsIcon className="h-5 w-5 text-brand-600 animate-pulse" />
            <span>Enterprise System Administration Node</span>
            <span className="text-[10px] uppercase tracking-wider bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-mono font-bold border border-indigo-200">
              Sprint 8 SecOps
            </span>
          </h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Configure branding aesthetics, define RBAC privileges, enforce password entropy, deploy backups, and view security logs.
          </p>
        </div>

        {/* Global Instant Search */}
        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search logs, settings, permissions, users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* SEARCH OVERLAY RESULTS */}
      {searchQuery && searchResults && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }} 
          className="bg-white rounded-2xl shadow-xl p-6 border border-brand-100 mb-8 max-h-[500px] overflow-y-auto"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Terminal className="h-4 w-4 text-brand-600" />
              <span>Search Indices for "{searchQuery}"</span>
            </h3>
            <button 
              onClick={() => setSearchQuery('')}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1 bg-slate-50 hover:bg-slate-100 px-2 py-1 rounded-lg transition"
            >
              <span>Clear Filter</span>
              <X className="h-3 w-3" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Users section */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-blue-500" />
                <span>Matching Users ({searchResults.users.length})</span>
              </h4>
              <div className="space-y-1.5">
                {searchResults.users.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">No matching users indexed.</span>
                ) : (
                  searchResults.users.map((u, idx) => (
                    <div key={idx} className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                      <div className="font-bold text-slate-800">{u.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{u.email}</div>
                      <span className="inline-block text-[9px] uppercase font-mono px-1.5 py-0.2 bg-blue-50 text-blue-700 rounded-md border border-blue-100 mt-1 font-bold">
                        {u.role}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Fields Section */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Building className="h-3.5 w-3.5 text-emerald-500" />
                <span>Branding & Settings Fields ({searchResults.fields.length})</span>
              </h4>
              <div className="space-y-1.5">
                {searchResults.fields.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">No settings properties match.</span>
                ) : (
                  searchResults.fields.map((f, idx) => (
                    <div key={idx} className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                      <div className="font-bold text-indigo-700 text-[10px] uppercase font-mono">{f.field}</div>
                      <div className="text-slate-600 text-[11px] mt-0.5 break-all font-medium">{f.value}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Audit Logs Section */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-purple-500" />
                <span>Audit Trail Events ({searchResults.logs.length})</span>
              </h4>
              <div className="space-y-1.5">
                {searchResults.logs.length === 0 ? (
                  <span className="text-[11px] text-slate-400 italic">No matching audit events trail.</span>
                ) : (
                  searchResults.logs.map((l, idx) => (
                    <div key={idx} className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                      <div className="text-[10px] text-slate-400 font-mono">{new Date(l.timestamp).toLocaleString()}</div>
                      <div className="font-bold text-slate-700 mt-0.5">{l.action}</div>
                      <div className="text-[9px] text-slate-400 font-mono mt-0.5">{l.userName} ({l.userRole})</div>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        </motion.div>
      )}

      {/* SAVE / UPDATE STATUS INDICATORS */}
      {saveStatus && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }} 
          animate={{ opacity: 1, y: 0 }} 
          className={`mb-6 p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            saveStatus.toLowerCase().includes('error') 
              ? 'bg-rose-50 text-rose-800 border-rose-200' 
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          <AlertCircle className="h-4 w-4" />
          <span>{saveStatus}</span>
        </motion.div>
      )}

      {/* MAIN CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        
        {/* NAVIGATION RAIL (SIDE BAR) */}
        <div className="lg:col-span-1 bg-white p-3 rounded-2xl shadow-sm border border-slate-150 flex flex-row lg:flex-col overflow-x-auto gap-1 lg:gap-1.5 h-fit text-xs font-bold scrollbar-none shrink-0">
          
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'profile' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <User className="h-4 w-4" />
            <span>My Profile</span>
          </button>

          <button
            onClick={() => setActiveTab('activity')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'activity' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Activity className="h-4 w-4" />
            <span>Activity Logs Dashboard</span>
          </button>

          <button
            onClick={() => setActiveTab('health')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'health' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <HeartPulse className="h-4 w-4" />
            <span>System Health Index</span>
          </button>

          <button
            onClick={() => setActiveTab('system')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'system' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Building className="h-4 w-4" />
            <span>System Settings</span>
          </button>

          <button
            onClick={() => setActiveTab('branding')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'branding' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Palette className="h-4 w-4" />
            <span>Branding & Design</span>
          </button>

          <button
            onClick={() => setActiveTab('permissions')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'permissions' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Roles & Permissions</span>
          </button>

          <button
            onClick={() => setActiveTab('security')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'security' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <KeyRound className="h-4 w-4" />
            <span>Security & Passwords</span>
          </button>

          <button
            onClick={() => setActiveTab('email')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'email' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Mail className="h-4 w-4" />
            <span>SMTP Configuration</span>
          </button>

          <button
            onClick={() => setActiveTab('storage')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'storage' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <HardDrive className="h-4 w-4" />
            <span>Storage Constraints</span>
          </button>

          <button
            onClick={() => setActiveTab('audit')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'audit' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Terminal className="h-4 w-4" />
            <span>Security Audit Trail</span>
          </button>

          <button
            onClick={() => setActiveTab('backup')}
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'backup' 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
            }`}
          >
            <Database className="h-4 w-4" />
            <span>Backup & Restore</span>
          </button>
        </div>

        {/* WORKSPACE AREA */}
        <div className="lg:col-span-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-150">
          
          {/* TAB 0: MY PROFILE */}
          {activeTab === 'profile' && (
            <div className="space-y-6 animate-fadeIn">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <User className="h-4 w-4 text-brand-600" />
                  <span>Administrative My Profile</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Edit credentials, departments, designation status, and contact information safely.</p>
              </div>

              <form onSubmit={handleProfileSubmit} className="space-y-6">
                
                {/* Profile Header Block */}
                <div className="flex flex-col sm:flex-row items-center gap-5 p-5 bg-slate-50 border border-slate-150 rounded-2xl">
                  <div className="relative group">
                    <img 
                      src={profileForm.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150'} 
                      alt="Profile Avatar" 
                      className="h-20 w-20 rounded-full object-cover border-2 border-brand-500 shadow-sm animate-pulse"
                    />
                    <label className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition cursor-pointer text-[10px] font-bold">
                      Upload
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleAvatarUpload} 
                      />
                    </label>
                  </div>

                  <div className="text-center sm:text-left space-y-1">
                    <h4 className="text-sm font-bold text-slate-800">{currentUser?.name || 'Administrator'}</h4>
                    <p className="text-xs text-brand-600 font-mono font-bold uppercase tracking-wider">
                      {currentUser?.role || 'Admin'}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {profileForm.designation || 'Principal Administrator'} • {profileForm.department || 'Management'}
                    </p>
                  </div>
                </div>

                {/* Form Fields Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  
                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Full Name</label>
                    <input 
                      type="text" 
                      required
                      value={profileForm.name} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Email Address */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Email Address (Primary)</label>
                    <input 
                      type="email" 
                      required
                      value={profileForm.email} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Change Password */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Change Password (leave blank to keep current)</label>
                    <input 
                      type="password" 
                      placeholder="••••••••"
                      value={profileForm.password} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, password: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Designation */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Designation</label>
                    <input 
                      type="text" 
                      value={profileForm.designation} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, designation: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Department */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Department</label>
                    <input 
                      type="text" 
                      value={profileForm.department} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, department: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Phone Number */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Phone Number</label>
                    <input 
                      type="text" 
                      value={profileForm.phone} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Experience */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Experience</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 10+ Years in Education Management"
                      value={profileForm.experience} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, experience: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Skills */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700">Skills / Competencies (comma separated)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Administration, Planning, Operations"
                      value={profileForm.skills} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, skills: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Profile Photo URL */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">Profile Image URL (Alternative to direct upload)</label>
                    <input 
                      type="text" 
                      placeholder="https://images.unsplash.com/..."
                      value={profileForm.avatar} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, avatar: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                  {/* Bio */}
                  <div className="space-y-1.5 md:col-span-2">
                    <label className="block text-xs font-bold text-slate-700">Biography / Executive Summary</label>
                    <textarea 
                      rows={3}
                      value={profileForm.bio} 
                      onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                      className="w-full px-3.5 py-2 border border-slate-250 text-xs rounded-xl focus:ring-1 focus:ring-brand-500 font-medium"
                    />
                  </div>

                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100">
                  <div className="text-xs">
                    {profileStatus && (
                      <span className={`font-mono font-bold ${profileStatus.success ? 'text-emerald-600' : 'text-brand-600 animate-pulse'}`}>
                        {profileStatus.message}
                      </span>
                    )}
                  </div>
                  <button 
                    type="submit"
                    disabled={profileLoading}
                    className="flex items-center gap-1.5 px-4.5 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shadow-sm shadow-brand-500/15 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    <span>{profileLoading ? 'Saving...' : 'Save Profile Changes'}</span>
                  </button>
                </div>

              </form>
            </div>
          )}

          {/* TAB 1: ACTIVITY LOGS DASHBOARD */}
          {activeTab === 'activity' && activity && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-brand-600 animate-pulse" />
                  <span>Real-time System Activity Index</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Summary of latest interactions across academic modules.</p>
              </div>

              {/* STAT CARDS */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Recent Logins</div>
                  <div className="text-lg font-bold font-mono text-slate-800 mt-1">{activity.recentLogins?.length || 0}</div>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">New Registrations</div>
                  <div className="text-lg font-bold font-mono text-slate-800 mt-1">{activity.recentRegistrations?.length || 0}</div>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Course Enrollments</div>
                  <div className="text-lg font-bold font-mono text-slate-800 mt-1">{activity.recentEnrollments?.length || 0}</div>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-2xl">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Certificates Issued</div>
                  <div className="text-lg font-bold font-mono text-slate-800 mt-1">{activity.recentCertificates?.length || 0}</div>
                </div>
              </div>

              {/* LIST SPLIT PANELS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Recent enrollments */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Globe className="h-4 w-4 text-indigo-600" />
                    <span>Academic Course enrollments</span>
                  </h3>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 max-h-60 overflow-y-auto space-y-2">
                    {activity.recentEnrollments?.length === 0 ? (
                      <span className="text-[11px] text-slate-400">No recent student enrollments.</span>
                    ) : (
                      activity.recentEnrollments.map((item: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white border border-slate-100 rounded-xl text-xs">
                          <div className="font-bold text-slate-800">{item.studentName}</div>
                          <div className="text-[11px] text-slate-500">Enrolled: {item.courseTitle}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{new Date(item.enrolledAt).toLocaleString()}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Recent Submissions */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono flex items-center gap-1">
                    <FileText className="h-4 w-4 text-indigo-600" />
                    <span>Assignment Submissions</span>
                  </h3>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 max-h-60 overflow-y-auto space-y-2">
                    {activity.recentSubmissions?.length === 0 ? (
                      <span className="text-[11px] text-slate-400">No portfolio submittals pending.</span>
                    ) : (
                      activity.recentSubmissions.map((item: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white border border-slate-100 rounded-xl text-xs">
                          <div className="font-bold text-slate-800">{item.studentName}</div>
                          <div className="text-[11px] text-slate-500">Submitted: {item.assignmentTitle}</div>
                          <div className="flex items-center justify-between mt-1.5 text-[9px] font-mono">
                            <span className="text-slate-400">{new Date(item.submittedAt).toLocaleString()}</span>
                            <span className="px-1.5 py-0.2 uppercase bg-slate-100 text-slate-700 font-bold border rounded">
                              {item.status}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Quiz Attempts */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Terminal className="h-4 w-4 text-indigo-600" />
                    <span>Quiz evaluations</span>
                  </h3>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 max-h-60 overflow-y-auto space-y-2">
                    {activity.recentQuizAttempts?.length === 0 ? (
                      <span className="text-[11px] text-slate-400">No mock quizzes completed.</span>
                    ) : (
                      activity.recentQuizAttempts.map((item: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white border border-slate-100 rounded-xl text-xs">
                          <div className="font-bold text-slate-800">{item.studentName}</div>
                          <div className="text-[11px] text-slate-500">Completed: {item.quizTitle}</div>
                          <div className="flex justify-between items-center text-[10px] font-mono mt-1">
                            <span className="text-slate-400">Score: {item.score}/{item.totalQuestions}</span>
                            <span className="text-indigo-600 font-bold">({item.percentage}%)</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Internship Progresses */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider font-mono flex items-center gap-1">
                    <Share2 className="h-4 w-4 text-indigo-600" />
                    <span>Internship Projects</span>
                  </h3>
                  <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 max-h-60 overflow-y-auto space-y-2">
                    {activity.recentInternships?.length === 0 ? (
                      <span className="text-[11px] text-slate-400">No active company contracts.</span>
                    ) : (
                      activity.recentInternships.map((item: any, idx: number) => (
                        <div key={idx} className="p-2.5 bg-white border border-slate-100 rounded-xl text-xs">
                          <div className="font-bold text-slate-800">{item.studentName}</div>
                          <div className="text-[11px] text-slate-500">{item.title} - {item.companyName}</div>
                          <div className="flex justify-between items-center text-[10px] font-mono mt-1">
                            <span className="text-slate-400">Status: {item.status}</span>
                            <span className="text-emerald-600 font-bold">({item.progress}% progress)</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: SYSTEM HEALTH DIAGNOSTICS */}
          {activeTab === 'health' && health && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <HeartPulse className="h-4 w-4 text-rose-500 animate-pulse" />
                    <span>System Telemetry & Performance Checks</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">Autonomous inspection score representing VM resources & API networks.</p>
                </div>
                <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 px-3 py-1.5 border border-emerald-200 rounded-2xl font-mono text-xs font-bold shadow-sm">
                  <span>Score:</span>
                  <span className="text-sm">{health.overallHealth}/100</span>
                </div>
              </div>

              {/* SERVICES LAYOUT CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Database Metrics */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase font-mono flex items-center gap-1.5">
                      <Database className="h-4 w-4 text-blue-600" />
                      <span>Database telemetry</span>
                    </h3>
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 rounded-full font-mono">
                      {health.services.database.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Database Latency</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.database.latency}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Active Collections</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.database.collections} collections</span>
                    </div>
                  </div>
                </div>

                {/* Server Container Metrics */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase font-mono flex items-center gap-1.5">
                      <Server className="h-4 w-4 text-purple-600" />
                      <span>Cloud runtime container</span>
                    </h3>
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 rounded-full font-mono">
                      {health.services.server.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Server Uptime</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.server.uptime}</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Memory Pool</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.server.memoryUsage}</span>
                    </div>
                  </div>
                </div>

                {/* Network Rate constraints */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase font-mono flex items-center gap-1.5">
                      <Cpu className="h-4 w-4 text-indigo-600" />
                      <span>API Gateway endpoints</span>
                    </h3>
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 rounded-full font-mono">
                      {health.services.apiGateway.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Active Connections</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.apiGateway.activeConnections} sockets</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Congestion Rate</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.apiGateway.rateLimitStatus}</span>
                    </div>
                  </div>
                </div>

                {/* Email Server Constraints */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase font-mono flex items-center gap-1.5">
                      <Mail className="h-4 w-4 text-amber-600" />
                      <span>SMTP Mail queue</span>
                    </h3>
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 rounded-full font-mono">
                      {health.services.emailQueue.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Queue Backlog</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.emailQueue.pendingJobs} mails</span>
                    </div>
                    <div className="p-2 bg-white rounded-xl border border-slate-100">
                      <span className="text-[10px] text-slate-400 block font-bold">Delivery success</span>
                      <span className="font-mono font-bold text-slate-800 mt-0.5 block">{health.services.emailQueue.dispatchSuccessRate}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* STORAGE METRIC DETAILS */}
              <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase font-mono flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-emerald-600" />
                  <span>Storage Allocation Thresholds</span>
                </h3>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono text-[10px] text-slate-500 font-bold">
                    <span>Used space: {health.services.fileStorage.usedSpace}</span>
                    <span>Allocated ceiling: {health.services.fileStorage.totalSpace}</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div 
                      className="bg-brand-600 h-2 rounded-full transition-all"
                      style={{ 
                        width: `${Math.min(
                          100, 
                          Math.max(
                            5, 
                            (parseFloat(health.services.fileStorage.usedSpace) / parseFloat(health.services.fileStorage.totalSpace)) * 100
                          )
                        )}%` 
                      }}
                    />
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: SYSTEM SETTINGS FORM */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Building className="h-4 w-4 text-brand-600" />
                  <span>System Configuration Properties</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Establish corporate labels and global parameter standards.</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs font-medium">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Company Name</label>
                    <input 
                      type="text" 
                      required 
                      value={settings.companyName} 
                      onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:ring-1 focus:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Academic Calendar Year</label>
                    <input 
                      type="text" 
                      required 
                      value={settings.academicYear} 
                      onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Support Email</label>
                    <input 
                      type="email" 
                      required 
                      value={settings.supportEmail} 
                      onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Support Hotline</label>
                    <input 
                      type="text" 
                      required 
                      value={settings.supportPhone} 
                      onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Website URL</label>
                    <input 
                      type="url" 
                      required 
                      value={settings.websiteUrl} 
                      onChange={(e) => setSettings({ ...settings, websiteUrl: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Time Zone Index</label>
                    <select 
                      value={settings.timeZone} 
                      onChange={(e) => setSettings({ ...settings, timeZone: e.target.value })}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="UTC">UTC (GMT)</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                      <option value="Europe/London">Europe/London (BST)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Base Currency Code</label>
                    <select 
                      value={settings.currency} 
                      onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white font-mono"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Locale Language</label>
                    <select 
                      value={settings.language} 
                      onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Telugu">Telugu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 mb-1 font-bold">Corporate Headquarters Address</label>
                  <textarea 
                    rows={2}
                    required
                    value={settings.companyAddress} 
                    onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })} 
                    className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Default System Theme</label>
                    <select 
                      value={settings.defaultTheme} 
                      onChange={(e) => setSettings({ ...settings, defaultTheme: e.target.value as 'light' | 'dark' })}
                      className="w-full border rounded-xl p-2.5 bg-slate-50 focus:bg-white font-bold"
                    >
                      <option value="light">Vibrant Slate Light Preset</option>
                      <option value="dark">Immersive Carbon Dark Preset</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 mb-1 font-bold">Footer Copyright label</label>
                    <input 
                      type="text" 
                      required 
                      value={settings.footerCopyright} 
                      onChange={(e) => setSettings({ ...settings, footerCopyright: e.target.value })} 
                      className="w-full border rounded-xl p-2.5 bg-slate-50"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold transition-all cursor-pointer">
                    <Save className="h-4 w-4" />
                    <span>Store configurations</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 4: BRANDING & DESIGN PROPERTIES */}
          {activeTab === 'branding' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Palette className="h-4 w-4 text-brand-600" />
                  <span>Branding, Logo Assets & Aesthetics</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Upload visual assets and control CSS branding palettes.</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5 text-xs font-medium">
                
                {/* BRAND COLOR MATRIX */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <h3 className="font-bold text-slate-700 uppercase font-mono">System Primary Color Theme</h3>
                  <div className="flex flex-wrap gap-3 items-center">
                    
                    {/* Pre-made color triggers */}
                    {[
                      { hex: '#4f46e5', label: 'Indigo Core' },
                      { hex: '#0f766e', label: 'Teal Coast' },
                      { hex: '#dc2626', label: 'Crimson Surge' },
                      { hex: '#2563eb', label: 'Ocean Blue' },
                      { hex: '#16a34a', label: 'Forest Mint' },
                      { hex: '#d97706', label: 'Solar Amber' }
                    ].map((col) => (
                      <button
                        key={col.hex}
                        type="button"
                        onClick={() => setSettings({ ...settings, primaryColor: col.hex, secondaryColor: col.hex })}
                        className={`px-3 py-2 rounded-xl flex items-center gap-1.5 border transition cursor-pointer text-[11px] font-bold ${
                          settings.primaryColor === col.hex 
                            ? 'bg-white border-brand-500 shadow-sm' 
                            : 'bg-white/50 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full block border" style={{ backgroundColor: col.hex }} />
                        <span>{col.label}</span>
                      </button>
                    ))}

                    <div className="flex items-center gap-2 border bg-white px-2 py-1.5 rounded-xl ml-auto">
                      <span className="font-mono text-[10px] text-slate-400 font-bold">Custom Hex:</span>
                      <input 
                        type="color" 
                        value={settings.primaryColor}
                        onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value, secondaryColor: e.target.value })}
                        className="w-6 h-6 border-0 rounded cursor-pointer p-0"
                      />
                      <input 
                        type="text" 
                        value={settings.primaryColor}
                        onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value, secondaryColor: e.target.value })}
                        className="w-16 font-mono text-[10px] p-0.5 border text-center font-bold"
                      />
                    </div>
                  </div>
                </div>

                {/* LOGO UPLOAD COMPONENT */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* LMS Logo */}
                  <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Global LMS Logo Asset</span>
                      <span className="text-[10px] text-slate-400 block mb-3">Renders inside headers of the active console workspace.</span>
                    </div>
                    
                    <div className="space-y-3">
                      {settings.lmsLogo ? (
                        <div className="w-fit max-h-12 bg-white p-1.5 border border-slate-200 rounded-lg flex items-center gap-2">
                          <img src={settings.lmsLogo} alt="LMS logo preview" className="max-h-8 object-contain" referrerPolicy="no-referrer" />
                          <button 
                            type="button" 
                            onClick={() => setSettings({ ...settings, lmsLogo: '' })}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-10 border border-dashed rounded-xl border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                          No customized logo loaded
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl hover:bg-slate-50 cursor-pointer font-bold font-mono">
                          <UploadCloud className="h-3.5 w-3.5 text-slate-500" />
                          <span>Load image</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleLogoUpload(e, 'lmsLogo')} 
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Login screen logo */}
                  <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Login Portal Logo Asset</span>
                      <span className="text-[10px] text-slate-400 block mb-3">Centered inside the landing gateway portal workspace.</span>
                    </div>
                    
                    <div className="space-y-3">
                      {settings.loginScreenLogo ? (
                        <div className="w-fit max-h-12 bg-white p-1.5 border border-slate-200 rounded-lg flex items-center gap-2">
                          <img src={settings.loginScreenLogo} alt="Login logo preview" className="max-h-8 object-contain" referrerPolicy="no-referrer" />
                          <button 
                            type="button" 
                            onClick={() => setSettings({ ...settings, loginScreenLogo: '' })}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-10 border border-dashed rounded-xl border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                          No customized logo loaded
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl hover:bg-slate-50 cursor-pointer font-bold font-mono">
                          <UploadCloud className="h-3.5 w-3.5 text-slate-500" />
                          <span>Load image</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleLogoUpload(e, 'loginScreenLogo')} 
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Logo */}
                  <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Sidebar Logo Asset</span>
                      <span className="text-[10px] text-slate-400 block mb-3">Renders above the main vertical navigation sidebar layout.</span>
                    </div>
                    
                    <div className="space-y-3">
                      {settings.sidebarLogo ? (
                        <div className="w-fit max-h-12 bg-white p-1.5 border border-slate-200 rounded-lg flex items-center gap-2">
                          <img src={settings.sidebarLogo} alt="Sidebar logo preview" className="max-h-8 object-contain" referrerPolicy="no-referrer" />
                          <button 
                            type="button" 
                            onClick={() => setSettings({ ...settings, sidebarLogo: '' })}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-10 border border-dashed rounded-xl border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                          No sidebar logo loaded
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl hover:bg-slate-50 cursor-pointer font-bold font-mono">
                          <UploadCloud className="h-3.5 w-3.5 text-slate-500" />
                          <span>Load image</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleLogoUpload(e, 'sidebarLogo')} 
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Browser Favicon */}
                  <div className="p-4 border border-slate-100 bg-slate-50/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Browser Tab Favicon Asset</span>
                      <span className="text-[10px] text-slate-400 block mb-3">Shortcut shortcut icon rendered on browser windows.</span>
                    </div>
                    
                    <div className="space-y-3">
                      {settings.browserFavicon ? (
                        <div className="w-fit max-h-12 bg-white p-1.5 border border-slate-200 rounded-lg flex items-center gap-2">
                          <img src={settings.browserFavicon} alt="Favicon preview" className="max-h-8 object-contain" referrerPolicy="no-referrer" />
                          <button 
                            type="button" 
                            onClick={() => setSettings({ ...settings, browserFavicon: '' })}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-10 border border-dashed rounded-xl border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                          No favicon loaded
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl hover:bg-slate-50 cursor-pointer font-bold font-mono">
                          <UploadCloud className="h-3.5 w-3.5 text-slate-500" />
                          <span>Load image</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleLogoUpload(e, 'browserFavicon')} 
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Homepage Banner Image */}
                  <div className="md:col-span-2 p-4 border border-slate-100 bg-slate-50/50 rounded-2xl flex flex-col justify-between">
                    <div>
                      <span className="font-bold text-slate-700 block mb-0.5">Homepage Banner Image Asset</span>
                      <span className="text-[10px] text-slate-400 block mb-3">Renders as a hero background banner image on the student dashboard homepage.</span>
                    </div>
                    
                    <div className="space-y-3">
                      {settings.homepageBannerImage ? (
                        <div className="w-fit max-h-36 bg-white p-1.5 border border-slate-200 rounded-lg flex items-center gap-2">
                          <img src={settings.homepageBannerImage} alt="Homepage banner preview" className="max-h-24 max-w-xs object-cover rounded" referrerPolicy="no-referrer" />
                          <button 
                            type="button" 
                            onClick={() => setSettings({ ...settings, homepageBannerImage: '' })}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="h-16 border border-dashed rounded-xl border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                          No homepage banner image loaded
                        </div>
                      )}
                      
                      <div className="flex items-center">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white border rounded-xl hover:bg-slate-50 cursor-pointer font-bold font-mono">
                          <UploadCloud className="h-3.5 w-3.5 text-slate-500" />
                          <span>Load banner image</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => handleLogoUpload(e, 'homepageBannerImage')} 
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">
                    <Save className="h-4 w-4" />
                    <span>Apply Brand configuration</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 5: ROLE PERMISSION MATRIX */}
          {activeTab === 'permissions' && permissions.length > 0 && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-end">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>RBAC Privilege Authorization Matrix</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5">Toggle active controller operations for roles recursively.</p>
                </div>
                <button 
                  onClick={handleSavePermissions}
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs rounded-xl font-bold cursor-pointer shadow-sm transition"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Sync Privileges</span>
                </button>
              </div>

              {/* MATRIX TABLE */}
              <div className="border border-slate-150 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-xs text-left border-collapse bg-white">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-slate-600 font-mono uppercase text-[10px] font-bold">
                      <th className="p-3.5">Role Node</th>
                      <th className="p-3.5 text-center">Module Collection</th>
                      <th className="p-3.5 text-center">View</th>
                      <th className="p-3.5 text-center">Create</th>
                      <th className="p-3.5 text-center">Edit</th>
                      <th className="p-3.5 text-center">Delete</th>
                      <th className="p-3.5 text-center">Export</th>
                      <th className="p-3.5 text-center">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {permissions.map((roleRecord, roleIdx) => {
                      const modules = Object.keys(roleRecord.permissions);
                      return modules.map((modKey, modIdx) => (
                        <tr key={`${roleRecord.role}-${modKey}`} className="hover:bg-slate-50/50">
                          {modIdx === 0 && (
                            <td className="p-3.5 font-bold text-slate-900 bg-slate-50/30 border-r border-slate-100 align-middle" rowSpan={modules.length}>
                              <span className="text-[10px] uppercase font-mono px-2 py-0.5 bg-slate-100 text-slate-700 rounded border font-bold">
                                {roleRecord.role}
                              </span>
                            </td>
                          )}
                          <td className="p-3.5 font-bold text-slate-700 uppercase font-mono text-[10px]">
                            {modKey}
                          </td>
                          {['view', 'create', 'edit', 'delete', 'export', 'manage'].map((permKey) => (
                            <td key={permKey} className="p-3.5 text-center">
                              <input 
                                type="checkbox"
                                checked={roleRecord.permissions[modKey][permKey]}
                                onChange={() => handleTogglePermission(roleIdx, modKey, permKey)}
                                disabled={roleRecord.role === 'admin'} // Admin privileges locked to true
                                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500 accent-brand-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                              />
                            </td>
                          ))}
                        </tr>
                      ));
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 6: SECURITY & PASSWORDS */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-brand-600" />
                  <span>Administrative Password & Session Policies</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Deploy lockouts, expiry schedules, and set session timeouts.</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5 text-xs font-medium">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* PASSWORDS SECURITY */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                    <h3 className="font-bold text-slate-700 uppercase font-mono text-[11px] border-b pb-1 flex items-center gap-1 text-indigo-700">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Password Entropy Controls</span>
                    </h3>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-slate-600 mb-1 font-bold">Minimum Password Length</label>
                        <input 
                          type="number" 
                          min={6}
                          max={32}
                          value={settings.passwordMinLength} 
                          onChange={(e) => setSettings({ ...settings, passwordMinLength: parseInt(e.target.value) })}
                          className="w-full border rounded-xl p-2 bg-white"
                        />
                      </div>

                      <div className="space-y-2 pt-1.5">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={settings.passwordRequireUppercase} 
                            onChange={(e) => setSettings({ ...settings, passwordRequireUppercase: e.target.checked })}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span>Require Uppercase letters</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={settings.passwordRequireNumbers} 
                            onChange={(e) => setSettings({ ...settings, passwordRequireNumbers: e.checked })}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span>Require Numeric integers</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={settings.passwordRequireSpecial} 
                            onChange={(e) => setSettings({ ...settings, passwordRequireSpecial: e.target.checked })}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span>Require Special characters</span>
                        </label>
                      </div>

                      <div className="pt-2">
                        <label className="block text-slate-600 mb-1 font-bold">Password Expiration (Days)</label>
                        <input 
                          type="number" 
                          value={settings.passwordExpiryDays} 
                          onChange={(e) => setSettings({ ...settings, passwordExpiryDays: parseInt(e.target.value) })}
                          className="w-full border rounded-xl p-2 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* SESSIONS / BRUTE FORCE */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                    <h3 className="font-bold text-slate-700 uppercase font-mono text-[11px] border-b pb-1 flex items-center gap-1 text-rose-700">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Brute Force & Session parameters</span>
                    </h3>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-slate-600 mb-1 font-bold">Max Allowed Login Failures</label>
                        <input 
                          type="number" 
                          min={2}
                          max={20}
                          value={settings.maxLoginAttempts} 
                          onChange={(e) => setSettings({ ...settings, maxLoginAttempts: parseInt(e.target.value) })}
                          className="w-full border rounded-xl p-2 bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-600 mb-1 font-bold">Inactive Session Timeout (Minutes)</label>
                        <input 
                          type="number" 
                          min={5}
                          value={settings.sessionTimeout} 
                          onChange={(e) => setSettings({ ...settings, sessionTimeout: parseInt(e.target.value) })}
                          className="w-full border rounded-xl p-2 bg-white"
                        />
                      </div>

                      <div className="space-y-2 pt-3">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={settings.autoLogout} 
                            onChange={(e) => setSettings({ ...settings, autoLogout: e.target.checked })}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span>Enable auto-logout on timeout</span>
                        </label>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={settings.rememberMeEnabled} 
                            onChange={(e) => setSettings({ ...settings, rememberMeEnabled: e.target.checked })}
                            className="h-4 w-4 accent-brand-600"
                          />
                          <span>Allow "Remember Me" authentication</span>
                        </label>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">
                    <Save className="h-4 w-4" />
                    <span>Apply Security Policies</span>
                  </button>
                </div>
              </form>

              {/* Feature 4: USER LOCK MANAGEMENT SECTION */}
              <div className="pt-6 border-t border-slate-100 space-y-4">
                <div className="border-b border-slate-100 pb-2 flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5 text-indigo-700">
                      <Users className="h-4 w-4" />
                      <span>User Lockout & Account Status Management</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Manage brute-force lockout status, reset attempts, or manually block/disable accounts.</p>
                  </div>
                </div>

                {/* SEARCH AND FILTERS */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <input 
                    type="text" 
                    placeholder="Search accounts name/email..."
                    value={lockSearchQuery} 
                    onChange={(e) => setLockSearchQuery(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border rounded-xl focus:ring-1 focus:ring-brand-500 w-60"
                  />
                  <select 
                    value={lockRoleFilter} 
                    onChange={(e) => setLockRoleFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border rounded-xl focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">All Roles</option>
                    <option value="admin">Administrator</option>
                    <option value="trainer">Trainer</option>
                    <option value="student">Student</option>
                  </select>
                  <select 
                    value={lockStatusFilter} 
                    onChange={(e) => setLockStatusFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border rounded-xl focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="Active">Active Only</option>
                    <option value="Locked">Locked Only</option>
                    <option value="Disabled">Disabled Only</option>
                    <option value="Blocked">Blocked Only</option>
                  </select>
                  <span className="text-[10px] text-slate-400 font-mono font-bold ml-auto">
                    Showing {filteredLockUsers.length} of {users.length} Users
                  </span>
                </div>

                {/* USER LOCKOUT LIST */}
                <div className="border border-slate-150 rounded-2xl overflow-hidden bg-white max-h-[350px] overflow-y-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-150 text-slate-600 font-mono uppercase text-[9px] font-bold">
                        <th className="p-3">User Profile</th>
                        <th className="p-3">Role</th>
                        <th className="p-3 text-center">Failures</th>
                        <th className="p-3">Status Index</th>
                        <th className="p-3">Reason / Locked Time</th>
                        <th className="p-3 text-right">SecOps Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {filteredLockUsers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-4 text-center text-slate-400 italic">No matching users indexed.</td>
                        </tr>
                      ) : (
                        filteredLockUsers.map((user) => {
                          const maxAttempts = settings.maxLoginAttempts || 5;
                          const failCount = user.failedLoginAttempts || 0;
                          return (
                            <tr key={user._id} className="hover:bg-slate-50/50">
                              <td className="p-3">
                                <div className="flex items-center gap-2.5">
                                  <img 
                                    src={user.profile?.avatar || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80'} 
                                    alt="" 
                                    className="h-7 w-7 rounded-full object-cover border border-slate-200"
                                  />
                                  <div>
                                    <div className="font-bold text-slate-800">{user.name}</div>
                                    <div className="text-[10px] text-slate-400 font-mono">{user.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3">
                                <span className="text-[9px] uppercase font-mono px-1.5 py-0.2 rounded font-bold border bg-slate-50 text-slate-700 border-slate-150">
                                  {user.role}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <span className={`font-mono text-[10px] font-bold ${failCount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                                  {failCount} / {maxAttempts}
                                </span>
                              </td>
                              <td className="p-3">
                                <span className={`text-[9px] uppercase font-mono px-1.5 py-0.2 rounded font-bold border ${
                                  user.status === 'Locked' 
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse' 
                                    : user.status === 'Blocked'
                                      ? 'bg-slate-900 text-slate-50 border-slate-950'
                                      : user.status === 'Temporarily Disabled'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>
                                  {user.status || 'Active'}
                                </span>
                              </td>
                              <td className="p-3 text-[10px] text-slate-500 max-w-xs truncate">
                                {user.status === 'Locked' && (
                                  <div className="space-y-0.5">
                                    <div className="font-bold text-rose-600">Locked: {user.lockReason || 'Brute Force Attempts'}</div>
                                    {user.lockedTime && (
                                      <div className="text-[9px] font-mono">{new Date(user.lockedTime).toLocaleString()}</div>
                                    )}
                                  </div>
                                )}
                                {user.status !== 'Locked' && (user.lockReason ? <span className="font-mono">{user.lockReason}</span> : <span className="text-slate-300">—</span>)}
                              </td>
                              <td className="p-3 text-right space-x-1 whitespace-nowrap">
                                {(user.status === 'Locked' || failCount > 0) && (
                                  <button 
                                    type="button"
                                    onClick={() => handleUpdateUserStatus(user._id, 'Active')}
                                    className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-[9px] font-bold rounded-lg uppercase cursor-pointer"
                                  >
                                    Unlock / Reset
                                  </button>
                                )}
                                {user.status === 'Active' && (
                                  <>
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        const r = prompt('Reason for disabling this user temporarily:');
                                        if (r !== null) handleUpdateUserStatus(user._id, 'Temporarily Disabled', r || 'Manual Administration policy');
                                      }}
                                      className="px-2 py-1 bg-amber-500 hover:bg-amber-600 text-white font-mono text-[9px] font-bold rounded-lg uppercase cursor-pointer"
                                    >
                                      Disable
                                    </button>
                                    <button 
                                      type="button"
                                      onClick={() => {
                                        const r = prompt('Reason for blocking this user permanently:');
                                        if (r !== null) handleUpdateUserStatus(user._id, 'Blocked', r || 'Security isolation policy');
                                      }}
                                      className="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-mono text-[9px] font-bold rounded-lg uppercase cursor-pointer"
                                    >
                                      Block
                                    </button>
                                  </>
                                )}
                                {(user.status === 'Temporarily Disabled' || user.status === 'Blocked') && (
                                  <button 
                                    type="button"
                                    onClick={() => handleUpdateUserStatus(user._id, 'Active')}
                                    className="px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white font-mono text-[9px] font-bold rounded-lg uppercase cursor-pointer"
                                  >
                                    Activate
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: EMAIL SMTP CONFIGURATION */}
          {activeTab === 'email' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-brand-600" />
                  <span>SMTP Outbound Mail Server settings</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Synchronize transactional email parameters to dispatcher pipelines.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                
                {/* SMTP Form */}
                <form onSubmit={handleSaveSettings} className="md:col-span-2 space-y-4 text-xs font-medium">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">SMTP Mail Server Host</label>
                      <input 
                        type="text" 
                        required 
                        value={settings.smtpHost} 
                        onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">SMTP Socket Port</label>
                      <input 
                        type="number" 
                        required 
                        value={settings.smtpPort} 
                        onChange={(e) => setSettings({ ...settings, smtpPort: parseInt(e.target.value) })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">SMTP Account Username</label>
                      <input 
                        type="text" 
                        required 
                        value={settings.smtpUser} 
                        onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">SMTP Account Password</label>
                      <input 
                        type="password" 
                        required 
                        value={settings.smtpPass} 
                        onChange={(e) => setSettings({ ...settings, smtpPass: e.target.value })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">Sender Email Address</label>
                      <input 
                        type="email" 
                        required 
                        value={settings.smtpSenderEmail} 
                        onChange={(e) => setSettings({ ...settings, smtpSenderEmail: e.target.value })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-700 mb-1 font-bold">Sender Visual Name</label>
                      <input 
                        type="text" 
                        required 
                        value={settings.smtpSenderName} 
                        onChange={(e) => setSettings({ ...settings, smtpSenderName: e.target.value })} 
                        className="w-full border rounded-xl p-2.5 bg-slate-50"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">
                      <Save className="h-4 w-4" />
                      <span>Save SMTP credentials</span>
                    </button>
                  </div>
                </form>

                {/* CONNECTION TEST CARD */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-4 text-xs">
                  <h3 className="font-bold text-slate-700 uppercase font-mono text-[11px] border-b pb-1">
                    Verify SMTP Dispatcher
                  </h3>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-slate-600 mb-1 font-bold">Recipient Test Email</label>
                      <input 
                        type="email" 
                        placeholder="admin@zentriya.com"
                        value={testEmailAddress} 
                        onChange={(e) => setTestEmailAddress(e.target.value)}
                        className="w-full border rounded-xl p-2 bg-white font-mono text-[11px]"
                      />
                    </div>

                    <button 
                      type="button"
                      disabled={testEmailLoading || !testEmailAddress}
                      onClick={handleTestEmail}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-xl transition disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${testEmailLoading ? 'animate-spin' : ''}`} />
                      <span>{testEmailLoading ? 'Connecting...' : 'Send Test mail'}</span>
                    </button>

                    {testEmailStatus && (
                      <div className={`p-2.5 rounded-lg border text-[11px] ${
                        testEmailStatus.success 
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}>
                        <div className="font-bold">{testEmailStatus.success ? 'Success' : 'Failed'}</div>
                        <p className="mt-0.5 leading-relaxed font-mono text-[10px]">{testEmailStatus.message}</p>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* TAB 8: STORAGE SETTINGS */}
          {activeTab === 'storage' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  <HardDrive className="h-4 w-4 text-brand-600" />
                  <span>Maximum File Storage Constraints</span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">Control allowed directory extensions and document upload boundaries.</p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5 text-xs font-medium">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* UPLOAD SIZE LIMIT */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                    <h3 className="font-bold text-slate-700 uppercase font-mono text-[11px] border-b pb-1">
                      Upload Payload boundaries
                    </h3>
                    
                    <div>
                      <label className="block text-slate-600 mb-1 font-bold">Max Attachment Upload Limit (MB)</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="number" 
                          min={5}
                          max={500}
                          value={settings.maxUploadSize} 
                          onChange={(e) => setSettings({ ...settings, maxUploadSize: parseInt(e.target.value) })}
                          className="w-24 border rounded-xl p-2 bg-white font-mono font-bold text-center"
                        />
                        <span className="text-slate-400 font-mono text-[11px]">Megabytes per file upload.</span>
                      </div>
                    </div>
                  </div>

                  {/* ALLOWED FILE EXTENSIONS */}
                  <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                    <h3 className="font-bold text-slate-700 uppercase font-mono text-[11px] border-b pb-1">
                      Permitted Directory Extensions
                    </h3>
                    
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {settings.allowedFileTypes.map((ext: string) => (
                          <span key={ext} className="inline-flex items-center gap-1 bg-white border px-2 py-1 rounded-lg font-mono text-[10px] font-bold text-slate-700">
                            <span>.{ext}</span>
                            <button 
                              type="button"
                              onClick={() => setSettings({
                                ...settings,
                                allowedFileTypes: settings.allowedFileTypes.filter((t: string) => t !== ext)
                              })}
                              className="text-slate-400 hover:text-rose-600 ml-1"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>

                      {/* Add new extension */}
                      <div className="flex items-center gap-1.5 pt-2">
                        <input 
                          type="text" 
                          placeholder="e.g. zip"
                          id="new-ext-input"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const input = e.currentTarget;
                              const val = input.value.trim().replace(/^\./, '').toLowerCase();
                              if (val && !settings.allowedFileTypes.includes(val)) {
                                setSettings({
                                  ...settings,
                                  allowedFileTypes: [...settings.allowedFileTypes, val]
                                });
                                input.value = '';
                              }
                            }
                          }}
                          className="border rounded-xl px-2.5 py-1.5 text-[10px] font-mono bg-white w-28"
                        />
                        <span className="text-[10px] text-slate-400">Type extension and hit Enter.</span>
                      </div>
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button type="submit" className="flex items-center gap-1.5 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold cursor-pointer">
                    <Save className="h-4 w-4" />
                    <span>Apply Storage Rules</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 9: SECURITY AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <Terminal className="h-4 w-4 text-brand-600" />
                    <span>Security Audits Trail (SecOps)</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-sans">Automated blockchain-style immutable event trail indexing all portal sessions.</p>
                </div>
                <button 
                  onClick={fetchAllData}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-50 border text-slate-600 hover:bg-slate-100 text-xs rounded-xl font-bold font-mono transition"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Reload Trail</span>
                </button>
              </div>

              {/* FILTERING CONTROLS */}
              <div className="p-4 bg-slate-50 border border-slate-150 rounded-2xl grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-semibold text-slate-700">
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">Start Date</label>
                  <input 
                    type="date" 
                    value={auditStartDate} 
                    onChange={(e) => setAuditStartDate(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">End Date</label>
                  <input 
                    type="date" 
                    value={auditEndDate} 
                    onChange={(e) => setAuditEndDate(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">User Account</label>
                  <input 
                    type="text" 
                    placeholder="Search user..."
                    value={auditUserFilter} 
                    onChange={(e) => setAuditUserFilter(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">System Module</label>
                  <select 
                    value={auditModuleFilter} 
                    onChange={(e) => setAuditModuleFilter(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  >
                    <option value="">All Modules</option>
                    {uniqueModules.map((m, idx) => (
                      <option key={idx} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">Role Filter</label>
                  <select 
                    value={auditStatusFilter} 
                    onChange={(e) => setAuditStatusFilter(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  >
                    <option value="">All Roles</option>
                    <option value="admin">Administrator</option>
                    <option value="trainer">Trainer</option>
                    <option value="student">Student</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">Action Keyword</label>
                  <input 
                    type="text" 
                    placeholder="Search text..."
                    value={auditActionFilter} 
                    onChange={(e) => setAuditActionFilter(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 text-xs font-medium"
                  />
                </div>
              </div>

              {/* EXPORT OPTIONS BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                <span className="text-[11px] font-mono text-indigo-800 font-bold">
                  {filteredLogs.length} matching events found (filtered from {auditLogs.length})
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleExportCSV}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <DownloadCloud className="h-3.5 w-3.5 text-emerald-600" />
                    <span>CSV Export</span>
                  </button>
                  <button 
                    onClick={handleExportExcel}
                    className="flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <DownloadCloud className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Excel (.xls)</span>
                  </button>
                  <button 
                    onClick={handleExportPDF}
                    className="flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print PDF Report</span>
                  </button>
                </div>
              </div>

              {/* AUDIT TIMELINE VIEW */}
              <div className="border border-slate-150 rounded-2xl overflow-hidden bg-white max-h-[500px] overflow-y-auto shadow-sm">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-150 text-slate-600 font-mono uppercase text-[10px] font-bold">
                      <th className="p-3">Timestamp Index</th>
                      <th className="p-3">User account</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Logged interaction</th>
                      <th className="p-3">System Module</th>
                      <th className="p-3">Source IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-4 text-center text-slate-400 italic">No system audit sessions tracked.</td>
                      </tr>
                    ) : (
                      filteredLogs.map((log) => (
                        <tr key={log._id} className="hover:bg-slate-50/50">
                          <td className="p-3 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="p-3 text-slate-900 font-bold whitespace-nowrap">
                            {log.userName}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`text-[9px] uppercase font-mono px-1.5 py-0.2 rounded font-bold border ${
                              log.userRole === 'admin' 
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                                : 'bg-slate-50 text-slate-700 border-slate-100'
                            }`}>
                              {log.userRole}
                            </span>
                          </td>
                          <td className="p-3 text-slate-600 leading-normal max-w-xs break-words">
                            {log.action}
                          </td>
                          <td className="p-3 whitespace-nowrap font-mono text-[10px] text-indigo-600 font-bold">
                            {log.module}
                          </td>
                          <td className="p-3 font-mono text-[10px] text-slate-400 whitespace-nowrap">
                            {log.ipAddress || '127.0.0.1'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 10: BACKUP & DISASTER RECOVERY */}
          {activeTab === 'backup' && (() => {
            const totalBackupsCount = backupsList.length;
            const totalStorageBytes = backupsList.reduce((acc, curr) => acc + (curr.size || 0), 0);
            const formattedStorage = totalStorageBytes > 1024 * 1024 
              ? `${(totalStorageBytes / (1024 * 1024)).toFixed(2)} MB` 
              : `${(totalStorageBytes / 1024).toFixed(2)} KB`;

            const lastBackupStr = settings?.lastBackupTime 
              ? new Date(settings.lastBackupTime).toLocaleString() 
              : 'Never Captured';

            const nextBackupStr = settings?.autoBackupEnabled && settings?.nextBackupTime 
              ? new Date(settings.nextBackupTime).toLocaleString() 
              : 'Scheduler Suspended / Idle';

            const schedulerStatus = settings?.autoBackupEnabled ? 'RUNNING' : 'DISABLED';

            return (
              <div className="space-y-6">
                {/* Header */}
                <div className="border-b border-slate-100 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
                      <Database className="h-4 w-4 text-brand-600" />
                      <span>Enterprise Disaster Recovery & Automatic Backup Scheduler</span>
                    </h2>
                    <p className="text-[11px] text-slate-400 mt-0.5">Protect institution database state, automate snapshots, define retention constraints, and trigger one-click restorations.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={fetchBackups}
                      disabled={backupsLoading}
                      className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs font-semibold rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${backupsLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh list</span>
                    </button>
                  </div>
                </div>

                {/* Dashboard Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* KPI 1 */}
                  <div className="p-4 border border-slate-100 bg-white rounded-xl shadow-sm space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Scheduler Status</span>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${settings?.autoBackupEnabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-rose-50 text-rose-700 border border-rose-100'}`}>
                        {schedulerStatus}
                      </span>
                      <Activity className={`h-4 w-4 ${settings?.autoBackupEnabled ? 'text-emerald-500 animate-pulse' : 'text-slate-300'}`} />
                    </div>
                    <span className="text-[10px] text-slate-400 block font-medium">
                      {settings?.autoBackupEnabled ? `${settings?.autoBackupFrequency || 'daily'} at ${settings?.autoBackupTime || '02:00'}` : 'Auto backup inactive'}
                    </span>
                  </div>

                  {/* KPI 2 */}
                  <div className="p-4 border border-slate-100 bg-white rounded-xl shadow-sm space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Last Backup Created</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-800 tracking-tight block truncate max-w-[130px]" title={lastBackupStr}>
                        {settings?.lastBackupTime ? new Date(settings.lastBackupTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Never'}
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <span className="text-[10px] text-slate-400 block truncate font-medium" title={lastBackupStr}>
                      {settings?.lastBackupTime ? new Date(settings.lastBackupTime).toLocaleDateString() : 'No snapshots on record'}
                    </span>
                  </div>

                  {/* KPI 3 */}
                  <div className="p-4 border border-slate-100 bg-white rounded-xl shadow-sm space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Next Scheduled Run</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-800 tracking-tight block truncate max-w-[130px]" title={nextBackupStr}>
                        {settings?.autoBackupEnabled && settings?.nextBackupTime ? new Date(settings.nextBackupTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Suspended'}
                      </span>
                      <Clock className="h-4 w-4 text-indigo-500" />
                    </div>
                    <span className="text-[10px] text-slate-400 block truncate font-medium" title={nextBackupStr}>
                      {settings?.autoBackupEnabled && settings?.nextBackupTime ? new Date(settings.nextBackupTime).toLocaleDateString() : 'Scheduler offline'}
                    </span>
                  </div>

                  {/* KPI 4 */}
                  <div className="p-4 border border-slate-100 bg-white rounded-xl shadow-sm space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Backups</span>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-extrabold text-slate-800">
                        {totalBackupsCount}
                      </span>
                      <Server className="h-4 w-4 text-brand-500" />
                    </div>
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Retention Cap: {settings?.backupRetentionCount || 10} Snapshots
                    </span>
                  </div>

                  {/* KPI 5 */}
                  <div className="p-4 border border-slate-100 bg-white rounded-xl shadow-sm space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Storage Utilization</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-800">
                        {formattedStorage}
                      </span>
                      <HardDrive className="h-4 w-4 text-indigo-600" />
                    </div>
                    <span className="text-[10px] text-slate-400 block font-medium">
                      Local SQLite Payload
                    </span>
                  </div>
                </div>

                {/* Configuration Panel and Action Blocks */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Scheduler Form (Left/Right depending on width) */}
                  <div className="lg:col-span-7 p-5 border border-slate-150 bg-white rounded-2xl shadow-sm space-y-5">
                    <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
                      <Calendar className="h-4 w-4 text-indigo-600" />
                      <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-mono">1. Automated Backup Scheduler</h3>
                    </div>

                    <form onSubmit={handleSaveBackupSettings} className="space-y-4">
                      {/* Scheduler Toggle Switch */}
                      <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                        <div className="space-y-0.5">
                          <label className="text-xs font-extrabold text-slate-700">Enable Automatic Schedule</label>
                          <p className="text-[10px] text-slate-400">Run background cron task to snapshot data without manual intervention.</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer"
                            checked={settings.autoBackupEnabled || false}
                            onChange={(e) => setSettings({ ...settings, autoBackupEnabled: e.target.checked })}
                          />
                          <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-600"></div>
                        </label>
                      </div>

                      {/* Frequency, Time, and Retention settings */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Schedule Frequency</label>
                          <select
                            disabled={!settings.autoBackupEnabled}
                            value={settings.autoBackupFrequency || 'daily'}
                            onChange={(e) => setSettings({ ...settings, autoBackupFrequency: e.target.value })}
                            className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-brand-500 disabled:opacity-50 font-medium"
                          >
                            <option value="daily">Daily Cron Cycle</option>
                            <option value="weekly">Weekly Cron Cycle</option>
                            <option value="monthly">Monthly Cron Cycle</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Execution Time</label>
                          <input
                            type="time"
                            disabled={!settings.autoBackupEnabled}
                            value={settings.autoBackupTime || '02:00'}
                            onChange={(e) => setSettings({ ...settings, autoBackupTime: e.target.value })}
                            className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-brand-500 disabled:opacity-50 font-medium"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Retention Cap Limit</label>
                          <select
                            value={settings.backupRetentionCount || 10}
                            onChange={(e) => setSettings({ ...settings, backupRetentionCount: parseInt(e.target.value, 10) })}
                            className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 focus:outline-none focus:border-brand-500 font-medium"
                          >
                            <option value={5}>Keep Last 5 Backups</option>
                            <option value={10}>Keep Last 10 Backups</option>
                            <option value={30}>Keep Last 30 Backups</option>
                          </select>
                        </div>
                      </div>

                      {/* Save Status & Button */}
                      <div className="pt-2 flex items-center justify-between gap-3">
                        {schedulerStatusMsg ? (
                          <span className="text-[11px] font-semibold text-brand-600 animate-pulse">{schedulerStatusMsg}</span>
                        ) : (
                          <span className="text-[10px] text-slate-400">Next calculation occurs automatically upon configuration submit.</span>
                        )}
                        <button
                          type="submit"
                          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-lg transition text-xs shadow-sm cursor-pointer flex items-center gap-1.5"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>Save Scheduler Configuration</span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Manual Operation Block (Right) */}
                  <div className="lg:col-span-5 p-5 border border-slate-150 bg-white rounded-2xl shadow-sm flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
                        <Terminal className="h-4 w-4 text-emerald-600" />
                        <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-mono">2. Manual Backup & Restore</h3>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {/* Download Backup */}
                        <button 
                          onClick={handleDownloadBackup}
                          className="flex flex-col items-center justify-center p-3 border border-dashed border-indigo-200 bg-indigo-50/30 hover:bg-indigo-50/60 rounded-xl transition cursor-pointer text-center group"
                          title="Download database snapshot as raw JSON"
                        >
                          <DownloadCloud className="h-5 w-5 text-indigo-600 group-hover:scale-110 transition" />
                          <span className="text-xs font-extrabold text-indigo-900 mt-1.5">Download JSON</span>
                          <span className="text-[9px] text-indigo-500 mt-0.5">Export current state</span>
                        </button>

                        {/* Immediate Backup Trigger */}
                        <button 
                          onClick={handleTriggerManualBackup}
                          className="flex flex-col items-center justify-center p-3 border border-dashed border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/60 rounded-xl transition cursor-pointer text-center group"
                          title="Generate a manual backup and record inside Backup History list"
                        >
                          <Database className="h-5 w-5 text-emerald-600 group-hover:scale-110 transition" />
                          <span className="text-xs font-extrabold text-emerald-900 mt-1.5">Snapshot Capture</span>
                          <span className="text-[9px] text-emerald-500 mt-0.5">Save immediately to list</span>
                        </button>
                      </div>

                      {/* Restore Snapshot File Upload */}
                      <div className="border border-slate-100 rounded-xl p-3 bg-slate-50 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-700">Restore snapshot file upload</span>
                          <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">RAW JSON ONLY</span>
                        </div>
                        <label className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg transition cursor-pointer shadow-sm text-xs">
                          <UploadCloud className="h-4 w-4" />
                          <span>Select JSON Backup & Restore</span>
                          <input 
                            type="file" 
                            accept=".json" 
                            className="hidden" 
                            onChange={handleRestoreBackup} 
                          />
                        </label>
                      </div>
                    </div>

                    {restoreStatus && (
                      <div className={`p-2.5 rounded-xl border text-[11px] ${
                        restoreStatus.success === true 
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                          : restoreStatus.success === false 
                            ? 'bg-rose-50 text-rose-800 border-rose-200' 
                            : 'bg-indigo-50 text-indigo-800 border-indigo-200 animate-pulse'
                      }`}>
                        <span className="font-mono flex items-center gap-1.5">
                          {restoreStatus.success === undefined && <RefreshCw className="h-3 w-3 animate-spin text-indigo-600" />}
                          {restoreStatus.message}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Backup History Table */}
                <div className="border border-slate-150 bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <History className="h-4 w-4 text-indigo-600" />
                      <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider font-mono">3. System Snapshot Backup History Inventory</h3>
                    </div>
                    <span className="text-[10px] bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full font-sans font-semibold">
                      {backupsList.length} Archived Items
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs" id="table-backup-history">
                      <thead>
                        <tr className="bg-slate-100 border-b border-slate-200 text-[10px] uppercase font-mono tracking-wider text-slate-500">
                          <th className="px-5 py-3">Backup Reference ID</th>
                          <th className="px-5 py-3">Backup Filename</th>
                          <th className="px-5 py-3">Creation Date & Time</th>
                          <th className="px-5 py-3">Backup Type</th>
                          <th className="px-5 py-3">File Size</th>
                          <th className="px-5 py-3">Status</th>
                          <th className="px-5 py-3 text-right">Disaster Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans">
                        {backupsLoading ? (
                          <tr>
                            <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                              <div className="flex items-center justify-center gap-2">
                                <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                                <span>Loading backup snapshots inventory...</span>
                              </div>
                            </td>
                          </tr>
                        ) : backupsList.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                              No automated or manual database backup snapshots registered in the database.
                            </td>
                          </tr>
                        ) : (
                          [...backupsList]
                            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
                            .map((backup) => {
                              const sizeInKB = backup.size ? (backup.size / 1024).toFixed(2) : '0.00';
                              const displayType = backup.type === 'auto' ? 'Automatic Scheduler' : 'Manual Trigger';
                              const formattedTime = new Date(backup.timestamp).toLocaleString();

                              return (
                                <tr key={backup._id} className="hover:bg-slate-50/50 transition">
                                  <td className="px-5 py-3.5 font-mono font-bold text-slate-700">{backup._id}</td>
                                  <td className="px-5 py-3.5 text-slate-600 font-medium truncate max-w-xs" title={backup.filename}>{backup.filename}</td>
                                  <td className="px-5 py-3.5 text-slate-500">{formattedTime}</td>
                                  <td className="px-5 py-3.5">
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${backup.type === 'auto' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                                      {displayType}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5 font-mono text-slate-600 font-bold">{sizeInKB} KB</td>
                                  <td className="px-5 py-3.5">
                                    <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                      <span>{backup.status || 'Success'}</span>
                                    </span>
                                  </td>
                                  <td className="px-5 py-3.5 text-right">
                                    <div className="flex items-center justify-end gap-2.5">
                                      {/* Download */}
                                      <button
                                        onClick={() => handleDownloadSnapshot(backup._id, backup.filename)}
                                        className="text-indigo-600 hover:text-indigo-800 text-[11px] font-extrabold cursor-pointer hover:underline"
                                        title="Download snapshot JSON"
                                      >
                                        Download
                                      </button>
                                      {/* Restore */}
                                      <button
                                        onClick={() => handleRestoreSnapshot(backup._id, backup.filename)}
                                        className="text-emerald-600 hover:text-emerald-800 text-[11px] font-extrabold cursor-pointer hover:underline"
                                        title="Restore LMS state to this snapshot"
                                      >
                                        Restore
                                      </button>
                                      {/* Delete */}
                                      <button
                                        onClick={() => handleDeleteBackup(backup._id, backup.filename)}
                                        className="text-rose-600 hover:text-rose-800 text-[11px] font-extrabold cursor-pointer hover:underline"
                                        title="Delete backup record"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

        </div>
      </div>
    </div>
  );
}
