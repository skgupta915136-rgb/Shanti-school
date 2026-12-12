import { SCHOOL_CLASSES } from '../data/schoolConstants';
import type {
  MarksheetRecord,
  RestoreMode,
  VaultArchivePayload,
  VaultBackupRecord,
  VaultDashboardSummary,
  VaultMatchedStudentRecord,
  VaultScheduleRecord,
} from '../types/marksheet';

export const VAULT_RETENTION_YEARS = 1;
export const DEFAULT_AUTO_BACKUP_HOURS = 24;
export const DEFAULT_BATCH_BACKUP_THRESHOLD = 5;
export const MAX_ENCRYPTED_PAYLOAD_BYTES = 850000;

export function computeRetentionUntilIso(
  createdAtIso: string,
  years = VAULT_RETENTION_YEARS
): string {
  const d = new Date(createdAtIso);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid backup timestamp for retention calculation.');
  }
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString();
}

export function computeNextScheduleIso(
  fromIso: string,
  frequencyHours = DEFAULT_AUTO_BACKUP_HOURS
): string {
  const d = new Date(fromIso);
  if (Number.isNaN(d.getTime())) {
    throw new Error('Invalid reference timestamp for schedule calculation.');
  }
  return new Date(d.getTime() + frequencyHours * 60 * 60 * 1000).toISOString();
}

export function isDailyBackupDue(
  schedule: VaultScheduleRecord | null,
  nowIso = new Date().toISOString()
): boolean {
  if (!schedule) return true;
  if (!schedule.lastSuccessfulBackupAtIso) return true;
  if (!schedule.nextScheduledBackupAtIso) return true;

  const nowMs = new Date(nowIso).getTime();
  const nextMs = new Date(schedule.nextScheduledBackupAtIso).getTime();
  if (Number.isNaN(nextMs)) return true;

  return nowMs >= nextMs;
}

export function isBackupExpired(
  backup: Pick<VaultBackupRecord, 'createdAtIso'>,
  nowIso = new Date().toISOString(),
  retentionYears = VAULT_RETENTION_YEARS
): boolean {
  const createdMs = new Date(backup.createdAtIso).getTime();
  const nowMs = new Date(nowIso).getTime();
  if (Number.isNaN(createdMs) || Number.isNaN(nowMs)) return false;

  const expiryIso = computeRetentionUntilIso(backup.createdAtIso, retentionYears);
  const expiryMs = new Date(expiryIso).getTime();
  return !Number.isNaN(expiryMs) && nowMs >= expiryMs;
}

export function findExpiredBackups(
  backups: VaultBackupRecord[],
  nowIso = new Date().toISOString(),
  retentionYears = VAULT_RETENTION_YEARS
): VaultBackupRecord[] {
  return backups.filter((b) => isBackupExpired(b, nowIso, retentionYears));
}

export function buildBackupRollups(records: MarksheetRecord[]): {
  totalStudents: number;
  totalMarksheets: number;
  academicYears: string[];
  classCounts: Record<string, number>;
  yearCounts: Record<string, number>;
} {
  const uniqueGrs = new Set<string>();
  const classCounts: Record<string, number> = {};
  const yearCounts: Record<string, number> = {};

  for (const cls of SCHOOL_CLASSES) {
    classCounts[cls] = 0;
  }

  for (const rec of records) {
    uniqueGrs.add(rec.grNumber.trim().toUpperCase());

    const clsKey = rec.className.trim() || 'Other';
    classCounts[clsKey] = (classCounts[clsKey] ?? 0) + 1;

    const yrKey = rec.academicYear.trim() || 'Unknown';
    yearCounts[yrKey] = (yearCounts[yrKey] ?? 0) + 1;
  }

  const academicYears = Object.keys(yearCounts).sort((a, b) => b.localeCompare(a));

  return {
    totalStudents: uniqueGrs.size,
    totalMarksheets: records.length,
    academicYears,
    classCounts,
    yearCounts,
  };
}

export function buildVaultDashboardSummary(
  backups: VaultBackupRecord[],
  schedule: VaultScheduleRecord | null
): VaultDashboardSummary {
  const verifiedBackups = backups.filter((b) => b.status === 'VERIFIED');
  const latest = verifiedBackups[0] ?? backups[0] ?? null;

  const yearBreakdown = latest
    ? Object.entries(latest.yearCounts ?? {})
        .map(([academicYear, count]) => ({ academicYear, count }))
        .sort((a, b) => b.academicYear.localeCompare(a.academicYear))
    : [];

  const classBreakdown = SCHOOL_CLASSES.map((className) => ({
    className,
    count: latest?.classCounts?.[className] ?? 0,
  }));

  return {
    totalArchivedStudents: latest?.totalStudents ?? 0,
    totalBackupFiles: backups.length,
    lastBackupAtIso:
      schedule?.lastSuccessfulBackupAtIso || latest?.createdAtIso || null,
    nextScheduledBackupAtIso: schedule?.nextScheduledBackupAtIso || null,
    academicYearBreakdown: yearBreakdown,
    classBreakdown,
  };
}

export function parseAndValidateArchivePayload(jsonText: string): VaultArchivePayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Decrypted backup payload is not valid JSON.');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Invalid backup archive structure.');
  }

  const obj = parsed as Partial<VaultArchivePayload>;
  if (!Array.isArray(obj.records) || typeof obj.backupId !== 'string') {
    throw new Error('Backup archive is missing required records metadata.');
  }

  return obj as VaultArchivePayload;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeArchiveToCsv(records: MarksheetRecord[]): string {
  const header = [
    'recordId',
    'grNumber',
    'rollNumber',
    'studentName',
    'studentNameHi',
    'dateOfBirth',
    'className',
    'division',
    'academicYear',
    'examName',
    'examNameHi',
    'medium',
    'subjects',
    'totalMaxMarks',
    'totalObtainedMarks',
    'percentage',
    'overallGrade',
    'result',
    'remarks',
    'updatedAtIso',
  ].join(',');

  const rows = records.map((rec) => {
    const subjStr = rec.subjects
      .map(
        (s) =>
          `${s.subjectCode}:${s.subjectName}:${s.subjectNameHi}:${s.maxMarks}:${s.passingMarks}:${s.obtainedMarks}:${s.grade}:${s.status}`
      )
      .join(';');

    return [
      rec.id,
      rec.grNumber,
      rec.rollNumber,
      rec.studentName,
      rec.studentNameHi,
      rec.dateOfBirth,
      rec.className,
      rec.division,
      rec.academicYear,
      rec.examName,
      rec.examNameHi,
      rec.medium,
      subjStr,
      rec.totalMaxMarks,
      rec.totalObtainedMarks,
      rec.percentage,
      rec.overallGrade,
      rec.result,
      rec.remarks,
      rec.updatedAtIso,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows].join('\n');
}

export interface PlannedRestoreAction {
  record: MarksheetRecord;
  action: 'create' | 'update' | 'skip';
  existingCreatedBy?: string;
  existingCreatedAtIso?: string;
}

export function planRestoreOperations(
  backupRecords: MarksheetRecord[],
  existingLiveRecords: MarksheetRecord[],
  mode: RestoreMode
): PlannedRestoreAction[] {
  const liveById = new Map<string, MarksheetRecord>();
  for (const live of existingLiveRecords) {
    liveById.set(live.id, live);
  }

  return backupRecords.map((rec) => {
    const existing = liveById.get(rec.id);
    if (!existing) {
      return { record: rec, action: 'create' };
    }
    if (mode === 'missing_only') {
      return { record: rec, action: 'skip' };
    }
    return {
      record: rec,
      action: 'update',
      existingCreatedBy: existing.createdBy,
      existingCreatedAtIso: existing.createdAtIso,
    };
  });
}

export function filterArchiveRecords(
  records: MarksheetRecord[],
  criteria: {
    grNumber?: string;
    dateOfBirth?: string;
    className?: string;
  }
): MarksheetRecord[] {
  const normGr = (criteria.grNumber ?? '').trim().toUpperCase();
  const normDob = (criteria.dateOfBirth ?? '').trim();
  const normClass = (criteria.className ?? '').trim();

  return records.filter((rec) => {
    if (normGr && rec.grNumber.trim().toUpperCase() !== normGr) {
      return false;
    }
    if (normDob && rec.dateOfBirth.trim() !== normDob) {
      return false;
    }
    if (normClass && normClass !== 'ALL' && rec.className.trim() !== normClass) {
      return false;
    }
    return true;
  });
}

export function searchStudentAcrossDecryptedBackups(
  decryptedBackups: Array<{
    backupId: string;
    createdAtIso: string;
    records: MarksheetRecord[];
  }>,
  criteria: {
    grNumber?: string;
    dateOfBirth?: string;
    className?: string;
  }
): VaultMatchedStudentRecord[] {
  const seen = new Set<string>();
  const matches: VaultMatchedStudentRecord[] = [];

  for (const bkp of decryptedBackups) {
    const filtered = filterArchiveRecords(bkp.records, criteria);
    for (const rec of filtered) {
      const versionKey = `${rec.id}|${rec.updatedAtIso}|${rec.totalObtainedMarks}`;
      if (seen.has(versionKey)) continue;
      seen.add(versionKey);
      matches.push({
        backupId: bkp.backupId,
        backupCreatedAtIso: bkp.createdAtIso,
        record: rec,
      });
    }
  }

  return matches;
}
