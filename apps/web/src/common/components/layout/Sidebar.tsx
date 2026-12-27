import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  Columns3,
  CalendarClock,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "dashboard", label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { id: "applications", label: "Apps", to: "/applications", icon: Briefcase },
  { id: "board", label: "Board", to: "/board", icon: Columns3 },
  { id: "interviews", label: "Interviews", to: "/interviews", icon: CalendarClock },
  { id: "resumes", label: "Resumes", to: "/resumes", icon: FileText },
];

export function Sidebar() {
  const location = useLocation();

  const isItemActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#f6f4ed]/95 dark:bg-[#131417]/95 backdrop-blur-md border-t-2 border-[#141413]/20 dark:border-[#e5e1d5]/20 flex items-center justify-around px-2"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isItemActive(item.to);

        return (
          <NavLink
            key={item.id}
            to={item.to}
            className="flex flex-col items-center justify-center gap-0.5 py-1 px-1.5 rounded-lg"
          >
            <div
              className={cn(
                "px-2.5 py-1 rounded-lg border transition-colors",
                active
                  ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[#141413] dark:border-[#e5e1d5]"
                  : "border-transparent text-[#5c5a54] dark:text-[#9e9b91]",
              )}
            >
              <Icon size={17} strokeWidth={active ? 2.4 : 1.9} />
            </div>
            <span
              className={cn(
                "text-[11px]",
                active
                  ? "text-[#141413] dark:text-[#f5c438] font-bold"
                  : "text-[#5c5a54] dark:text-[#9e9b91] font-medium",
              )}
            >
              {item.label}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}
