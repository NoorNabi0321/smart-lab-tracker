import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-gray-100">
      
      {/* Sidebar */}
      <Sidebar />

      {/* Main area */}
      <div className="flex-1 flex flex-col">

        {/* Topbar */}
        <Topbar />

        {/* Page content */}
        <main className="p-6 overflow-auto">
          {children}
        </main>

      </div>
    </div>
  );
}