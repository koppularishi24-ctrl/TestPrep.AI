import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topnav } from "./Topnav";

export function Layout({ user }: { user: any }) {
  return (
    <div className="flex h-screen bg-transparent text-cyan-50 overflow-hidden relative">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        <Topnav user={user} />
        <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto w-full flex flex-col relative z-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
