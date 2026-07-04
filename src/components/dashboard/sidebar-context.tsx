'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

type SidebarContextType = {
  collapsed: boolean;
  toggle: () => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
};

const SidebarContext = createContext<SidebarContextType>({
  collapsed: false,
  toggle: () => {},
  isFullscreen: false,
  toggleFullscreen: () => {},
});

export function useSidebar() {
  return useContext(SidebarContext);
}

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Hydrate from localStorage after mount
  useEffect(() => {
    const saved = localStorage.getItem('setu-sidebar-collapsed');
    if (saved === 'true') setCollapsed(true);
    
    const savedFullscreen = localStorage.getItem('setu-dashboard-fullscreen');
    if (savedFullscreen === 'true') setIsFullscreen(true);
  }, []);

  // Handle Escape key to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        localStorage.setItem('setu-dashboard-fullscreen', 'false');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('setu-sidebar-collapsed', String(next));
      return next;
    });
  };

  const toggleFullscreen = () => {
    setIsFullscreen((prev) => {
      const next = !prev;
      localStorage.setItem('setu-dashboard-fullscreen', String(next));
      return next;
    });
  };

  return (
    <SidebarContext.Provider value={{ collapsed, toggle, isFullscreen, toggleFullscreen }}>
      {children}
    </SidebarContext.Provider>
  );
}
