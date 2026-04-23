import { useEffect, useState } from "react";
import { collection, query, where, getDocs, doc, setDoc, deleteDoc } from "firebase/firestore";
import { db, auth, handleFirestoreError } from "../lib/firebase";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { PlayCircle, Clock, Database } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";

export function MockTests() {
  const [tests, setTests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [questionsAvailable, setQuestionsAvailable] = useState<any[]>([]);
  const [isPurgeOpen, setIsPurgeOpen] = useState(false);
  const user = auth.currentUser;
  const navigate = useNavigate();

  useEffect(() => {
    if(!user) return;
    const fetchData = async () => {
      const tRef = collection(db, "mockTests");
      const q = query(tRef, where("userId", "==", user.uid));
      const snap = await getDocs(q);
      setTests(snap.docs.map(d => ({id: d.id, ...d.data()})));

      const qRef = collection(db, "questions");
      const qq = query(qRef, where("userId", "==", user.uid));
      const qSnap = await getDocs(qq);
      setQuestionsAvailable(qSnap.docs.map(d => d.id));

      setLoading(false);
    };
    fetchData();
  }, [user]);

  const handleCreateTest = async () => {
    // Basic test creation: 20 random questions from the bank
    if (questionsAvailable.length < 5) {
      alert("Please generate at least 5 questions in the bank first!");
      return;
    }
    const shuffled = [...questionsAvailable].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 20);
    
    const newTest = {
      userId: user!.uid,
      title: `Mock Test - ${new Date().toLocaleDateString()}`,
      patternUsed: "Standard",
      questions: selected,
      score: 0,
      completed: false,
      createdAt: Date.now()
    };

    const newDoc = doc(collection(db, "mockTests"));
    await setDoc(newDoc, newTest).catch(e => handleFirestoreError(e, 'create', `mockTests/${newDoc.id}`));
    
    const activityRef = doc(collection(db, "activities"));
    await setDoc(activityRef, {
      userId: user!.uid,
      action: `Generated a new Mock Test with ${selected.length} questions`,
      targetType: "Test",
      timestamp: Date.now()
    }).catch(e => handleFirestoreError(e, 'create', `activities/${activityRef.id}`));

    navigate(`/quiz/${newDoc.id}`);
  };

  const handleExecutePurge = async () => {
    if (!user || tests.length === 0) return;
    
    setIsPurgeOpen(false);
    setLoading(true);
    try {
      const promises = tests.map(test => deleteDoc(doc(db, "mockTests", test.id)));
      await Promise.all(promises);
      setTests([]);
      
      const activityRef = doc(collection(db, "activities"));
      await setDoc(activityRef, {
        userId: user.uid,
        action: `Purged ${tests.length} mock tests.`,
        targetType: "System",
        timestamp: Date.now()
      }).catch(e => handleFirestoreError(e, 'create', `activities/${activityRef.id}`));
    } catch (e: any) {
      console.error("Purge Error:", e);
      alert("Failed to delete tests: " + (e.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-slate-400">Loading mock tests...</div>;

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
        <div>
          <h2 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase italic">Neural Simulations</h2>
          <p className="text-cyan-500 font-mono text-[11px] tracking-widest flex items-center gap-2 font-black uppercase">Take practice exams dynamically assembled from your questions.</p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto">
          {tests.length > 0 && (
            <>
              <Button onClick={() => setIsPurgeOpen(true)} className="h-14 px-6 bg-red-950/40 hover:bg-red-900 border border-red-900/50 text-red-500 hover:text-white font-black rounded-none uppercase tracking-widest transition-all">
                Purge Tests
              </Button>
              
              {isPurgeOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in-0">
                  <div className="zombie-card border border-red-900/40 bg-zinc-950 p-6 w-full max-w-md animate-in zoom-in-95">
                    <h3 className="text-xl font-black text-white italic uppercase tracking-widest border-b border-red-900/30 pb-4 mb-4">Confirm Data Purge</h3>
                    <div className="space-y-6">
                      <p className="text-red-400 font-mono text-sm leading-relaxed uppercase tracking-wide font-black">
                        Are you sure you want to delete all created mock tests? <br/><br/>
                        <span className="text-cyan-500/80">Your question bank will NOT be affected.</span>
                      </p>
                      <div className="flex gap-4">
                        <Button onClick={() => setIsPurgeOpen(false)} className="flex-1 h-12 bg-zinc-800 text-white hover:bg-zinc-700 rounded-none font-black uppercase tracking-widest border border-zinc-700">
                          Cancel
                        </Button>
                        <Button onClick={handleExecutePurge} className="flex-1 h-12 bg-red-600 hover:bg-red-500 text-white rounded-none font-black uppercase tracking-widest shadow-[0_0_15px_rgba(220,38,38,0.3)]">
                          Execute Purge
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
          <Button onClick={handleCreateTest} className="h-14 px-8 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-none uppercase tracking-widest border-b-4 border-cyan-800 active:translate-y-1 active:border-b-0 shadow-[0_5px_20px_rgba(0,255,255,0.1)] flex-1 sm:flex-none">
            Generate New Simulation
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {tests.length === 0 ? (
          <div className="col-span-full text-cyan-900 text-sm italic font-black py-16 border-4 border-dashed border-cyan-900/40 rounded-none text-center tracking-widest">AWAITING_MISSION_DATA...</div>
        ) : (
          tests.map((test) => (
            <Card key={test.id} className="zombie-card p-0 rounded-none border-cyan-900/40 hover:border-cyan-400 transition-all group">
              <CardContent className="p-8 space-y-6">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-black text-white uppercase italic tracking-tight">{test.title}</h3>
                  {test.completed ? (
                     <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 text-[9px] rounded-none font-black uppercase tracking-widest border border-emerald-500/20">Archived</span>
                  ) : (
                     <span className="px-3 py-1 bg-cyan-500/10 text-cyan-400 text-[9px] rounded-none font-black uppercase tracking-widest border border-cyan-500/20 animate-pulse">Running</span>
                  )}
                </div>
                
                <div className="flex items-center gap-6 text-[10px] text-cyan-700 font-black uppercase tracking-[0.2em] border-b border-cyan-900/30 pb-6">
                  <div className="flex items-center gap-2">
                    <Database size={14}/>
                    <span>{test.questions.length} Nodes</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={14}/>
                    <span>{new Date(test.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                {test.completed && (
                  <div className="pt-2 flex justify-between items-end">
                    <span className="text-[10px] text-cyan-900 font-black uppercase tracking-widest italic">Efficiency_Rating</span>
                    <span className="text-3xl font-black text-white text-glow italic tracking-tighter">{test.score}%</span>
                  </div>
                )}

                <Button 
                  className={`w-full h-14 rounded-none font-black uppercase tracking-[0.2em] transition-all ${test.completed ? 'bg-cyan-950/20 text-cyan-600 border border-cyan-900/40 hover:bg-cyan-950/40 hover:text-cyan-400' : 'bg-cyan-600 hover:bg-cyan-50 text-white shadow-[0_5px_15px_rgba(0,255,255,0.1)]'}`}
                  onClick={() => navigate(`/quiz/${test.id}`)}
                >
                  <PlayCircle className="mr-3" size={18} />
                  {test.completed ? 'Re-Sync Buffer' : 'Initial Link'}
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
