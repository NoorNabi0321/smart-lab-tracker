import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Box,
  FileText,
  Users,
  UserCheck,
} from "lucide-react";

export default function Sidebar() {
  const location = useLocation();

  const menu = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "Inventory", path: "/inventory", icon: Box },
    { name: "Logs", path: "/logs", icon: FileText },
    { name: "Students", path: "/students", icon: Users },
    { name: "Incharges", path: "/incharges", icon: UserCheck },
    { name: "login", path: "/login", icon: UserCheck },
    { name: "BottleDetail", path: "/bottledetail", icon: UserCheck },
    { name: "Alerts", path: "/alerts", icon: UserCheck },
    { name: "Scan", path: "/scan", icon: UserCheck },



  ];

  return (
    <aside className="w-64 h-screen bg-white border-r border-gray-100 shadow-sm flex flex-col">
      {/* Header */}
      <div className="p-5 border-b border-gray-100">
        <h1 className="text-lg font-bold text-blue-600 tracking-wide">
          Smart Lab Tracker
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          FYP Management System
        </p>
      </div>

      {/* Menu */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menu.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative ${
                active
                  ? "bg-blue-50 text-blue-600 font-semibold shadow-sm"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {/* Active left bar */}
              {active && (
                <span className="absolute left-0 top-2 bottom-2 w-1 bg-blue-500 rounded-r-full" />
              )}

              <Icon
                size={18}
                className={`transition ${
                  active
                    ? "text-blue-600"
                    : "text-gray-400 group-hover:text-gray-600"
                }`}
              />

              <span className="text-sm">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-gray-100">
        <div className="text-xs text-gray-400">
          © {new Date().getFullYear()} Smart Lab System
        </div>
      </div>
    </aside>
  );
}