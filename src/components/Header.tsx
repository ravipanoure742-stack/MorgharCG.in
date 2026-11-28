import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Language, UserProfile } from '../types/morghar';

export type ActiveTab = 'buy' | 'rent' | 'sell' | 'tools' | 'review';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  lang: Language;
  currentUser: UserProfile | null;
  unreadCount: number;
  onOpenAccount: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  lang,
  currentUser,
  unreadCount,
  onOpenAccount,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { id: ActiveTab; en: string; hi: string }[] = [
    { id: 'buy', en: 'Buy', hi: 'खरीदें' },
    { id: 'rent', en: 'Rent', hi: 'किराया' },
    { id: 'sell', en: 'List Property', hi: 'लिस्ट करें' },
    { id: 'tools', en: 'Tools & Rules', hi: 'टूल्स व नियम' },
    { id: 'review', en: 'Review Desk', hi: 'कंपनी डेस्क' },
  ];

  const handleNavClick = (id: ActiveTab) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark (No subtext, no pills) */}
        <button
          type="button"
          onClick={() => handleNavClick('buy')}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5A2B]"
        >
          MorGharCG
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8B5A2B] ${
                  isActive
                    ? 'text-[#8B5A2B]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lang === 'hi' ? item.hi : item.en}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#8B5A2B]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-4 py-2 text-sm font-medium text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B5A2B]"
          >
            {currentUser
              ? `${currentUser.name.split(' ')[0]}${unreadCount > 0 ? ` (${unreadCount})` : ''}`
              : lang === 'hi'
              ? 'लॉगिन / खाता'
              : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 text-slate-700 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#8B5A2B]/10 text-[#8B5A2B]'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {lang === 'hi' ? item.hi : item.en}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
