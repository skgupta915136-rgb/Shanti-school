import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  BellRing,
  CheckCircle2,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  deleteAdmissionAdmin,
  deleteAllAdmissionsAdmin,
  deleteAllNotificationsAdmin,
  deleteNotificationAdmin,
  fetchAllAdmissionsAdmin,
  markAllNotificationsReadAdmin,
  markNotificationReadAdmin,
  subscribeAdminNotifications,
  updateAdmissionStatusAdmin,
} from '../services/admissionService';
import {
  cleanupLegacySeedRecordsAdmin,
  deleteMarksheetAdmin,
  deleteMarksheetsBatchAdmin,
  fetchAllMarksheetsAdmin,
  saveMarksheetAdmin,
} from '../services/marksheetService';
import {
  createVaultBackupAdmin,
  fetchVaultStateAdmin,
  runDailyAutoBackupIfDueAdmin,
} from '../services/vaultService';
import type {
  AdminNotificationRecord,
  AdmissionRecord,
  AdmissionStatus,
  Language,
  MarksheetInput,
  MarksheetRecord,
  PublicMarksheetBundle,
  VaultAuditLogRecord,
  VaultBackupRecord,
  VaultScheduleRecord,
} from '../types/marksheet';
import { SCHOOL_DIVISIONS } from '../data/schoolConstants';
import { countUnreadNotifications } from '../utils/admissionLogic';
import {
  buildClassOverviews,
  computeDashboardStats,
  formatDisplayDate,
} from '../utils/marksheetLogic';
import { DEFAULT_BATCH_BACKUP_THRESHOLD } from '../utils/vaultLogic';
import { downloadClassMarksheetsPdf } from '../utils/pdfGenerator';
import { AdmissionsAdminPanel } from './AdmissionsAdminPanel';
import { CsvImportModal } from './CsvImportModal';
import { ManageAdminsModal } from './ManageAdminsModal';
import { MarksheetCertificate } from './MarksheetCertificate';
import { MarksheetFormModal } from './MarksheetFormModal';
import { SchoolDataVault } from './SchoolDataVault';

function playAdmissionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
  } catch {
    // Browser autoplay policy may block sound before user interaction
  }
}

interface AdminDashboardProps {
  user: User;
  t: Translations;
  lang: Language;
}

export function AdminDashboard({ user, t, lang }: AdminDashboardProps) {
  const [records, setRecords] = useState<MarksheetRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [divisionFilter, setDivisionFilter] = useState('ALL');
  const [resultFilter, setResultFilter] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL');
  const [downloadingBulkKey, setDownloadingBulkKey] = useState<string | null>(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [defaultModalClass, setDefaultModalClass] = useState<string>('Std. 10');
  const [editingRecord, setEditingRecord] = useState<MarksheetRecord | null>(null);
  const [isCsvOpen, setIsCsvOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MarksheetRecord | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [isAdminsModalOpen, setIsAdminsModalOpen] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<MarksheetRecord | null>(null);
  const [activeAdminTab, setActiveAdminTab] = useState<'records' | 'admissions' | 'vault'>('records');

  // Online Admissions & Live Real-Time Notification State
  const [admissions, setAdmissions] = useState<AdmissionRecord[]>([]);
  const [isLoadingAdmissions, setIsLoadingAdmissions] = useState(false);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AdminNotificationRecord[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [liveAdmissionAlert, setLiveAdmissionAlert] =
    useState<AdminNotificationRecord | null>(null);
  const knownNotifIdsRef = useRef<Set<string>>(new Set());
  const notifInitializedRef = useRef(false);
  const notifDropdownRef = useRef<HTMLDivElement | null>(null);

  // School Data Vault State
  const [vaultBackups, setVaultBackups] = useState<VaultBackupRecord[]>([]);
  const [vaultSchedule, setVaultSchedule] = useState<VaultScheduleRecord | null>(null);
  const [vaultAuditLogs, setVaultAuditLogs] = useState<VaultAuditLogRecord[]>([]);
  const [isLoadingVault, setIsLoadingVault] = useState(false);
  const [vaultError, setVaultError] = useState<string | null>(null);
  const dailyAutoBackupCheckedRef = useRef(false);

  const loadAdmissions = useCallback(async () => {
    setIsLoadingAdmissions(true);
    try {
      const list = await fetchAllAdmissionsAdmin();
      setAdmissions(list);
    } finally {
      setIsLoadingAdmissions(false);
    }
  }, []);

  const loadVaultState = useCallback(async () => {
    setIsLoadingVault(true);
    try {
      const state = await fetchVaultStateAdmin();
      setVaultBackups(state.backups);
      setVaultSchedule(state.schedule);
      setVaultAuditLogs(state.auditLogs);
      setVaultError(
        state.schedule?.lastStatus === 'FAILED' && state.schedule.lastErrorMessage
          ? state.schedule.lastErrorMessage
          : null
      );
    } catch (err) {
      setVaultError(
        err instanceof Error ? err.message : 'Unable to load School Data Vault state.'
      );
    } finally {
      setIsLoadingVault(false);
    }
  }, []);

  const loadMarksheets = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchAllMarksheetsAdmin();
      const removedSeeds = await cleanupLegacySeedRecordsAdmin(data);
      if (removedSeeds > 0) {
        const cleanData = await fetchAllMarksheetsAdmin();
        setRecords(cleanData);
      } else {
        setRecords(data);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMarksheets();
    void loadAdmissions();
    void loadVaultState();
  }, [loadMarksheets, loadAdmissions, loadVaultState]);

  // Real-Time Admin Notification listener for newly submitted online admissions
  useEffect(() => {
    if (!user?.uid) return;
    notifInitializedRef.current = false;
    knownNotifIdsRef.current = new Set();

    const unsubscribe = subscribeAdminNotifications((nextList) => {
      setNotifications(nextList);

      if (!notifInitializedRef.current) {
        notifInitializedRef.current = true;
        for (const item of nextList) {
          knownNotifIdsRef.current.add(item.notificationId);
        }
        return;
      }

      const newlyArrived = nextList.filter(
        (item) => !knownNotifIdsRef.current.has(item.notificationId)
      );
      for (const item of nextList) {
        knownNotifIdsRef.current.add(item.notificationId);
      }

      const unreadNew = newlyArrived.find((item) => !item.isRead);
      if (unreadNew) {
        playAdmissionChime();
        setLiveAdmissionAlert(unreadNew);
        void loadAdmissions();
      }
    });

    return () => unsubscribe();
  }, [user?.uid, loadAdmissions]);

  // Close notification dropdown on outside click
  useEffect(() => {
    if (!isNotifOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (
        notifDropdownRef.current &&
        !notifDropdownRef.current.contains(ev.target as Node)
      ) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isNotifOpen]);

  // Automatic 24-hour scheduled daily backup + 1-year auto-expiry purge on active admin session + 15m interval
  useEffect(() => {
    if (isLoading) return;

    const checkDailyBackup = async () => {
      const res = await runDailyAutoBackupIfDueAdmin({
        adminUid: user.uid,
        adminEmail: user.email || 'admin@shantischool',
        liveRecordCount: records.length,
      });
      if (res.executed && res.backup) {
        await loadVaultState();
        setStatusBanner(
          res.purgedCount > 0
            ? `Automatic daily backup completed (${res.backup.totalStudents} students) and ${res.purgedCount} expired backup(s) (>1 year) were auto-deleted.`
            : `Automatic daily School Data Vault backup completed (${res.backup.totalStudents} students, ${res.backup.totalMarksheets} marksheets).`
        );
      } else if (res.purgedCount > 0) {
        await loadVaultState();
        setStatusBanner(
          `Auto-deleted ${res.purgedCount} expired vault backup(s) older than 1 year.`
        );
      } else if (res.error) {
        setVaultError(res.error);
        await loadVaultState();
      }
    };

    if (!dailyAutoBackupCheckedRef.current) {
      dailyAutoBackupCheckedRef.current = true;
      void checkDailyBackup();
    }

    const timer = window.setInterval(() => {
      void checkDailyBackup();
    }, 15 * 60 * 1000);

    return () => window.clearInterval(timer);
  }, [isLoading, records.length, user.uid, user.email, loadVaultState]);

  const stats = useMemo(() => computeDashboardStats(records), [records]);

  const classOverviews = useMemo(
    () => buildClassOverviews(records),
    [records]
  );

  const availableClasses = useMemo(() => {
    return classOverviews.map((c) => c.className);
  }, [classOverviews]);

  const availableDivisions = useMemo(() => {
    const set = new Set<string>(SCHOOL_DIVISIONS);
    for (const r of records) {
      set.add(r.division.trim().toUpperCase());
    }
    return Array.from(set).sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (classFilter !== 'ALL' && rec.className !== classFilter) return false;
      if (
        divisionFilter !== 'ALL' &&
        rec.division.trim().toUpperCase() !== divisionFilter
      ) {
        return false;
      }
      if (resultFilter !== 'ALL' && rec.result !== resultFilter) return false;
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.studentNameHi.toLowerCase().includes(q) ||
        rec.grNumber.toLowerCase().includes(q) ||
        rec.rollNumber.toLowerCase().includes(q) ||
        rec.examName.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, classFilter, divisionFilter, resultFilter]);

  const handleBulkPdfDownload = async (
    targetRecords: MarksheetRecord[],
    label: string,
    key: string
  ) => {
    if (targetRecords.length === 0) return;
    setDownloadingBulkKey(key);
    try {
      await downloadClassMarksheetsPdf(targetRecords, label, lang);
      setStatusBanner(
        `Downloaded ${targetRecords.length} marksheet(s) in bulk PDF for ${label}.`
      );
    } finally {
      setDownloadingBulkKey(null);
    }
  };

  const handleSaveMarksheet = async (
    input: MarksheetInput,
    existing: MarksheetRecord | null
  ) => {
    await saveMarksheetAdmin(input, user.uid, existing);
    setStatusBanner(
      existing
        ? `Updated marksheet for ${input.studentName} (${input.grNumber}).`
        : `Published marksheet for ${input.studentName} (${input.grNumber}).`
    );
    await loadMarksheets();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteMarksheetAdmin(deleteTarget);
      setStatusBanner(
        `Deleted marksheet for ${deleteTarget.studentName} (${deleteTarget.grNumber}).`
      );
      setDeleteTarget(null);
      await loadMarksheets();
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmClearAll = async () => {
    if (records.length === 0) return;
    setIsClearingAll(true);
    try {
      const removedCount = await deleteMarksheetsBatchAdmin(records);
      setIsClearAllOpen(false);
      setStatusBanner(`Deleted all ${removedCount} marksheet record(s).`);
      await loadMarksheets();
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleImportCsvRows = async (items: MarksheetInput[]) => {
    for (const item of items) {
      await saveMarksheetAdmin(item, user.uid, null);
    }
    await loadMarksheets();

    if (items.length >= DEFAULT_BATCH_BACKUP_THRESHOLD) {
      try {
        const batchBackup = await createVaultBackupAdmin({
          triggerType: 'AUTO_BATCH',
          adminUid: user.uid,
          adminEmail: user.email || 'admin@shantischool',
          notes: `Automatic batch backup triggered after bulk CSV import (${items.length} marksheets).`,
        });
        await loadVaultState();
        setStatusBanner(
          `Imported ${items.length} student marksheet(s) and created automatic Vault backup (${batchBackup.backupId}).`
        );
        return;
      } catch (err) {
        const errMsg =
          err instanceof Error ? err.message : 'Automatic batch backup failed.';
        setVaultError(errMsg);
        await loadVaultState();
        setStatusBanner(
          `Imported ${items.length} student marksheet(s), but automatic Vault backup failed: ${errMsg}`
        );
        return;
      }
    }

    setStatusBanner(`Imported and published ${items.length} student marksheet(s).`);
  };

  const handleExportCsv = () => {
    const header =
      'grNumber,rollNumber,studentName,studentNameHi,dateOfBirth,className,division,academicYear,examName,examNameHi,medium,subjects,remarks';
    const rows = filteredRecords.map((rec) => {
      const subjStr = rec.subjects
        .map(
          (s) =>
            `${s.subjectCode}:${s.subjectName}:${s.subjectNameHi}:${s.maxMarks}:${s.passingMarks}:${s.obtainedMarks}`
        )
        .join(';');
      return [
        rec.grNumber,
        rec.rollNumber,
        `"${rec.studentName.replace(/"/g, '""')}"`,
        `"${rec.studentNameHi.replace(/"/g, '""')}"`,
        rec.dateOfBirth,
        rec.className,
        rec.division,
        rec.academicYear,
        `"${rec.examName.replace(/"/g, '""')}"`,
        `"${rec.examNameHi.replace(/"/g, '""')}"`,
        rec.medium,
        `"${subjStr}"`,
        `"${rec.remarks.replace(/"/g, '""')}"`,
      ].join(',');
    });

    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shanti_school_marksheets_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (previewRecord) {
    const bundle: PublicMarksheetBundle = {
      grNumber: previewRecord.grNumber,
      studentName: previewRecord.studentName,
      studentNameHi: previewRecord.studentNameHi,
      dateOfBirth: previewRecord.dateOfBirth,
      rollNumber: previewRecord.rollNumber,
      className: previewRecord.className,
      division: previewRecord.division,
      academicYear: previewRecord.academicYear,
      medium: previewRecord.medium,
      exams: [
        {
          marksheetId: previewRecord.id,
          examName: previewRecord.examName,
          examNameHi: previewRecord.examNameHi,
          academicYear: previewRecord.academicYear,
          className: previewRecord.className,
          division: previewRecord.division,
          rollNumber: previewRecord.rollNumber,
          subjects: previewRecord.subjects,
          totalMaxMarks: previewRecord.totalMaxMarks,
          totalObtainedMarks: previewRecord.totalObtainedMarks,
          percentage: previewRecord.percentage,
          overallGrade: previewRecord.overallGrade,
          result: previewRecord.result,
          remarks: previewRecord.remarks,
          updatedAt: previewRecord.updatedAtIso,
        },
      ],
    };

    return (
      <MarksheetCertificate
        bundle={bundle}
        t={t}
        lang={lang}
        onSearchAgain={() => setPreviewRecord(null)}
      />
    );
  }

  const unreadNotifCount = useMemo(
    () => countUnreadNotifications(notifications),
    [notifications]
  );

  const handleOpenAdmissionFromNotif = async (notif: AdminNotificationRecord) => {
    setIsNotifOpen(false);
    setLiveAdmissionAlert(null);
    setActiveAdminTab('admissions');
    setSelectedAdmissionId(notif.admissionId);
    if (!notif.isRead) {
      try {
        await markNotificationReadAdmin(notif.notificationId, user.uid);
      } catch {
        // Ignore read update failure
      }
    }
    if (!admissions.some((a) => a.admissionId === notif.admissionId)) {
      await loadAdmissions();
    }
  };

  const handleMarkAllNotifsRead = async () => {
    await markAllNotificationsReadAdmin(notifications, user.uid);
    setLiveAdmissionAlert(null);
  };

  const handleUpdateAdmissionStatus = async (
    record: AdmissionRecord,
    status: AdmissionStatus,
    adminRemarks: string
  ) => {
    const res = await updateAdmissionStatusAdmin({
      record,
      status,
      adminRemarks,
      adminUid: user.uid,
    });
    await loadAdmissions();
    if (status === 'APPROVED') {
      setStatusBanner(
        `Approved ${record.studentName} · Auto-LC ${res.lcNumber} generated & notification prepared for ${record.parentPhone}.`
      );
    } else {
      setStatusBanner(`Updated admission application status to ${status}.`);
    }
  };

  const handleDeleteAdmission = async (record: AdmissionRecord) => {
    await deleteAdmissionAdmin(record);
    await loadAdmissions();
    setStatusBanner(`Deleted admission application for ${record.studentName} (${record.applicationNo}).`);
  };

  const handleDeleteAllAdmissions = async (recordsToDelete: AdmissionRecord[]) => {
    const count = await deleteAllAdmissionsAdmin(recordsToDelete);
    setSelectedAdmissionId(null);
    await loadAdmissions();
    setStatusBanner(`Deleted all ${count} admission application(s).`);
  };

  const handleDeleteNotification = async (notificationId: string) => {
    await deleteNotificationAdmin(notificationId);
    if (liveAdmissionAlert?.notificationId === notificationId) {
      setLiveAdmissionAlert(null);
    }
  };

  const handleDeleteAllNotifications = async () => {
    await deleteAllNotificationsAdmin(notifications);
    setLiveAdmissionAlert(null);
    setIsNotifOpen(false);
  };

  const maxClassStudents = Math.max(
    1,
    ...classOverviews.map((c) => c.studentCount)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-semibold text-amber-700">
            {t.organizationName} · {user.email}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-1">
            {t.dashboardTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.dashboardSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Admission Notification Bell */}
          <div ref={notifDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setIsNotifOpen((prev) => !prev)}
              aria-label={t.adminNotifBellLabel}
              aria-expanded={isNotifOpen}
              className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                unreadNotifCount > 0
                  ? 'border-amber-400 bg-amber-50 hover:bg-amber-100 text-[#0B1F3A]'
                  : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
              }`}
            >
              {unreadNotifCount > 0 ? (
                <BellRing className="w-4 h-4 text-amber-600" />
              ) : (
                <Bell className="w-4 h-4 text-[#0B1F3A]" />
              )}
              <span className="hidden sm:inline">{t.adminNotifBellLabel}</span>
              {unreadNotifCount > 0 && (
                <span className="font-mono tabular-nums px-1.5 py-0.5 rounded bg-[#0B1F3A] text-amber-300 text-[11px] font-bold">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div
                role="region"
                aria-label="Live Admission Notifications"
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-xl shadow-xl z-40 overflow-hidden"
              >
                <div className="px-4 py-3 bg-[#0B1F3A] text-white flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {t.adminNotifBellLabel} ({unreadNotifCount})
                  </span>
                  <div className="flex items-center gap-3">
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllNotifsRead()}
                        className="text-[11px] font-semibold text-slate-200 hover:text-amber-300 underline cursor-pointer"
                      >
                        {t.adminNotifMarkAllRead}
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteAllNotifications()}
                        className="text-[11px] font-semibold text-red-300 hover:text-red-200 underline cursor-pointer"
                      >
                        {t.clearAllBtn}
                      </button>
                    )}
                  </div>
                </div>

                {notifications.length === 0 ? (
                  <p className="p-5 text-xs sm:text-sm text-slate-500 text-center">
                    {t.adminNotifEmpty}
                  </p>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-200">
                    {notifications.map((notif) => (
                      <div
                        key={notif.notificationId}
                        className={`flex items-start gap-2 px-4 py-3 hover:bg-slate-50 transition-colors ${
                          notif.isRead ? 'bg-white' : 'bg-amber-50/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void handleOpenAdmissionFromNotif(notif)}
                          className="flex-1 text-left cursor-pointer min-w-0"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0B1F3A]">
                              {notif.title}
                            </p>
                            {!notif.isRead && (
                              <span className="text-[10px] font-bold text-amber-700 shrink-0">
                                NEW
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {notif.message}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400 mt-1 tabular-nums">
                            {new Date(notif.createdAtIso).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteNotification(notif.notificationId)}
                          aria-label={`Delete notification for ${notif.studentName}`}
                          title={t.deleteAction}
                          className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {activeAdminTab === 'records' && (
            <>
              <button
                type="button"
                onClick={() => setIsCsvOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#0B1F3A]" />
                <span>{t.importCsvBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 text-[#0B1F3A]" />
                <span>{t.exportCsvBtn}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIsAdminsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            <span>{t.manageAdminsBtn}</span>
          </button>

          {activeAdminTab === 'records' && records.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearAllOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs sm:text-sm font-semibold text-red-700 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearAllBtn}</span>
            </button>
          )}

          {activeAdminTab === 'records' && (
            <button
              type="button"
              onClick={() => {
                setEditingRecord(null);
                setDefaultModalClass('Std. 10');
                setIsFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>{t.addMarksheetBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Admin Section Tab Switcher */}
      <div
        role="tablist"
        aria-label="Admin dashboard sections"
        className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-4"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === 'records'}
          onClick={() => setActiveAdminTab('records')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
            activeAdminTab === 'records'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users
            className={`w-4 h-4 ${
              activeAdminTab === 'records' ? 'text-amber-400' : 'text-slate-500'
            }`}
          />
          <span>
            {t.adminRecordsTab} ({records.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === 'admissions'}
          onClick={() => setActiveAdminTab('admissions')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
            activeAdminTab === 'admissions'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <UserPlus
            className={`w-4 h-4 ${
              activeAdminTab === 'admissions' ? 'text-amber-400' : 'text-amber-600'
            }`}
          />
          <span>
            {t.adminAdmissionsTab} ({admissions.length})
          </span>
          {unreadNotifCount > 0 && (
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-[#0B1F3A] tabular-nums">
              {unreadNotifCount}
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === 'vault'}
          onClick={() => setActiveAdminTab('vault')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
            activeAdminTab === 'vault'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Database
            className={`w-4 h-4 ${
              activeAdminTab === 'vault' ? 'text-amber-400' : 'text-amber-600'
            }`}
          />
          <span>
            {t.vaultTitle} ({vaultBackups.length})
          </span>
          {vaultError && (
            <span
              className="w-2 h-2 rounded-full bg-red-500 shrink-0"
              aria-label="Vault alert"
            />
          )}
        </button>
      </div>

      {liveAdmissionAlert && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <BellRing className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                {t.adminNotifNewBannerTitle}
              </p>
              <p className="text-sm font-bold text-[#0B1F3A] mt-0.5">
                {liveAdmissionAlert.title}
              </p>
              <p className="text-xs text-slate-700 mt-0.5">
                {liveAdmissionAlert.message}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleOpenAdmissionFromNotif(liveAdmissionAlert)}
              className="px-3.5 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold cursor-pointer"
            >
              {t.adminNotifViewAppBtn}
            </button>
            <button
              type="button"
              onClick={() => setLiveAdmissionAlert(null)}
              className="px-3 py-2 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {statusBanner && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 flex items-center justify-between gap-4"
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {activeAdminTab === 'records' ? (
        <>
          {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiTotalStudents}</p>
          <p className="font-mono text-3xl font-bold text-[#0B1F3A] mt-2 tabular-nums">
            {stats.totalStudents}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiTotalMarksheets}</p>
          <p className="font-mono text-3xl font-bold text-[#0B1F3A] mt-2 tabular-nums">
            {stats.totalMarksheets}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiPassRate}</p>
          <p className="font-mono text-3xl font-bold text-emerald-700 mt-2 tabular-nums">
            {stats.passPercentage}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.passedCount} Pass · {stats.failedCount} Fail
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">{t.kpiActiveClasses}</p>
          <p className="font-mono text-3xl font-bold text-amber-700 mt-2 tabular-nums">
            {stats.classWiseStats.length}
          </p>
        </div>
      </div>

      {/* Class-wise Count & Recently Added Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Class-wise Student Count (Std. 1 to Std. 10) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              {t.classWiseTitle} (Std. 1 – 10)
            </h2>
            <Users className="w-4 h-4 text-slate-400" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {classOverviews.map((cls) => {
              const widthPct =
                cls.studentCount > 0
                  ? Math.max(4, Math.round((cls.studentCount / maxClassStudents) * 100))
                  : 0;
              return (
                <div key={cls.className} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0B1F3A]">
                      {cls.className}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {cls.studentCount} {t.studentsCountLabel} · {cls.marksheetCount}{' '}
                      {t.marksheetsCountLabel}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B1F3A] rounded-full transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recently Added & Updated Marksheets */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#0B1F3A] mb-4">
            {t.recentTitle}
          </h2>

          {stats.recentMarksheets.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">{t.recentEmpty}</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {stats.recentMarksheets.map((rec) => (
                <div
                  key={rec.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B1F3A] truncate">
                      {lang === 'hi' && rec.studentNameHi
                        ? rec.studentNameHi
                        : rec.studentName}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      {rec.grNumber} · {rec.className} {rec.division} · {rec.examName}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                      {rec.percentage.toFixed(1)}%
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        rec.result === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {rec.result === 'PASS' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {rec.result}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* One-Click Class & Division Bulk PDF Download (Std. 1 to Std. 10) */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              {t.classBulkPdfTitle} (Std. 1 – Std. 10)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {t.classBulkPdfSubtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {classOverviews.map((cls) => {
            const classKey = `class::${cls.className}`;
            const isClassBusy = downloadingBulkKey === classKey;
            const hasRecords = cls.marksheetCount > 0;
            return (
              <div
                key={cls.className}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 ${
                  hasRecords
                    ? 'border-slate-200 bg-slate-50/70'
                    : 'border-dashed border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-base font-bold text-[#0B1F3A]">
                      {cls.className}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRecord(null);
                        setDefaultModalClass(cls.className);
                        setIsFormOpen(true);
                      }}
                      aria-label={`Upload marksheet for ${cls.className}`}
                      title={`Add marksheet in ${cls.className}`}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-[#0B1F3A] cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-amber-600" />
                      <span>Add</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 font-mono tabular-nums mt-1">
                    {cls.studentCount} {t.studentsCountLabel} · {cls.marksheetCount}{' '}
                    {t.marksheetsCountLabel}
                  </p>

                  {cls.divisions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {cls.divisions.map((divGroup) => {
                        const isDivBusy = downloadingBulkKey === divGroup.key;
                        const divLabel = `${divGroup.className} - Div ${divGroup.division}`;
                        return (
                          <button
                            key={divGroup.key}
                            type="button"
                            disabled={downloadingBulkKey !== null}
                            onClick={() =>
                              handleBulkPdfDownload(
                                divGroup.records,
                                divLabel,
                                divGroup.key
                              )
                            }
                            aria-label={`${t.downloadClassPdfBtn} ${divLabel}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 text-[11px] font-semibold text-[#0B1F3A] cursor-pointer"
                          >
                            {isDivBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin text-amber-700" />
                            ) : (
                              <Download className="w-3 h-3 text-amber-700" />
                            )}
                            <span>
                              Div {divGroup.division} ({divGroup.marksheetCount})
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!hasRecords || downloadingBulkKey !== null}
                  onClick={() =>
                    handleBulkPdfDownload(cls.records, cls.className, classKey)
                  }
                  aria-label={`${t.downloadClassPdfBtn} ${cls.className}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {isClassBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
                  ) : (
                    <Download
                      className={`w-3.5 h-3.5 ${
                        hasRecords ? 'text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  )}
                  <span>
                    {isClassBusy ? t.generatingBulkPdfBtn : t.downloadClassPdfBtn}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Full Marksheets Management Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            {t.allRecordsTitle} ({filteredRecords.length})
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-initial sm:w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="Search student marksheets"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchTablePlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <select
              aria-label="Filter by class"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{t.filterAllClasses}</option>
              {availableClasses.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by division"
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{t.filterAllDivisions}</option>
              {availableDivisions.map((div) => (
                <option key={div} value={div}>
                  Div {div}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by result"
              value={resultFilter}
              onChange={(e) =>
                setResultFilter(e.target.value as 'ALL' | 'PASS' | 'FAIL')
              }
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="ALL">{t.filterAllResults}</option>
              <option value="PASS">PASS</option>
              <option value="FAIL">FAIL</option>
            </select>

            <button
              type="button"
              disabled={filteredRecords.length === 0 || downloadingBulkKey !== null}
              onClick={() => {
                const clsPart = classFilter === 'ALL' ? 'All_Classes' : classFilter;
                const divPart = divisionFilter === 'ALL' ? 'All_Divs' : `Div_${divisionFilter}`;
                handleBulkPdfDownload(
                  filteredRecords,
                  `${clsPart}_${divPart}`,
                  'filtered'
                );
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              {downloadingBulkKey === 'filtered' ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              ) : (
                <Download className="w-4 h-4 text-amber-400" />
              )}
              <span>
                {downloadingBulkKey === 'filtered'
                  ? t.generatingBulkPdfBtn
                  : `${t.downloadFilteredPdfBtn} (${filteredRecords.length})`}
              </span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="py-14 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-5 h-5 animate-spin text-amber-600" />
            <span>Loading examination records...</span>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            {records.length === 0 ? t.recentEmpty : t.noMatchingRecords}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">{t.grNoLabel}</th>
                  <th className="py-3 px-4">{t.studentNameLabel}</th>
                  <th className="py-3 px-4">{t.classDivLabel}</th>
                  <th className="py-3 px-4">{t.examNameLabel}</th>
                  <th className="py-3 px-4">{t.dobFieldLabel}</th>
                  <th className="py-3 px-4 text-right">{t.totalMarksLabel}</th>
                  <th className="py-3 px-4 text-right">{t.percentageLabel}</th>
                  <th className="py-3 px-4 text-center">{t.finalResultLabel}</th>
                  <th className="py-3 px-4 text-right">{t.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecords.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-[#0B1F3A] whitespace-nowrap">
                      {rec.grNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">
                        {lang === 'hi' && rec.studentNameHi
                          ? rec.studentNameHi
                          : rec.studentName}
                      </p>
                      <p className="text-xs text-slate-500 font-mono">
                        Roll: {rec.rollNumber}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                      {rec.className} — {rec.division}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-800">{rec.examName}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {rec.academicYear}
                      </p>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDisplayDate(rec.dateOfBirth, lang)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-slate-800">
                      {rec.totalObtainedMarks} / {rec.totalMaxMarks}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-[#0B1F3A]">
                      {rec.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          rec.result === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {rec.result === 'PASS' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {rec.result}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewRecord(rec)}
                          aria-label={`${t.viewAction} ${rec.studentName}`}
                          title={t.viewAction}
                          className="p-1.5 rounded-md text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRecord(rec);
                            setIsFormOpen(true);
                          }}
                          aria-label={`${t.editAction} ${rec.studentName}`}
                          title={t.editAction}
                          className="p-1.5 rounded-md text-slate-600 hover:text-amber-700 hover:bg-amber-50 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rec)}
                          aria-label={`${t.deleteAction} ${rec.studentName}`}
                          title={t.deleteAction}
                          className="p-1.5 rounded-md text-slate-600 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </>
      ) : activeAdminTab === 'admissions' ? (
        <AdmissionsAdminPanel
          t={t}
          lang={lang}
          admissions={admissions}
          isLoading={isLoadingAdmissions}
          selectedAdmissionId={selectedAdmissionId}
          onSelectAdmissionId={setSelectedAdmissionId}
          onRefresh={loadAdmissions}
          onUpdateStatus={handleUpdateAdmissionStatus}
          onDeleteAdmission={handleDeleteAdmission}
          onDeleteAllAdmissions={handleDeleteAllAdmissions}
        />
      ) : (
        /* School Data Vault — Separate Dedicated Tab */
        <SchoolDataVault
          t={t}
          lang={lang}
          adminUid={user.uid}
          adminEmail={user.email || 'admin@shantischool'}
          liveRecordCount={records.length}
          backups={vaultBackups}
          schedule={vaultSchedule}
          auditLogs={vaultAuditLogs}
          isLoadingVault={isLoadingVault}
          vaultError={vaultError}
          onRefreshVault={loadVaultState}
          onAfterRestore={loadMarksheets}
        />
      )}

      {/* Modals */}
      <MarksheetFormModal
        isOpen={isFormOpen}
        editingRecord={editingRecord}
        defaultClassName={defaultModalClass}
        t={t}
        onClose={() => {
          setIsFormOpen(false);
          setEditingRecord(null);
        }}
        onSubmit={handleSaveMarksheet}
      />

      <CsvImportModal
        isOpen={isCsvOpen}
        onClose={() => setIsCsvOpen(false)}
        onImportRows={handleImportCsvRows}
      />

      <ManageAdminsModal
        isOpen={isAdminsModalOpen}
        currentUser={user}
        onClose={() => setIsAdminsModalOpen(false)}
      />

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h2 id="delete-dialog-title" className="font-display text-lg font-bold text-[#0B1F3A]">
              {t.confirmDeleteTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-2">{t.confirmDeleteDesc}</p>
            <p className="mt-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800">
              {deleteTarget.studentName} · GR {deleteTarget.grNumber} · {deleteTarget.examName}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
              >
                {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t.confirmDeleteBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Confirmation Dialog */}
      {isClearAllOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-all-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
            <h2 id="clear-all-dialog-title" className="font-display text-lg font-bold text-[#0B1F3A]">
              {t.confirmClearAllTitle}
            </h2>
            <p className="text-sm text-slate-600 mt-2">{t.confirmClearAllDesc}</p>
            <p className="mt-3 text-xs font-mono bg-red-50 border border-red-200 rounded-lg px-3 py-2 text-red-800">
              {records.length} marksheet record(s) will be permanently deleted.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsClearAllOpen(false)}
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
