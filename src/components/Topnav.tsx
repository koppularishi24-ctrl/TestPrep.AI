import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Bell, Search, Radar, X, Activity, UserCircle } from "lucide-react";
import { updateProfile } from "firebase/auth";
import { collection, query, where, getDocs } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

export function Topnav({ user }: { user: any }) {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'LOG' | 'IDENTITY'>('LOG');
  
  // Committed display variables (initially loaded from user prop, then updated locally on save)
  const [displayProfileName, setDisplayProfileName] = useState(user?.displayName || 'OPERATIVE');
  const [displayProfilePhoto, setDisplayProfilePhoto] = useState(user?.photoURL || '');

  // Form inputs
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [saving, setSaving] = useState(false);
  
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingLog, setLoadingLog] = useState(false);

  useEffect(() => {
    if (isEditOpen && user) {
      const fetchActivities = async () => {
        setLoadingLog(true);
        try {
          const actRef = collection(db, "activities");
          const actQuery = query(actRef, where("userId", "==", user.uid));
          const actSnap = await getDocs(actQuery);
          let loadedActs = actSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          loadedActs.sort((a: any, b: any) => b.timestamp - a.timestamp);
          setActivities(loadedActs);
        } catch (e) {
          console.error(e);
        } finally {
          setLoadingLog(false);
        }
      };
      fetchActivities();
    }
  }, [isEditOpen, user]);

  const handleUpdateProfile = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      await updateProfile(auth.currentUser, {
        displayName,
        photoURL
      });
      // Instead of relying on a slow window.location.reload(), update the UI locally immediately
      setDisplayProfileName(displayName || 'OPERATIVE');
      setDisplayProfilePhoto(photoURL);
      
      setIsEditOpen(false);
    } catch (e: any) {
      alert("Failed to update profile: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="h-20 border-b border-cyan-900/30 bg-black/60 backdrop-blur-2xl flex items-center justify-between px-8 z-10 sticky top-0 relative overflow-hidden">
      <div className="absolute inset-0 dark-web-grid pointer-events-none opacity-10" />
      <div className="flex-1 max-w-lg relative group">
        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
          <Search className="text-cyan-800 group-focus-within:text-cyan-400 transition-colors" size={18} />
        </span>
        <input 
          type="text" 
          placeholder="SEARCH SECTOR DATA..." 
          className="block w-full bg-cyan-950/20 border border-cyan-900/40 rounded-none py-3 pl-12 pr-4 focus:outline-none focus:border-cyan-400/50 text-[11px] font-sans tracking-[0.2em] text-white placeholder:text-cyan-900 font-black transition-all uppercase"
        />
      </div>
      <div className="flex items-center gap-6 relative">
        <button className="relative p-2.5 text-cyan-700 hover:text-cyan-200 transition-all hover:bg-cyan-950/40 rounded-none group/node">
          <Radar size={22} className="animate-[spin_6s_linear_infinite] text-cyan-400 opacity-60 group-hover/node:opacity-100 transition-opacity" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-cyan-400 animate-ping rounded-full shadow-[0_0_8px_#00ffff]" />
        </button>
        <div className="flex items-center gap-4 pl-6 border-l border-cyan-900/30">
          <div className="text-right hidden md:block text-white">
            <p className="text-[11px] font-black tracking-tight italic uppercase text-cyan-50">{displayProfileName}</p>
            <p className="text-[9px] font-sans text-cyan-500 font-black tracking-[0.2em] uppercase">LINK_STATUS: LEVEL_4</p>
          </div>
          <div 
            onClick={() => setIsEditOpen(true)}
            className="w-12 h-12 rounded-none bg-cyan-950 border-2 border-cyan-900/40 p-1 group hover:border-cyan-400 transition-all cursor-pointer shadow-inner"
          >
            <div className="w-full h-full rounded-none bg-black flex items-center justify-center font-bold text-white overflow-hidden relative">
              {displayProfilePhoto ? (
                <img src={displayProfilePhoto} referrerPolicy="no-referrer" alt="Profile" className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
              ) : (
                <span className="text-xs font-sans font-black text-cyan-500">Ω</span>
              )}
              <div className="absolute inset-0 border-2 border-cyan-500/10 rounded-none pointer-events-none group-hover:border-cyan-400/40 transition-all" />
            </div>
          </div>
        </div>
      </div>

      {/* Profile Edit Overlay - Rendered via Portal to break out of Topnav's overflow-hidden */}
      {isEditOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in-0">
          <div className="zombie-card border border-cyan-900/40 bg-zinc-950 p-6 w-full max-w-md animate-in zoom-in-95 relative shadow-[0_0_50px_rgba(0,255,255,0.1)] flex flex-col max-h-[85vh]">
            <button 
              onClick={() => setIsEditOpen(false)}
              className="absolute top-4 right-4 text-cyan-700 hover:text-cyan-400 transition-colors z-10"
            >
              <X size={20} />
            </button>
            <h3 className="text-xl font-black text-white italic uppercase tracking-widest border-b border-cyan-900/30 pb-4 mb-4 text-glow-cyan shrink-0">Operative Link_Data</h3>
            
            <div className="flex gap-2 mb-6 shrink-0">
              <button 
                onClick={() => setActiveTab('LOG')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'LOG' ? 'bg-cyan-900/40 text-cyan-400 border-b-2 border-cyan-400' : 'bg-transparent text-cyan-800 hover:text-cyan-600 border-b-2 border-transparent'}`}
              >
                <Activity size={14} /> Usage Log
              </button>
              <button 
                onClick={() => setActiveTab('IDENTITY')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'IDENTITY' ? 'bg-cyan-900/40 text-cyan-400 border-b-2 border-cyan-400' : 'bg-transparent text-cyan-800 hover:text-cyan-600 border-b-2 border-transparent'}`}
              >
                <UserCircle size={14} /> Identity
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 custom-scrollbar pr-2">
              {activeTab === 'IDENTITY' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] text-cyan-600 font-black uppercase tracking-[0.2em] mb-2">Display Name</label>
                    <input 
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-cyan-950/20 border border-cyan-900/40 rounded-none p-3 text-white focus:outline-none focus:border-cyan-400 transition-colors text-sm font-black"
                      placeholder="Enter operative name..."
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-cyan-600 font-black uppercase tracking-[0.2em] mb-2">Avatar URL</label>
                    <input 
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      className="w-full bg-cyan-950/20 border border-cyan-900/40 rounded-none p-3 text-white focus:outline-none focus:border-cyan-400 transition-colors text-sm font-black"
                      placeholder="https://..."
                    />
                  </div>
                  <div className="pt-4">
                    <button 
                      onClick={handleUpdateProfile}
                      disabled={saving}
                      className="w-full h-12 bg-cyan-600 hover:bg-cyan-500 text-white rounded-none font-black uppercase tracking-widest shadow-[0_0_15px_rgba(0,255,255,0.3)] disabled:opacity-50 transition-all border-b-4 border-cyan-800 active:translate-y-1 active:border-b-0"
                    >
                      {saving ? "Syncing..." : "Update Identity"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {loadingLog ? (
                    <div className="text-cyan-700 text-sm italic font-black py-8 text-center tracking-widest animate-pulse">DECRYPTING LOGS...</div>
                  ) : activities.length === 0 ? (
                    <div className="text-cyan-900 text-sm italic font-black py-8 text-center tracking-widest">NO_LOG_DATA_FOUND</div>
                  ) : (
                    Object.entries(
                      activities.reduce((acc: any, act: any) => {
                        const date = new Date(act.timestamp).toLocaleDateString();
                        if (!acc[date]) acc[date] = [];
                        acc[date].push(act);
                        return acc;
                      }, {})
                    ).map(([date, acts]: [string, any]) => (
                      <div key={date}>
                        <h4 className="text-[10px] font-black text-cyan-600 uppercase tracking-[0.2em] mb-4 border-b border-cyan-900/20 pb-1">{date}</h4>
                        <div className="space-y-4">
                          {acts.map((act: any) => (
                            <div key={act.id} className="flex gap-3 items-start">
                              <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full mt-1.5 shrink-0 shadow-[0_0_5px_#00ffff]" />
                              <div>
                                <p className="text-xs text-cyan-50 font-black uppercase tracking-wide leading-relaxed italic">{act.action}</p>
                                <p className="text-[9px] text-cyan-800 mt-1 font-sans font-black tracking-widest">{new Date(act.timestamp).toLocaleTimeString()}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
