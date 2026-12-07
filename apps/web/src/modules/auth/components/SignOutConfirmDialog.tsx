import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { ConfirmDialog } from "@/components/ui";
import { useLogout } from "../hooks/use-auth.hooks";

export interface SignOutConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Confirmation dialog for signing out. Preloads the login route while open
 * and clears the local session immediately upon confirmation.
 */
export function SignOutConfirmDialog({
  isOpen,
  onClose,
}: SignOutConfirmDialogProps) {
  const navigate = useNavigate();
  const logoutMutation = useLogout();

  useEffect(() => {
    if (isOpen) {
      void import("@/modules/auth/pages/LoginPage");
    }
  }, [isOpen]);

  const handleConfirmSignOut = () => {
    onClose();
    navigate("/login", { replace: true });
    logoutMutation.mutate();
  };

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmSignOut}
      title="Sign out of HireFlow?"
      description="You will be signed out of your current session and returned to the sign-in page."
      confirmLabel="Sign out"
      cancelLabel="Cancel"
      destructive={false}
      icon={<LogOut size={20} />}
    />
  );
}

export default SignOutConfirmDialog;
