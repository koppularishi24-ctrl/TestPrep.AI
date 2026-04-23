import { useState } from "react";
import { loginWithGoogle, db, handleFirestoreError } from "../lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { Button } from "../components/ui/button";
import { Skull, ShieldAlert, Lock, Terminal as TerminalIcon } from "lucide-react";

export function Login() {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          email: user.email,
          createdAt: Date.now()
        }).catch(e => handleFirestoreError(e, 'create', `users/${user.uid}`));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-transparent px-4 overflow-hidden relative">
      {/* Dark Web Grid Background */}
      <div className="absolute inset-0 dark-web-grid pointer-events-none opacity-20" />
      
      {/* Scanline Effect */}
      <div className="scanline pointer-events-none" />

      {/* Matrix Vibe Decorative Elements */}
      <div className="absolute top-0 right-0 p-12 opacity-30 pointer-events-none animate-pulse">
        <Skull size={240} className="text-cyan-900/40 blur-sm" />
      </div>

      <div className="w-[640px] aspect-square zombie-card p-12 flex flex-col items-center justify-between text-center relative z-10 border-2 border-cyan-500/20 shadow-[0_0_100px_rgba(0,255,255,0.1)] rounded-none">
        {/* SKULL - Sized appropriately for a mid-sized box */}
        <div className="mx-auto w-fit bg-cyan-900/80 p-5 rounded-none border border-cyan-400 shadow-[0_0_20px_rgba(0,255,255,0.2)] animate-pulse mb-4 relative">
           <Skull size={40} className="text-white drop-shadow-[0_0_10px_rgba(0,255,255,1)]" />
        </div>
        
        <div className="w-full border-t border-b border-cyan-900/30 py-4 mb-6">
          <p className="text-white mb-2 tracking-widest font-extrabold">
            SYSTEM_ID: TESTPREP.AI_STABLE_V2.0
          </p>
          <div className="flex items-center justify-center gap-4">
            <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-cyan-900 to-cyan-500" />
            <span className="text-cyan-400 font-extrabold px-2">ENCRYPTED_GATEWAY</span>
            <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-cyan-900 to-cyan-500" />
          </div>
        </div>

        {/* Mock System Terminal */}
        <div className="w-full bg-black/90 border border-cyan-900/50 rounded-none p-6 text-left space-y-2 overflow-hidden relative shadow-inner mb-6">
           <div className="flex items-center justify-between border-b border-cyan-900/40 pb-2 mb-2">
              <span className="flex items-center gap-2 font-extrabold text-cyan-400"><TerminalIcon size={14} /> SECURITY.AUTH_NODE</span>
              <span className="text-cyan-600 animate-pulse">STATUS: ONLINE</span>
           </div>
           <p className="flex items-center gap-3"><span className="text-cyan-400">#</span> NEURAL_LINK: <span className="text-cyan-400">SYNC_COMPLETE</span></p>
           <p className="flex items-center gap-3"><span className="text-cyan-400">#</span> CREDENTIAL_BUFFER: <span className="text-cyan-400">AWAITING_INPUT</span></p>
           <p className="flex items-center gap-3 text-white"><span className="text-cyan-400 animate-pulse">&gt;</span> SESSION_TYPE: GOOGLE_OAUTH</p>
        </div>

        <div className="w-full space-y-4">
           <Button 
             className="w-full h-16 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-none transition-all border-b-4 border-cyan-800 active:translate-y-1 active:border-b-0 group relative overflow-hidden" 
             onClick={handleLogin} 
             disabled={loading}
           >
             {loading ? "LINKING_SEQUENCE..." : "LOGIN WITH GOOGLE"}
           </Button>
           
           <div className="grid grid-cols-2 gap-4">
              <button className="flex items-center justify-center gap-2 h-12 bg-cyan-950/20 border border-cyan-900/40 rounded-none text-cyan-600 hover:text-cyan-400 hover:border-cyan-700 transition-all">
                <ShieldAlert size={14} /> RUN_DIAGNOSTICS
              </button>
              <button className="flex items-center justify-center gap-2 h-12 bg-cyan-950/20 border border-cyan-900/40 rounded-none text-cyan-600 hover:text-cyan-400 hover:border-cyan-700 transition-all">
                <Lock size={14} /> SECURITY_POLICY
              </button>
           </div>
        </div>

        <div className="pt-6 border-t border-cyan-900/30 w-full mt-6">
           <p className="text-cyan-900 italic tracking-widest">"ACADEMIC NEGLECT DETECTED INITIALIZE INTENSIVE STUDY NODE"</p>
        </div>
      </div>
    </div>
  );
}
