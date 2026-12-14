import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileCheck2,
  Loader2,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type { Translations } from '../i18n/translations';
import { fetchAdmissionDocumentsAdmin } from '../services/admissionService';
import type {
  AdmissionDocumentsRecord,
  AdmissionRecord,
  AdmissionStatus,
  Language,
} from '../types/marksheet';
import {
  computeAdmissionStats,
  filterAdmissions,
  isAdmissionLcDownloadable,
  normalizeWhatsAppPhone,
  resolveAdmissionLcNumber,
} from '../utils/admissionLogic';
import { formatDisplayDate } from '../utils/marksheetLogic';
import {
  downloadAdmissionApplicationPdf,
  downloadLeavingCertificatePdf,
} from '../utils/pdfGenerator';

interface AdmissionsAdminPanelProps {
  t: Translations;
  lang: Language;
  admissions: AdmissionRecord[];
  isLoading: boolean;
  selectedAdmissionId: string | null;
  onSelectAdmissionId: (id: string | null) => void;
  onRefresh: () => Promise<void>;
  onUpdateStatus: (
    record: AdmissionRecord,
    status: AdmissionStatus,
    adminRemarks: string
  ) => Promise<void>;
  onDeleteAdmission: (record: AdmissionRecord) => Promise<void>;
  onDeleteAllAdmissions: (records: AdmissionRecord[]) => Promise<void>;
}

const STATUS_STYLE: Record<AdmissionStatus, string> = {
  PENDING: 'text-amber-700',
  UNDER_REVIEW: 'text-sky-700',
  APPROVED: 'text-emerald-700',
  REJECTED: 'text-red-700',
};

const STATUS_LABEL: Record<AdmissionStatus, string> = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export function AdmissionsAdminPanel({
  t,
  lang,
  admissions,
  isLoading,
  selectedAdmissionId,
  onSelectAdmissionId,
  onRefresh,
  onUpdateStatus,
  onDeleteAdmission,
  onDeleteAllAdmissions,
}: AdmissionsAdminPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdmissionStatus>(
    'ALL'
  );

  const [reviewStatus, setReviewStatus] = useState<AdmissionStatus>('PENDING');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [syncedModalId, setSyncedModalId] = useState<string | null>(null);
  const [isSavingReview, setIsSavingReview] = useState(false);
  const [isDownloadingId, setIsDownloadingId] = useState<string | null>(null);
  const [isDownloadingRowLcId, setIsDownloadingRowLcId] = useState<string | null>(null);
  const [isDownloadingLc, setIsDownloadingLc] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteRowTarget, setDeleteRowTarget] = useState<AdmissionRecord | null>(
    null
  );
  const [isDeletingRow, setIsDeletingRow] = useState(false);
  const [clearAllOpen, setClearAllOpen] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  const [loadedDocs, setLoadedDocs] =
    useState<AdmissionDocumentsRecord | null>(null);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [zoomDoc, setZoomDoc] = useState<{
    label: string;
    fileName: string;
    dataUrl: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const stats = useMemo(() => computeAdmissionStats(admissions), [admissions]);

  const filtered = useMemo(
    () =>
      filterAdmissions(admissions, {
        query: searchQuery,
        classFilter,
        statusFilter,
      }),
    [admissions, searchQuery, classFilter, statusFilter]
  );

  const selectedRecord = useMemo(
    () => admissions.find((a) => a.admissionId === selectedAdmissionId) ?? null,
    [admissions, selectedAdmissionId]
  );

  if (selectedRecord && syncedModalId !== selectedRecord.admissionId) {
    setSyncedModalId(selectedRecord.admissionId);
    setReviewStatus(selectedRecord.status);
    setReviewRemarks(selectedRecord.adminRemarks);
    setConfirmDeleteOpen(false);
    setCopiedMsg(false);
    setZoomDoc(null);
  } else if (!selectedRecord && syncedModalId !== null) {
    setSyncedModalId(null);
    setConfirmDeleteOpen(false);
    setCopiedMsg(false);
    setZoomDoc(null);
  }

  useEffect(() => {
    let active = true;
    if (!selectedAdmissionId) {
      setLoadedDocs(null);
      setDocsError(null);
      setIsLoadingDocs(false);
      return;
    }

    setIsLoadingDocs(true);
    setDocsError(null);
    setLoadedDocs(null);

    fetchAdmissionDocumentsAdmin(selectedAdmissionId)
      .then((docData) => {
        if (!active) return;
        setLoadedDocs(docData);
      })
      .catch((err) => {
        if (!active) return;
        setDocsError(
          err instanceof Error
            ? err.message
            : 'Unable to load uploaded documents.'
        );
      })
      .finally(() => {
        if (active) setIsLoadingDocs(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAdmissionId]);

  const handleDownloadPdf = async (rec: AdmissionRecord) => {
    setIsDownloadingId(rec.admissionId);
    try {
      await downloadAdmissionApplicationPdf(rec);
    } finally {
      setIsDownloadingId(null);
    }
  };

  const handleDownloadLcPdf = async (rec: AdmissionRecord) => {
    if (!isAdmissionLcDownloadable(rec)) return;
    setIsDownloadingLc(true);
    try {
      await downloadLeavingCertificatePdf({
        ...rec,
        lcNumber: resolveAdmissionLcNumber(rec),
      });
    } finally {
      setIsDownloadingLc(false);
    }
  };

  const handleDownloadRowLcPdf = async (rec: AdmissionRecord) => {
    if (!isAdmissionLcDownloadable(rec)) return;
    setIsDownloadingRowLcId(rec.admissionId);
    try {
      await downloadLeavingCertificatePdf({
        ...rec,
        lcNumber: resolveAdmissionLcNumber(rec),
      });
    } finally {
      setIsDownloadingRowLcId(null);
    }
  };

  const handleSaveReview = async () => {
    if (!selectedRecord) return;
    setIsSavingReview(true);
    try {
      await onUpdateStatus(selectedRecord, reviewStatus, reviewRemarks);
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleQuickApproveAndIssueLc = async () => {
    if (!selectedRecord) return;
    setReviewStatus('APPROVED');
    setIsSavingReview(true);
    try {
      await onUpdateStatus(selectedRecord, 'APPROVED', reviewRemarks);
    } finally {
      setIsSavingReview(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedRecord) return;
    setIsDeleting(true);
    try {
      await onDeleteAdmission(selectedRecord);
      onSelectAdmissionId(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmRowDelete = async () => {
    if (!deleteRowTarget) return;
    setIsDeletingRow(true);
    try {
      await onDeleteAdmission(deleteRowTarget);
      setDeleteRowTarget(null);
    } finally {
      setIsDeletingRow(false);
    }
  };

  const handleConfirmClearAll = async () => {
    if (admissions.length === 0) return;
    setIsClearingAll(true);
    try {
      await onDeleteAllAdmissions(admissions);
      setClearAllOpen(false);
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleCopyParentMsg = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      window.setTimeout(() => setCopiedMsg(false), 2500);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  };

  const modalDocCards = useMemo(() => {
    if (!selectedRecord) return [];
    return [
      {
        key: 'fatherAadhaar',
        label: t.admissionFatherAadhaarLabel,
        fileName:
          loadedDocs?.fatherAadhaarFileName ||
          selectedRecord.fatherAadhaarFileName,
        dataUrl: loadedDocs?.fatherAadhaarDataUrl || '',
      },
      {
        key: 'motherAadhaar',
        label: t.admissionMotherAadhaarLabel,
        fileName:
          loadedDocs?.motherAadhaarFileName ||
          selectedRecord.motherAadhaarFileName,
        dataUrl: loadedDocs?.motherAadhaarDataUrl || '',
      },
      {
        key: 'studentAadhaar',
        label: t.admissionStudentAadhaarLabel,
        fileName:
          loadedDocs?.studentAadhaarFileName ||
          selectedRecord.studentAadhaarFileName,
        dataUrl: loadedDocs?.studentAadhaarDataUrl || '',
      },
      {
        key: 'oldLc',
        label: t.admissionOldLcLabel,
        fileName: loadedDocs?.oldLcFileName || selectedRecord.oldLcFileName,
        dataUrl: loadedDocs?.oldLcDataUrl || '',
      },
    ];
  }, [selectedRecord, loadedDocs, t]);

  return (
    <div className="space-y-6">
      {/* Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
            {t.adminAdmTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {t.adminAdmSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {admissions.length > 0 && (
            <button
              type="button"
              onClick={() => setClearAllOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs sm:text-sm font-semibold text-red-700 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearAllBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{lang === 'hi' ? 'सूची रीफ़्रेश करें' : 'Refresh List'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {t.adminAdmTotalKpi}
          </p>
          <p className="font-mono text-3xl font-bold text-[#0B1F3A] mt-2 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {t.adminAdmPendingKpi}
          </p>
          <p className="font-mono text-3xl font-bold text-amber-700 mt-2 tabular-nums">
            {stats.pending}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {t.adminAdmReviewKpi}
          </p>
          <p className="font-mono text-3xl font-bold text-sky-700 mt-2 tabular-nums">
            {stats.underReview}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            {t.adminAdmApprovedKpi}
          </p>
          <p className="font-mono text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {stats.approved}
          </p>
        </div>
      </div>

      {/* Filter & Applications Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <p className="font-display text-base font-bold text-[#0B1F3A]">
            {t.adminAdmissionsTab} ({filtered.length})
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search admission applications"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.adminAdmSearchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <select
              aria-label="Filter admissions by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{t.filterAllClasses}</option>
              {SCHOOL_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter admissions by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | AdmissionStatus)
              }
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{t.adminAdmAllStatuses}</option>
              <option value="PENDING">PENDING</option>
              <option value="UNDER_REVIEW">UNDER REVIEW</option>
              <option value="APPROVED">APPROVED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </div>

        {isLoading && admissions.length === 0 ? (
          <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading admission applications...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            {t.adminAdmEmpty}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">App No. & Date</th>
                  <th className="py-3 px-4">Student Details</th>
                  <th className="py-3 px-4">Class & Docs</th>
                  <th className="py-3 px-4">Parents & Contact</th>
                  <th className="py-3 px-4">City / PIN</th>
                  <th className="py-3 px-4">Status & Auto-LC</th>
                  <th className="py-3 px-4 text-right">{t.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rec) => {
                  const docCount = [
                    rec.fatherAadhaarFileName,
                    rec.motherAadhaarFileName,
                    rec.studentAadhaarFileName,
                    rec.oldLcFileName,
                  ].filter(Boolean).length;

                  return (
                    <tr key={rec.admissionId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono text-xs font-bold text-[#0B1F3A]">
                          {rec.applicationNo}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {new Date(rec.submittedAtIso).toLocaleDateString(
                            'en-IN',
                            {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            }
                          )}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">
                          {rec.studentName}
                        </p>
                        <p className="text-xs text-slate-500 font-mono">
                          {rec.gender} · DOB:{' '}
                          {formatDisplayDate(rec.dateOfBirth, 'en')}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-semibold text-slate-800">
                          {rec.className} ({rec.medium})
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          {docCount} Doc(s){' '}
                          {rec.oldLcFileName ? '· Old LC' : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-800 font-medium">
                          {rec.fatherName} / {rec.motherName}
                        </p>
                        <p className="text-xs text-slate-600 font-mono flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-amber-600" />
                          <span>{rec.parentPhone}</span>
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600">
                        <p>{rec.city}</p>
                        <p className="font-mono">{rec.pincode}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold ${STATUS_STYLE[rec.status]}`}
                        >
                          {rec.status === 'APPROVED' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : rec.status === 'REJECTED' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          {STATUS_LABEL[rec.status]}
                        </span>
                        {rec.lcNumber && (
                          <p className="font-mono text-[11px] font-bold text-emerald-700 mt-0.5">
                            {rec.lcNumber}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectAdmissionId(rec.admissionId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-amber-600" />
                            <span>{t.adminAdmViewDetailsBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={
                              !isAdmissionLcDownloadable(rec) ||
                              isDownloadingRowLcId === rec.admissionId
                            }
                            onClick={() => void handleDownloadRowLcPdf(rec)}
                            aria-label={`Download Official LC PDF for ${rec.studentName}`}
                            title={
                              isAdmissionLcDownloadable(rec)
                                ? t.admissionDownloadLcBtn
                                : lang === 'hi'
                                  ? 'LC डाउनलोड करने के लिए पहले प्रवेश स्वीकृत (Approve) करें'
                                  : 'Approve admission first to download Official LC PDF'
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-semibold transition-colors ${
                              isAdmissionLcDownloadable(rec)
                                ? 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 cursor-pointer'
                                : 'border-slate-200 bg-slate-50 text-slate-400 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            {isDownloadingRowLcId === rec.admissionId ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>LC</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteRowTarget(rec)}
                            aria-label={`${t.deleteAction} ${rec.studentName}`}
                            title={t.deleteAction}
                            className="p-1.5 rounded-md border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Complete Parent-Filled Admission Details, Documents, Auto-LC & Parent Mobile Alert Modal */}
      {selectedRecord && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adm-detail-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-xl overflow-hidden my-auto">
            <div className="bg-[#0B1F3A] text-white px-6 py-4 flex items-center justify-between gap-4 border-b-2 border-amber-500">
              <div>
                <p className="font-mono text-xs text-amber-300">
                  {selectedRecord.applicationNo} ·{' '}
                  {new Date(selectedRecord.submittedAtIso).toLocaleString(
                    'en-IN',
                    { dateStyle: 'medium', timeStyle: 'short' }
                  )}
                </p>
                <h3
                  id="adm-detail-modal-title"
                  className="font-display text-lg font-bold mt-0.5"
                >
                  {t.adminAdmDetailModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectAdmissionId(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* All Parent-Filled Fields Table */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-xs font-bold text-[#0B1F3A]">
                    {t.admissionSec1Title}
                  </div>
                  <dl className="divide-y divide-slate-200 text-xs sm:text-sm">
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionStudentFullName}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {selectedRecord.studentName}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">{t.admissionGender}</dt>
                      <dd className="font-medium text-slate-900 text-right">
                        {selectedRecord.gender}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">{t.admissionDob}</dt>
                      <dd className="font-mono text-slate-900 text-right">
                        {formatDisplayDate(selectedRecord.dateOfBirth, 'en')}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionClassApplying}
                      </dt>
                      <dd className="font-semibold text-[#0B1F3A] text-right">
                        {selectedRecord.className} ({selectedRecord.medium})
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionAcademicYear}
                      </dt>
                      <dd className="font-mono text-slate-900 text-right">
                        {selectedRecord.academicYear}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">{t.admissionCategory}</dt>
                      <dd className="text-slate-900 text-right">
                        {selectedRecord.category || '-'}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionPrevSchool}
                      </dt>
                      <dd className="text-slate-900 text-right">
                        {selectedRecord.previousSchool || '-'}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionPrevClass}
                      </dt>
                      <dd className="text-slate-900 text-right">
                        {selectedRecord.previousClass || '-'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-xs font-bold text-[#0B1F3A]">
                    {t.admissionSec2Title}
                  </div>
                  <dl className="divide-y divide-slate-200 text-xs sm:text-sm">
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionFatherName}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {selectedRecord.fatherName}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionMotherName}
                      </dt>
                      <dd className="font-semibold text-slate-900 text-right">
                        {selectedRecord.motherName}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionParentPhone}
                      </dt>
                      <dd className="font-mono font-bold text-[#0B1F3A] text-right">
                        {selectedRecord.parentPhone}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">{t.admissionAltPhone}</dt>
                      <dd className="font-mono text-slate-900 text-right">
                        {selectedRecord.alternatePhone || '-'}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionParentEmail}
                      </dt>
                      <dd className="text-slate-900 text-right break-all">
                        {selectedRecord.parentEmail || '-'}
                      </dd>
                    </div>
                    <div className="px-4 py-2 flex justify-between gap-3">
                      <dt className="text-slate-500">
                        {t.admissionParentOccupation}
                      </dt>
                      <dd className="text-slate-900 text-right">
                        {selectedRecord.parentOccupation || '-'}
                      </dd>
                    </div>
                    <div className="px-4 py-2">
                      <dt className="text-slate-500 mb-0.5">
                        {t.admissionAddress}
                      </dt>
                      <dd className="text-slate-900 font-medium">
                        {selectedRecord.address}, {selectedRecord.city} —{' '}
                        {selectedRecord.pincode}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Uploaded Aadhaar Cards & Previous LC Verification Grid */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span>{t.adminAdmDocsTitle}</span>
                  </div>
                </div>

                <div className="p-4">
                  {isLoadingDocs ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                      <span>{t.adminAdmLoadingDocs}</span>
                    </div>
                  ) : docsError ? (
                    <p className="text-xs text-red-600">{docsError}</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {modalDocCards.map((docCard) => (
                        <div
                          key={docCard.key}
                          className="border border-slate-200 rounded-lg p-3 bg-white flex flex-col justify-between gap-2.5"
                        >
                          <div>
                            <p className="text-xs font-bold text-[#0B1F3A]">
                              {docCard.label}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {docCard.fileName || 'Not provided'}
                            </p>
                          </div>

                          {docCard.dataUrl ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setZoomDoc({
                                    label: docCard.label,
                                    fileName: docCard.fileName,
                                    dataUrl: docCard.dataUrl,
                                  })
                                }
                                className="w-full h-28 rounded border border-slate-200 overflow-hidden bg-slate-50 cursor-pointer"
                                aria-label={`Inspect ${docCard.label}`}
                              >
                                <img
                                  src={docCard.dataUrl}
                                  alt={docCard.label}
                                  className="w-full h-full object-contain"
                                />
                              </button>
                              <a
                                href={docCard.dataUrl}
                                download={
                                  docCard.fileName || `${docCard.key}.jpg`
                                }
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-[#0B1F3A]"
                              >
                                <Download className="w-3.5 h-3.5 text-amber-600" />
                                <span>{t.adminAdmDownloadDocBtn}</span>
                              </a>
                            </>
                          ) : (
                            <div className="h-24 rounded border border-dashed border-slate-200 flex items-center justify-center text-[11px] text-slate-400">
                              No file
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Auto-Generated Leaving Certificate (LC) + Parent Mobile Notification */}
              {selectedRecord.status === 'APPROVED' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <FileCheck2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                          {t.admissionAutoLcTitle}
                        </p>
                        <p className="font-mono text-base font-bold text-[#0B1F3A] mt-0.5">
                          {selectedRecord.lcNumber}
                        </p>
                        {selectedRecord.lcIssuedAtIso && (
                          <p className="text-xs text-emerald-800 font-mono">
                            Issued:{' '}
                            {new Date(
                              selectedRecord.lcIssuedAtIso
                            ).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isDownloadingLc}
                      onClick={() => handleDownloadLcPdf(selectedRecord)}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer shrink-0"
                    >
                      {isDownloadingLc ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>{t.admissionDownloadLcBtn}</span>
                    </button>
                  </div>

                  {selectedRecord.parentNotificationText && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0B1F3A]">
                          <BellRing className="w-4 h-4 text-amber-700" />
                          <span>
                            {t.adminAdmParentAlertTitle} (
                            {selectedRecord.parentPhone})
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-800 bg-white border border-amber-200 rounded-lg p-3 leading-relaxed">
                        {selectedRecord.parentNotificationText}
                      </p>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <a
                          href={`https://wa.me/${normalizeWhatsAppPhone(
                            selectedRecord.parentPhone
                          )}?text=${encodeURIComponent(
                            selectedRecord.parentNotificationText
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{t.adminAdmSendWhatsappBtn}</span>
                        </a>

                        <a
                          href={`sms:${selectedRecord.parentPhone.replace(
                            /\s+/g,
                            ''
                          )}?body=${encodeURIComponent(
                            selectedRecord.parentNotificationText
                          )}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                          <span>{t.adminAdmSendSmsBtn}</span>
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyParentMsg(
                              selectedRecord.parentNotificationText
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 text-amber-600" />
                          <span>
                            {copiedMsg
                              ? t.adminAdmCopiedBtn
                              : t.adminAdmCopyMsgBtn}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Status & Remarks Update */}
              <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 space-y-4">
                {selectedRecord.status !== 'APPROVED' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <p className="text-xs text-slate-600">
                      {lang === 'hi'
                        ? 'स्वीकृति देते ही छात्र की LC स्वतः बन जाएगी व अभिभावक को सूचना तैयार हो जाएगी।'
                        : 'Approving automatically generates Official LC PDF and prepares mobile notification for the parent.'}
                    </p>
                    <button
                      type="button"
                      disabled={isSavingReview}
                      onClick={() => void handleQuickApproveAndIssueLc()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      {isSavingReview ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{t.adminAdmApproveQuickBtn}</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="adm-review-status"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      {t.adminAdmStatusLabel}
                    </label>
                    <select
                      id="adm-review-status"
                      value={reviewStatus}
                      onChange={(e) =>
                        setReviewStatus(e.target.value as AdmissionStatus)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="UNDER_REVIEW">UNDER REVIEW</option>
                      <option value="APPROVED">APPROVED</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="adm-review-remarks"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      {t.adminAdmRemarksLabel}
                    </label>
                    <input
                      id="adm-review-remarks"
                      type="text"
                      value={reviewRemarks}
                      onChange={(e) => setReviewRemarks(e.target.value)}
                      placeholder={t.adminAdmRemarksPlaceholder}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        isDownloadingId === selectedRecord.admissionId
                      }
                      onClick={() => handleDownloadPdf(selectedRecord)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-amber-600" />
                      <span>PDF</span>
                    </button>

                    {!confirmDeleteOpen ? (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.adminAdmDeleteBtn}</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={handleDelete}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          {isDeleting && (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          )}
                          <span>Confirm Delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          {t.cancelBtn}
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isSavingReview}
                    onClick={handleSaveReview}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    {isSavingReview && (
                      <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                    )}
                    <span>
                      {isSavingReview
                        ? t.adminAdmSavingReviewBtn
                        : t.adminAdmSaveReviewBtn}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Document Lightbox Overlay */}
          {zoomDoc && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={zoomDoc.label}
              className="fixed inset-0 z-[60] bg-slate-950/85 flex flex-col items-center justify-center p-4"
            >
              <div className="max-w-3xl w-full bg-white rounded-xl overflow-hidden shadow-2xl">
                <div className="bg-[#0B1F3A] text-white px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold">{zoomDoc.label}</p>
                    <p className="text-xs text-slate-300">{zoomDoc.fileName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZoomDoc(null)}
                    aria-label="Close document preview"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
                  <img
                    src={zoomDoc.dataUrl}
                    alt={zoomDoc.label}
                    className="max-w-full max-h-[68vh] object-contain rounded"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row-level Delete Admission Confirmation Dialog */}
      {deleteRowTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-adm-row-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3
              id="delete-adm-row-title"
              className="font-display text-lg font-bold text-[#0B1F3A]"
            >
              {t.adminAdmDeleteBtn}
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              {lang === 'hi'
                ? 'क्या आप वाकई इस प्रवेश आवेदन, इसके अपलोड किए गए दस्तावेज़ और नोटिफिकेशन को स्थायी रूप से हटाना चाहते हैं?'
                : 'Are you sure you want to permanently delete this admission application, its uploaded documents, and notification?'}
            </p>
            <p className="mt-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800">
              {deleteRowTarget.studentName} · {deleteRowTarget.applicationNo} ·{' '}
              {deleteRowTarget.className}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteRowTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isDeletingRow}
                onClick={handleConfirmRowDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {isDeletingRow && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.adminAdmDeleteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Admissions Confirmation Dialog */}
      {clearAllOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-all-adm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h3
              id="clear-all-adm-title"
              className="font-display text-lg font-bold text-[#0B1F3A]"
            >
              {t.clearAllBtn} ({t.adminAdmissionsTab})
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              {lang === 'hi'
                ? 'क्या आप वाकई सभी ऑनलाइन प्रवेश आवेदनों और उनके दस्तावेज़ों को स्थायी रूप से हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।'
                : 'Are you sure you want to permanently delete all online admission applications and their uploaded documents? This action cannot be undone.'}
            </p>
            <p className="mt-3 text-xs font-mono bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-800">
              {admissions.length}{' '}
              {lang === 'hi'
                ? 'प्रवेश आवेदन स्थायी रूप से हट जाएंगे।'
                : 'admission application(s) will be permanently deleted.'}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setClearAllOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isClearingAll}
                onClick={handleConfirmClearAll}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {isClearingAll && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.confirmClearAllBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
