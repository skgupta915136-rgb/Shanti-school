import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLogin } from './components/AdminLogin';
import { AdmissionPortal } from './components/AdmissionPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { StudentPortal } from './components/StudentPortal';
import { auth } from './firebase';
import { TRANSLATIONS } from './i18n/translations';
import { checkIsUserAdmin } from './services/marksheetService';
import type { Language } from './types/marksheet';

function getInitialView(): 'student' | 'admission' | 'admin' {
  if (typeof window === 'undefined') return 'student';
  if (window.location.pathname.startsWith('/admin')) return 'admin';
  if (window.location.pathname.startsWith('/admission')) return 'admission';
  return 'student';
}

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem('shanti_portal_lang');
  return saved === 'hi' ? 'hi' : 'en';
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [activeView, setActiveView] = useState<'student' | 'admission' | 'admin'>(getInitialView);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [rejectedAccount, setRejectedAccount] = useState<{
    email: string | null;
    uid: string;
  } | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser) {
        const adminStatus = await checkIsUserAdmin(nextUser);
        if (adminStatus) {
          setUser(nextUser);
          setIsAdmin(true);
          setRejectedAccount(null);
        } else {
          // Immediately terminate unauthorized browser session
          setRejectedAccount({
            email: nextUser.email,
            uid: nextUser.uid,
          });
          setUser(null);
          setIsAdmin(false);
          await signOut(auth);
        }
      } else {
        setUser(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveView(getInitialView());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const currentUrl = window.location.origin + window.location.pathname;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', currentUrl);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', currentUrl);
  }, [activeView]);

  const handleToggleLanguage = (nextLang: Language) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem('shanti_portal_lang', nextLang);
    } catch {
      // Ignore storage failure
    }
  };

  const handleNavigate = (
    view: 'student' | 'admission' | 'admin',
    sectionId?: string
  ) => {
    setActiveView(view);
    const targetPath =
      view === 'admin'
        ? '/admin'
        : view === 'admission'
          ? '/admission'
          : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    if (sectionId) {
      requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setRejectedAccount(null);
    handleNavigate('student');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Header
          t={t}
          lang={lang}
          onToggleLanguage={handleToggleLanguage}
          activeView={activeView}
          onNavigate={handleNavigate}
          isAdminAuthenticated={Boolean(user && isAdmin)}
          onLogout={handleLogout}
        />

        <main className="flex-1">
          {activeView === 'student' ? (
            <StudentPortal
              t={t}
              lang={lang}
              onOpenAdmission={() => handleNavigate('admission')}
            />
          ) : activeView === 'admission' ? (
            <AdmissionPortal
              t={t}
              lang={lang}
              onBackToPortal={() => handleNavigate('student')}
            />
          ) : !authReady ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-7 h-7 animate-spin text-amber-600" />
              <p className="text-sm font-medium">Verifying administrator session...</p>
            </div>
          ) : user && isAdmin ? (
            <AdminDashboard user={user} t={t} lang={lang} />
          ) : (
            <AdminLogin
              t={t}
              rejectedAccount={rejectedAccount}
              onDismissRejected={() => setRejectedAccount(null)}
              onBackToPortal={() => {
                setRejectedAccount(null);
                handleNavigate('student');
              }}
            />
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}
