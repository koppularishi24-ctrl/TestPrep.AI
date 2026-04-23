import { Link, useLocation } from "react-router-dom";
import { Skull, FileSearch, Database, ShieldAlert, Settings, LogOut, Radio } from "lucide-react";
import { auth } from "../lib/firebase";
import { signOut } from "firebase/auth";

export function Sidebar() {
  const location = useLocation();

  const links = [
    { name: "Dashboard", path: "/", icon: Radio },
    { name: "Upload PDF", path: "/upload", icon: FileSearch },
    { name: "Questions Bank", path: "/questions", icon: Database },
    { name: "Mock Tests", path: "/tests", icon: ShieldAlert },
    { name: "Settings", path: "/settings", icon: Settings },
  ];

  return (
    <aside className="w-64 flex-shrink-0 bg-black/40 border-r border-cyan-900/30 flex flex-col pt-6 pb-4 shadow-[10px_0_40px_rgba(0,0,0,0.8)] relative z-20">
      <div className="px-6 mb-12">
        <div className="flex items-center gap-4 group">
          <div className="w-11 h-11 bg-cyan-950 border-2 border-cyan-400 p-2 rounded-none flex items-center justify-center shadow-[0_0_20px_rgba(0,255,255,0.2)] group-hover:scale-110 transition-transform">
            <Skull className="w-full h-full text-cyan-400" />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-white text-xl tracking-tight uppercase text-glow-blood">TestPrep.AI</span>
            <span className="text-[10px] text-cyan-500 uppercase tracking-widest font-extrabold">Secure Sector Outpost</span>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-3">
        {links.map((link) => {
          const active = location.pathname === link.path;
          const Icon = link.icon;
          return (
            <Link
              key={link.path}
              to={link.path}
              className={`flex items-center gap-4 px-5 py-4 rounded-none transition-all relative overflow-hidden group ${
                active ? "bg-cyan-500/10 text-white border-l-4 border-cyan-400" : "text-cyan-700 hover:text-cyan-200"
              }`}
            >
              <div className={`absolute inset-0 bg-cyan-400 transition-transform duration-500 -translate-x-full ${active ? 'opacity-5' : 'group-hover:translate-x-[-95%] opacity-[0.03]'}`} />
              <Icon size={20} className={active ? "text-cyan-400 drop-shadow-[0_0_8px_rgba(0,255,255,0.6)]" : "opacity-30 group-hover:opacity-60 transition-opacity"} />
              <span className={`text-sm font-extrabold tracking-widest uppercase ${active ? 'translate-x-0' : 'group-hover:translate-x-1'} transition-transform`}>{link.name}</span>
              {active && <div className="ml-auto w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse shadow-[0_0_8px_#00ffff]" />}
            </Link>
          );
        })}
      </nav>
      <div className="px-4 mt-auto">
        <div className="mb-6 px-5 py-4 bg-black/40 border border-cyan-900/40 rounded-none shadow-inner">
           <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-sans text-cyan-700 uppercase tracking-widest font-black">Protocol Stats</span>
              <span className="text-[10px] font-sans text-cyan-400 font-black animate-pulse tracking-widest">ACTIVE</span>
           </div>
           <div className="w-full bg-cyan-950 h-1.5 rounded-full overflow-hidden">
              <div className="bg-cyan-400 w-[90%] h-full shadow-[0_0_10px_#00ffff]" />
           </div>
        </div>
        <button 
          onClick={() => signOut(auth)}
          className="flex items-center gap-4 px-5 py-4 w-full text-left text-cyan-900 italic font-bold hover:text-cyan-400 hover:bg-cyan-950/40 rounded-none transition-all group"
        >
          <LogOut size={20} className="group-hover:-translate-x-2 transition-transform" />
          <span className="text-sm font-extrabold uppercase tracking-widest">Disconnect</span>
        </button>
      </div>
    </aside>
  );
}
