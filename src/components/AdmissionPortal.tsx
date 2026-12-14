import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Loader2,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type { Translations } from '../i18n/translations';
import {
  fetchPublicAdmissionStatus,
  submitAdmissionApplication,
} from '../services/admissionService';
import type {
  AdmissionDocumentsInput,
  AdmissionFieldErrors,
  AdmissionInput,
  AdmissionRecord,
  GenderType,
  Language,
  MediumType,
  PublicAdmissionStatusRecord,
} from '../types/marksheet';
import {
  ADMISSION_ACADEMIC_YEARS,
  ADMISSION_CATEGORIES,
  isValidCalendarDob,
  requiresOldLc,
  validateAdmissionInput,
} from '../utils/admissionLogic';
import { processAdmissionDocumentFile } from '../utils/documentUpload';
import { downloadAdmissionApplicationPdf } from '../utils/pdfGenerator';
import { SchoolCrest } from './SchoolCrest';

interface AdmissionPortalProps {
  t: Translations;
  lang: Language;
  onBackToPortal: () => void;
}

const INITIAL_FORM: AdmissionInput = {
  studentName: '',
  gender: 'Male',
  dateOfBirth: '',
  className: 'Std. 1',
  medium: 'Hindi',
  academicYear: '2026-2027',
  previousSchool: '',
  previousClass: '',
  category: 'General',
  fatherName: '',
  motherName: '',
  parentPhone: '',
  alternatePhone: '',
  parentEmail: '',
  parentOccupation: '',
  address: '',
  city: '',
  pincode: '',
};

const INITIAL_DOCS: AdmissionDocumentsInput = {
  fatherAadhaarFileName: '',
  fatherAadhaarDataUrl: '',
  motherAadhaarFileName: '',
  motherAadhaarDataUrl: '',
  studentAadhaarFileName: '',
  studentAadhaarDataUrl: '',
  oldLcFileName: '',
  oldLcDataUrl: '',
};

type DocSlotKey = 'fatherAadhaar' | 'motherAadhaar' | 'studentAadhaar' | 'oldLc';

export function AdmissionPortal({
  t,
  lang,
  onBackToPortal,
}: AdmissionPortalProps) {
  const [activeMode, setActiveMode] = useState<'apply' | 'status'>('apply');

  // New Admission Form State
  const [form, setForm] = useState<AdmissionInput>(INITIAL_FORM);
  const [docs, setDocs] = useState<AdmissionDocumentsInput>(INITIAL_DOCS);
  const [processingDoc, setProcessingDoc] = useState<DocSlotKey | null>(null);
  const [errors, setErrors] = useState<AdmissionFieldErrors>({});
  const [declarationChecked, setDeclarationChecked] = useState(false);
  const [showDeclarationError, setShowDeclarationError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] =
    useState<AdmissionRecord | null>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  // Check Admission Status State
  const [lookupAppNo, setLookupAppNo] = useState('');
  const [lookupDob, setLookupDob] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [statusResult, setStatusResult] =
    useState<PublicAdmissionStatusRecord | null>(null);
  const [statusNotFound, setStatusNotFound] = useState(false);

  const isOldLcMandatory = requiresOldLc(form.className);

  const updateField = <K extends keyof AdmissionInput>(
    field: K,
    value: AdmissionInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (field === 'className' && !requiresOldLc(String(value))) {
      setErrors((prev) => ({ ...prev, oldLc: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleDocFileChange = async (
    slot: DocSlotKey,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessingDoc(slot);
    setErrors((prev) => ({ ...prev, [slot]: undefined }));
    setSubmitError(null);

    try {
      const processed = await processAdmissionDocumentFile(file);
      setDocs((prev) => {
        if (slot === 'fatherAadhaar') {
          return {
            ...prev,
            fatherAadhaarFileName: processed.fileName,
            fatherAadhaarDataUrl: processed.dataUrl,
          };
        }
        if (slot === 'motherAadhaar') {
          return {
            ...prev,
            motherAadhaarFileName: processed.fileName,
            motherAadhaarDataUrl: processed.dataUrl,
          };
        }
        if (slot === 'studentAadhaar') {
          return {
            ...prev,
            studentAadhaarFileName: processed.fileName,
            studentAadhaarDataUrl: processed.dataUrl,
          };
        }
        return {
          ...prev,
          oldLcFileName: processed.fileName,
          oldLcDataUrl: processed.dataUrl,
        };
      });
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [slot]:
          err instanceof Error
            ? err.message
            : 'Failed to process selected document.',
      }));
    } finally {
      setProcessingDoc(null);
    }
  };

  const handleClearDoc = (slot: DocSlotKey) => {
    setDocs((prev) => {
      if (slot === 'fatherAadhaar') {
        return { ...prev, fatherAadhaarFileName: '', fatherAadhaarDataUrl: '' };
      }
      if (slot === 'motherAadhaar') {
        return { ...prev, motherAadhaarFileName: '', motherAadhaarDataUrl: '' };
      }
      if (slot === 'studentAadhaar') {
        return { ...prev, studentAadhaarFileName: '', studentAadhaarDataUrl: '' };
      }
      return { ...prev, oldLcFileName: '', oldLcDataUrl: '' };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateAdmissionInput(form, docs);
    setErrors(validation.errors);

    if (!declarationChecked) {
      setShowDeclarationError(true);
    } else {
      setShowDeclarationError(false);
    }

    if (!validation.isValid || !declarationChecked) {
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await submitAdmissionApplication(
        validation.sanitized,
        docs
      );
      setSubmittedRecord(created);
      setLookupAppNo(created.applicationNo);
      setLookupDob(created.dateOfBirth);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : t.admissionSubmitFailed
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!submittedRecord) return;
    setIsDownloadingPdf(true);
    try {
      await downloadAdmissionApplicationPdf(submittedRecord);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleReset = () => {
    setSubmittedRecord(null);
    setForm(INITIAL_FORM);
    setDocs(INITIAL_DOCS);
    setErrors({});
    setDeclarationChecked(false);
    setShowDeclarationError(false);
    setSubmitError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckStatus = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setStatusNotFound(false);
    setStatusResult(null);

    const cleanAppNo = lookupAppNo.trim().toUpperCase();
    const cleanDob = lookupDob.trim();

    if (!/^ADM-\d{4}-[A-Z0-9]{4,10}$/.test(cleanAppNo)) {
      setLookupError(
        lang === 'hi'
          ? 'कृपया सही आवेदन क्रमांक दर्ज करें (उदा. ADM-2026-XXXXXX)।'
          : 'Please enter a valid Application Number (e.g. ADM-2026-XXXXXX).'
      );
      return;
    }

    if (!isValidCalendarDob(cleanDob)) {
      setLookupError(t.validationDobRequired);
      return;
    }

    setIsCheckingStatus(true);
    try {
      const found = await fetchPublicAdmissionStatus(cleanAppNo, cleanDob);
      if (!found) {
        setStatusNotFound(true);
      } else {
        setStatusResult(found);
      }
    } catch {
      setLookupError(t.networkErrorMessage);
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const docSlots: Array<{
    key: DocSlotKey;
    inputId: string;
    label: string;
    hint: string;
    required: boolean;
    fileName: string;
    dataUrl: string;
    error?: string;
  }> = [
    {
      key: 'fatherAadhaar',
      inputId: 'adm-doc-father-aadhaar',
      label: t.admissionFatherAadhaarLabel,
      hint: lang === 'hi' ? 'अनिवार्य (सभी कक्षाओं हेतु)' : 'Mandatory for all admissions',
      required: true,
      fileName: docs.fatherAadhaarFileName,
      dataUrl: docs.fatherAadhaarDataUrl,
      error: errors.fatherAadhaar,
    },
    {
      key: 'motherAadhaar',
      inputId: 'adm-doc-mother-aadhaar',
      label: t.admissionMotherAadhaarLabel,
      hint: lang === 'hi' ? 'अनिवार्य (सभी कक्षाओं हेतु)' : 'Mandatory for all admissions',
      required: true,
      fileName: docs.motherAadhaarFileName,
      dataUrl: docs.motherAadhaarDataUrl,
      error: errors.motherAadhaar,
    },
    {
      key: 'studentAadhaar',
      inputId: 'adm-doc-student-aadhaar',
      label: t.admissionStudentAadhaarLabel,
      hint: lang === 'hi' ? 'अनिवार्य (सभी कक्षाओं हेतु)' : 'Mandatory for all admissions',
      required: true,
      fileName: docs.studentAadhaarFileName,
      dataUrl: docs.studentAadhaarDataUrl,
      error: errors.studentAadhaar,
    },
    {
      key: 'oldLc',
      inputId: 'adm-doc-old-lc',
      label: t.admissionOldLcLabel,
      hint: isOldLcMandatory
        ? t.admissionOldLcMandatoryHint
        : t.admissionOldLcOptionalHint,
      required: isOldLcMandatory,
      fileName: docs.oldLcFileName,
      dataUrl: docs.oldLcDataUrl,
      error: errors.oldLc,
    },
  ];

  if (submittedRecord && activeMode === 'apply') {
    const detailRows: Array<[string, string]> = [
      [t.admissionAppNoLabel, submittedRecord.applicationNo],
      [t.admissionStudentFullName, submittedRecord.studentName],
      [t.admissionGender, submittedRecord.gender],
      [t.admissionDob, submittedRecord.dateOfBirth],
      [
        t.admissionClassApplying,
        `${submittedRecord.className} (${submittedRecord.medium} Medium)`,
      ],
      [t.admissionAcademicYear, submittedRecord.academicYear],
      [t.admissionCategory, submittedRecord.category || '-'],
      [t.admissionPrevSchool, submittedRecord.previousSchool || '-'],
      [t.admissionPrevClass, submittedRecord.previousClass || '-'],
      [t.admissionFatherName, submittedRecord.fatherName],
      [t.admissionMotherName, submittedRecord.motherName],
      [t.admissionParentPhone, submittedRecord.parentPhone],
      [t.admissionAltPhone, submittedRecord.alternatePhone || '-'],
      [t.admissionParentEmail, submittedRecord.parentEmail || '-'],
      [t.admissionParentOccupation, submittedRecord.parentOccupation || '-'],
      [t.admissionAddress, submittedRecord.address],
      [
        `${t.admissionCity} / ${t.admissionPincode}`,
        `${submittedRecord.city} - ${submittedRecord.pincode}`,
      ],
      [t.admissionFatherAadhaarLabel, submittedRecord.fatherAadhaarFileName],
      [t.admissionMotherAadhaarLabel, submittedRecord.motherAadhaarFileName],
      [t.admissionStudentAadhaarLabel, submittedRecord.studentAadhaarFileName],
      [
        t.admissionOldLcLabel,
        submittedRecord.oldLcFileName || (lang === 'hi' ? 'अपलोड नहीं (वैकल्पिक)' : 'Not Uploaded (Optional)'),
      ],
    ];

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="bg-[#0B1F3A] text-white p-6 sm:p-8 border-b-2 border-amber-500">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 shrink-0" />
                <div>
                  <p className="text-xs font-semibold tracking-wider uppercase text-amber-300">
                    {t.organizationName}
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold mt-0.5">
                    {t.admissionSuccessTitle}
                  </h1>
                </div>
              </div>
              <div className="bg-[#132E54] border border-white/15 rounded-lg px-4 py-2.5 shrink-0">
                <p className="text-[11px] uppercase tracking-wider text-slate-300">
                  {t.admissionAppNoLabel}
                </p>
                <p className="font-mono text-base font-bold text-amber-300 tabular-nums">
                  {submittedRecord.applicationNo}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-start gap-2.5 text-xs sm:text-sm text-slate-200 bg-white/5 border border-white/10 rounded-lg p-3">
              <BellRing className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{t.admissionSuccessSubtitle}</span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-[#0B1F3A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {lang === 'hi'
                    ? 'एडमिन स्वीकृति मिलते ही आपका आधिकारिक LC स्वतः बन जाएगा व आपके नंबर पर सूचना भेजी जाएगी।'
                    : 'Your Official LC will auto-generate for School Administration upon approval, and a notification will be sent to your registered mobile.'}
                </p>
                <p className="text-slate-700 mt-0.5 font-mono text-xs">
                  {t.admissionAppNoLabel}: {submittedRecord.applicationNo} ·{' '}
                  {t.admissionDob}: {submittedRecord.dateOfBirth}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveMode('status')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-400 bg-white hover:bg-amber-100 text-xs font-bold text-[#0B1F3A] shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-amber-700" />
                <span>{t.admissionModeStatusTab}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500">
                  {t.admissionSubmittedAtLabel}
                </p>
                <p className="font-mono text-sm font-semibold text-[#0B1F3A] tabular-nums">
                  {new Date(submittedRecord.submittedAtIso).toLocaleString(
                    'en-IN',
                    { dateStyle: 'medium', timeStyle: 'short' }
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  ) : (
                    <Download className="w-4 h-4 text-amber-400" />
                  )}
                  <span>{t.admissionDownloadReceiptBtn}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-sm">
                <tbody className="divide-y divide-slate-200">
                  {detailRows.map(([label, val]) => (
                    <tr key={label} className="hover:bg-slate-50/70">
                      <th className="py-2.5 px-4 w-2/5 bg-slate-50 font-semibold text-slate-700 text-xs sm:text-sm">
                        {label}
                      </th>
                      <td className="py-2.5 px-4 text-slate-900 font-medium break-words">
                        {val}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t.backToStudentPortal}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-sm font-semibold text-[#0B1F3A] cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-amber-700" />
                <span>{t.admissionSubmitAnotherBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Institutional Navy Header Band */}
      <section className="bg-[#0B1F3A] text-white border-b-2 border-amber-500">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.backToStudentPortal}</span>
          </button>

          <div className="flex items-start gap-4">
            <SchoolCrest
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
              alt={t.schoolName}
            />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                {t.admissionHeroEyebrow}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                {t.admissionHeroTitle}
              </h1>
              <p className="text-sm text-slate-200 mt-2 max-w-3xl leading-relaxed">
                {t.admissionHeroSubtitle}
              </p>
            </div>
          </div>

          {/* Portal Sub-mode Switcher */}
          <div
            role="tablist"
            aria-label="Admission portal actions"
            className="mt-6 flex flex-wrap gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'apply'}
              onClick={() => setActiveMode('apply')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                activeMode === 'apply'
                  ? 'bg-amber-500 text-[#0B1F3A]'
                  : 'bg-[#132E54] text-slate-100 border border-white/15 hover:bg-[#1a3a68]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.admissionModeNewTab}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === 'status'}
              onClick={() => setActiveMode('status')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                activeMode === 'status'
                  ? 'bg-amber-500 text-[#0B1F3A]'
                  : 'bg-[#132E54] text-slate-100 border border-white/15 hover:bg-[#1a3a68]'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{t.admissionModeStatusTab}</span>
            </button>
          </div>
        </div>
      </section>

      {activeMode === 'status' ? (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-start gap-3 mb-5">
              <FileCheck2 className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A]">
                  {t.admissionStatusCardTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {t.admissionStatusCardHint}
                </p>
              </div>
            </div>

            <form
              onSubmit={handleCheckStatus}
              noValidate
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label
                  htmlFor="lookup-app-no"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {t.admissionAppNoLabel} *
                </label>
                <input
                  id="lookup-app-no"
                  type="text"
                  value={lookupAppNo}
                  onChange={(e) => {
                    setLookupAppNo(e.target.value.toUpperCase());
                    setLookupError(null);
                    setStatusNotFound(false);
                  }}
                  placeholder={t.admissionStatusAppNoPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="lookup-dob"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {t.admissionDob} *
                </label>
                <input
                  id="lookup-dob"
                  type="date"
                  value={lookupDob}
                  onChange={(e) => {
                    setLookupDob(e.target.value);
                    setLookupError(null);
                    setStatusNotFound(false);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={isCheckingStatus}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer h-[42px]"
              >
                {isCheckingStatus ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>{t.admissionStatusCheckingBtn}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 text-amber-400" />
                    <span>{t.admissionStatusCheckBtn}</span>
                  </>
                )}
              </button>
            </form>

            {lookupError && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3.5 flex items-start gap-2 text-xs sm:text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{lookupError}</span>
              </div>
            )}

            {statusNotFound && (
              <div
                role="status"
                className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900"
              >
                {t.admissionStatusNotFound}
              </div>
            )}
          </div>

          {statusResult && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <div className="bg-[#0B1F3A] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-amber-500">
                <div>
                  <p className="font-mono text-xs text-amber-300">
                    {statusResult.applicationNo}
                  </p>
                  <h3 className="font-display text-xl font-bold mt-0.5">
                    {statusResult.studentName}
                  </h3>
                  <p className="text-xs text-slate-200 mt-0.5">
                    {statusResult.className} ({statusResult.medium}) ·{' '}
                    {statusResult.academicYear}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-sm font-bold px-4 py-2 rounded-lg bg-white/10 border border-white/15 shrink-0">
                  {statusResult.status === 'APPROVED' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : statusResult.status === 'REJECTED' ? (
                    <XCircle className="w-5 h-5 text-red-400" />
                  ) : (
                    <Clock className="w-5 h-5 text-amber-300" />
                  )}
                  <span>{statusResult.status.replace('_', ' ')}</span>
                </div>
              </div>

              <div className="p-6 space-y-5">
                {statusResult.status === 'APPROVED' && (
                  <div className="space-y-4">
                    {/* Auto-Generated LC Status Notice (Download Restricted to School Admin Only) */}
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                          {t.admissionAutoLcTitle}
                        </p>
                        <p className="font-mono text-lg font-bold text-[#0B1F3A] mt-1">
                          {t.admissionAutoLcNumberLabel}:{' '}
                          {statusResult.lcNumber || 'GENERATED'}
                        </p>
                        <p className="text-xs text-slate-700 mt-1">
                          {lang === 'hi'
                            ? 'आधिकारिक LC केवल विद्यालय एडमिन द्वारा जारी व डाउनलोड की जा सकती है। कृपया कार्यालय से प्राप्त करें।'
                            : 'Official LC PDF can only be downloaded and issued by the School Administrator. Please collect it from the school office.'}
                        </p>
                        {statusResult.lcIssuedAtIso && (
                          <p className="text-xs text-emerald-800 mt-1 font-mono">
                            Issued:{' '}
                            {new Date(
                              statusResult.lcIssuedAtIso
                            ).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Parent Mobile Notification Record */}
                    {statusResult.parentNotificationText && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                          <BellRing className="w-4 h-4 text-amber-700" />
                          <span>
                            {t.admissionStatusParentNotifTitle} (
                            {statusResult.parentPhone})
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                          {statusResult.parentNotificationText}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {statusResult.adminRemarks && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:text-sm">
                    <span className="font-bold text-[#0B1F3A]">
                      {t.adminAdmRemarksLabel}:{' '}
                    </span>
                    <span className="text-slate-700">
                      {statusResult.adminRemarks}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm border-t border-slate-200 pt-4">
                  <div>
                    <span className="text-slate-500">
                      {t.admissionFatherName}:{' '}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {statusResult.fatherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">
                      {t.admissionMotherName}:{' '}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {statusResult.motherName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">
                      {t.admissionParentPhone}:{' '}
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {statusResult.parentPhone}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500">
                      {t.admissionCity}:{' '}
                    </span>
                    <span className="font-semibold text-slate-900">
                      {statusResult.city} - {statusResult.pincode}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Parent Admission Form */
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-8"
          >
            {/* Section 1: Student Details */}
            <div className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <FileText className="w-5 h-5 text-amber-600" />
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {t.admissionSec1Title}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="md:col-span-2 lg:col-span-2">
                  <label
                    htmlFor="adm-student-name"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionStudentFullName} *
                  </label>
                  <input
                    id="adm-student-name"
                    name="studentName"
                    type="text"
                    value={form.studentName}
                    onChange={(e) => updateField('studentName', e.target.value)}
                    placeholder="e.g. Aarav Rajesh Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.studentName && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.studentName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-gender"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionGender} *
                  </label>
                  <select
                    id="adm-gender"
                    name="gender"
                    value={form.gender}
                    onChange={(e) =>
                      updateField('gender', e.target.value as GenderType)
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Male">{t.admissionGenderMale}</option>
                    <option value="Female">{t.admissionGenderFemale}</option>
                    <option value="Other">{t.admissionGenderOther}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-dob"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionDob} *
                  </label>
                  <input
                    id="adm-dob"
                    name="dateOfBirth"
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => updateField('dateOfBirth', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.dateOfBirth && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.dateOfBirth}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-class"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionClassApplying} *
                  </label>
                  <select
                    id="adm-class"
                    name="className"
                    value={form.className}
                    onChange={(e) => updateField('className', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {SCHOOL_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-medium"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionMedium} *
                  </label>
                  <select
                    id="adm-medium"
                    name="medium"
                    value={form.medium}
                    onChange={(e) =>
                      updateField('medium', e.target.value as MediumType)
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="Hindi">Hindi</option>
                    <option value="Marathi">Marathi</option>
                    <option value="English">English</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-year"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionAcademicYear} *
                  </label>
                  <select
                    id="adm-year"
                    name="academicYear"
                    value={form.academicYear}
                    onChange={(e) =>
                      updateField('academicYear', e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {ADMISSION_ACADEMIC_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-category"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionCategory}
                  </label>
                  <select
                    id="adm-category"
                    name="category"
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {ADMISSION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-prev-class"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionPrevClass}
                  </label>
                  <input
                    id="adm-prev-class"
                    name="previousClass"
                    type="text"
                    value={form.previousClass}
                    onChange={(e) =>
                      updateField('previousClass', e.target.value)
                    }
                    placeholder="e.g. Sr. KG / Std. 4"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="md:col-span-2 lg:col-span-3">
                  <label
                    htmlFor="adm-prev-school"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionPrevSchool}
                  </label>
                  <input
                    id="adm-prev-school"
                    name="previousSchool"
                    type="text"
                    value={form.previousSchool}
                    onChange={(e) =>
                      updateField('previousSchool', e.target.value)
                    }
                    placeholder="e.g. Bal Vidya Mandir"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Parents & Guardian Details */}
            <div className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <UserPlus className="w-5 h-5 text-amber-600" />
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {t.admissionSec2Title}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="adm-father-name"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionFatherName} *
                  </label>
                  <input
                    id="adm-father-name"
                    name="fatherName"
                    type="text"
                    value={form.fatherName}
                    onChange={(e) => updateField('fatherName', e.target.value)}
                    placeholder="e.g. Rajesh Kumar Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.fatherName && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.fatherName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-mother-name"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionMotherName} *
                  </label>
                  <input
                    id="adm-mother-name"
                    name="motherName"
                    type="text"
                    value={form.motherName}
                    onChange={(e) => updateField('motherName', e.target.value)}
                    placeholder="e.g. Sunita Rajesh Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.motherName && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.motherName}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-parent-phone"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionParentPhone} *
                  </label>
                  <input
                    id="adm-parent-phone"
                    name="parentPhone"
                    type="tel"
                    value={form.parentPhone}
                    onChange={(e) => updateField('parentPhone', e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.parentPhone && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.parentPhone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-alt-phone"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionAltPhone}
                  </label>
                  <input
                    id="adm-alt-phone"
                    name="alternatePhone"
                    type="tel"
                    value={form.alternatePhone}
                    onChange={(e) =>
                      updateField('alternatePhone', e.target.value)
                    }
                    placeholder="e.g. 9123456789"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.alternatePhone && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.alternatePhone}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-parent-email"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionParentEmail}
                  </label>
                  <input
                    id="adm-parent-email"
                    name="parentEmail"
                    type="email"
                    value={form.parentEmail}
                    onChange={(e) => updateField('parentEmail', e.target.value)}
                    placeholder="e.g. parent@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.parentEmail && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.parentEmail}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-parent-occ"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionParentOccupation}
                  </label>
                  <input
                    id="adm-parent-occ"
                    name="parentOccupation"
                    type="text"
                    value={form.parentOccupation}
                    onChange={(e) =>
                      updateField('parentOccupation', e.target.value)
                    }
                    placeholder="e.g. Service / Business / Self-Employed"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Address */}
            <div className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <BellRing className="w-5 h-5 text-amber-600" />
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {t.admissionSec3Title}
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-3">
                  <label
                    htmlFor="adm-address"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionAddress} *
                  </label>
                  <textarea
                    id="adm-address"
                    name="address"
                    rows={2}
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="House No., Building / Chawl, Landmark, Street..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.address && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.address}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label
                    htmlFor="adm-city"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionCity} *
                  </label>
                  <input
                    id="adm-city"
                    name="city"
                    type="text"
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    placeholder="e.g. Thane / Mumbai"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.city && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="adm-pincode"
                    className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    {t.admissionPincode} *
                  </label>
                  <input
                    id="adm-pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={form.pincode}
                    onChange={(e) =>
                      updateField('pincode', e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="e.g. 400601"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  {errors.pincode && (
                    <p
                      role="alert"
                      className="mt-1 text-xs text-red-600 font-medium"
                    >
                      {errors.pincode}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 4: Compulsory Aadhaar & Previous School LC Uploads */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                    {t.admissionSec4Title}
                  </h2>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                {t.admissionSec4Hint}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {docSlots.map((slot) => {
                  const isBusy = processingDoc === slot.key;
                  const hasFile = Boolean(slot.fileName && slot.dataUrl);
                  return (
                    <div
                      key={slot.key}
                      className={`rounded-xl border p-4 space-y-3 ${
                        slot.error
                          ? 'border-red-300 bg-red-50/40'
                          : hasFile
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <label
                            htmlFor={slot.inputId}
                            className="block text-sm font-bold text-[#0B1F3A]"
                          >
                            {slot.label}{' '}
                            {slot.required && (
                              <span className="text-red-600">*</span>
                            )}
                          </label>
                          <p
                            className={`text-xs mt-0.5 ${
                              slot.required
                                ? 'text-amber-800 font-medium'
                                : 'text-slate-500'
                            }`}
                          >
                            {slot.hint}
                          </p>
                        </div>

                        {hasFile && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{t.admissionDocUploadedLabel}</span>
                          </span>
                        )}
                      </div>

                      {hasFile && (
                        <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-lg p-2.5">
                          <img
                            src={slot.dataUrl}
                            alt={slot.label}
                            className="w-16 h-12 object-cover rounded border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-800 truncate">
                              {slot.fileName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleClearDoc(slot.key)}
                            aria-label={`Remove ${slot.label}`}
                            className="p-1.5 rounded-md text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={slot.inputId}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                            hasFile
                              ? 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                              : 'border-[#0B1F3A] bg-[#0B1F3A] hover:bg-[#132E54] text-white'
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                          ) : (
                            <Upload className="w-4 h-4 text-amber-400" />
                          )}
                          <span>
                            {isBusy
                              ? t.admissionDocProcessing
                              : hasFile
                                ? t.admissionDocChangeBtn
                                : t.admissionDocChooseBtn}
                          </span>
                        </label>
                        <input
                          id={slot.inputId}
                          type="file"
                          accept="image/*,.pdf"
                          disabled={isBusy}
                          onChange={(e) => void handleDocFileChange(slot.key, e)}
                          className="sr-only"
                        />
                      </div>

                      {slot.error && (
                        <p
                          role="alert"
                          className="text-xs text-red-600 font-medium"
                        >
                          {slot.error}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Declaration */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-slate-700">
                <input
                  id="adm-declaration"
                  type="checkbox"
                  checked={declarationChecked}
                  onChange={(e) => {
                    setDeclarationChecked(e.target.checked);
                    if (e.target.checked) setShowDeclarationError(false);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0B1F3A] focus:ring-amber-500"
                />
                <span>{t.admissionDeclaration}</span>
              </label>
              {showDeclarationError && (
                <p
                  role="alert"
                  className="mt-2 text-xs text-red-600 font-medium"
                >
                  {t.admissionDeclarationErr}
                </p>
              )}
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-2.5 text-sm text-red-800"
              >
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <p className="text-xs text-slate-500">
                {t.schoolName} · {t.establishedText}
              </p>
              <button
                type="submit"
                disabled={isSubmitting || processingDoc !== null}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-70 text-white text-sm font-semibold cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    <span>{t.admissionSubmittingBtn}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-amber-400" />
                    <span>{t.admissionSubmitBtn}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
