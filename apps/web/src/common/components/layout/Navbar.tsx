import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Briefcase,
  ChevronRight,
  Columns3,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  User,
} from "lucide-react";
import { HireFlowLogo } from "@/common/components/HireFlowLogo";
import { ThemeToggle } from "@/common/components/ThemeToggle";
import { Button } from "@/components/ui";
import { useAuth, useLogout } from "@/modules/auth/hooks/use-auth.hooks";
import { cn } from "@/lib/utils";
import { QuickSearchModal } from "./QuickSearchModal";

const NAV_LINKS = [
  { id: "dashboard", label: "Overview", to: "/dashboard", icon: LayoutDashboard },
  { id: "applications", label: "Applications", to: "/applications", icon: Briefcase },
  { id: "board", label: "Kanban Board", to: "/board", icon: Columns3 },
  { id: "resumes", label: "Resumes", to: "/resumes", icon: FileText },
];

function getInitials(name?: string): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const logoutMutation = useLogout();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isAccountMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isAccountMenuOpen]);

  const handleLogout = () => {
    setIsAccountMenuOpen(false);
    logoutMutation.mutate(undefined, {
      onSettled: () => navigate("/login", { replace: true }),
    });
  };

  const initials = getInitials(user?.name);
  const isRouteActive = (to: string) =>
    location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <>
      <header className="h-17 w-full bg-[#f6f4ed]/92 dark:bg-[#131417]/92 backdrop-blur-md border-b-2 border-[#141413]/15 dark:border-[#e5e1d5]/15 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 z-30">
        {/* Left: Logo + Integrated Navigation */}
        <div className="flex items-center gap-6 min-w-0">
          <Link to="/dashboard" className="rounded-lg shrink-0">
            <HireFlowLogo iconSize={34} />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item.to);

              return (
                <NavLink
                  key={item.id}
                  to={item.to}
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all",
                    active
                      ? "text-[#141413] dark:text-[#f2f0e8] bg-[#ece9df] dark:bg-[#1b1d22] font-semibold shadow-[inset_0_-2.5px_0_#f5b700] dark:shadow-[inset_0_-2.5px_0_#f5c438]"
                      : "text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f2f0e8] hover:bg-[#ece9df]/60 dark:hover:bg-[#1b1d22]/60",
                  )}
                >
                  <Icon
                    size={16}
                    className={cn(
                      active
                        ? "text-[#141413] dark:text-[#f5c438]"
                        : "text-[#5c5a54] dark:text-[#9e9b91]",
                    )}
                  />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Right: Quick Search + Theme + Account */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label="Quick search applications"
            className="hidden lg:flex items-center justify-between gap-3 w-56 h-9.5 px-3 rounded-lg bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/20 hover:border-[#141413] dark:hover:border-[#f5c438] text-xs text-[#5c5a54] dark:text-[#9e9b91] cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search size={14} />
              <span>Quick jump...</span>
            </span>
            <kbd className="font-mono-label text-[10px] px-1.5 py-0.5 rounded bg-[#ece9df] dark:bg-[#23262d] text-[#474642] dark:text-[#c6c3b8] border border-[#141413]/15 dark:border-[#e5e1d5]/15">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          <div className="relative" ref={accountMenuRef}>
            <button
              type="button"
              onClick={() => setIsAccountMenuOpen((prev) => !prev)}
              aria-expanded={isAccountMenuOpen}
              aria-label="Account menu"
              className="flex items-center gap-2 h-9.5 p-1 pr-3 rounded-full bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/60 hover:bg-[#f5b700]/18 dark:hover:bg-[#f5c438]/18 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[2px_2px_0_0_#141413] dark:hover:shadow-[2px_2px_0_0_#070809] transition-all cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413] text-[11px] font-bold flex items-center justify-center shrink-0">
                {initials}
              </span>
              <span className="text-xs font-semibold text-[#141413] dark:text-[#f2f0e8] hidden sm:inline max-w-28 truncate">
                {user?.name}
              </span>
            </button>

            {isAccountMenuOpen && (
              <div className="absolute right-0 mt-2.5 w-72 bg-[#ffffff] dark:bg-[#1b1d22] border-2 border-[#141413] dark:border-[#e5e1d5]/70 rounded-[14px] shadow-[4px_4px_0_0_#141413] dark:shadow-[4px_4px_0_0_#070809] p-4 z-50 space-y-3">
                <div className="flex items-center gap-3 pb-3 border-b border-[#141413]/15 dark:border-[#e5e1d5]/15">
                  <div className="w-11 h-11 rounded-xl bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-sm font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Link
                    to="/profile"
                    onClick={() => setIsAccountMenuOpen(false)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[#141413] dark:text-[#f2f0e8] bg-[#f6f4ed]/80 dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 hover:border-[#141413] dark:hover:border-[#f5c438] hover:bg-[#f5b700]/18 dark:hover:bg-[#f5c438]/15 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <User size={14} />
                      <span>Profile &amp; settings</span>
                    </span>
                    <ChevronRight
                      size={14}
                      className="text-[#5c5a54] dark:text-[#9e9b91]"
                    />
                  </Link>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleLogout}
                    loading={logoutMutation.isPending}
                    className="w-full justify-center"
                  >
                    <LogOut size={14} />
                    <span>Sign out</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <QuickSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  );
}
