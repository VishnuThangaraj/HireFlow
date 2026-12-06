import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  return (
    <div className="flex flex-col h-screen w-full bg-[#f6f4ed] dark:bg-[#131417] text-[#141413] dark:text-[#f2f0e8] overflow-hidden">
      <Navbar />

      <div className="flex flex-1 w-full overflow-hidden">
        <main className="flex-1 h-full overflow-y-auto hf-scrollbar pb-22 md:pb-10">
          <Outlet />
        </main>
        <Sidebar />
      </div>
    </div>
  );
}

export default AppLayout;
