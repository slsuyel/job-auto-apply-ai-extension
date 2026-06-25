import { useState, useEffect } from 'react';
import { 
  Settings, Briefcase, FileText, Sparkles, Cpu, 
  CheckCircle2, AlertTriangle, ExternalLink, Copy, Check, RefreshCw
} from 'lucide-react';
import { getProfile, getResumes, saveProfile, getLogs, clearLogs } from '../storage';
import { UserProfile, Resume, JobDetails, AppLog } from '../types';

export default function Popup() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobDetails, setJobDetails] = useState<JobDetails | null>(null);
  const [activeTabUrl, setActiveTabUrl] = useState<string>('');
  
  // UI states
  const [isLoading, setIsLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [tab, setTab] = useState<'fill' | 'cover' | 'logs'>('fill');
  
  // Cover Letter states
  const [coverStyle, setCoverStyle] = useState<'Professional' | 'Friendly' | 'Senior' | 'Startup' | 'Concise'>('Professional');
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [generatedLetter, setGeneratedLetter] = useState('');
  const [copied, setCopied] = useState(false);

  // Dev log states
  const [logs, setLogs] = useState<AppLog[]>([]);

  useEffect(() => {
    loadInitialData();
    scrapeActiveTab();
  }, []);

  const loadInitialData = async () => {
    const prof = await getProfile();
    const resList = await getResumes();
    const logList = await getLogs();
    
    setProfile(prof);
    setResumes(resList);
    setLogs(logList);
  };

  const refreshLogs = async () => {
    const logList = await getLogs();
    setLogs(logList);
  };

  const scrapeActiveTab = () => {
    if (typeof chrome === 'undefined' || !chrome.tabs) return;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab && activeTab.url && activeTab.id) {
        setActiveTabUrl(activeTab.url);
        
        // Send scrape request to content script
        chrome.tabs.sendMessage(activeTab.id, { type: 'SCRAPE_JOB_DETAILS' }, (response) => {
          if (chrome.runtime.lastError) {
            console.warn('Content script not active on this page');
            return;
          }
          if (response && response.success) {
            setJobDetails(response.data);
          }
        });
      }
    });
  };

  const handleResumeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!profile) return;
    const newId = e.target.value || null;
    const updated = { ...profile, activeResumeId: newId };
    setProfile(updated);
    await saveProfile(updated);
    
    // Log the change
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'LOG_EVENT',
        logType: 'info',
        message: `Changed active resume selection in popup.`
      });
    }
    refreshLogs();
  };

  const triggerAutofill = () => {
    if (typeof chrome === 'undefined' || !chrome.tabs) {
      setStatusMsg({ type: 'error', text: 'Chrome tabs API not available.' });
      return;
    }

    setIsLoading(true);
    setStatusMsg({ type: 'info', text: 'Scanning page and filling fields...' });

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (!activeTab || !activeTab.id) {
        setIsLoading(false);
        setStatusMsg({ type: 'error', text: 'Could not resolve active browser tab.' });
        return;
      }

      chrome.tabs.sendMessage(activeTab.id, { type: 'FILL_FORM' }, (response) => {
        setIsLoading(false);
        if (chrome.runtime.lastError) {
          setStatusMsg({ type: 'error', text: 'Cannot autofill this page. Please refresh the page and try again.' });
          return;
        }

        if (response && response.success) {
          const filledCount = response.data.filled.length;
          const skippedCount = response.data.skipped.length;
          
          setStatusMsg({ 
            type: 'success', 
            text: `Autofill completed! Filled ${filledCount} fields. Skipped ${skippedCount} fields.` 
          });
        } else {
          setStatusMsg({ 
            type: 'error', 
            text: response?.error || 'Form autofill failed.' 
          });
        }
        refreshLogs();
      });
    });
  };

  const handleGenerateCoverLetter = () => {
    if (!profile) return;
    if (!profile.aiApiKey && profile.aiProvider !== 'custom') {
      setStatusMsg({ type: 'error', text: 'Please configure your AI API Key in the Settings page.' });
      return;
    }
    if (!jobDetails || !jobDetails.title) {
      setStatusMsg({ type: 'error', text: 'No job title or company detected to generate cover letter.' });
      return;
    }

    setGeneratingLetter(true);
    setStatusMsg({ type: 'info', text: 'Generating custom cover letter with AI...' });
    setGeneratedLetter('');

    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage(
        { 
          type: 'GENERATE_COVER_LETTER', 
          job: jobDetails, 
          style: coverStyle 
        },
        (response) => {
          setGeneratingLetter(false);
          if (chrome.runtime.lastError) {
            setStatusMsg({ type: 'error', text: 'Failed to connect to background worker.' });
            return;
          }
          if (response && response.success) {
            setGeneratedLetter(response.data);
            setStatusMsg({ type: 'success', text: 'Cover letter generated successfully!' });
          } else {
            setStatusMsg({ type: 'error', text: response?.error || 'Failed to generate cover letter.' });
          }
          refreshLogs();
        }
      );
    } else {
      setGeneratingLetter(false);
      setStatusMsg({ type: 'error', text: 'Extension environment required for background AI tasks.' });
    }
  };

  const handleCopyLetter = () => {
    navigator.clipboard.writeText(generatedLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenSettings = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('options.html', '_blank');
    }
  };

  const handleClearLogs = async () => {
    await clearLogs();
    setLogs([]);
  };

  const activeResume = resumes.find(r => r.id === profile?.activeResumeId);

  // Heuristic checking if we are on a valid web page (not a Chrome internal URL)
  const isValidPage = activeTabUrl && !activeTabUrl.startsWith('chrome://') && !activeTabUrl.startsWith('chrome-extension://') && !activeTabUrl.startsWith('about:');

  return (
    <div className="w-[380px] min-h-[500px] bg-slate-900 text-slate-100 flex flex-col font-sans select-none overflow-hidden">
      {/* HEADER */}
      <header className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-tr from-sky-400 to-blue-600 flex items-center justify-center font-bold text-white text-sm shadow-md shadow-blue-500/20">
            A
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">Job Auto Apply AI</h1>
            <span className="text-[10px] text-sky-400 font-medium tracking-wider uppercase">Manifest V3</span>
          </div>
        </div>
        <button 
          onClick={handleOpenSettings}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition duration-150"
          title="Open Dashboard"
        >
          <Settings size={18} />
        </button>
      </header>

      {/* TABS NAVIGATION */}
      <div className="flex bg-slate-950 border-b border-slate-800 text-xs px-2">
        <button 
          onClick={() => setTab('fill')}
          className={`flex-1 py-2 text-center font-medium border-b-2 transition duration-200 ${tab === 'fill' ? 'text-sky-400 border-sky-400' : 'text-slate-400 border-transparent hover:text-slate-200'}`}
        >
          Autofill
        </button>
        <button 
          onClick={() => setTab('cover')}
          className={`flex-1 py-2 text-center font-medium border-b-2 transition duration-200 ${tab === 'cover' ? 'text-sky-400 border-sky-400' : 'text-slate-400 border-transparent hover:text-slate-200'}`}
        >
          Cover Letter
        </button>
        <button 
          onClick={() => { setTab('logs'); refreshLogs(); }}
          className={`flex-1 py-2 text-center font-medium border-b-2 transition duration-200 ${tab === 'logs' ? 'text-sky-400 border-sky-400' : 'text-slate-400 border-transparent hover:text-slate-200'}`}
        >
          Console Logs
        </button>
      </div>

      {/* MAIN CONTAINER */}
      <main className="flex-1 p-4 overflow-y-auto max-h-[420px]">
        {/* STATUS MESSAGES */}
        {statusMsg && (
          <div className={`p-3 rounded-lg text-xs mb-3 flex items-start space-x-2 border transition duration-150 animate-fade-in ${
            statusMsg.type === 'success' 
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-900/50' 
              : statusMsg.type === 'error' 
                ? 'bg-rose-950/40 text-rose-400 border-rose-900/50' 
                : 'bg-sky-950/40 text-sky-400 border-sky-900/50'
          }`}>
            <span className="mt-0.5">
              {statusMsg.type === 'success' && <CheckCircle2 size={14} />}
              {statusMsg.type === 'error' && <AlertTriangle size={14} />}
              {statusMsg.type === 'info' && <RefreshCw size={14} className="animate-spin" />}
            </span>
            <div className="flex-1 leading-relaxed">{statusMsg.text}</div>
            <button 
              onClick={() => setStatusMsg(null)}
              className="text-slate-400 hover:text-slate-200 self-center"
            >
              ×
            </button>
          </div>
        )}

        {/* TAB 1: AUTOFILL */}
        {tab === 'fill' && (
          <div className="space-y-4">
            {/* JOB DETECTION CARD */}
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 shadow-inner">
              <div className="flex items-center space-x-2 text-[10px] uppercase tracking-wider text-sky-400 font-semibold mb-2">
                <Briefcase size={12} />
                <span>Detected Context</span>
              </div>
              {isValidPage && jobDetails?.title ? (
                <div>
                  <h3 className="font-bold text-sm text-white line-clamp-1">{jobDetails.title}</h3>
                  <p className="text-xs text-slate-300 line-clamp-1">{jobDetails.company || 'Unknown Company'}</p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-900/60">
                    <span className="text-[10px] bg-sky-950 text-sky-400 px-2 py-0.5 rounded-full font-medium">
                      {jobDetails.platform}
                    </span>
                    <button 
                      onClick={scrapeActiveTab} 
                      className="text-[10px] text-slate-400 hover:text-sky-400 flex items-center space-x-1"
                    >
                      <RefreshCw size={10} />
                      <span>Rescan</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-2 text-center text-xs text-slate-400 leading-normal">
                  {isValidPage 
                    ? "No job form detected yet. Click rescan or open a job application page." 
                    : "Navigate to a job board (LinkedIn, indeed, Lever, Ashby, etc.) to start autofilling."}
                </div>
              )}
            </div>

            {/* RESUME SELECTOR */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center space-x-1">
                <FileText size={12} className="text-sky-400" />
                <span>Active Resume</span>
              </label>
              {resumes.length > 0 ? (
                <select 
                  value={profile?.activeResumeId || ''} 
                  onChange={handleResumeChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 transition duration-150"
                >
                  <option value="">-- No Resume Selected --</option>
                  {resumes.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.fileName})
                    </option>
                  ))}
                </select>
              ) : (
                <div 
                  onClick={handleOpenSettings}
                  className="p-2 border border-dashed border-slate-800 hover:border-sky-500/50 rounded-lg text-center text-xs text-slate-400 cursor-pointer transition duration-150 hover:bg-slate-800/20"
                >
                  No Resumes Uploaded. Click to Upload.
                </div>
              )}
              {activeResume && (
                <p className="text-[10px] text-slate-500 mt-1 pl-1">
                  Selected resume will automatically upload to form dropzones.
                </p>
              )}
            </div>

            {/* ACTION BUTTON */}
            <button
              onClick={triggerAutofill}
              disabled={isLoading || !isValidPage}
              className={`w-full py-3 px-4 rounded-xl font-semibold text-xs flex items-center justify-center space-x-2 shadow-lg transition duration-200 transform active:scale-95 ${
                isValidPage 
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-blue-500/20' 
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Sparkles size={14} />
              <span>{isLoading ? 'Autofilling Form...' : 'Autofill Job Application'}</span>
            </button>
          </div>
        )}

        {/* TAB 2: COVER LETTER */}
        {tab === 'cover' && (
          <div className="space-y-4">
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800/80">
              <label className="block text-[10px] uppercase font-bold text-sky-400 tracking-wider mb-2">
                Writing Tone
              </label>
              <select
                value={coverStyle}
                onChange={(e) => setCoverStyle(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-sky-500 transition duration-150"
              >
                <option value="Professional">Formal Professional</option>
                <option value="Friendly">Friendly & Enthusiastic</option>
                <option value="Senior">Senior Leadership / Impact</option>
                <option value="Startup">Startup Scrappy</option>
                <option value="Concise">Concise & Direct (Short)</option>
              </select>
            </div>

            <button
              onClick={handleGenerateCoverLetter}
              disabled={generatingLetter || !isValidPage || !jobDetails?.title}
              className={`w-full py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center space-x-2 transition duration-200 ${
                isValidPage && jobDetails?.title
                  ? 'bg-slate-800 hover:bg-slate-700 text-sky-400 border border-sky-500/30'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Cpu size={14} />
              <span>{generatingLetter ? 'Generating Letter...' : 'Generate with AI'}</span>
            </button>

            {generatedLetter && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-300">Generated Cover Letter:</span>
                  <button
                    onClick={handleCopyLetter}
                    className="flex items-center space-x-1 text-[10px] text-sky-400 hover:text-white"
                  >
                    {copied ? <Check size={10} /> : <Copy size={10} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <textarea
                  readOnly
                  value={generatedLetter}
                  className="w-full h-44 bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-300 font-mono focus:outline-none resize-none leading-relaxed"
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CONSOLE LOGS */}
        {tab === 'logs' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Autofill Activity:</span>
              <button 
                onClick={handleClearLogs}
                className="text-[10px] text-rose-400 hover:text-rose-300"
              >
                Clear Console
              </button>
            </div>
            {logs.length > 0 ? (
              <div className="bg-slate-950 border border-slate-850 rounded-lg p-2.5 h-64 overflow-y-auto font-mono text-[10px] space-y-1.5">
                {logs.map((log) => {
                  let color = 'text-slate-400';
                  if (log.type === 'success') color = 'text-emerald-400';
                  if (log.type === 'warn') color = 'text-amber-400';
                  if (log.type === 'error') color = 'text-rose-400';
                  
                  return (
                    <div key={log.id} className="border-b border-slate-900/50 pb-1 flex flex-col">
                      <div className="flex items-start space-x-1.5">
                        <span className="text-[9px] text-slate-650">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                        <span className={`font-semibold ${color}`}>
                          [{log.type.toUpperCase()}]
                        </span>
                        <span className="text-slate-200 leading-normal flex-1">{log.message}</span>
                      </div>
                      {log.details && (
                        <pre className="mt-1 pl-10 text-[9px] text-slate-500 overflow-x-auto bg-slate-950/80 p-1 rounded max-h-16">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 border border-dashed border-slate-800 rounded-lg text-center text-xs text-slate-500">
                No logs recorded yet. Run form autofill to capture developer logs.
              </div>
            )}
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer className="px-4 py-2.5 bg-slate-950 border-t border-slate-850 flex items-center justify-between text-[10px] text-slate-500">
        <span>Privacy-first (Local data)</span>
        <button
          onClick={handleOpenSettings}
          className="hover:text-white flex items-center space-x-1"
        >
          <span>Open Dashboard</span>
          <ExternalLink size={10} />
        </button>
      </footer>
    </div>
  );
}
