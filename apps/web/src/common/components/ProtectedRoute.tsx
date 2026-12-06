import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth, useAuthBootstrap } from "@/modules/auth/hooks/use-auth.hooks";

export function ProtectedRoute() {
  const location = useLocation();
  const { isLoading } = useAuthBootstrap();
  const { isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#f6f4ed] dark:bg-[#131417] gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#d99b00] dark:text-[#f5c438]" />
        <p className="font-mono-label text-xs uppercase tracking-wider text-[#5c5a54] dark:text-[#9e9b91]">
          Loading workspace...
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
