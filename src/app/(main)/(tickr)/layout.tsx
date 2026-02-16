"use client";
import React, { useState } from "react";
import { useTheme } from "@/components/mf/theme-context";
import MFWebFraudAsideMenu from "@/components/mf/MFWebFraudAsideMenu";
import { MFTopBar } from "@/components/mf";
import { MenuProvider } from "@/components/mf/MenuContext";
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/queryClient';
import { usePathname } from 'next/navigation';
import { SessionCheck } from "@/components/mf/SessionCheck";
export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { isDarkMode } = useTheme();
  const [isHover, setIsHover] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const isSidebarExpanded = isPinned || isHover;
  const currentTheme = isDarkMode ? "dark" : "light";

  return (
    <MenuProvider>
    <div className="relative h-screen w-full overflow-hidden dark:bg-black">
      {/* Sidebar */}
      <MFWebFraudAsideMenu
        isExpanded={isSidebarExpanded}
        onHover={setIsHover}
        theme={currentTheme}
      />

      {/* TopBar */}
      <MFTopBar
        isExpanded={isSidebarExpanded}
        onToggle={() => setIsPinned(!isPinned)}
        isCalender
      />

      {/* Content */}
      <SessionCheck>
        <QueryClientProvider client={queryClient}>
          <main
            className={`
              transition-all duration-300 ease-out
              pt-14
              ${isSidebarExpanded ? "ml-[14rem]" : "ml-[4rem]"}
              h-full overflow-auto bg-gray-100 dark:bg-background
            `}
          >
            {children}
          </main>
        </QueryClientProvider>
      </SessionCheck>
    </div>
   
    </MenuProvider>
  );
}
