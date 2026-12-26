"use client";

import React, { useState } from "react";
import Topbar from "./Topbar";
import Sidebar from "./Sidebar";

interface DashboardShellProps {
  children: React.ReactNode;
}

export default function DashboardShell({ children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="h-dvh bg-surface flex flex-col overflow-hidden">
      <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
      <div className="flex flex-1 min-h-0 w-full">
        <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
        <main id="main-content" className="flex-1 min-w-0 overflow-y-auto px-4 md:px-8 py-6">
          <div className="max-w-[1600px] w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
