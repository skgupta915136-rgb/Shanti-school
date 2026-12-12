import assert from 'node:assert/strict';
import test from 'node:test';
import type { MarksheetRecord, VaultBackupRecord, VaultScheduleRecord } from '../types/marksheet.ts';
import { decryptVaultJson, encryptVaultJson, generateVaultKeySeedB64 } from './vaultCrypto.ts';
import {
  buildBackupRollups,
  buildVaultDashboardSummary,
  computeNextScheduleIso,
  computeRetentionUntilIso,
  filterArchiveRecords,
  findExpiredBackups,
  isBackupExpired,
  isDailyBackupDue,
  planRestoreOperations,
  searchStudentAcrossDecryptedBackups,
  serializeArchiveToCsv,
} from './vaultLogic.ts';

function sampleRecord(overrides: Partial<MarksheetRecord> = {}): MarksheetRecord {
  return {
    id: 'rec_1',
    grNumber: 'SH2026001',
    rollNumber: '12',
    studentName: 'Aarav Sharma',
    studentNameHi: 'आरव शर्मा',
    dateOfBirth: '2011-05-14',
    className: 'Std. 9',
    division: 'A',
    academicYear: '2025-26',
    examName: 'Annual Examination',
    examNameHi: 'वार्षिक परीक्षा',
    medium: 'Hindi',
    lookupHash: 'a'.repeat(64),
    subjects: [
      {
        subjectCode: 'MAT',
        subjectName: 'Mathematics',
        subjectNameHi: 'गणित',
        maxMarks: 100,
        passingMarks: 35,
        obtainedMarks: 88,
        grade: 'A',
        status: 'PASS',
      },
    ],
    totalMaxMarks: 100,
    totalObtainedMarks: 88,
    percentage: 88,
    overallGrade: 'A',
    result: 'PASS',
    remarks: 'Promoted, Excellent',
    createdBy: 'admin_1',
    createdAtIso: '2026-04-01T10:00:00.000Z',
    updatedAtIso: '2026-04-01T10:00:00.000Z',
    ...overrides,
  };
}

test('AES-256-GCM encryption and decryption roundtrip verifies SHA-256 checksum', async () => {
  const seed = generateVaultKeySeedB64();
  const backupId = 'bkp_20261212_053000_ab12';
  const createdAtIso = '2026-12-12T05:30:00.000Z';
  const payload = JSON.stringify({ records: [sampleRecord()] });

  const encrypted = await encryptVaultJson(payload, seed, backupId, createdAtIso);
  assert.equal(encrypted.encryptionAlgorithm, 'AES-256-GCM');
  assert.equal(encrypted.checksumSha256.length, 64);
  assert.ok(encrypted.encryptedPayloadB64.length > 0);

  const decrypted = await decryptVaultJson(
    encrypted.encryptedPayloadB64,
    encrypted.ivB64,
    encrypted.checksumSha256,
    seed,
    backupId,
    createdAtIso
  );
  assert.equal(decrypted, payload);

  await assert.rejects(() =>
    decryptVaultJson(
      encrypted.encryptedPayloadB64,
      encrypted.ivB64,
      '0'.repeat(64),
      seed,
      backupId,
      createdAtIso
    )
  );
});

test('1-year retention date, expiry check, and 24-hour daily schedule calculations', () => {
  assert.equal(
    computeRetentionUntilIso('2026-12-12T05:30:00.000Z', 1),
    '2027-12-12T05:30:00.000Z'
  );

  assert.equal(
    isBackupExpired({ createdAtIso: '2026-12-12T05:30:00.000Z' }, '2027-12-11T05:30:00.000Z'),
    false
  );
  assert.equal(
    isBackupExpired({ createdAtIso: '2026-12-12T05:30:00.000Z' }, '2027-12-12T05:30:00.000Z'),
    true
  );

  const next = computeNextScheduleIso('2026-12-12T05:30:00.000Z', 24);
  assert.equal(next, '2026-12-13T05:30:00.000Z');

  const schedule: VaultScheduleRecord = {
    scheduleId: 'daily',
    frequencyHours: 24,
    batchThreshold: 5,
    lastBackupId: 'bkp_1',
    lastSuccessfulBackupAtIso: '2026-12-12T05:30:00.000Z',
    lastAutoAttemptAtIso: '2026-12-12T05:30:00.000Z',
    nextScheduledBackupAtIso: next,
    lastStatus: 'SUCCESS',
    lastTriggerType: 'AUTO_DAILY',
    lastErrorMessage: '',
    updatedBy: 'admin_1',
    updatedAtIso: '2026-12-12T05:30:00.000Z',
  };

  assert.equal(isDailyBackupDue(schedule, '2026-12-12T12:00:00.000Z'), false);
  assert.equal(isDailyBackupDue(schedule, '2026-12-13T05:30:00.000Z'), true);
});

test('buildBackupRollups and dashboard summary cover Std 1 to 10 and academic years', () => {
  const records = [
    sampleRecord({ id: 'r1', grNumber: 'SH001', className: 'Std. 1', academicYear: '2025-26' }),
    sampleRecord({ id: 'r2', grNumber: 'SH001', className: 'Std. 1', academicYear: '2025-26' }),
    sampleRecord({ id: 'r3', grNumber: 'SH002', className: 'Std. 10', academicYear: '2026-27' }),
  ];

  const rollup = buildBackupRollups(records);
  assert.equal(rollup.totalStudents, 2);
  assert.equal(rollup.totalMarksheets, 3);
  assert.equal(rollup.classCounts['Std. 1'], 2);
  assert.equal(rollup.classCounts['Std. 10'], 1);
  assert.equal(rollup.classCounts['Std. 5'], 0);
  assert.deepEqual(rollup.academicYears, ['2026-27', '2025-26']);

  const mockBackup: VaultBackupRecord = {
    backupId: 'bkp_1',
    triggerType: 'MANUAL',
    status: 'VERIFIED',
    encryptionAlgorithm: 'AES-256-GCM',
    ivB64: 'iv123456789012',
    checksumSha256: 'a'.repeat(64),
    encryptedPayloadB64: 'abc',
    totalStudents: rollup.totalStudents,
    totalMarksheets: rollup.totalMarksheets,
    academicYears: rollup.academicYears,
    classCounts: rollup.classCounts,
    yearCounts: rollup.yearCounts,
    retentionYears: 5,
    retentionUntilIso: '2031-12-12T05:30:00.000Z',
    storageTarget: 'firestore_immutable_vault',
    storageRetentionLockVerified: false,
    notes: '',
    createdBy: 'admin_1',
    createdByEmail: 'admin@test.com',
    createdAtIso: '2026-12-12T05:30:00.000Z',
  };

  const summary = buildVaultDashboardSummary([mockBackup], null);
  assert.equal(summary.totalArchivedStudents, 2);
  assert.equal(summary.totalBackupFiles, 1);
  assert.equal(summary.classBreakdown.length, 10);
  assert.equal(summary.classBreakdown[0].className, 'Std. 1');
  assert.equal(summary.classBreakdown[9].count, 1);

  const expiredList = findExpiredBackups(
    [
      mockBackup,
      { ...mockBackup, backupId: 'bkp_fresh', createdAtIso: '2027-06-01T00:00:00.000Z' },
    ],
    '2027-12-13T00:00:00.000Z'
  );
  assert.equal(expiredList.length, 1);
  assert.equal(expiredList[0].backupId, 'bkp_1');
});

test('planRestoreOperations preserves unrelated records and respects missing_only vs upsert_backup', () => {
  const backupRecords = [
    sampleRecord({ id: 'r1', studentName: 'From Backup 1' }),
    sampleRecord({ id: 'r2', grNumber: 'SH002', studentName: 'Missing From Live' }),
  ];
  const liveRecords = [
    sampleRecord({ id: 'r1', studentName: 'Newer Live Edit', createdBy: 'orig_uid' }),
    sampleRecord({ id: 'r99', grNumber: 'SH099', studentName: 'Unrelated Live Record' }),
  ];

  const missingOnly = planRestoreOperations(backupRecords, liveRecords, 'missing_only');
  assert.equal(missingOnly[0].action, 'skip');
  assert.equal(missingOnly[1].action, 'create');

  const upsert = planRestoreOperations(backupRecords, liveRecords, 'upsert_backup');
  assert.equal(upsert[0].action, 'update');
  assert.equal(upsert[0].existingCreatedBy, 'orig_uid');
  assert.equal(upsert[1].action, 'create');

  const csv = serializeArchiveToCsv(backupRecords);
  assert.ok(csv.includes('"Promoted, Excellent"'));
  assert.ok(csv.includes('SH002'));
});

test('filterArchiveRecords and searchStudentAcrossDecryptedBackups match GR, DOB, and Class-wise', () => {
  const std5Aarav = sampleRecord({
    id: 'r_5_1',
    grNumber: 'SH2026005',
    dateOfBirth: '2015-08-10',
    className: 'Std. 5',
  });
  const std9Meera = sampleRecord({
    id: 'r_9_1',
    grNumber: 'SH2026009',
    dateOfBirth: '2011-02-20',
    className: 'Std. 9',
  });

  assert.equal(
    filterArchiveRecords([std5Aarav, std9Meera], {
      grNumber: ' sh2026005 ',
      dateOfBirth: '2015-08-10',
    }).length,
    1
  );
  assert.equal(
    filterArchiveRecords([std5Aarav, std9Meera], {
      className: 'Std. 9',
    })[0].grNumber,
    'SH2026009'
  );

  const crossResults = searchStudentAcrossDecryptedBackups(
    [
      { backupId: 'bkp_newer', createdAtIso: '2026-12-12T00:00:00.000Z', records: [std9Meera] },
      { backupId: 'bkp_older', createdAtIso: '2026-12-10T00:00:00.000Z', records: [std5Aarav, std9Meera] },
    ],
    { grNumber: 'SH2026005', dateOfBirth: '2015-08-10' }
  );
  assert.equal(crossResults.length, 1);
  assert.equal(crossResults[0].backupId, 'bkp_older');
  assert.equal(crossResults[0].record.className, 'Std. 5');
});
