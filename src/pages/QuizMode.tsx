import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc, updateDoc, setDoc, documentId, collection, query, where, getDocs } from "firebase/firestore";
import { db, auth, handleFirestoreError } from "../lib/firebase";
import { Button } from "../components/ui/button";
import { Progress } from "../components/ui/progress";
import { Clock, CheckCircle2, XCircle } from "lucide-react";

export function QuizMode() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      if (!id || !auth.currentUser) return;
      const tSnap = await getDoc(doc(db, "mockTests", id));
      if (!tSnap.exists()) return;
      const tData = tSnap.data();
      setTest({ id: tSnap.id, ...tData });
      
      if (tData.questions.length > 0) {
        // Fetch all questions for this test
        // Firestore 'in' has a max of 10 items, so we chunk requests for anything larger.
        const qRef = collection(db, "questions");
        const questionIds = tData.questions;
        
        const chunks = [];
        for (let i = 0; i < questionIds.length; i += 10) {
          chunks.push(questionIds.slice(i, i + 10));
        }

        const qMap = new Map();
        for (const chunk of chunks) {
          const qQuery = query(qRef, where("userId", "==", auth.currentUser.uid), where(documentId(), "in", chunk));
          const chunkSnap = await getDocs(qQuery);
          chunkSnap.docs.forEach(d => qMap.set(d.id, { id: d.id, ...d.data() }));
        }
        
        // Ensure same order as requested
        const orderedQs = questionIds.map((qid: string) => qMap.get(qid)).filter(Boolean);
        setQuestions(orderedQs);
        setTimeLeft(orderedQs.length * 60); // 1 min per question
      }
      setLoading(false);
    };
    fetchData();
  }, [id]);

  useEffect(() => {
    if (loading || test?.completed || timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [loading, timeLeft, test]);

  const handleSelect = (opt: string) => {
    if (test?.completed) return;
    setAnswers({ ...answers, [questions[currentIndex].id]: opt });
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const handleSubmit = async () => {
    if (!test || test.completed) return;
    let correctCount = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.correctAnswer) correctCount++;
    });
    const score = Math.round((correctCount / questions.length) * 100);

    const testRef = doc(db, "mockTests", test.id);
    await updateDoc(testRef, {
      score,
      completed: true
    }).catch(e => handleFirestoreError(e, 'update', `mockTests/${test.id}`));

    const activityRef = doc(collection(db, "activities"));
    await setDoc(activityRef, {
      userId: auth.currentUser!.uid,
      action: `Completed a Mock Test with score ${score}%`,
      targetType: "Test",
      timestamp: Date.now()
    }).catch(e => handleFirestoreError(e, 'create', `activities/${activityRef.id}`));

    setTest({ ...test, score, completed: true });
  };

  if (loading) return <div className="text-slate-400">Preparing test environment...</div>;
  if (questions.length === 0) return <div className="text-slate-400">No questions found for this test.</div>;

  const currentQ = questions[currentIndex];
  const progress = Math.round(((currentIndex) / questions.length) * 100);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in-50 duration-500 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-center zombie-card p-6 rounded-none border-cyan-900/30">
        <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter">{test.title}</h2>
        <div className="flex items-center gap-6 mt-4 sm:mt-0">
          <div className="flex items-center gap-3 text-cyan-400 font-mono bg-cyan-500/10 px-5 py-3 rounded-none border border-cyan-500/20 shadow-inner group transition-all hover:border-cyan-400 hover:bg-cyan-500/20">
            <Clock size={18} className="animate-pulse" />
            <span className="font-black tracking-[0.2em]">{Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{(timeLeft % 60).toString().padStart(2, '0')}</span>
          </div>
          {test.completed && (
            <div className="text-white font-black bg-cyan-600 px-4 py-2 rounded-none text-xs uppercase tracking-widest border-b-4 border-cyan-800 shadow-[0_5px_15px_rgba(0,255,255,0.2)]">
              Rating: {test.score}%
            </div>
          )}
        </div>
      </div>

      <div className="zombie-card rounded-none p-10 relative overflow-hidden border-cyan-900/40 shadow-2xl">
        <Progress value={progress} className="absolute top-0 left-0 right-0 h-1.5 rounded-none bg-cyan-950" indicatorcolor="bg-cyan-400 shadow-[0_0_10px_#00ffff]" />
        
        <div className="mb-10 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 text-left">
          <div className="space-y-4">
            <span className="text-[10px] font-black text-cyan-500 mb-2 block tracking-[0.5em] uppercase animate-pulse decoration-cyan-400 underline underline-offset-8">NODE_TRANSMISSION_{currentIndex + 1}_OF_{questions.length}</span>
            <h3 className="text-3xl font-black text-white leading-[1.2] uppercase italic tracking-tight">{currentQ.question}</h3>
          </div>
          <div className="flex gap-2 shrink-0">
            <span className="px-3 py-1.5 bg-cyan-950/40 rounded-none border border-cyan-900/30 text-[10px] font-black text-cyan-600 uppercase tracking-widest">{currentQ.subject}</span>
            <span className="px-3 py-1.5 bg-cyan-950/40 rounded-none border border-cyan-900/30 text-[10px] font-black text-cyan-600 uppercase tracking-widest">{currentQ.difficulty}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {currentQ.options.map((opt: string, i: number) => {
            const isSelected = answers[currentQ.id] === opt;
            const isCorrect = test.completed && opt === currentQ.correctAnswer;
            const isWrongSelection = test.completed && isSelected && !isCorrect;

            let borderClass = 'border-cyan-900/30 bg-black/40 hover:bg-cyan-950/20 hover:border-cyan-800 transition-all';
            let circleClass = 'bg-cyan-950/60 text-cyan-700';
            
            if (test.completed) {
              if (isCorrect) {
                 borderClass = 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_20px_rgba(0,255,255,0.1)]';
                 circleClass = 'bg-cyan-400 text-black shadow-lg shadow-cyan-400/20';
              } else if (isWrongSelection) {
                 borderClass = 'border-rose-500/50 bg-rose-500/10 shadow-[0_0_20px_rgba(255,0,0,0.1)]';
                 circleClass = 'bg-rose-500 text-white';
              } else {
                 borderClass = 'border-cyan-950/30 bg-black/10 opacity-30';
              }
            } else if (isSelected) {
              borderClass = 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_25px_rgba(0,255,255,0.15)] scale-[1.01]';
              circleClass = 'bg-cyan-400 text-black';
            }

            return (
              <div 
                key={i} 
                onClick={() => handleSelect(opt)}
                className={`p-6 rounded-none border group transition-all cursor-pointer flex items-center gap-6 ${borderClass}`}
              >
                <div className={`w-10 h-10 rounded-none flex items-center justify-center text-sm font-black shrink-0 transition-all ${circleClass}`}>
                  {['A','B','C','D'][i]}
                </div>
                <span className={`flex-1 text-base font-black uppercase tracking-tight ${isCorrect && test.completed ? 'text-white' : 'text-cyan-100/60 group-hover:text-cyan-100'}`}>{opt}</span>
                
                {test.completed && isCorrect && <CheckCircle2 className="text-cyan-400 drop-shadow-[0_0_5px_#00ffff]" size={24} />}
                {test.completed && isWrongSelection && <XCircle className="text-rose-500" size={24} />}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center mt-12 pt-8 border-t border-cyan-900/30 gap-6">
          <Button 
            className="w-full sm:w-auto h-14 px-10 bg-cyan-950 border border-cyan-900/60 text-cyan-600 hover:text-cyan-400 hover:bg-cyan-900 rounded-none font-black uppercase tracking-widest disabled:opacity-20"
            onClick={handlePrev}
            disabled={currentIndex === 0}
          >
            &lt; Previous_Node
          </Button>

          <div className="flex gap-4 w-full sm:w-auto">
            {test.completed && (
              <Button 
                className="flex-1 sm:flex-none h-14 px-8 border border-cyan-400/30 bg-cyan-500/10 text-cyan-400 hover:bg-cyan-500/20 rounded-none font-black uppercase tracking-widest"
                onClick={() => window.print()}
              >
                Dump_Memory
              </Button>
            )}
            
            {currentIndex === questions.length - 1 ? (
               <Button onClick={() => test.completed ? navigate('/') : handleSubmit()} className="flex-1 sm:flex-none h-14 px-12 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-none uppercase tracking-widest border-b-6 border-emerald-800 active:translate-y-1 active:border-b-0 shadow-lg shadow-emerald-500/20">
                 {test.completed ? "Exit_Link" : "Finalize_Sync"}
               </Button>
            ) : (
              <Button onClick={handleNext} className="flex-1 sm:flex-none h-14 px-12 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-none uppercase tracking-widest border-b-6 border-cyan-800 active:translate-y-1 active:border-b-0 shadow-lg shadow-cyan-500/20">
                Next_Node &gt;
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
