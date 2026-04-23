import { useEffect, useState } from "react";
import { collection, query, where, getDocs, writeBatch, doc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { Card, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Trash2, AlertTriangle, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { onAuthStateChanged, User } from "firebase/auth";

export function QuestionsBank() {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [user, setUser] = useState<User | null>(auth.currentUser);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setQuestions([]);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchData = async () => {
    if(!user) return;
    setLoading(true);
    try {
      const qRef = collection(db, "questions");
      const q = query(qRef, where("userId", "==", user.uid));
      const snap = await getDocs(q);
      setQuestions(snap.docs.map(d => ({id: d.id, ...d.data()})));
    } catch (e) {
      console.error("Error fetching questions:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const clearAllData = async () => {
    if (!user) return;
    
    setClearing(true);
    setStatusMsg(null);
    try {
      const collections = ["questions", "pdfs", "mockTests", "activities"];
      
      for (const collName of collections) {
        const q = query(collection(db, collName), where("userId", "==", user.uid));
        const snap = await getDocs(q);
        
        // Firestore batches are limited to 500 operations
        const docs = snap.docs;
        for (let i = 0; i < docs.length; i += 500) {
          const batch = writeBatch(db);
          const chunk = docs.slice(i, i + 500);
          chunk.forEach(d => batch.delete(d.ref));
          await batch.commit();
        }
      }

      setQuestions([]);
      setStatusMsg({ type: 'success', text: 'NEURAL_ARCHIVE_PURGED_SUCCESSFULLY' });
      setShowConfirm(false);
    } catch (e: any) {
      console.error("Purge failed:", e);
      setStatusMsg({ type: 'error', text: `PROTOCOL_FAILURE: ${e.message || 'UNKNOWN_ERROR'}` });
    } finally {
      setClearing(false);
    }
  };

  if (loading) return <div className="text-cyan-600 font-mono animate-pulse uppercase tracking-widest text-xs flex items-center gap-2 pt-12"><Loader2 size={16} className="animate-spin" /> Fetching encrypted questions...</div>;

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-4xl font-black tracking-tighter text-white uppercase italic">Neural Archive</h2>
            {questions.length > 0 && (
              <Badge className="bg-cyan-500 text-black font-black rounded-none px-2 py-0.5 text-[10px] animate-pulse">
                {questions.length} NODES_ACTIVE
              </Badge>
            )}
          </div>
          <p className="text-cyan-500 font-mono text-[11px] tracking-widest flex items-center gap-2 font-black uppercase">
            Review and manage your AI-generated multiple choice questions.
          </p>
        </div>
        
        {questions.length > 0 && !showConfirm && (
          <Button 
            variant="destructive" 
            onClick={() => { setShowConfirm(true); setStatusMsg(null); }}
            className="rounded-none font-black uppercase tracking-widest text-[10px] h-12 px-6 border-b-4 border-rose-900 active:translate-y-1 active:border-b-0 transition-all bg-rose-600 hover:bg-rose-500"
          >
            <Trash2 size={14} className="mr-2" />
            Purge All Data
          </Button>
        )}

        {showConfirm && (
          <div className="flex flex-col gap-4 animate-in zoom-in-95 duration-200">
            <div className="bg-rose-500/10 border border-rose-500/30 p-4 flex items-start gap-3">
              <AlertTriangle className="text-rose-500 shrink-0" size={20} />
              <div>
                <p className="text-rose-400 font-black text-[10px] uppercase tracking-tighter leading-none mb-1">Warning: Irreversible Protocol</p>
                <p className="text-rose-200/60 text-[9px] font-mono leading-tight">This will permanently delete all AI questions, uploaded PDFs, activities, and mock test scores.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button 
                onClick={clearAllData}
                disabled={clearing}
                className="flex-1 rounded-none font-black uppercase tracking-widest text-[10px] h-10 bg-rose-600 hover:bg-rose-500 text-white"
              >
                {clearing ? <Loader2 size={14} className="animate-spin mr-2" /> : "Initiate Flush"}
              </Button>
              <Button 
                onClick={() => setShowConfirm(false)}
                disabled={clearing}
                variant="outline"
                className="px-6 rounded-none font-black uppercase tracking-widest text-[10px] h-10 border-cyan-800 text-cyan-500 hover:bg-cyan-500/10"
              >
                Abort
              </Button>
            </div>
          </div>
        )}
      </div>

      {statusMsg && (
        <div className={`p-4 rounded-none border font-mono text-[10px] uppercase font-black tracking-widest flex items-center gap-3 animate-in slide-in-from-top-4 duration-300 ${
          statusMsg.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {statusMsg.text}
          <button onClick={() => setStatusMsg(null)} className="ml-auto opacity-50 hover:opacity-100">CLOSE_X</button>
        </div>
      )}
      
      <div className="grid grid-cols-1 gap-6">
        {questions.length === 0 ? (
          <div className="text-cyan-900 text-sm italic font-black py-16 border-4 border-dashed border-cyan-900/40 rounded-none text-center tracking-widest">NO_DATA_FOUND...</div>
        ) : (
          questions.map((q, idx) => (
            <Card key={q.id} className="zombie-card p-0 shadow-2xl overflow-hidden group rounded-none">
              <CardContent className="p-8">
                <div className="flex gap-6">
                  <div className="text-cyan-600 font-mono text-sm pt-1 font-black">Q{idx + 1}_NODE</div>
                  <div className="flex-1 space-y-6">
                    <div>
                      <p className="text-xl font-black text-white uppercase italic tracking-tight leading-relaxed">{q.question}</p>
                      <div className="flex gap-3 mt-4">
                        <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/10 rounded-none font-black px-3 py-1 uppercase tracking-widest text-[10px]">{q.subject}</Badge>
                        <Badge variant="outline" className={`rounded-none font-black px-3 py-1 uppercase tracking-widest text-[10px] border-cyan-950/50 ${
                          q.difficulty === 'Easy' ? 'text-emerald-400 bg-emerald-400/10' : 
                          q.difficulty === 'Hard' ? 'text-rose-400 bg-rose-400/10' : 
                          'text-cyan-500 bg-cyan-500/10'}`
                        }>{q.difficulty}</Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {q.options.map((opt: string, i: number) => {
                         const isCorrect = opt === q.correctAnswer;
                         return (
                           <div key={i} className={`p-4 rounded-none border transition-all ${
                             isCorrect 
                               ? 'bg-cyan-500/10 border-cyan-400 shadow-[0_0_15px_rgba(0,255,255,0.1)]' 
                               : 'bg-black/40 border-cyan-900/30'
                           }`}>
                             <div className="flex items-center gap-4">
                               <div className={`w-8 h-8 rounded-none flex items-center justify-center text-xs font-black transition-all ${
                                 isCorrect ? 'bg-cyan-400 text-black' : 'bg-cyan-950/40 text-cyan-600'
                               }`}>
                                 {['A','B','C','D'][i]}
                               </div>
                               <span className={`text-sm font-black uppercase tracking-tight ${isCorrect ? 'text-white' : 'text-cyan-200/60'}`}>{opt}</span>
                             </div>
                           </div>
                         );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
