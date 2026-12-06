import { type ReactNode } from "react";
import { BrowserRouter as Router } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/app/queryClient";
import { ThemeProvider } from "@/common/theme/ThemeProvider";
import { ToastViewport } from "@/components/ui/Toast";

interface AppProvidersProps {
  children: ReactNode;
}

export const AppProviders = ({ children }: AppProvidersProps) => {
  return (
    <ThemeProvider defaultTheme="light">
      <QueryClientProvider client={queryClient}>
        <Router>
          {children}
          <ToastViewport />
        </Router>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default AppProviders;
