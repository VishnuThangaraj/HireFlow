import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth, useAuthBootstrap } from "@/modules/auth/hooks/use-auth.hooks";

export function PublicRoute() {
  const { isLoading } = useAuthBootstrap();
  const { isAuthenticated } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#f6f4ed] dark:bg-[#131417]">
        <Loader2 className="w-7 h-7 animate-spin text-[#d99b00] dark:text-[#f5c438]" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
