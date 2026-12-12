import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type { Translations } from '../i18n/translations';
import type {
  Language,
  MarksheetRecord,
  RestoreMode,
  RestoreResult,
  VaultAuditLogRecord,
  VaultBackupRecord,
  VaultMatchedStudentRecord,
  VaultScheduleRecord,
} from '../types/marksheet';
import {
  createVaultBackupAdmin,
  deleteVaultBackupAdmin,
  downloadSingleStudentVaultPdfAdmin,
  downloadVaultBackupAdmin,
  restoreSingleRecordFromVaultAdmin,
  restoreVaultBackupAdmin,
  searchStudentBackupsAdmin,
} from '../services/vaultService';
import {
  buildVaultDashboardSummary,
  computeRetentionUntilIso,
  DEFAULT_BATCH_BACKUP_THRESHOLD,
} from '../utils/vaultLogic';

interface SchoolDataVaultProps {
  t: Translations;
  lang: Language;
  adminUid: string;
  adminEmail: string;
  liveRecordCount: number;
  backups: VaultBackupRecord[];
  schedule: VaultScheduleRecord | null;
  auditLogs: VaultAuditLogRecord[];
  isLoadingVault: boolean;
  vaultError: string | null;
  onRefreshVault: () => Promise<void>;
  onAfterRestore: () => Promise<void>;
}

function formatDateTime(iso: string | null | undefined, lang: Language): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(lang === 'hi' ? 'en-IN' : 'en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });
}

export function SchoolDataVault({
  t,
  lang,
  adminUid,
  adminEmail,
  liveRecordCount,
  backups,
  schedule,
  auditLogs,
  isLoadingVault,
  vaultError,
  onRefreshVault,
  onAfterRestore,
}: SchoolDataVaultProps) {
  const [activeTab, setActiveTab] = useState<'archives' | 'audit'>('archives');
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupNotes, setBackupNotes] = useState('');
  const [busyDownloadKey, setBusyDownloadKey] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<VaultBackupRecord | null>(null);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('missing_only');
  const [isRestoring, setIsRestoring] = useState(false);
  const [deleteBackupTarget, setDeleteBackupTarget] =
    useState<VaultBackupRecord | null>(null);
  const [isDeletingBackup, setIsDeletingBackup] = useState(false);

  // Student Backup Finder (GR No + DOB + Class-Wise)
  const [finderGr, setFinderGr] = useState('');
  const [finderDob, setFinderDob] = useState('');
  const [finderClass, setFinderClass] = useState('ALL');
  const [finderResults, setFinderResults] = useState<
    VaultMatchedStudentRecord[] | null
  >(null);
  const [isSearchingBackups, setIsSearchingBackups] = useState(false);
  const [busyStudentKey, setBusyStudentKey] = useState<string | null>(null);

  const [vaultBanner, setVaultBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const summary = buildVaultDashboardSummary(backups, schedule);

  const handleCreateManualBackup = async () => {
    if (liveRecordCount === 0) {
      setVaultBanner({
        type: 'error',
        message: t.vaultNoLiveRecordsError,
      });
      return;
    }

    setIsCreatingBackup(true);
    setVaultBanner(null);
    try {
      const created = await createVaultBackupAdmin({
        triggerType: 'MANUAL',
        adminUid,
        adminEmail,
        notes: backupNotes.trim() || 'Manual administrator vault snapshot.',
      });
      setBackupNotes('');
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultBackupCreatedSuccess} (${created.totalStudents} ${t.studentsCountLabel}, ${created.totalMarksheets} ${t.marksheetsCountLabel}, ID: ${created.backupId})`,
      });
    } catch (err) {
      await onRefreshVault();
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultBackupFailedPrefix}: ${err.message}`
            : t.vaultBackupFailedPrefix,
      });
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const handleDownload = async (backup: VaultBackupRecord, format: 'pdf' | 'csv') => {
    const key = `${backup.backupId}::${format}`;
    setBusyDownloadKey(key);
    setVaultBanner(null);
    try {
      await downloadVaultBackupAdmin({
        backup,
        format,
        adminUid,
        adminEmail,
        lang,
      });
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultDownloadSuccess} (${
          format === 'pdf' ? t.vaultMarksheetPdfBtn : 'CSV'
        } · ${backup.backupId})`,
      });
    } catch (err) {
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultDownloadFailed}: ${err.message}`
            : t.vaultDownloadFailed,
      });
    } finally {
      setBusyDownloadKey(null);
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    setIsRestoring(true);
    setVaultBanner(null);
    try {
      const result: RestoreResult = await restoreVaultBackupAdmin({
        backup: restoreTarget,
        mode: restoreMode,
        adminUid,
        adminEmail,
      });
      setRestoreTarget(null);
      await onAfterRestore();
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultRestoreSuccess} (${result.createdCount} added, ${result.updatedCount} updated, ${result.skippedCount} skipped · unrelated records preserved).`,
      });
    } catch (err) {
      await onRefreshVault();
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultRestoreFailed}: ${err.message}`
            : t.vaultRestoreFailed,
      });
    } finally {
      setIsRestoring(false);
    }
  };

  const handleConfirmDeleteBackup = async () => {
    if (!deleteBackupTarget) return;
    setIsDeletingBackup(true);
    setVaultBanner(null);
    try {
      const deletedId = deleteBackupTarget.backupId;
      await deleteVaultBackupAdmin({
        backup: deleteBackupTarget,
        adminUid,
        adminEmail,
      });
      setDeleteBackupTarget(null);
      setFinderResults((prev) =>
        prev ? prev.filter((item) => item.backupId !== deletedId) : null
      );
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultDeleteSuccess} (${deletedId}).`,
      });
    } catch (err) {
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultDeleteFailed}: ${err.message}`
            : t.vaultDeleteFailed,
      });
    } finally {
      setIsDeletingBackup(false);
    }
  };

  const handleSearchStudentBackups = async (overrides?: {
    grNumber?: string;
    dateOfBirth?: string;
    className?: string;
  }) => {
    const grQuery = (overrides?.grNumber ?? finderGr).trim();
    const dobQuery = (overrides?.dateOfBirth ?? finderDob).trim();
    const classQuery = overrides?.className ?? finderClass;

    if (overrides?.className !== undefined) {
      setFinderClass(overrides.className);
    }

    if (!grQuery && !dobQuery && classQuery === 'ALL') {
      setVaultBanner({
        type: 'error',
        message: t.vaultFinderEmptyPrompt,
      });
      return;
    }

    setIsSearchingBackups(true);
    setVaultBanner(null);
    try {
      const matches = await searchStudentBackupsAdmin({
        backups,
        grNumber: grQuery,
        dateOfBirth: dobQuery,
        className: classQuery,
      });
      setFinderResults(matches);
    } catch (err) {
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to decrypt and search student backups.',
      });
    } finally {
      setIsSearchingBackups(false);
    }
  };

  const handleDownloadSingleStudentPdf = async (item: VaultMatchedStudentRecord) => {
    const key = `pdf::${item.backupId}::${item.record.id}`;
    setBusyStudentKey(key);
    setVaultBanner(null);
    try {
      await downloadSingleStudentVaultPdfAdmin({
        backupId: item.backupId,
        record: item.record,
        adminUid,
        adminEmail,
        lang,
      });
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultDownloadSuccess} (${item.record.studentName} · ${item.record.grNumber})`,
      });
    } catch (err) {
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultDownloadFailed}: ${err.message}`
            : t.vaultDownloadFailed,
      });
    } finally {
      setBusyStudentKey(null);
    }
  };

  const handleRestoreSingleStudent = async (item: VaultMatchedStudentRecord) => {
    const key = `restore::${item.backupId}::${item.record.id}`;
    setBusyStudentKey(key);
    setVaultBanner(null);
    try {
      await restoreSingleRecordFromVaultAdmin({
        backupId: item.backupId,
        record: item.record,
        adminUid,
        adminEmail,
      });
      await onAfterRestore();
      await onRefreshVault();
      setVaultBanner({
        type: 'success',
        message: `${t.vaultFinderRestoreOneSuccess}: ${item.record.studentName} (GR ${item.record.grNumber}, ${item.record.className}).`,
      });
    } catch (err) {
      setVaultBanner({
        type: 'error',
        message:
          err instanceof Error
            ? `${t.vaultRestoreFailed}: ${err.message}`
            : t.vaultRestoreFailed,
      });
    } finally {
      setBusyStudentKey(null);
    }
  };

  const maxClassCount = Math.max(
    1,
    ...summary.classBreakdown.map((c) => c.count)
  );

  return (
    <section
      id="school-data-vault"
      aria-labelledby="school-data-vault-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Top Vault Banner Header */}
      <div className="bg-[#0B1F3A] text-white px-6 py-5 border-b-4 border-amber-500 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0 mt-0.5">
            <Database className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              {t.vaultEyebrow}
            </p>
            <h2
              id="school-data-vault-heading"
              className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5"
            >
              {t.vaultTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              {t.vaultSubtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void onRefreshVault()}
            disabled={isLoadingVault}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/25 bg-white/10 hover:bg-white/15 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 text-amber-400 ${
                isLoadingVault ? 'animate-spin' : ''
              }`}
            />
            <span>{t.vaultRefreshBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCreateManualBackup()}
            disabled={isCreatingBackup || liveRecordCount === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-[#0B1F3A] text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {isCreatingBackup ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>
              {isCreatingBackup ? t.vaultCreatingBtn : t.vaultCreateBackupBtn}
            </span>
          </button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Failure Alert if Last Scheduled/Batch Backup Failed or Vault Error */}
        {(schedule?.lastStatus === 'FAILED' || vaultError) && (
          <div
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-red-900"
          >
            <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold">{t.vaultFailureAlertTitle}</p>
              <p className="text-red-800">
                {vaultError || schedule?.lastErrorMessage || t.vaultBackupFailedPrefix}
              </p>
              {schedule?.lastAutoAttemptAtIso && (
                <p className="text-[11px] text-red-700 font-mono">
                  Attempted: {formatDateTime(schedule.lastAutoAttemptAtIso, lang)} (
                  {schedule.lastTriggerType})
                </p>
              )}
            </div>
          </div>
        )}

        {/* Operation Feedback Banner */}
        {vaultBanner && (
          <div
            role={vaultBanner.type === 'error' ? 'alert' : 'status'}
            className={`rounded-lg border px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-4 ${
              vaultBanner.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{vaultBanner.message}</span>
            <button
              type="button"
              onClick={() => setVaultBanner(null)}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Optional Note Input for Manual Snapshot */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div className="flex-1">
            <label
              htmlFor="vault-backup-note"
              className="block text-xs font-semibold text-[#0B1F3A] mb-1"
            >
              {t.vaultNoteLabel}
            </label>
            <input
              id="vault-backup-note"
              type="text"
              maxLength={240}
              value={backupNotes}
              onChange={(e) => setBackupNotes(e.target.value)}
              placeholder={t.vaultNotePlaceholder}
              className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div className="text-xs text-slate-600 sm:text-right shrink-0">
            <p className="font-semibold text-[#0B1F3A]">
              {t.vaultAutoBatchInfo.replace(
                '{count}',
                String(DEFAULT_BATCH_BACKUP_THRESHOLD)
              )}
            </p>
            <p className="text-[11px] text-slate-500">
              {t.vaultLiveCountLabel}: <span className="font-mono font-bold">{liveRecordCount}</span>
            </p>
          </div>
        </div>

        {/* 4 Vault KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <p className="text-xs font-medium text-slate-500">
              {t.vaultKpiArchivedStudents}
            </p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1.5 tabular-nums">
              {summary.totalArchivedStudents}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.vaultLatestSnapshotSub}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <p className="text-xs font-medium text-slate-500">
              {t.vaultKpiBackupFiles}
            </p>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1.5 tabular-nums">
              {summary.totalBackupFiles}
            </p>
            <p className="text-[11px] text-emerald-700 font-semibold mt-1">
              {t.vaultImmutableRulesTag}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <p className="text-xs font-medium text-slate-500">
              {t.vaultKpiLastBackup}
            </p>
            <p className="font-mono text-sm sm:text-base font-bold text-[#0B1F3A] mt-2">
              {formatDateTime(summary.lastBackupAtIso, lang)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {schedule?.lastTriggerType && schedule.lastTriggerType !== 'NONE'
                ? `Trigger: ${schedule.lastTriggerType}`
                : t.vaultNoBackupYet}
            </p>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-500">
                {t.vaultKpiNextBackup}
              </p>
              <CalendarClock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="font-mono text-sm sm:text-base font-bold text-amber-800 mt-2">
              {summary.nextScheduledBackupAtIso
                ? formatDateTime(summary.nextScheduledBackupAtIso, lang)
                : t.vaultDueOnNextAdminCheck}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {t.vaultDailyCadenceSub}
            </p>
          </div>
        </div>

        {/* Honest 5-Year Retention & Security Architecture Verification Panel */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#0B1F3A]">{t.vaultSecEncTitle}</p>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                {t.vaultSecEncDesc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#0B1F3A]">{t.vaultSecImmutTitle}</p>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                {t.vaultSecImmutDesc}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#0B1F3A]">{t.vaultSecGcsTitle}</p>
              <p className="text-slate-600 mt-0.5 leading-relaxed">
                {t.vaultSecGcsDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Academic-Year-Wise & Class-Wise (Std. 1 to 10) Archived Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-base font-bold text-[#0B1F3A] mb-3">
              {t.vaultYearBreakdownTitle}
            </h3>
            {summary.academicYearBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">{t.vaultNoArchiveDataYet}</p>
            ) : (
              <div className="space-y-2.5">
                {summary.academicYearBreakdown.map((item) => (
                  <div
                    key={item.academicYear}
                    className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-[#0B1F3A] font-mono">
                      {item.academicYear}
                    </span>
                    <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">
                      {item.count} {t.marksheetsCountLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-7 border border-slate-200 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                {t.vaultClassBreakdownTitle}
              </h3>
              <span className="text-[11px] text-slate-500">
                {t.vaultFinderClassClickHint}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {summary.classBreakdown.map((cls) => {
                const widthPct =
                  cls.count > 0
                    ? Math.max(6, Math.round((cls.count / maxClassCount) * 100))
                    : 0;
                const isSelected = finderClass === cls.className;
                return (
                  <button
                    key={cls.className}
                    type="button"
                    disabled={backups.length === 0 || isSearchingBackups}
                    onClick={() => {
                      void handleSearchStudentBackups({ className: cls.className });
                      document
                        .getElementById('vault-student-finder')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`text-left rounded-lg border p-2.5 space-y-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/70'
                        : 'border-slate-200 hover:border-amber-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B1F3A]">
                        {cls.className}
                      </span>
                      <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                        {cls.count} {t.marksheetsCountLabel}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Student Backup Finder (GR No. + DOB + Class-Wise Std. 1–10) */}
        <div
          id="vault-student-finder"
          className="border border-slate-200 rounded-xl p-5 bg-slate-50/60 space-y-4"
        >
          <div>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A]">
              {t.vaultFinderTitle}
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              {t.vaultFinderSubtitle}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearchStudentBackups();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label
                htmlFor="vault-finder-gr"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1"
              >
                {t.vaultFinderGrLabel}
              </label>
              <input
                id="vault-finder-gr"
                type="text"
                value={finderGr}
                onChange={(e) => setFinderGr(e.target.value)}
                placeholder={t.grNumberPlaceholder}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="vault-finder-dob"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1"
              >
                {t.vaultFinderDobLabel}
              </label>
              <input
                id="vault-finder-dob"
                type="date"
                value={finderDob}
                onChange={(e) => setFinderDob(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div>
              <label
                htmlFor="vault-finder-class"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1"
              >
                {t.vaultFinderClassLabel}
              </label>
              <select
                id="vault-finder-class"
                value={finderClass}
                onChange={(e) => setFinderClass(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="ALL">{t.vaultFinderAllClasses}</option>
                {SCHOOL_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={backups.length === 0 || isSearchingBackups}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-xs sm:text-sm font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                {isSearchingBackups ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <Search className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {isSearchingBackups
                    ? t.vaultFinderSearchingBtn
                    : t.vaultFinderSearchBtn}
                </span>
              </button>

              {finderResults !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setFinderGr('');
                    setFinderDob('');
                    setFinderClass('ALL');
                    setFinderResults(null);
                  }}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {t.vaultFinderClearBtn}
                </button>
              )}
            </div>
          </form>

          {finderResults === null ? (
            <p className="text-xs text-slate-500">{t.vaultFinderEmptyPrompt}</p>
          ) : finderResults.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-6 text-center text-xs sm:text-sm text-slate-600">
              {t.vaultFinderNoMatch}
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3.5">{t.grNoLabel}</th>
                      <th className="py-2.5 px-3.5">{t.studentNameLabel}</th>
                      <th className="py-2.5 px-3.5">{t.classDivLabel}</th>
                      <th className="py-2.5 px-3.5">{t.examNameLabel}</th>
                      <th className="py-2.5 px-3.5 text-right">{t.percentageLabel}</th>
                      <th className="py-2.5 px-3.5">Backup Date</th>
                      <th className="py-2.5 px-3.5 text-right">{t.actionsCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {finderResults.map((item) => {
                      const rec = item.record;
                      const pdfBusy =
                        busyStudentKey === `pdf::${item.backupId}::${rec.id}`;
                      const restoreBusy =
                        busyStudentKey === `restore::${item.backupId}::${rec.id}`;
                      return (
                        <tr
                          key={`${item.backupId}::${rec.id}`}
                          className="hover:bg-slate-50/70"
                        >
                          <td className="py-2.5 px-3.5 font-mono text-xs font-bold text-[#0B1F3A] whitespace-nowrap">
                            {rec.grNumber}
                            <p className="text-[11px] font-normal text-slate-500">
                              DOB: {rec.dateOfBirth}
                            </p>
                          </td>
                          <td className="py-2.5 px-3.5">
                            <p className="font-semibold text-slate-900">
                              {lang === 'hi' && rec.studentNameHi
                                ? rec.studentNameHi
                                : rec.studentName}
                            </p>
                            <p className="text-[11px] font-mono text-slate-500">
                              Roll: {rec.rollNumber}
                            </p>
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                            {rec.className} — {rec.division}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <p className="text-slate-800">{rec.examName}</p>
                            <p className="text-[11px] font-mono text-slate-500">
                              {rec.academicYear}
                            </p>
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-bold text-[#0B1F3A]">
                              {rec.percentage.toFixed(1)}%
                            </span>{' '}
                            <span
                              className={`text-[11px] font-bold ${
                                rec.result === 'PASS'
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                              }`}
                            >
                              ({rec.result})
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                            {formatDateOnly(item.backupCreatedAtIso)}
                          </td>
                          <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyStudentKey !== null}
                                onClick={() =>
                                  void handleDownloadSingleStudentPdf(item)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5 text-amber-600" />
                                <span>
                                  {pdfBusy ? '...' : t.vaultMarksheetPdfBtn}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={busyStudentKey !== null}
                                onClick={() =>
                                  void handleRestoreSingleStudent(item)
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                                <span>
                                  {restoreBusy
                                    ? '...'
                                    : t.vaultFinderRestoreOneBtn}
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-slate-200">
                {finderResults.map((item) => {
                  const rec = item.record;
                  return (
                    <div
                      key={`${item.backupId}::${rec.id}`}
                      className="p-3.5 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#0B1F3A]">
                            {lang === 'hi' && rec.studentNameHi
                              ? rec.studentNameHi
                              : rec.studentName}
                          </p>
                          <p className="font-mono text-[11px] text-slate-600">
                            GR: {rec.grNumber} · DOB: {rec.dateOfBirth}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-[#0B1F3A]">
                          {rec.percentage.toFixed(1)}% ({rec.result})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {rec.className} {rec.division} · {rec.examName} (
                        {rec.academicYear}) · Backup{' '}
                        {formatDateOnly(item.backupCreatedAtIso)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={busyStudentKey !== null}
                          onClick={() =>
                            void handleDownloadSingleStudentPdf(item)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5 text-amber-600" />
                          <span>{t.vaultMarksheetPdfBtn}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyStudentKey !== null}
                          onClick={() => void handleRestoreSingleStudent(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B1F3A] text-xs font-semibold text-white cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                          <span>{t.vaultFinderRestoreOneBtn}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Tabs: Archive History & Audit Log */}
        <div className="border-t border-slate-200 pt-5">
          <div
            role="tablist"
            aria-label="Vault sections"
            className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'archives'}
              onClick={() => setActiveTab('archives')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                activeTab === 'archives'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <History className="w-4 h-4 text-amber-400" />
              <span>
                {t.vaultArchiveHistoryTab} ({backups.length})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'audit'}
              onClick={() => setActiveTab('audit')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-amber-500" />
              <span>
                {t.vaultAuditLogTab} ({auditLogs.length})
              </span>
            </button>
          </div>

          {activeTab === 'archives' ? (
            backups.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                {t.vaultNoArchiveDataYet}
              </div>
            ) : (
              <>
                {/* Desktop / Tablet Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-600">
                        <th className="py-3 px-4">Backup &amp; Date</th>
                        <th className="py-3 px-4">Trigger</th>
                        <th className="py-3 px-4">Archived Data</th>
                        <th className="py-3 px-4">Auto-Delete (1 Yr)</th>
                        <th className="py-3 px-4">Security</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {backups.map((bkp) => {
                        const pdfKey = `${bkp.backupId}::pdf`;
                        const csvKey = `${bkp.backupId}::csv`;
                        return (
                          <tr key={bkp.backupId} className="hover:bg-slate-50/80">
                            <td className="py-3 px-4">
                              <p className="font-mono text-xs font-semibold text-[#0B1F3A]">
                                {formatDateTime(bkp.createdAtIso, lang)}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">
                                {bkp.backupId}
                              </p>
                              {bkp.notes && (
                                <p className="text-[11px] text-slate-600 mt-0.5">
                                  {bkp.notes}
                                </p>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-[#0B1F3A]">
                                {bkp.triggerType}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                                {bkp.totalStudents} {t.studentsCountLabel} ·{' '}
                                {bkp.totalMarksheets} {t.marksheetsCountLabel}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {bkp.academicYears.join(', ') || '—'}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <p className="font-semibold text-emerald-700">
                                Auto-deletes{' '}
                                {formatDateOnly(
                                  computeRetentionUntilIso(bkp.createdAtIso, 1)
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Locked for 1 yr (365 days)
                              </p>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <p className="font-mono font-semibold text-[#0B1F3A]">
                                {bkp.encryptionAlgorithm}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500">
                                SHA256: {bkp.checksumSha256.slice(0, 10)}…
                              </p>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyDownloadKey !== null}
                                  onClick={() => void handleDownload(bkp, 'pdf')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-[#0B1F3A] cursor-pointer whitespace-nowrap"
                                  title="Download decrypted marksheets as A4 PDF"
                                >
                                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                                  <span>
                                    {busyDownloadKey === pdfKey
                                      ? '...'
                                      : t.vaultMarksheetPdfBtn}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={busyDownloadKey !== null}
                                  onClick={() => void handleDownload(bkp, 'csv')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                                  title="Download CSV backup"
                                >
                                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                                  <span>
                                    {busyDownloadKey === csvKey ? '...' : 'CSV'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setRestoreMode('missing_only');
                                    setRestoreTarget(bkp);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B1F3A] hover:bg-[#132E54] text-xs font-semibold text-white cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                                  <span>{t.vaultRestoreBtn}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setDeleteBackupTarget(bkp)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer"
                                  title={t.vaultDeleteBtn}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{t.vaultDeleteBtn}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {backups.map((bkp) => (
                    <div
                      key={bkp.backupId}
                      className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs font-bold text-[#0B1F3A]">
                            {formatDateTime(bkp.createdAtIso, lang)}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {bkp.backupId}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[11px] font-semibold text-[#0B1F3A]">
                          {bkp.triggerType}
                        </span>
                      </div>

                      <p className="text-xs font-mono text-slate-700">
                        {bkp.totalStudents} {t.studentsCountLabel} ·{' '}
                        {bkp.totalMarksheets} {t.marksheetsCountLabel} · Years:{' '}
                        {bkp.academicYears.join(', ') || '—'}
                      </p>

                      <p className="text-[11px] text-emerald-700 font-semibold">
                        Auto-deletes{' '}
                        {formatDateOnly(computeRetentionUntilIso(bkp.createdAtIso, 1))}{' '}
                        · {bkp.encryptionAlgorithm}
                      </p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyDownloadKey !== null}
                          onClick={() => void handleDownload(bkp, 'pdf')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-600" />
                          <span>
                            {busyDownloadKey === `${bkp.backupId}::pdf`
                              ? '...'
                              : t.vaultMarksheetPdfBtn}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={busyDownloadKey !== null}
                          onClick={() => void handleDownload(bkp, 'csv')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700" />
                          <span>CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRestoreMode('missing_only');
                            setRestoreTarget(bkp);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0B1F3A] text-xs font-semibold text-white cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                          <span>{t.vaultRestoreBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteBackupTarget(bkp)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-200 bg-red-50 text-xs font-semibold text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.vaultDeleteBtn}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )
          ) : auditLogs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              {t.vaultNoAuditLogsYet}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {auditLogs.map((log) => (
                <div
                  key={log.logId}
                  className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#0B1F3A]">
                        {log.action}
                      </span>
                      <span className="text-slate-500 font-mono">
                        {log.actorEmail}
                      </span>
                      {log.backupId && (
                        <span className="text-[11px] font-mono text-slate-500">
                          · {log.backupId}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-700">{log.details}</p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                    {formatDateTime(log.createdAtIso, lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Non-Destructive Restore Confirmation Warning Modal */}
      {restoreTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="restore-warning-title"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="restore-warning-title"
                    className="font-display text-lg font-bold text-[#0B1F3A]"
                  >
                    {t.vaultRestoreConfirmTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {formatDateTime(restoreTarget.createdAtIso, lang)} ·{' '}
                    {restoreTarget.totalStudents} {t.studentsCountLabel} ·{' '}
                    {restoreTarget.totalMarksheets} {t.marksheetsCountLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isRestoring && setRestoreTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 leading-relaxed">
              {t.vaultRestoreWarningText}
            </div>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'missing_only'}
                  onChange={() => setRestoreMode('missing_only')}
                  className="mt-0.5"
                />
                <div>
                  <p className="font-bold text-[#0B1F3A]">
                    {t.vaultRestoreModeMissingTitle}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {t.vaultRestoreModeMissingDesc}
                  </p>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="radio"
                  name="restore-mode"
                  checked={restoreMode === 'upsert_backup'}
                  onChange={() => setRestoreMode('upsert_backup')}
                  className="mt-0.5"
                />
                <div>
                  <p className="font-bold text-[#0B1F3A]">
                    {t.vaultRestoreModeUpsertTitle}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {t.vaultRestoreModeUpsertDesc}
                  </p>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setRestoreTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => void handleConfirmRestore()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-xs sm:text-sm font-semibold text-white cursor-pointer"
              >
                {isRestoring ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                )}
                <span>
                  {isRestoring ? t.vaultRestoringBtn : t.vaultConfirmRestoreBtn}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Backup Confirmation Modal */}
      {deleteBackupTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-backup-title"
        >
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="delete-backup-title"
                    className="font-display text-lg font-bold text-[#0B1F3A]"
                  >
                    {t.vaultDeleteConfirmTitle}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {formatDateTime(deleteBackupTarget.createdAtIso, lang)} ·{' '}
                    {deleteBackupTarget.backupId}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isDeletingBackup && setDeleteBackupTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {t.vaultDeleteConfirmDesc}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeletingBackup}
                onClick={() => setDeleteBackupTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isDeletingBackup}
                onClick={() => void handleConfirmDeleteBackup()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-xs sm:text-sm font-semibold text-white cursor-pointer"
              >
                {isDeletingBackup ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {isDeletingBackup ? t.vaultDeletingBtn : t.vaultDeleteBtn}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
