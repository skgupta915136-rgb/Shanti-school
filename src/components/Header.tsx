import { LogOut, ShieldCheck } from 'lucide-react';
import type { Language } from '../types/marksheet';
import type { Translations } from '../i18n/translations';
import { SchoolCrest } from './SchoolCrest';

interface HeaderProps {
  t: Translations;
  lang: Language;
  onToggleLanguage: (lang: Language) => void;
  activeView: 'student' | 'admin';
  onNavigate: (view: 'student' | 'admin', sectionId?: string) => void;
  isAdminAuthenticated: boolean;
  onLogout: () => void;
}

export function Header({
  t,
  lang,
  onToggleLanguage,
  activeView,
  onNavigate,
  isAdminAuthenticated,
  onLogout,
}: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 bg-[#0B1F3A] text-white border-b border-white/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-line Brand Title + Logo */}
        <button
          type="button"
          onClick={() => onNavigate('student')}
          className="flex items-center gap-2 sm:gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg pr-1"
        >
          <SchoolCrest sizeClass="w-8 h-8 sm:w-10 sm:h-10" alt={t.schoolName} />
          <span className="font-display text-sm sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            {t.schoolShortName}
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200"
        >
          <button
            type="button"
            onClick={() => onNavigate('student')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeView === 'student'
                ? 'border-amber-400 text-white'
                : 'border-transparent hover:text-amber-300'
            }`}
          >
            {t.navStudentPortal}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
              activeView === 'admin'
                ? 'border-amber-400 text-white'
                : 'border-transparent hover:text-amber-300'
            }`}
          >
            {t.navAdminPortal}
          </button>
        </nav>

        {/* Zone 3: Language Switch & Primary Action */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-lg bg-[#132E54] p-0.5 border border-white/15"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              aria-pressed={lang === 'en'}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'en'
                  ? 'bg-amber-500 text-[#0B1F3A]'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('hi')}
              aria-pressed={lang === 'hi'}
              className={`px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang === 'hi'
                  ? 'bg-amber-500 text-[#0B1F3A]'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              हिन्दी
            </button>
          </div>

          {isAdminAuthenticated ? (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{t.logoutBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="sm:hidden">{lang === 'hi' ? 'एडमिन' : 'Admin'}</span>
              <span className="hidden sm:inline">
                {activeView === 'admin' ? t.navAdminPortal : t.adminLoginBtn}
              </span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
