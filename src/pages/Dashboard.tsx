import { useEffect, useState } from "react";
import { collection, query, where, getDocs, orderBy, limit, doc, getDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { Link } from "react-router-dom";
import { Card } from "../components/ui/card";
import { Skull, Flame, ShieldAlert, Activity as ActivityIcon, ChevronRight, CheckCircle2, Circle } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const dataChart = [
  { name: 'Day 1', questions: 20, accuracy: 80 },
  { name: 'Day 2', questions: 45, accuracy: 82 },
  { name: 'Day 3', questions: 30, accuracy: 85 },
  { name: 'Day 4', questions: 80, accuracy: 88 },
  { name: 'Day 5', questions: 60, accuracy: 92 },
  { name: 'Day 6', questions: 120, accuracy: 91 },
  { name: 'Day 7', questions: 90, accuracy: 95 },
];

export function Dashboard() {
  const [stats, setStats] = useState({ pdfs: 0, questions: 0, tests: 0 });
  const [activities, setActivities] = useState<any[]>([]);
  const [hasApiKey, setHasApiKey] = useState(true);
  const [chartData, setChartData] = useState<any[]>(dataChart);
  const user = auth.currentUser;

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      if (userDoc.exists() && !userDoc.data().geminiApiKey) {
        setHasApiKey(false);
      }
      
      const pdfsRef = collection(db, "pdfs");
      const pdfQuery = query(pdfsRef, where("userId", "==", user.uid));
      const pdfsSnap = await getDocs(pdfQuery);
      
      const qRef = collection(db, "questions");
      const qQuery = query(qRef, where("userId", "==", user.uid));
      const qSnap = await getDocs(qQuery);

      // Compute Chart Data (Questions Generated over Last 7 Days)
      const last7Days = Array.from({length: 7}).map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return {
          dateStr: d.toLocaleDateString(),
          name: i === 6 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase(),
          questions: 0
        };
      });

      qSnap.docs.forEach(doc => {
        const data = doc.data();
        if (data.createdAt) {
          const docDateStr = new Date(data.createdAt).toLocaleDateString();
          const day = last7Days.find(d => d.dateStr === docDateStr);
          if (day) {
            day.questions += 1;
          }
        }
      });
      setChartData(last7Days);

      const tRef = collection(db, "mockTests");
      const tQuery = query(tRef, where("userId", "==", user.uid));
      const tSnap = await getDocs(tQuery);

      setStats({
        pdfs: pdfsSnap.size,
        questions: qSnap.size,
        tests: tSnap.size
      });

      const actRef = collection(db, "activities");
      const actQuery = query(actRef, where("userId", "==", user.uid));
      const actSnap = await getDocs(actQuery);
      let loadedActs = actSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      loadedActs.sort((a: any, b: any) => b.timestamp - a.timestamp);
      setActivities(loadedActs.slice(0, 8));
    };
    fetchStats();
  }, [user]);

  const steps = [
    { title: "Connect API Key", desc: "Link your Gemini AI key in sector config", completed: hasApiKey, link: "/settings" },
    { title: "Inject Data", desc: "Scan documents to generate neural nodes", completed: stats.pdfs > 0, link: "/upload" },
    { title: "Stress Test", desc: "Execute a simulation to verify accuracy", completed: stats.tests > 0, link: "/tests" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 min-h-full pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase italic flex items-center gap-4">
            <Skull className="text-cyan-400 animate-pulse drop-shadow-[0_0_10px_rgba(0,255,255,0.5)]" size={40} />
            Sector Dashboard
          </h2>
          <p className="text-cyan-500 font-sans text-[11px] tracking-widest flex items-center gap-2 font-black uppercase">
            <ActivityIcon size={14} className="text-cyan-400" />
            CORE_STREAM: <span className="text-cyan-300 font-black animate-pulse">ENCRYPTED</span>
          </p>
        </div>
        <div className="flex gap-2">
           <div className="px-5 py-2 bg-cyan-900/20 border border-cyan-500/30 rounded-full flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shadow-[0_0_8px_#00ffff]" />
              <span className="text-[11px] font-black text-cyan-200 uppercase tracking-widest">Node Alpha: Secure</span>
           </div>
        </div>
      </div>

      {/* Interactive Onboarding */}
      <Card className="zombie-card p-0 shadow-2xl overflow-hidden group rounded-none">
        <div className="bg-black/40 p-4 border-b border-cyan-900/30 flex items-center justify-between">
            <h3 className="text-xs font-black text-white uppercase tracking-widest flex items-center gap-2 italic">
              <ShieldAlert size={14} className="text-cyan-400" />
              Bootstrap Protocol: Initiating Sync
            </h3>
            <span className="text-[10px] font-sans font-black text-cyan-800 tracking-widest">v2.0.48-STABLE</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-cyan-900/30">
           {steps.map((step, idx) => (
             <Link key={idx} to={step.link} className={`p-6 flex flex-col gap-3 transition-colors hover:bg-cyan-400/[0.04] relative group`}>
                <div className="flex items-center justify-between">
                   <div className={`p-2 rounded-none ${step.completed ? 'bg-cyan-500/20' : 'bg-cyan-950/40'}`}>
                      {step.completed ? <CheckCircle2 className="text-cyan-400 w-5 h-5" /> : <Circle className="text-cyan-600 w-5 h-5" />}
                   </div>
                   <span className="text-[10px] font-sans text-cyan-500 font-black tracking-[0.4em]">STEP 0{idx + 1}</span>
                </div>
                <div>
                   <h4 className={`text-lg font-black mb-1 uppercase italic ${step.completed ? 'text-white' : 'text-cyan-900/60'}`}>{step.title}</h4>
                   <p className="text-xs text-cyan-200/60 leading-relaxed font-black uppercase tracking-tight">{step.desc}</p>
                </div>
                {!step.completed && (
                  <div className="mt-2 flex items-center text-[10px] uppercase tracking-[0.2em] font-black text-cyan-400 gap-1 animate-pulse">
                     LINK_REQUIRED <ChevronRight size={10} />
                  </div>
                )}
                {step.completed && (
                  <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-cyan-400 rounded-full shadow-[0_0_8px_#00ffff]" />
                )}
             </Link>
           ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Neural Nodes", val: stats.questions, icon: ActivityIcon, color: "text-cyan-400", sub: "QUESTIONS_GEN" },
          { label: "Data Streams", val: stats.pdfs, icon: Skull, color: "text-cyan-300", sub: "VERIFIED_DOCS" },
          { label: "Simulation Runs", val: stats.tests, icon: Flame, color: "text-cyan-500", sub: "STRESS_TESTS" },
          { label: "Encryption Grade", val: "94.2%", icon: ShieldAlert, color: "text-cyan-400", sub: "SECURE_LINK" }
        ].map((c, i) => (
          <div key={i} className="zombie-card p-5 group flex flex-col gap-3">
             <div className="flex items-center justify-between">
                <p className="text-[10px] font-black text-cyan-800 uppercase tracking-[0.2em]">{c.label}</p>
                <c.icon size={16} className={`${c.color} opacity-80 group-hover:opacity-100 transition-opacity`} />
             </div>
             <div>
                <span className={`text-3xl font-black text-white tracking-tighter italic`}>{c.val}</span>
                <p className="text-[10px] text-cyan-500 font-sans mt-2 font-black tracking-widest uppercase">{c.sub}</p>
             </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 zombie-card p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-white tracking-tight italic uppercase">Neural Analytics</h3>
            <div className="flex gap-2 font-sans font-black text-[10px]">
              <button className="px-4 py-1.5 bg-cyan-950/40 text-cyan-600 rounded-none hover:text-cyan-300 transition-colors tracking-widest">7_DAYS</button>
              <button className="px-4 py-1.5 bg-cyan-500/20 text-cyan-400 rounded-none font-black tracking-widest border border-cyan-400/20">LIVE_LINK</button>
            </div>
          </div>
          <div className="flex-1 w-full h-[320px] mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00ffff" stopOpacity={0.4}/>
                    <stop offset="100%" stopColor="#00ffff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#063336" vertical={false} />
                <XAxis dataKey="name" stroke="#0e7490" fontSize={10} tickLine={false} axisLine={false} fontStyle="italic" fontWeight="900" />
                <YAxis stroke="#0e7490" fontSize={10} tickLine={false} axisLine={false} fontWeight="900" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#000c0d', borderColor: '#0891b2', borderRadius: '0px', fontSize: '10px', fontWeight: '900' }}
                  itemStyle={{ color: '#22d3ee' }}
                />
                <Area type="monotone" dataKey="questions" stroke="#00ffff" strokeWidth={4} fillOpacity={1} fill="url(#colorCyan)" animationDuration={2000} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 zombie-card p-8 flex flex-col">
          <h3 className="text-2xl font-black text-white mb-8 italic uppercase tracking-tight">Recent Uplinks</h3>
          <div className="space-y-6 flex-1 overflow-y-auto max-h-[380px] pr-2 custom-scrollbar">
            {activities.length > 0 ? (
              activities.map((act) => (
                <div key={act.id} className="flex gap-5 group/item">
                  <div className="w-1 h-10 bg-cyan-900 group-hover/item:bg-cyan-400 transition-colors rounded-full shrink-0" />
                  <div>
                    <p className="text-[11px] text-cyan-50 font-black group-hover/item:text-white transition-colors uppercase tracking-widest leading-relaxed italic">{act.action}</p>
                    <p className="text-[10px] text-cyan-800 mt-2 font-sans font-black tracking-widest">{new Date(act.timestamp).toLocaleString().toUpperCase()}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-cyan-900 text-sm italic font-black py-16 border-4 border-dashed border-cyan-900/40 rounded-none text-center tracking-widest">SCAN_MODE_ACTIVE...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
