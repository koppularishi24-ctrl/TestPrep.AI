import { useState, DragEvent } from "react";
import { Upload, FileText, CheckCircle2, Loader2, AlertCircle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Progress } from "../components/ui/progress";
import { extractTextFromPDF } from "../lib/pdf";
import { generateMCQs } from "../lib/gemini";
import { db, auth, handleFirestoreError } from "../lib/firebase";
import { collection, doc, setDoc, getDoc, query, where, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

async function computeHash(text: string) {
  const msgBuffer = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

export function UploadPDF() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"idle" | "parsing" | "checking" | "generating" | "saving" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [lastGenCount, setLastGenCount] = useState(0);
  const navigate = useNavigate();

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setupFile(e.dataTransfer.files[0]);
    }
  };

  const setupFile = (f: File) => {
    setError("");
    setFile(f);
  };

  const handleProcess = async (boostCount: number = 0) => {
    if (!file || !auth.currentUser) return;
    const totalToGenerate = 10 + boostCount;
    setLastGenCount(totalToGenerate);
    setStatus("parsing");
    setProgress(10);
    try {
      // Fetch user's details and API key
      let userApiKey: string | undefined;
      let currentCycle = 0;
      try {
        const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          userApiKey = userData.geminiApiKey;
          currentCycle = userData.genCycle || 0;
        }
      } catch (e) {
        handleFirestoreError(e, 'get', `users/${auth.currentUser?.uid}`);
      }
      
      if (!userApiKey && !process.env.GEMINI_API_KEY) {
        throw new Error("No Gemini API Key found. Please go to Settings to add your personal API key.");
      }

      const text = await extractTextFromPDF(file);
      setProgress(30);
      
      setStatus("checking");
      const contentHash = await computeHash(text);
      
      // Check for duplicates
      const pdfsRef = collection(db, "pdfs");
      const q = query(pdfsRef, where("userId", "==", auth.currentUser.uid), where("contentHash", "==", contentHash));
      const duplicateSnap = await getDocs(q);
      
      let existingPdfId = "";
      if (!duplicateSnap.empty) {
        existingPdfId = duplicateSnap.docs[0].id;
        // Optimization: We don't throw error, we just notify and proceed to add more variety
      }
      
      setProgress(50);
      
      setStatus("generating");
      const nextCycle = currentCycle + 1;
      const mcqs = await generateMCQs(text, totalToGenerate, userApiKey, nextCycle);
      setProgress(80);

      setStatus("saving");
      
      // Update user cycle
      await setDoc(doc(db, "users", auth.currentUser.uid), { 
        genCycle: nextCycle 
      }, { merge: true }).catch(e => handleFirestoreError(e, 'update', `users/${auth.currentUser?.uid}`));

      // Save or Link PDF entry
      let pdfId = existingPdfId;
      if (!pdfId) {
        const pdfRef = doc(collection(db, "pdfs"));
        pdfId = pdfRef.id;
        await setDoc(pdfRef, {
          userId: auth.currentUser.uid,
          fileName: file.name,
          textContent: text.substring(0, 5000),
          uploadedAt: Date.now(),
          contentHash: contentHash
        }).catch(e => handleFirestoreError(e, 'create', `pdfs/${pdfId}`));
      }

      // Save questions
      const batchSize = 100; // Firestore limit for setDoc in loop isn't strictly 500 but let's be safe
      for (let i = 0; i < mcqs.length; i += batchSize) {
        const chunk = mcqs.slice(i, i + batchSize);
        const batchPromises = chunk.map((q: any) => {
          const qRef = doc(collection(db, "questions"));
          return setDoc(qRef, {
            userId: auth.currentUser.uid,
            pdfId: pdfId,
            question: q.question,
            options: q.options || [],
            correctAnswer: q.correctAnswer || "",
            difficulty: q.difficulty || "Medium",
            subject: q.subject || "General",
            createdAt: Date.now()
          }).catch(e => handleFirestoreError(e, 'create', `questions/${qRef.id}`));
        });
        await Promise.all(batchPromises);
      }

      // Save activity
      const actionText = existingPdfId 
        ? `Injected ${mcqs.length} new variety questions for existing doc: ${file.name}`
        : `Uploaded ${file.name} and generated ${mcqs.length} questions`;
        
      const activityRef = doc(collection(db, "activities"));
      await setDoc(activityRef, {
        userId: auth.currentUser.uid,
        action: actionText,
        targetType: "PDF",
        targetId: pdfId,
        timestamp: Date.now()
      }).catch(e => handleFirestoreError(e, 'create', `activities/${activityRef.id}`));

      setProgress(100);
      setStatus("done");
      // Add a small flag to state to show the count in the UI if needed, but for now just redirect
      setTimeout(() => navigate('/questions'), 3000);
    } catch (e: any) {
      console.error(e);
      setError(e.message || "Something went wrong.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-in zoom-in-95 duration-500">
        <div className="w-32 h-32 bg-cyan-500/10 border-4 border-cyan-500 flex items-center justify-center mb-8 relative">
          <div className="absolute inset-0 bg-cyan-500/20 blur-xl animate-pulse" />
          <CheckCircle2 size={64} className="text-cyan-400 relative z-10" />
        </div>
        <h2 className="text-4xl font-black text-white italic uppercase tracking-tighter mb-2">Sync Complete</h2>
        <p className="text-cyan-600 font-mono text-[11px] font-black uppercase tracking-[0.4em] mb-12">Neural Archive Updated</p>
        
        <div className="bg-black/60 border border-cyan-900/50 p-8 text-center space-y-4 min-w-[300px]">
          <p className="text-cyan-100 text-sm font-black uppercase italic tracking-widest leading-none">Successfully Injected</p>
          <p className="text-5xl font-black text-white leading-none">{lastGenCount}</p>
          <p className="text-cyan-700 font-mono text-[10px] uppercase font-bold tracking-widest">New Intelligence Nodes</p>
        </div>
        
        <p className="mt-12 text-cyan-950 font-mono text-[10px] animate-pulse">Redirecting to Archive...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500 pb-12">
      <div>
        <h2 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase italic">Data Injection</h2>
        <p className="text-cyan-500 font-mono text-sm tracking-widest font-black uppercase flex items-center gap-2">
          <FileText size={16} className="text-cyan-400" />
          Protocol: <span className="text-cyan-300">NEURAL_DECODER_v2</span>
        </p>
      </div>

      <div className="max-w-3xl zombie-card p-10 rounded-none border-2 border-cyan-900/40 relative">
        <label 
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center w-full h-80 border-2 border-dashed rounded-none cursor-pointer transition-all ${
             file ? 'border-cyan-400 bg-cyan-400/5 shadow-[0_0_30px_rgba(0,255,255,0.1)]' : 'border-cyan-900/30 hover:border-cyan-500/50 hover:bg-cyan-950/20'
          }`}
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center space-y-6">
            <div className="p-6 bg-black/40 rounded-full border border-cyan-900/50 relative group-hover:scale-110 transition-transform">
              {file ? (
                <FileText size={56} className="text-cyan-400 animate-pulse drop-shadow-[0_0_10px_#00ffff]" />
              ) : (
                <Upload size={56} className="text-cyan-800 opacity-60" />
              )}
            </div>
            <div>
              <p className="mb-2 text-lg text-white uppercase tracking-widest font-black italic">
                {file ? "Package Locked" : "Awaiting Payload"}
              </p>
              <p className="text-xs text-cyan-600 font-mono font-bold">
                {file ? file.name : "SECURE_PDF_TRANSFER_PROTOCOL"}
              </p>
            </div>
          </div>
          <input 
            type="file" className="hidden" accept=".pdf" 
            onChange={(e) => e.target.files && setupFile(e.target.files[0])} 
          />
        </label>
        
        {error && <div className="text-rose-500 mt-6 text-sm font-black uppercase tracking-widest animate-pulse flex items-center gap-2 bg-rose-500/10 p-4 border border-rose-500/20"><AlertCircle size={16} /> {error}</div>}

        {file && status === "idle" && (
          <div className="mt-10 space-y-6">
            <div className="flex justify-center">
              <Button className="h-16 px-12 text-md bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-none shadow-[0_10px_40px_rgba(0,255,255,0.2)] uppercase tracking-[0.3em] border-b-6 border-cyan-800 active:translate-y-1 active:border-b-2" onClick={() => handleProcess(0)}>
                Initialize Core Scan (10 Qs)
              </Button>
            </div>
            
            <div className="flex flex-col items-center gap-4">
              <p className="text-[10px] font-mono font-black text-cyan-700 tracking-[0.4em] uppercase">--- Neural Overload Buffers ---</p>
              <div className="flex gap-4">
                <Button 
                  onClick={() => handleProcess(50)}
                  className="h-12 w-32 bg-transparent border-2 border-cyan-500/30 text-cyan-400 font-black rounded-none hover:bg-cyan-500/10 hover:border-cyan-400 transition-all uppercase text-[11px] tracking-widest"
                >
                  Boost +50
                </Button>
                <Button 
                  onClick={() => handleProcess(100)}
                  className="h-12 w-32 bg-transparent border-2 border-cyan-500/30 text-cyan-400 font-black rounded-none hover:bg-cyan-500/10 hover:border-cyan-400 transition-all uppercase text-[11px] tracking-widest"
                >
                  Boost +100
                </Button>
              </div>
              <p className="text-[9px] font-mono text-cyan-900 italic">Target payload: 60 - 110 synchronized queries</p>
            </div>
          </div>
        )}

        {status !== "idle" && (
          <div className="mt-10 bg-black/80 border-2 border-cyan-500/20 rounded-none p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-cyan-400/20" />
            <div className="flex justify-between text-xs mb-6 font-mono font-black tracking-widest text-cyan-400">
              <span className="uppercase italic animate-pulse">{status}...</span>
              <span className="text-cyan-600">ID: {Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
              <span>{progress}% COMPLETED</span>
            </div>
            
            <div className="h-4 w-full bg-cyan-950/40 rounded-full border border-cyan-900/30 overflow-hidden mb-10 shadow-inner">
               <div className="h-full bg-cyan-400 shadow-[0_0_15px_#00ffff] transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { threshold: 10, label: "Extracting Data", activeStatus: "parsing" },
                { threshold: 40, label: "Collision Check", activeStatus: "checking" },
                { threshold: 100, label: "Neural Generation", activeStatus: "generating" }
              ].map((step, i) => (
                <div key={i} className="flex items-center gap-4 group">
                  <div className={`w-3 h-3 rounded-full border-2 transition-all ${
                    progress >= step.threshold 
                    ? "bg-cyan-400 border-cyan-400 shadow-[0_0_8px_#00ffff]" 
                    : status === step.activeStatus 
                      ? "border-cyan-400 animate-pulse" 
                      : "border-cyan-900/50"
                  }`} />
                  <span className={`text-[11px] font-black uppercase tracking-widest ${
                    progress >= step.threshold ? "text-cyan-100" : "text-cyan-900"
                  }`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
