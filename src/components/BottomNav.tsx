import React from 'react';
import { Home, LayoutGrid, FolderOpen, Film, User } from 'lucide-react';
import { BottomTab } from '../types/editor';
import { TranslationBundle } from '../i18n/translations';

interface BottomNavProps {
  activeTab: BottomTab;
  onSelectTab: (tab: BottomTab) => void;
  draftCount: number;
  projectCount: number;
  t: TranslationBundle;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  draftCount,
  projectCount,
  t,
}) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-black/95 backdrop-blur-lg border-t border-white/10"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5 items-center h-16 px-1">
        {/* Home */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
            activeTab === 'home' ? 'text-[#00E5B0]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-1 whitespace-nowrap">{t.nav.home}</span>
        </button>

        {/* Templates */}
        <button
          type="button"
          onClick={() => onSelectTab('templates')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
            activeTab === 'templates' ? 'text-[#00E5B0]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-1 whitespace-nowrap">{t.nav.templates}</span>
        </button>

        {/* Drafts */}
        <button
          type="button"
          onClick={() => onSelectTab('drafts')}
          className={`relative flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
            activeTab === 'drafts' ? 'text-[#00E5B0]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <div className="relative">
            <FolderOpen className="w-5 h-5" />
            {draftCount > 0 && (
              <span className="absolute -top-1 -right-2 text-[9px] font-mono-tabular font-bold text-[#00E5B0]">
                {draftCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium mt-1 whitespace-nowrap">{t.nav.drafts}</span>
        </button>

        {/* My Projects */}
        <button
          type="button"
          onClick={() => onSelectTab('my-projects')}
          className={`relative flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
            activeTab === 'my-projects' ? 'text-[#00E5B0]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <div className="relative">
            <Film className="w-5 h-5" />
            {projectCount > 0 && (
              <span className="absolute -top-1 -right-2 text-[9px] font-mono-tabular font-bold text-[#0099FF]">
                {projectCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium mt-1 whitespace-nowrap">{t.nav.myProjects}</span>
        </button>

        {/* Mine */}
        <button
          type="button"
          onClick={() => onSelectTab('mine')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer transition-colors ${
            activeTab === 'mine' ? 'text-[#00E5B0]' : 'text-zinc-400 hover:text-white'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-1 whitespace-nowrap">{t.nav.mine}</span>
        </button>
      </div>
    </nav>
  );
};
