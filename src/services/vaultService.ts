import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  Language,
  MarksheetRecord,
  RestoreMode,
  RestoreResult,
  VaultArchivePayload,
  VaultAuditAction,
  VaultAuditLogRecord,
  VaultBackupRecord,
  VaultMatchedStudentRecord,
  VaultScheduleRecord,
  VaultTriggerType,
} from '../types/marksheet';
import { downloadClassMarksheetsPdf } from '../utils/pdfGenerator';
import {
  decryptVaultJson,
  encryptVaultJson,
  generateSafeDocId,
  generateVaultKeySeedB64,
} from '../utils/vaultCrypto';
import {
  buildBackupRollups,
  computeNextScheduleIso,
  computeRetentionUntilIso,
  DEFAULT_AUTO_BACKUP_HOURS,
  DEFAULT_BATCH_BACKUP_THRESHOLD,
  findExpiredBackups,
  isDailyBackupDue,
  MAX_ENCRYPTED_PAYLOAD_BYTES,
  parseAndValidateArchivePayload,
  planRestoreOperations,
  searchStudentAcrossDecryptedBackups,
  serializeArchiveToCsv,
  VAULT_RETENTION_YEARS,
} from '../utils/vaultLogic';
import {
  fetchAllMarksheetsForBackupAdmin,
  restoreMarksheetsFromPlanAdmin,
} from './marksheetService';

const VAULT_SETTINGS_COL = 'vault_settings';
const VAULT_BACKUPS_COL = 'vault_backups';
const VAULT_SCHEDULE_COL = 'vault_schedule';
const VAULT_AUDIT_COL = 'vault_audit_logs';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function safeEmail(email: string | null | undefined): string {
  const cleaned = (email ?? '').trim();
  return cleaned.length >= 3 ? cleaned.slice(0, 160) : 'admin@shantischool';
}

export async function recordVaultAuditLogAdmin(params: {
  action: VaultAuditAction;
  backupId: string;
  actorUid: string;
  actorEmail: string;
  details: string;
}): Promise<void> {
  const logId = generateSafeDocId('log');
  const createdAtIso = new Date().toISOString();
  const path = `${VAULT_AUDIT_COL}/${logId}`;

  try {
    await setDoc(doc(db, VAULT_AUDIT_COL, logId), {
      logId,
      action: params.action,
      backupId: params.backupId.slice(0, 128),
      actorUid: params.actorUid,
      actorEmail: safeEmail(params.actorEmail),
      details: params.details.slice(0, 400) || params.action,
      createdAtIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function ensureVaultKeySeedAdmin(
  adminUid: string,
  adminEmail: string
): Promise<string> {
  const settingsRef = doc(db, VAULT_SETTINGS_COL, 'primary');
  const path = `${VAULT_SETTINGS_COL}/primary`;

  try {
    const snap = await getDoc(settingsRef);
    if (snap.exists()) {
      const seed = snap.data().vaultKeySeedB64;
      if (typeof seed === 'string' && seed.length >= 32) {
        return seed;
      }
    }

    const newSeed = generateVaultKeySeedB64();
    await setDoc(settingsRef, {
      settingId: 'primary',
      vaultKeySeedB64: newSeed,
      algorithm: 'AES-256-GCM+HKDF-SHA256',
      retentionYears: VAULT_RETENTION_YEARS,
      createdBy: adminUid,
      createdAt: serverTimestamp(),
    });

    await recordVaultAuditLogAdmin({
      action: 'VAULT_INITIALIZED',
      backupId: '',
      actorUid: adminUid,
      actorEmail: adminEmail,
      details: 'Initialized 256-bit AES-GCM vault key seed and 1-year auto-expiry retention policy metadata.',
    });

    return newSeed;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchVaultStateAdmin(): Promise<{
  backups: VaultBackupRecord[];
  schedule: VaultScheduleRecord | null;
  auditLogs: VaultAuditLogRecord[];
}> {
  try {
    const [backupsSnap, scheduleSnap, logsSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, VAULT_BACKUPS_COL),
          orderBy('createdAt', 'desc'),
          limit(100)
        )
      ),
      getDoc(doc(db, VAULT_SCHEDULE_COL, 'daily')),
      getDocs(
        query(
          collection(db, VAULT_AUDIT_COL),
          orderBy('createdAt', 'desc'),
          limit(100)
        )
      ),
    ]);

    const backups: VaultBackupRecord[] = backupsSnap.docs.map((d) => {
      const data = d.data();
      return {
        backupId: String(data.backupId ?? d.id),
        triggerType: data.triggerType ?? 'MANUAL',
        status: data.status ?? 'VERIFIED',
        encryptionAlgorithm: String(data.encryptionAlgorithm ?? 'AES-256-GCM'),
        ivB64: String(data.ivB64 ?? ''),
        checksumSha256: String(data.checksumSha256 ?? ''),
        encryptedPayloadB64: String(data.encryptedPayloadB64 ?? ''),
        totalStudents: Number(data.totalStudents ?? 0),
        totalMarksheets: Number(data.totalMarksheets ?? 0),
        academicYears: Array.isArray(data.academicYears) ? data.academicYears : [],
        classCounts: (data.classCounts as Record<string, number>) ?? {},
        yearCounts: (data.yearCounts as Record<string, number>) ?? {},
        retentionYears: Number(data.retentionYears ?? VAULT_RETENTION_YEARS),
        retentionUntilIso: String(data.retentionUntilIso ?? ''),
        storageTarget: String(data.storageTarget ?? 'firestore_immutable_vault'),
        storageRetentionLockVerified: Boolean(data.storageRetentionLockVerified),
        notes: String(data.notes ?? ''),
        createdBy: String(data.createdBy ?? ''),
        createdByEmail: String(data.createdByEmail ?? ''),
        createdAtIso: String(data.createdAtIso ?? timestampToIso(data.createdAt)),
      };
    });

    let schedule: VaultScheduleRecord | null = null;
    if (scheduleSnap.exists()) {
      const sd = scheduleSnap.data();
      schedule = {
        scheduleId: String(sd.scheduleId ?? 'daily'),
        frequencyHours: Number(sd.frequencyHours ?? DEFAULT_AUTO_BACKUP_HOURS),
        batchThreshold: Number(sd.batchThreshold ?? DEFAULT_BATCH_BACKUP_THRESHOLD),
        lastBackupId: String(sd.lastBackupId ?? ''),
        lastSuccessfulBackupAtIso: String(sd.lastSuccessfulBackupAtIso ?? ''),
        lastAutoAttemptAtIso: String(sd.lastAutoAttemptAtIso ?? ''),
        nextScheduledBackupAtIso: String(sd.nextScheduledBackupAtIso ?? ''),
        lastStatus: sd.lastStatus ?? 'IDLE',
        lastTriggerType: sd.lastTriggerType ?? 'NONE',
        lastErrorMessage: String(sd.lastErrorMessage ?? ''),
        updatedBy: String(sd.updatedBy ?? ''),
        updatedAtIso: timestampToIso(sd.updatedAt),
      };
    }

    const auditLogs: VaultAuditLogRecord[] = logsSnap.docs.map((d) => {
      const ld = d.data();
      return {
        logId: String(ld.logId ?? d.id),
        action: ld.action,
        backupId: String(ld.backupId ?? ''),
        actorUid: String(ld.actorUid ?? ''),
        actorEmail: String(ld.actorEmail ?? ''),
        details: String(ld.details ?? ''),
        createdAtIso: String(ld.createdAtIso ?? timestampToIso(ld.createdAt)),
      };
    });

    return { backups, schedule, auditLogs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, VAULT_BACKUPS_COL);
  }
}

async function upsertVaultScheduleAdmin(params: {
  lastBackupId: string;
  lastSuccessfulBackupAtIso: string;
  lastAutoAttemptAtIso: string;
  nextScheduledBackupAtIso: string;
  lastStatus: 'IDLE' | 'SUCCESS' | 'FAILED';
  lastTriggerType: 'NONE' | VaultTriggerType;
  lastErrorMessage: string;
  adminUid: string;
}): Promise<void> {
  const scheduleRef = doc(db, VAULT_SCHEDULE_COL, 'daily');
  await setDoc(scheduleRef, {
    scheduleId: 'daily',
    frequencyHours: DEFAULT_AUTO_BACKUP_HOURS,
    batchThreshold: DEFAULT_BATCH_BACKUP_THRESHOLD,
    lastBackupId: params.lastBackupId.slice(0, 128),
    lastSuccessfulBackupAtIso: params.lastSuccessfulBackupAtIso.slice(0, 40),
    lastAutoAttemptAtIso: params.lastAutoAttemptAtIso.slice(0, 40),
    nextScheduledBackupAtIso: params.nextScheduledBackupAtIso.slice(0, 40),
    lastStatus: params.lastStatus,
    lastTriggerType: params.lastTriggerType,
    lastErrorMessage: params.lastErrorMessage.slice(0, 300),
    updatedBy: params.adminUid,
    updatedAt: serverTimestamp(),
  });
}

export async function createVaultBackupAdmin(params: {
  triggerType: VaultTriggerType;
  adminUid: string;
  adminEmail: string;
  notes?: string;
}): Promise<VaultBackupRecord> {
  const attemptIso = new Date().toISOString();
  const backupId = generateSafeDocId('bkp');

  try {
    const [records, seed] = await Promise.all([
      fetchAllMarksheetsForBackupAdmin(),
      ensureVaultKeySeedAdmin(params.adminUid, params.adminEmail),
    ]);

    const rollup = buildBackupRollups(records);
    const retentionUntilIso = computeRetentionUntilIso(attemptIso, VAULT_RETENTION_YEARS);

    const archivePayload: VaultArchivePayload = {
      schemaVersion: 1,
      schoolName: 'SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL',
      backupId,
      triggerType: params.triggerType,
      createdAtIso: attemptIso,
      retentionYears: VAULT_RETENTION_YEARS,
      retentionUntilIso,
      totalStudents: rollup.totalStudents,
      totalMarksheets: rollup.totalMarksheets,
      records,
    };

    const plaintextJson = JSON.stringify(archivePayload);
    const encrypted = await encryptVaultJson(
      plaintextJson,
      seed,
      backupId,
      attemptIso
    );

    if (encrypted.encryptedPayloadB64.length > MAX_ENCRYPTED_PAYLOAD_BYTES) {
      throw new Error(
        `Archive encrypted payload (${encrypted.encryptedPayloadB64.length} bytes) exceeds Firestore single-document vault limit.`
      );
    }

    const cleanEmail = safeEmail(params.adminEmail);
    const cleanNotes = (params.notes ?? '').trim().slice(0, 240);

    const backupDoc = {
      backupId,
      triggerType: params.triggerType,
      status: 'VERIFIED' as const,
      encryptionAlgorithm: encrypted.encryptionAlgorithm,
      ivB64: encrypted.ivB64,
      checksumSha256: encrypted.checksumSha256,
      encryptedPayloadB64: encrypted.encryptedPayloadB64,
      totalStudents: rollup.totalStudents,
      totalMarksheets: rollup.totalMarksheets,
      academicYears: rollup.academicYears.slice(0, 20),
      classCounts: rollup.classCounts,
      yearCounts: rollup.yearCounts,
      retentionYears: VAULT_RETENTION_YEARS,
      retentionUntilIso,
      storageTarget: 'firestore_immutable_vault',
      storageRetentionLockVerified: false,
      notes: cleanNotes,
      createdBy: params.adminUid,
      createdByEmail: cleanEmail,
      createdAtIso: attemptIso,
    };

    await setDoc(doc(db, VAULT_BACKUPS_COL, backupId), {
      ...backupDoc,
      createdAt: serverTimestamp(),
      expiresAt: Timestamp.fromDate(new Date(retentionUntilIso)),
    });

    const nextScheduleIso = computeNextScheduleIso(
      attemptIso,
      DEFAULT_AUTO_BACKUP_HOURS
    );

    await upsertVaultScheduleAdmin({
      lastBackupId: backupId,
      lastSuccessfulBackupAtIso: attemptIso,
      lastAutoAttemptAtIso: attemptIso,
      nextScheduledBackupAtIso: nextScheduleIso,
      lastStatus: 'SUCCESS',
      lastTriggerType: params.triggerType,
      lastErrorMessage: '',
      adminUid: params.adminUid,
    });

    const auditAction: VaultAuditAction =
      params.triggerType === 'AUTO_DAILY'
        ? 'AUTO_DAILY_BACKUP'
        : params.triggerType === 'AUTO_BATCH'
        ? 'AUTO_BATCH_BACKUP'
        : 'BACKUP_CREATED';

    await recordVaultAuditLogAdmin({
      action: auditAction,
      backupId,
      actorUid: params.adminUid,
      actorEmail: cleanEmail,
      details: `${params.triggerType} backup created (${rollup.totalStudents} students, ${rollup.totalMarksheets} marksheets, 1-year auto-expiry on ${retentionUntilIso.slice(0, 10)}).`,
    });

    return backupDoc;
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown backup failure';
    try {
      const existingScheduleSnap = await getDoc(doc(db, VAULT_SCHEDULE_COL, 'daily'));
      const prevSuccess = existingScheduleSnap.exists()
        ? String(existingScheduleSnap.data().lastSuccessfulBackupAtIso ?? '')
        : '';
      const prevBackupId = existingScheduleSnap.exists()
        ? String(existingScheduleSnap.data().lastBackupId ?? '')
        : '';

      await upsertVaultScheduleAdmin({
        lastBackupId: prevBackupId,
        lastSuccessfulBackupAtIso: prevSuccess,
        lastAutoAttemptAtIso: attemptIso,
        nextScheduledBackupAtIso: computeNextScheduleIso(attemptIso, 1),
        lastStatus: 'FAILED',
        lastTriggerType: params.triggerType,
        lastErrorMessage: errMsg,
        adminUid: params.adminUid,
      });

      await recordVaultAuditLogAdmin({
        action: 'BACKUP_FAILED',
        backupId,
        actorUid: params.adminUid,
        actorEmail: params.adminEmail,
        details: `${params.triggerType} backup failed: ${errMsg}`,
      });
    } catch {
      // Ignore secondary logging failure
    }
    throw err;
  }
}

export async function purgeExpiredVaultBackupsAdmin(params: {
  adminUid: string;
  adminEmail: string;
  backups?: VaultBackupRecord[];
}): Promise<{ deletedCount: number; deletedBackupIds: string[] }> {
  const backupsToCheck =
    params.backups ?? (await fetchVaultStateAdmin()).backups;
  const expired = findExpiredBackups(backupsToCheck);
  if (expired.length === 0) {
    return { deletedCount: 0, deletedBackupIds: [] };
  }

  const deletedBackupIds: string[] = [];
  for (const bkp of expired) {
    try {
      await deleteDoc(doc(db, VAULT_BACKUPS_COL, bkp.backupId));
      deletedBackupIds.push(bkp.backupId);
    } catch {
      // Firestore rule enforces strict >=365 days from server createdAt
    }
  }

  if (deletedBackupIds.length > 0) {
    await recordVaultAuditLogAdmin({
      action: 'BACKUP_EXPIRED_PURGED',
      backupId: deletedBackupIds[0],
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      details: `Auto-deleted ${deletedBackupIds.length} expired backup(s) older than 1 year: ${deletedBackupIds.join(', ').slice(0, 260)}.`,
    });
  }

  return {
    deletedCount: deletedBackupIds.length,
    deletedBackupIds,
  };
}

export async function runDailyAutoBackupIfDueAdmin(params: {
  adminUid: string;
  adminEmail: string;
  liveRecordCount: number;
}): Promise<{
  executed: boolean;
  purgedCount: number;
  backup?: VaultBackupRecord;
  error?: string;
}> {
  let purgedCount = 0;
  try {
    const purgeResult = await purgeExpiredVaultBackupsAdmin({
      adminUid: params.adminUid,
      adminEmail: params.adminEmail,
    });
    purgedCount = purgeResult.deletedCount;
  } catch {
    // Non-fatal cleanup skip
  }

  if (params.liveRecordCount === 0) {
    return { executed: false, purgedCount };
  }

  try {
    const scheduleSnap = await getDoc(doc(db, VAULT_SCHEDULE_COL, 'daily'));
    const schedule: VaultScheduleRecord | null = scheduleSnap.exists()
      ? {
          scheduleId: String(scheduleSnap.data().scheduleId ?? 'daily'),
          frequencyHours: Number(scheduleSnap.data().frequencyHours ?? 24),
          batchThreshold: Number(scheduleSnap.data().batchThreshold ?? 5),
          lastBackupId: String(scheduleSnap.data().lastBackupId ?? ''),
          lastSuccessfulBackupAtIso: String(
            scheduleSnap.data().lastSuccessfulBackupAtIso ?? ''
          ),
          lastAutoAttemptAtIso: String(scheduleSnap.data().lastAutoAttemptAtIso ?? ''),
          nextScheduledBackupAtIso: String(
            scheduleSnap.data().nextScheduledBackupAtIso ?? ''
          ),
          lastStatus: scheduleSnap.data().lastStatus ?? 'IDLE',
          lastTriggerType: scheduleSnap.data().lastTriggerType ?? 'NONE',
          lastErrorMessage: String(scheduleSnap.data().lastErrorMessage ?? ''),
          updatedBy: String(scheduleSnap.data().updatedBy ?? ''),
          updatedAtIso: timestampToIso(scheduleSnap.data().updatedAt),
        }
      : null;

    if (!isDailyBackupDue(schedule)) {
      return { executed: false, purgedCount };
    }

    const backup = await createVaultBackupAdmin({
      triggerType: 'AUTO_DAILY',
      adminUid: params.adminUid,
      adminEmail: params.adminEmail,
      notes: 'Automatic scheduled 24-hour backup.',
    });
    return { executed: true, purgedCount, backup };
  } catch (err) {
    return {
      executed: false,
      purgedCount,
      error: err instanceof Error ? err.message : 'Scheduled daily backup failed.',
    };
  }
}

async function getVaultKeySeedAdmin(): Promise<string> {
  const settingsSnap = await getDoc(doc(db, VAULT_SETTINGS_COL, 'primary'));
  if (!settingsSnap.exists()) {
    throw new Error('Vault encryption configuration is missing.');
  }

  const seed = String(settingsSnap.data().vaultKeySeedB64 ?? '');
  if (!seed) {
    throw new Error('Vault key seed could not be loaded.');
  }
  return seed;
}

async function decryptArchiveWithSeed(
  backup: VaultBackupRecord,
  seed: string
): Promise<VaultArchivePayload> {
  const plaintextJson = await decryptVaultJson(
    backup.encryptedPayloadB64,
    backup.ivB64,
    backup.checksumSha256,
    seed,
    backup.backupId,
    backup.createdAtIso
  );

  return parseAndValidateArchivePayload(plaintextJson);
}

export async function decryptArchiveBackupAdmin(
  backup: VaultBackupRecord
): Promise<VaultArchivePayload> {
  const seed = await getVaultKeySeedAdmin();
  return decryptArchiveWithSeed(backup, seed);
}

export async function downloadVaultBackupAdmin(params: {
  backup: VaultBackupRecord;
  format: 'pdf' | 'csv' | 'json';
  adminUid: string;
  adminEmail: string;
  lang?: Language;
}): Promise<void> {
  const archive = await decryptArchiveBackupAdmin(params.backup);
  const dateTag = params.backup.createdAtIso.slice(0, 10);

  if (params.format === 'pdf') {
    if (archive.records.length === 0) {
      throw new Error('This backup does not contain any marksheet records.');
    }
    await downloadClassMarksheetsPdf(
      archive.records,
      `Vault_Archive_${dateTag}`,
      params.lang ?? 'en'
    );
    await recordVaultAuditLogAdmin({
      action: 'DOWNLOAD_PDF',
      backupId: params.backup.backupId,
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      details: `Downloaded marksheet PDF archive (${archive.records.length} marksheet records).`,
    });
    return;
  }

  let blob: Blob;
  let filename: string;

  if (params.format === 'json') {
    blob = new Blob([JSON.stringify(archive, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    filename = `shanti_school_vault_${dateTag}_${params.backup.backupId}.json`;
  } else {
    const csvContent = serializeArchiveToCsv(archive.records);
    blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    filename = `shanti_school_vault_${dateTag}_${params.backup.backupId}.csv`;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);

  await recordVaultAuditLogAdmin({
    action: params.format === 'json' ? 'DOWNLOAD_JSON' : 'DOWNLOAD_CSV',
    backupId: params.backup.backupId,
    actorUid: params.adminUid,
    actorEmail: params.adminEmail,
    details: `Downloaded verified ${params.format.toUpperCase()} archive (${archive.records.length} marksheet records).`,
  });
}

export async function restoreVaultBackupAdmin(params: {
  backup: VaultBackupRecord;
  mode: RestoreMode;
  adminUid: string;
  adminEmail: string;
}): Promise<RestoreResult> {
  try {
    const archive = await decryptArchiveBackupAdmin(params.backup);
    const liveRecords = await fetchAllMarksheetsForBackupAdmin();
    const plans = planRestoreOperations(archive.records, liveRecords, params.mode);
    const counts = await restoreMarksheetsFromPlanAdmin(plans, params.adminUid);

    await recordVaultAuditLogAdmin({
      action: 'RESTORE_EXECUTED',
      backupId: params.backup.backupId,
      actorUid: params.adminUid,
      actorEmail: params.adminEmail,
      details: `Restored backup (${params.mode}): ${counts.createdCount} added, ${counts.updatedCount} updated, ${counts.skippedCount} skipped. Unrelated records preserved.`,
    });

    return {
      backupId: params.backup.backupId,
      mode: params.mode,
      ...counts,
      totalInBackup: archive.records.length,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Restore failed';
    try {
      await recordVaultAuditLogAdmin({
        action: 'RESTORE_FAILED',
        backupId: params.backup.backupId,
        actorUid: params.adminUid,
        actorEmail: params.adminEmail,
        details: `Restore failed (${params.mode}): ${errMsg}`,
      });
    } catch {
      // Ignore secondary logging error
    }
    throw err;
  }
}

export async function deleteVaultBackupAdmin(params: {
  backup: VaultBackupRecord;
  adminUid: string;
  adminEmail: string;
}): Promise<void> {
  const path = `${VAULT_BACKUPS_COL}/${params.backup.backupId}`;
  try {
    await deleteDoc(doc(db, VAULT_BACKUPS_COL, params.backup.backupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await recordVaultAuditLogAdmin({
    action: 'BACKUP_DELETED',
    backupId: params.backup.backupId,
    actorUid: params.adminUid,
    actorEmail: params.adminEmail,
    details: `Deleted backup ${params.backup.backupId} (${params.backup.totalStudents} students, ${params.backup.totalMarksheets} marksheets, created ${params.backup.createdAtIso.slice(0, 10)}).`,
  });
}

export async function searchStudentBackupsAdmin(params: {
  backups: VaultBackupRecord[];
  grNumber?: string;
  dateOfBirth?: string;
  className?: string;
}): Promise<VaultMatchedStudentRecord[]> {
  if (params.backups.length === 0) return [];
  const seed = await getVaultKeySeedAdmin();

  const hasSpecificStudentQuery =
    Boolean(params.grNumber?.trim()) || Boolean(params.dateOfBirth?.trim());

  // When browsing a whole class without GR/DOB filter, inspect the latest verified backup first;
  // when searching a specific student (GR/DOB), inspect all backups so deleted historical records are found.
  const targetBackups = hasSpecificStudentQuery
    ? params.backups
    : [params.backups[0]];

  const decryptedList: Array<{
    backupId: string;
    createdAtIso: string;
    records: MarksheetRecord[];
  }> = [];

  for (const bkp of targetBackups) {
    try {
      const payload = await decryptArchiveWithSeed(bkp, seed);
      decryptedList.push({
        backupId: bkp.backupId,
        createdAtIso: bkp.createdAtIso,
        records: payload.records,
      });
    } catch {
      // Skip corrupted/unreadable snapshot and continue searching others
    }
  }

  return searchStudentAcrossDecryptedBackups(decryptedList, {
    grNumber: params.grNumber,
    dateOfBirth: params.dateOfBirth,
    className: params.className,
  });
}

export async function downloadSingleStudentVaultPdfAdmin(params: {
  backupId: string;
  record: MarksheetRecord;
  adminUid: string;
  adminEmail: string;
  lang: Language;
}): Promise<void> {
  await downloadClassMarksheetsPdf(
    [params.record],
    `${params.record.grNumber}_${params.record.className}`,
    params.lang
  );

  await recordVaultAuditLogAdmin({
    action: 'DOWNLOAD_PDF',
    backupId: params.backupId,
    actorUid: params.adminUid,
    actorEmail: params.adminEmail,
    details: `Downloaded archived marksheet PDF for ${params.record.studentName} (GR: ${params.record.grNumber}, ${params.record.className}).`,
  });
}

export async function restoreSingleRecordFromVaultAdmin(params: {
  backupId: string;
  record: MarksheetRecord;
  adminUid: string;
  adminEmail: string;
}): Promise<{ createdCount: number; updatedCount: number }> {
  const liveRecords = await fetchAllMarksheetsForBackupAdmin();
  const plans = planRestoreOperations([params.record], liveRecords, 'upsert_backup');
  const counts = await restoreMarksheetsFromPlanAdmin(plans, params.adminUid);

  await recordVaultAuditLogAdmin({
    action: 'RESTORE_EXECUTED',
    backupId: params.backupId,
    actorUid: params.adminUid,
    actorEmail: params.adminEmail,
    details: `Restored single student from vault: ${params.record.studentName} (GR: ${params.record.grNumber}, ${params.record.className}).`,
  });

  return {
    createdCount: counts.createdCount,
    updatedCount: counts.updatedCount,
  };
}
