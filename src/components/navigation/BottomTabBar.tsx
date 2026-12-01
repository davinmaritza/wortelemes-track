'use client';

import React from 'react';
import { Flame, Compass, Newspaper, User } from 'lucide-react';

export type AppNavTab = 'garage' | 'news' | 'discover' | 'profile';

interface BottomTabBarProps {
  activeTab: AppNavTab;
  onChangeTab: (tab: AppNavTab) => void;
}

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onChangeTab }) => {
  const tabs: { key: AppNavTab; label: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
    { key: 'garage', label: 'Garage', icon: Flame },
    { key: 'discover', label: 'Discover', icon: Compass },
    { key: 'news', label: 'Releases', icon: Newspaper },
    { key: 'profile', label: 'Curator', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile main navigation"
      className="md:hidden fixed bottom-3 left-4 right-4 z-40 max-w-sm mx-auto bg-[#131822]/95 backdrop-blur-xl border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.75)] flex items-center justify-between p-1.5 rounded-xl"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChangeTab(tab.key)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex-1 flex flex-col items-center justify-center gap-1 py-2 rounded-lg transition-colors duration-150 ${
              isActive
                ? 'bg-[#ff5a1f] text-[#0b0e14] font-semibold'
                : 'text-slate-400 hover:text-slate-200 font-medium'
            }`}
          >
            <Icon className="w-4 h-4" strokeWidth={1.5} />
            <span className="text-[11px] tracking-tight">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
