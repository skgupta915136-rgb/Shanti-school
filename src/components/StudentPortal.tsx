import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  FileSearch,
  Hash,
  Loader2,
  Lock,
  UserPlus,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { fetchStudentMarksheetByCredentials } from '../services/marksheetService';
import type { Language, PublicMarksheetBundle } from '../types/marksheet';
import { isValidDob, isValidGrNumber, normalizeGrNumber } from '../utils/marksheetLogic';
import { MarksheetCertificate } from './MarksheetCertificate';
import { SchoolCrest } from './SchoolCrest';

interface StudentPortalProps {
  t: Translations;
  lang: Language;
  onOpenAdmission: () => void;
}

export function StudentPortal({ t, lang, onOpenAdmission }: StudentPortalProps) {
  const [grNumber, setGrNumber] = useState('');
  const [dob, setDob] = useState('');
  const [formErrors, setFormErrors] = useState<{ gr?: string; dob?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [lookupError, setLookupError] = useState<{ title: string; message: string } | null>(
    null
  );
  const [verifiedResult, setVerifiedResult] = useState<PublicMarksheetBundle | null>(null);

  const runSearch = async (grInput: string, dobInput: string) => {
    const cleanGr = normalizeGrNumber(grInput);
    const cleanDob = dobInput.trim();
    const nextErrors: { gr?: string; dob?: string } = {};

    if (!isValidGrNumber(cleanGr)) {
      nextErrors.gr = t.validationGrRequired;
    }
    if (!isValidDob(cleanDob)) {
      nextErrors.dob = t.validationDobRequired;
    }

    setFormErrors(nextErrors);
    setLookupError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await fetchStudentMarksheetByCredentials(cleanGr, cleanDob);
      if (!result) {
        setLookupError({
          title: t.notFoundTitle,
          message: t.notFoundMessage,
        });
      } else {
        setVerifiedResult(result);
      }
    } catch {
      setLookupError({
        title: t.networkErrorTitle,
        message: t.networkErrorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await runSearch(grNumber, dob);
  };

  const handleSearchAgain = () => {
    setVerifiedResult(null);
    setLookupError(null);
    setFormErrors({});
  };

  if (verifiedResult) {
    return (
      <MarksheetCertificate
        bundle={verifiedResult}
        t={t}
        lang={lang}
        onSearchAgain={handleSearchAgain}
      />
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Institutional Hero & Search Section */}
      <section className="flex-1 bg-[#0B1F3A] text-white flex items-center">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Institutional Identity */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-4">
                <SchoolCrest sizeClass="w-16 h-16 sm:w-20 sm:h-20" alt={t.schoolName} />
                <div>
                  <p className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-amber-400">
                    {t.organizationName}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    {t.establishedText} · {t.motto}
                  </p>
                </div>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance leading-tight">
                {t.schoolName}
              </h1>

              <p className="text-base sm:text-lg text-amber-300 font-semibold">
                {t.heroTitle}
              </p>

              <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                {t.heroDescription}
              </p>

              <div className="flex items-start gap-2.5 pt-2 text-xs sm:text-sm text-slate-300 max-w-2xl">
                <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{t.privacyNote}</span>
              </div>

              <div className="pt-2 max-w-xl">
                <div className="rounded-xl border border-amber-400/35 bg-[#132E54] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-amber-300">
                      {t.admissionBannerTitle}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-200 leading-snug">
                      {t.admissionBannerDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAdmission}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0B1F3A] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t.admissionOpenCta}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Student Verification Form Card */}
            <div className="lg:col-span-5">
              <div className="bg-white text-slate-900 rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm">
                <div className="mb-6">
                  <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                    {t.searchCardTitle}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">{t.searchCardHint}</p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <label
                      htmlFor="student-gr-number"
                      className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      {t.grNumberLabel}
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="student-gr-number"
                        name="grNumber"
                        type="text"
                        autoComplete="off"
                        value={grNumber}
                        onChange={(e) => {
                          setGrNumber(e.target.value.toUpperCase());
                          if (formErrors.gr) setFormErrors((p) => ({ ...p, gr: undefined }));
                        }}
                        placeholder={t.grNumberPlaceholder}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                        aria-invalid={Boolean(formErrors.gr)}
                      />
                    </div>
                    {formErrors.gr && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {formErrors.gr}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="student-dob"
                      className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      {t.dobLabel}
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="student-dob"
                        name="dob"
                        type="date"
                        value={dob}
                        onChange={(e) => {
                          setDob(e.target.value);
                          if (formErrors.dob) setFormErrors((p) => ({ ...p, dob: undefined }));
                        }}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                        aria-invalid={Boolean(formErrors.dob)}
                      />
                    </div>
                    {formErrors.dob && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                        {formErrors.dob}
                      </p>
                    )}
                  </div>

                  {lookupError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-sm text-red-800"
                    >
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">{lookupError.title}</p>
                        <p className="text-xs text-red-700 mt-0.5">{lookupError.message}</p>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-70 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                        <span>{t.searchingButton}</span>
                      </>
                    ) : (
                      <>
                        <FileSearch className="w-4 h-4 text-amber-400" />
                        <span>{t.searchButton}</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
