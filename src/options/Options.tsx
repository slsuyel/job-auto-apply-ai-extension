import React, { useState, useEffect } from 'react';
import { 
  User, Briefcase, GraduationCap, Code, FileText, 
  Cpu, Terminal, Plus, Trash2, Check, Sparkles, 
  Download, AlertCircle, Save, Moon, Sun, HelpCircle,
  RefreshCw
} from 'lucide-react';
import { getProfile, saveProfile, getResumes, saveResumes, getLogs, clearLogs } from '../storage';
import { UserProfile, Resume, Education, Experience, CustomQA, AppLog } from '../types';

export default function Options() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [logs, setLogs] = useState<AppLog[]>([]);
  const [activeTab, setActiveTab] = useState<'profile' | 'experience' | 'education' | 'skills' | 'resumes' | 'ai' | 'logs'>('profile');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states for adding items
  const [newExp, setNewExp] = useState<Experience>({ company: '', position: '', startDate: '', endDate: '', description: '', current: false });
  const [newEdu, setNewEdu] = useState<Education>({ school: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', description: '' });
  const [newQA, setNewQA] = useState<CustomQA>({ id: '', question: '', answer: '' });
  const [skillInput, setSkillInput] = useState('');

  useEffect(() => {
    loadData();
    // System Theme Match
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const loadData = async () => {
    const prof = await getProfile();
    const res = await getResumes();
    const logList = await getLogs();
    
    setProfile(prof);
    setResumes(res);
    setLogs(logList);
  };

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (!profile) return;
    const { name, value } = e.target;
    setProfile({
      ...profile,
      [name]: value
    });
  };

  const triggerSaveSuccess = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!profile) return;
    
    await saveProfile(profile);
    triggerSaveSuccess();
    
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'LOG_EVENT',
        logType: 'success',
        message: 'Saved updated profile settings.'
      });
    }
    const logList = await getLogs();
    setLogs(logList);
  };

  // Resume Upload Handlers
  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      alert('Only PDF resume uploads are supported.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = (reader.result as string).split(',')[1];
      
      const newResume: Resume = {
        id: Math.random().toString(36).substring(2, 9),
        name: file.name.replace('.pdf', '') + ' Resume',
        fileName: file.name,
        fileType: file.type,
        data: base64Data,
        uploadedAt: new Date().toISOString()
      };

      const updated = [...resumes, newResume];
      setResumes(updated);
      await saveResumes(updated);

      if (profile && !profile.activeResumeId) {
        const updatedProfile = { ...profile, activeResumeId: newResume.id };
        setProfile(updatedProfile);
        await saveProfile(updatedProfile);
      }

      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({
          type: 'LOG_EVENT',
          logType: 'success',
          message: `Uploaded new resume: ${file.name}`
        });
      }
      loadData();
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteResume = async (id: string) => {
    const updated = resumes.filter(r => r.id !== id);
    setResumes(updated);
    await saveResumes(updated);

    if (profile && profile.activeResumeId === id) {
      const updatedProfile = { ...profile, activeResumeId: updated[0]?.id || null };
      setProfile(updatedProfile);
      await saveProfile(updatedProfile);
    }
    
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'LOG_EVENT',
        logType: 'warn',
        message: 'Deleted resume from profile local database.'
      });
    }
    loadData();
  };

  // Experience Handlers
  const handleAddExperience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newExp.company || !newExp.position) return;

    const updatedExp = [newExp, ...profile.experience];
    const updatedProfile = { ...profile, experience: updatedExp };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
    
    setNewExp({ company: '', position: '', startDate: '', endDate: '', description: '', current: false });
    triggerSaveSuccess();
    loadData();
  };

  const handleDeleteExperience = async (index: number) => {
    if (!profile) return;
    const updatedExp = profile.experience.filter((_, idx) => idx !== index);
    const updatedProfile = { ...profile, experience: updatedExp };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
    loadData();
  };

  // Education Handlers
  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newEdu.school || !newEdu.degree) return;

    const updatedEdu = [newEdu, ...profile.education];
    const updatedProfile = { ...profile, education: updatedEdu };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);

    setNewEdu({ school: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', description: '' });
    triggerSaveSuccess();
    loadData();
  };

  const handleDeleteEducation = async (index: number) => {
    if (!profile) return;
    const updatedEdu = profile.education.filter((_, idx) => idx !== index);
    const updatedProfile = { ...profile, education: updatedEdu };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
    loadData();
  };

  // Skills Handlers
  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !skillInput.trim()) return;

    const cleaned = skillInput
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !profile.skills.includes(s));

    if (cleaned.length === 0) return;

    const updatedSkills = [...profile.skills, ...cleaned];
    const updatedProfile = { ...profile, skills: updatedSkills };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
    
    setSkillInput('');
    triggerSaveSuccess();
  };

  const handleDeleteSkill = async (skill: string) => {
    if (!profile) return;
    const updatedSkills = profile.skills.filter(s => s !== skill);
    const updatedProfile = { ...profile, skills: updatedSkills };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
  };

  // Custom QA Handlers
  const handleAddQA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newQA.question || !newQA.answer) return;

    const item: CustomQA = {
      id: Math.random().toString(36).substring(2, 9),
      question: newQA.question.trim(),
      answer: newQA.answer.trim()
    };

    const updatedQA = [...profile.customQA, item];
    const updatedProfile = { ...profile, customQA: updatedQA };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);

    setNewQA({ id: '', question: '', answer: '' });
    triggerSaveSuccess();
  };

  const handleDeleteQA = async (id: string) => {
    if (!profile) return;
    const updatedQA = profile.customQA.filter(q => q.id !== id);
    const updatedProfile = { ...profile, customQA: updatedQA };
    setProfile(updatedProfile);
    await saveProfile(updatedProfile);
  };

  const handleClearAllLogs = async () => {
    await clearLogs();
    setLogs([]);
  };

  if (!profile) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
        <div className="flex items-center space-x-3">
          <RefreshCw className="animate-spin text-sky-500" size={24} />
          <span className="font-semibold text-sm">Loading Job Auto Apply settings...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors duration-250">
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-850 shadow-lg">
        <div className="p-5 bg-slate-950 border-b border-slate-850 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center font-bold text-white text-base shadow-lg shadow-sky-500/20">
              A
            </div>
            <div>
              <h1 className="text-sm font-bold text-white tracking-wide">Job Auto Apply</h1>
              <span className="text-[10px] text-sky-400 font-semibold tracking-wider">DASHBOARD</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <button 
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'profile' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <User size={16} />
            <span>Personal Profile</span>
          </button>

          <button 
            onClick={() => setActiveTab('experience')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'experience' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <Briefcase size={16} />
            <span>Work Experience</span>
          </button>

          <button 
            onClick={() => setActiveTab('education')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'education' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <GraduationCap size={16} />
            <span>Education & Legal</span>
          </button>

          <button 
            onClick={() => setActiveTab('skills')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'skills' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <Code size={16} />
            <span>Skills & Custom QA</span>
          </button>

          <button 
            onClick={() => setActiveTab('resumes')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'resumes' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <FileText size={16} />
            <span>Resume Manager</span>
          </button>

          <button 
            onClick={() => setActiveTab('ai')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'ai' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <Cpu size={16} />
            <span>AI Mapping Settings</span>
          </button>

          <button 
            onClick={() => setActiveTab('logs')}
            className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-xs font-semibold transition ${activeTab === 'logs' ? 'bg-sky-500 text-white shadow-md shadow-sky-500/10' : 'hover:bg-slate-800 hover:text-white text-slate-400'}`}
          >
            <Terminal size={16} />
            <span>Developer Logs</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-850 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">Privacy Guarded</span>
          <button 
            onClick={toggleDarkMode} 
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </aside>

      {/* CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* TOP STATUS BAR */}
        <header className="h-16 px-8 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-850 dark:text-white capitalize tracking-tight">
            {activeTab === 'ai' ? 'AI Mapping Engine' : activeTab === 'logs' ? 'Developer Logs Console' : activeTab}
          </h2>
          <div className="flex items-center space-x-4">
            {saveSuccess && (
              <span className="text-emerald-500 text-xs font-semibold flex items-center space-x-1 animate-pulse">
                <Check size={14} />
                <span>Changes auto-saved locally!</span>
              </span>
            )}
            <button
              onClick={() => handleSaveProfile()}
              className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white rounded-lg text-xs font-bold flex items-center space-x-2 shadow-md shadow-blue-500/15"
            >
              <Save size={14} />
              <span>Save Profile</span>
            </button>
          </div>
        </header>

        {/* CONTAINER */}
        <div className="flex-1 p-8 overflow-y-auto max-w-5xl w-full mx-auto">
          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <User size={16} className="text-sky-500" />
                  <span>Contact Information</span>
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Full Name</label>
                    <input type="text" name="fullName" value={profile.fullName} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Email Address</label>
                    <input type="email" name="email" value={profile.email} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Phone Number</label>
                    <input type="text" name="phone" value={profile.phone} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Country</label>
                    <input type="text" name="country" value={profile.country} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">City / State</label>
                    <input type="text" name="city" value={profile.city} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Full Mailing Address</label>
                    <input type="text" name="address" value={profile.address} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                </div>
              </div>

              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <Sparkles size={16} className="text-sky-500" />
                  <span>Social Links & Professional Meta</span>
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">LinkedIn Profile URL</label>
                    <input type="url" name="linkedinUrl" value={profile.linkedinUrl} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Portfolio/Website URL</label>
                    <input type="url" name="portfolioUrl" value={profile.portfolioUrl} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">GitHub Profile URL</label>
                    <input type="url" name="githubUrl" value={profile.githubUrl} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Years of Experience</label>
                    <input type="text" name="yearsOfExperience" value={profile.yearsOfExperience} onChange={handleProfileChange} placeholder="e.g. 3" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Current Job Title</label>
                    <input type="text" name="currentJobTitle" value={profile.currentJobTitle} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Current Employer / Company</label>
                    <input type="text" name="currentCompany" value={profile.currentCompany} onChange={handleProfileChange} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Expected Salary (Annual/Hourly)</label>
                    <input type="text" name="salaryExpectation" value={profile.salaryExpectation} onChange={handleProfileChange} placeholder="e.g. $90,000 / yr" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Notice Period (Availability)</label>
                    <input type="text" name="noticePeriod" value={profile.noticePeriod} onChange={handleProfileChange} placeholder="e.g. Immediate / 2 weeks" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Languages Spoken</label>
                    <input type="text" name="languages" value={profile.languages} onChange={handleProfileChange} placeholder="e.g. English, Spanish" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB: EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="space-y-6">
              {/* ADD EXPERIENCE FORM */}
              <form onSubmit={handleAddExperience} className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <Plus size={16} className="text-sky-500" />
                  <span>Add Work Experience</span>
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Company Name</label>
                    <input required type="text" value={newExp.company} onChange={e => setNewExp({ ...newExp, company: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Job Title</label>
                    <input required type="text" value={newExp.position} onChange={e => setNewExp({ ...newExp, position: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Start Date</label>
                    <input type="text" placeholder="e.g. Jan 2024" value={newExp.startDate} onChange={e => setNewExp({ ...newExp, startDate: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">End Date</label>
                    <input type="text" placeholder="e.g. Present" disabled={newExp.current} value={newExp.current ? 'Present' : newExp.endDate} onChange={e => setNewExp({ ...newExp, endDate: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500 disabled:opacity-50" />
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <input type="checkbox" id="current_job" checked={newExp.current} onChange={e => setNewExp({ ...newExp, current: e.target.checked, endDate: e.target.checked ? 'Present' : '' })} className="rounded border-slate-300 dark:border-slate-800 text-sky-500 focus:ring-sky-500" />
                  <label htmlFor="current_job" className="text-xs font-semibold text-slate-500 dark:text-slate-400">This is my current role</label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Role Description / Achievements</label>
                  <textarea rows={3} value={newExp.description} onChange={e => setNewExp({ ...newExp, description: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                </div>
                <button type="submit" className="px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-sm">
                  <Plus size={14} />
                  <span>Add Role to Timeline</span>
                </button>
              </form>

              {/* TIMELINE LIST */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Professional History</h4>
                {profile.experience.length > 0 ? (
                  profile.experience.map((exp, index) => (
                    <div key={index} className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl flex justify-between items-start shadow-sm">
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-slate-850 dark:text-white">{exp.position}</h4>
                          <span className="text-[10px] text-slate-400">•</span>
                          <span className="text-xs font-semibold text-sky-500">{exp.company}</span>
                        </div>
                        <p className="text-[10px] font-medium text-slate-450">{exp.startDate} - {exp.current ? 'Present' : exp.endDate}</p>
                        {exp.description && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed max-w-3xl pt-2">
                            {exp.description}
                          </p>
                        )}
                      </div>
                      <button 
                        onClick={() => handleDeleteExperience(index)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition"
                        title="Remove role"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center text-xs text-slate-450">
                    No work experience listed yet. Add one above!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: EDUCATION */}
          {activeTab === 'education' && (
            <div className="space-y-6">
              {/* ADD EDUCATION FORM */}
              <form onSubmit={handleAddEducation} className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <Plus size={16} className="text-sky-500" />
                  <span>Add Educational Record</span>
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">School / University</label>
                    <input required type="text" value={newEdu.school} onChange={e => setNewEdu({ ...newEdu, school: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Degree / Credential</label>
                    <input required type="text" value={newEdu.degree} onChange={e => setNewEdu({ ...newEdu, degree: e.target.value })} placeholder="e.g. Bachelor of Science" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Field of Study</label>
                    <input type="text" value={newEdu.fieldOfStudy} onChange={e => setNewEdu({ ...newEdu, fieldOfStudy: e.target.value })} placeholder="e.g. Computer Science" className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Start Date</label>
                      <input type="text" placeholder="e.g. 2020" value={newEdu.startDate} onChange={e => setNewEdu({ ...newEdu, startDate: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">End Date</label>
                      <input type="text" placeholder="e.g. 2024" value={newEdu.endDate} onChange={e => setNewEdu({ ...newEdu, endDate: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                    </div>
                  </div>
                </div>
                <button type="submit" className="px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-xs font-semibold flex items-center space-x-1.5 shadow-sm">
                  <Plus size={14} />
                  <span>Add Education</span>
                </button>
              </form>

              {/* LIST */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Education Background</h4>
                {profile.education.length > 0 ? (
                  profile.education.map((edu, index) => (
                    <div key={index} className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl flex justify-between items-start shadow-sm">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-bold text-slate-850 dark:text-white">{edu.school}</h4>
                          <span className="text-[10px] text-slate-450">•</span>
                          <span className="text-xs font-semibold text-sky-500">{edu.degree} {edu.fieldOfStudy ? `in ${edu.fieldOfStudy}` : ''}</span>
                        </div>
                        <p className="text-[10px] font-medium text-slate-450">{edu.startDate} - {edu.endDate}</p>
                      </div>
                      <button 
                        onClick={() => handleDeleteEducation(index)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center text-xs text-slate-450">
                    No education background listed. Add one above!
                  </div>
                )}
              </div>

              {/* LEGAL QUESTIONS */}
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <AlertCircle size={16} className="text-sky-500" />
                  <span>Work Authorization & Legal Questions</span>
                </h3>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Are you legally authorized to work in the country you are applying to?
                    </label>
                    <select
                      name="workAuthorization"
                      value={profile.workAuthorization}
                      onChange={handleProfileChange}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                      Do you now or in the future require visa sponsorship to work?
                    </label>
                    <select
                      name="visaRequirement"
                      value={profile.visaRequirement}
                      onChange={handleProfileChange}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: SKILLS */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              {/* SKILLS BAG EDITOR */}
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <Code size={16} className="text-sky-500" />
                  <span>Key Skills Tag Manager</span>
                </h3>
                <form onSubmit={handleAddSkill} className="flex gap-2">
                  <input 
                    type="text" 
                    placeholder="Enter skills separated by commas (e.g. React, Next.js, TypeScript)" 
                    value={skillInput} 
                    onChange={e => setSkillInput(e.target.value)} 
                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                  />
                  <button type="submit" className="px-4 py-2 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-xs font-semibold">
                    Add Tags
                  </button>
                </form>

                <div className="flex flex-wrap gap-2 pt-2">
                  {profile.skills.length > 0 ? (
                    profile.skills.map((skill, index) => (
                      <span key={index} className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 border border-sky-100 dark:border-sky-950 text-xs font-semibold">
                        <span>{skill}</span>
                        <button type="button" onClick={() => handleDeleteSkill(skill)} className="hover:text-rose-500 font-bold focus:outline-none">
                          ×
                        </button>
                      </span>
                    ))
                  ) : (
                    <p className="text-xs text-slate-450 italic py-4">No skills added yet. Add tags above to fill skills text fields instantly.</p>
                  )}
                </div>
              </div>

              {/* CUSTOM QUESTIONS & ANSWERS */}
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <HelpCircle size={16} className="text-sky-500" />
                  <span>Custom Form Questions Mapping</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-2xl">
                  Some job boards ask custom questions (e.g. "What is your notice period?" or "Why do you want to join?").
                  Add your custom questions and answers here, and the extension will perform smart keyword matching to auto-fill them.
                </p>

                <form onSubmit={handleAddQA} className="grid grid-cols-5 gap-3 items-end">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Common Question Text</label>
                    <input required type="text" placeholder="e.g. Notice period" value={newQA.question} onChange={e => setNewQA({ ...newQA, question: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Your Autofill Answer</label>
                    <input required type="text" placeholder="e.g. 1 month notice" value={newQA.answer} onChange={e => setNewQA({ ...newQA, answer: e.target.value })} className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" />
                  </div>
                  <button type="submit" className="h-9 px-4 bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg text-xs font-semibold flex items-center justify-center space-x-1">
                    <Plus size={14} />
                    <span>Map QA</span>
                  </button>
                </form>

                <div className="space-y-2.5 pt-4">
                  {profile.customQA.length > 0 ? (
                    profile.customQA.map((qa) => (
                      <div key={qa.id} className="p-3.5 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-850 rounded-xl flex justify-between items-center text-xs">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-850 dark:text-slate-200">Q: "{qa.question}"</p>
                          <p className="font-semibold text-sky-500">A: "{qa.answer}"</p>
                        </div>
                        <button 
                          onClick={() => handleDeleteQA(qa.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400 italic">
                      No custom QA maps configured.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: RESUMES */}
          {activeTab === 'resumes' && (
            <div className="space-y-6">
              {/* UPLOAD PANEL */}
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <FileText size={16} className="text-sky-500" />
                  <span>Resume Database</span>
                </h3>

                <div className="max-w-xl">
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-350 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/50 dark:hover:bg-slate-950/20 rounded-2xl py-8 px-4 text-center cursor-pointer transition duration-150">
                    <Download size={28} className="text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Click to upload resume PDF</span>
                    <span className="text-[10px] text-slate-450 mt-1">Accepts only PDF, max 2MB</span>
                    <input 
                      type="file" 
                      accept=".pdf" 
                      onChange={handleResumeUpload} 
                      className="hidden" 
                    />
                  </label>
                </div>
              </div>

              {/* LIST */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider pl-1">Uploaded Resumes</h4>
                {resumes.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4">
                    {resumes.map((resume) => {
                      const isActive = profile.activeResumeId === resume.id;
                      return (
                        <div 
                          key={resume.id} 
                          className={`p-5 bg-white dark:bg-slate-900 border rounded-xl flex flex-col justify-between shadow-sm transition ${isActive ? 'border-sky-500 dark:border-sky-500 bg-sky-50/10' : 'border-slate-200 dark:border-slate-850'}`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <h4 className="text-xs font-bold text-slate-850 dark:text-white">{resume.name}</h4>
                              <p className="text-[10px] text-slate-450 font-medium font-mono">{resume.fileName}</p>
                              <span className="text-[9px] text-slate-500">
                                Uploaded: {new Date(resume.uploadedAt).toLocaleDateString()}
                              </span>
                            </div>
                            <button 
                              onClick={() => handleDeleteResume(resume.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                          <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                            <button
                              onClick={async () => {
                                const updatedProfile = { ...profile, activeResumeId: resume.id };
                                setProfile(updatedProfile);
                                await saveProfile(updatedProfile);
                                triggerSaveSuccess();
                              }}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center space-x-1 ${isActive ? 'bg-sky-500 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                            >
                              {isActive ? <Check size={10} /> : null}
                              <span>{isActive ? 'Active Selection' : 'Set Active'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl text-center text-xs text-slate-455">
                    No resumes uploaded. Drag and drop your resumes to enable autofill upload.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: AI CONFIG */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-slate-850 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center space-x-2">
                  <Cpu size={16} className="text-sky-500" />
                  <span>AI Engine Credentials</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal max-w-2xl">
                  Configure your private AI endpoint. By default, data is processed locally. 
                  No information leaves your browser unless you configure an AI API Key below to enable 
                  custom cover letter generation or deep AI field mapping.
                </p>

                <div className="grid grid-cols-2 gap-4 pt-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">AI Provider</label>
                    <select
                      name="aiProvider"
                      value={profile.aiProvider}
                      onChange={handleProfileChange}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-880 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500"
                    >
                      <option value="gemini">Google Gemini AI</option>
                      <option value="openai">OpenAI (GPT-4 / GPT-3.5)</option>
                      <option value="custom">Custom Endpoint (Ollama / Local)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Model Name</label>
                    <input 
                      type="text" 
                      name="aiModel" 
                      value={profile.aiModel} 
                      onChange={handleProfileChange} 
                      placeholder={profile.aiProvider === 'gemini' ? 'gemini-1.5-flash' : profile.aiProvider === 'openai' ? 'gpt-4o-mini' : 'llama3'} 
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" 
                    />
                  </div>

                  {profile.aiProvider !== 'custom' && (
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">API Key</label>
                      <input 
                        type="password" 
                        name="aiApiKey" 
                        value={profile.aiApiKey} 
                        onChange={handleProfileChange} 
                        placeholder="••••••••••••••••••••••••••••••••" 
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-850 dark:text-slate-200 focus:outline-none focus:border-sky-500 font-mono" 
                      />
                    </div>
                  )}

                  {profile.aiProvider === 'custom' && (
                    <>
                      <div className="col-span-2">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Custom API URL Endpoint</label>
                        <input 
                          type="url" 
                          name="customEndpoint" 
                          value={profile.customEndpoint || ''} 
                          onChange={handleProfileChange} 
                          placeholder="e.g. http://localhost:11434/api/generate" 
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500" 
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">Bearer Auth Token (Optional)</label>
                        <input 
                          type="password" 
                          name="aiApiKey" 
                          value={profile.aiApiKey} 
                          onChange={handleProfileChange} 
                          placeholder="Local Auth Token" 
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500 font-mono" 
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: DEVELOPER LOGS */}
          {activeTab === 'logs' && (
            <div className="space-y-6">
              <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-850 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-sm font-bold text-slate-850 dark:text-white flex items-center space-x-2">
                    <Terminal size={16} className="text-sky-500" />
                    <span>Autofill Diagnostics Engine</span>
                  </h3>
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={loadData}
                      className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-350 rounded-lg text-xs font-semibold"
                    >
                      Refresh Logs
                    </button>
                    <button 
                      onClick={handleClearAllLogs}
                      className="px-3 py-1.5 bg-rose-50 dark:bg-rose-950/20 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/20 rounded-lg text-xs font-semibold"
                    >
                      Clear Logs
                    </button>
                  </div>
                </div>

                {logs.length > 0 ? (
                  <div className="bg-slate-950 border border-slate-850 rounded-xl p-4 font-mono text-xs space-y-2 h-[450px] overflow-y-auto">
                    {logs.map((log) => {
                      let typeColor = 'text-slate-450';
                      if (log.type === 'success') typeColor = 'text-emerald-400';
                      if (log.type === 'warn') typeColor = 'text-amber-400';
                      if (log.type === 'error') typeColor = 'text-rose-450';
                      
                      return (
                        <div key={log.id} className="border-b border-slate-900 pb-2">
                          <div className="flex items-start space-x-2">
                            <span className="text-[10px] text-slate-600">
                              {new Date(log.timestamp).toLocaleTimeString()}
                            </span>
                            <span className={`font-bold ${typeColor}`}>
                              [{log.type.toUpperCase()}]
                            </span>
                            <span className="text-slate-250 leading-relaxed flex-1">{log.message}</span>
                          </div>
                          {log.details && (
                            <pre className="mt-1.5 ml-14 text-[10px] text-slate-500 overflow-x-auto bg-slate-950/70 p-2 rounded border border-slate-900">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-24 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl text-center text-xs text-slate-450">
                    No diagnostics logs captured. Open a job application and run autofill to generate trace logs.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
