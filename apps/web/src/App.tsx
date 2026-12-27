import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { ProtectedRoute } from "@/common/components/ProtectedRoute";
import { PublicRoute } from "@/common/components/PublicRoute";
import { AppLayout } from "@/common/components/layout/AppLayout";

const LoginPage = lazy(() => import("@/modules/auth/pages/LoginPage"));
const RegisterPage = lazy(() => import("@/modules/auth/pages/RegisterPage"));
const DashboardPage = lazy(
  () => import("@/modules/dashboard/pages/DashboardPage"),
);
const RecentActivityPage = lazy(
  () => import("@/modules/dashboard/pages/RecentActivityPage"),
);
const ApplicationsPage = lazy(
  () => import("@/modules/applications/pages/ApplicationsPage"),
);
const ApplicationFormPage = lazy(
  () => import("@/modules/applications/pages/ApplicationFormPage"),
);
const ApplicationDetailPage = lazy(
  () => import("@/modules/applications/pages/ApplicationDetailPage"),
);
const BoardPage = lazy(() => import("@/modules/applications/pages/BoardPage"));
const InterviewsPage = lazy(
  () => import("@/modules/interviews/pages/InterviewsPage"),
);
const ResumesPage = lazy(() => import("@/modules/resumes/pages/ResumesPage"));
const ProfilePage = lazy(() => import("@/modules/auth/pages/ProfilePage"));

function PageFallback() {
  return (
    <div className="min-h-[60vh] w-full flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-[#d99b00] dark:text-[#f5c438]" />
    </div>
  );
}

export function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/activity" element={<RecentActivityPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/applications/new" element={<ApplicationFormPage />} />
            <Route
              path="/applications/:id/edit"
              element={<ApplicationFormPage />}
            />
            <Route
              path="/applications/:id"
              element={<ApplicationDetailPage />}
            />
            <Route path="/board" element={<BoardPage />} />
            <Route path="/interviews" element={<InterviewsPage />} />
            <Route
              path="/assessments"
              element={<Navigate to="/interviews?type=assessment" replace />}
            />
            <Route path="/resumes" element={<ResumesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
