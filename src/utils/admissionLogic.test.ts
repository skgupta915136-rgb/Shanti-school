import assert from 'node:assert/strict';
import test from 'node:test';
import type {
  AdminNotificationRecord,
  AdmissionDocumentsInput,
  AdmissionInput,
  AdmissionRecord,
} from '../types/marksheet';
import {
  buildAdmissionNotificationPayload,
  buildParentApprovalNotificationMessage,
  computeAdmissionStats,
  computeAdmissionStatusHash,
  countUnreadNotifications,
  filterAdmissions,
  generateAdmissionId,
  generateApplicationNo,
  generateLcNumber,
  isAdmissionLcDownloadable,
  normalizeWhatsAppPhone,
  requiresOldLc,
  resolveAdmissionLcNumber,
  validateAdmissionInput,
} from './admissionLogic';

function makeValidInput(overrides: Partial<AdmissionInput> = {}): AdmissionInput {
  return {
    studentName: 'Aarav Rajesh Sharma',
    gender: 'Male',
    dateOfBirth: '2016-05-14',
    className: 'Std. 5',
    medium: 'Hindi',
    academicYear: '2026-2027',
    previousSchool: 'Bal Vidya Mandir',
    previousClass: 'Std. 4',
    category: 'General',
    fatherName: 'Rajesh Kumar Sharma',
    motherName: 'Sunita Rajesh Sharma',
    parentPhone: '9876543210',
    alternatePhone: '9123456789',
    parentEmail: 'rajesh.sharma@example.com',
    parentOccupation: 'Business',
    address: '14 Shanti Nagar, Station Road',
    city: 'Thane',
    pincode: '400601',
    ...overrides,
  };
}

function makeValidDocs(
  overrides: Partial<AdmissionDocumentsInput> = {}
): AdmissionDocumentsInput {
  return {
    fatherAadhaarFileName: 'father_aadhaar.jpg',
    fatherAadhaarDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
    motherAadhaarFileName: 'mother_aadhaar.jpg',
    motherAadhaarDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
    studentAadhaarFileName: 'student_aadhaar.jpg',
    studentAadhaarDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
    oldLcFileName: 'old_lc.jpg',
    oldLcDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
    ...overrides,
  };
}

function makeRecord(overrides: Partial<AdmissionRecord> = {}): AdmissionRecord {
  const input = makeValidInput(overrides);
  return {
    ...input,
    admissionId: 'adm_20261214010000_ABC123',
    applicationNo: 'ADM-2026-ABC123',
    statusHash: 'a'.repeat(64),
    fatherAadhaarFileName: 'father_aadhaar.jpg',
    motherAadhaarFileName: 'mother_aadhaar.jpg',
    studentAadhaarFileName: 'student_aadhaar.jpg',
    oldLcFileName: 'old_lc.jpg',
    status: 'PENDING',
    adminRemarks: '',
    reviewedBy: '',
    lcNumber: '',
    lcIssuedAtIso: '',
    parentNotifiedAtIso: '',
    parentNotificationText: '',
    submittedAtIso: '2026-12-14T01:00:00.000Z',
    createdAtIso: '2026-12-14T01:00:00.000Z',
    updatedAtIso: '2026-12-14T01:00:00.000Z',
    ...overrides,
  };
}

test('validateAdmissionInput enforces compulsory Aadhaar uploads and Old LC for Std. 5 to 10 only', () => {
  const std5WithAllDocs = validateAdmissionInput(
    makeValidInput({ className: 'Std. 5' }),
    makeValidDocs()
  );
  assert.equal(std5WithAllDocs.isValid, true);

  const std5MissingOldLc = validateAdmissionInput(
    makeValidInput({ className: 'Std. 5' }),
    makeValidDocs({ oldLcFileName: '', oldLcDataUrl: '' })
  );
  assert.equal(std5MissingOldLc.isValid, false);
  assert.ok(std5MissingOldLc.errors.oldLc);

  const std4WithoutOldLc = validateAdmissionInput(
    makeValidInput({ className: 'Std. 4' }),
    makeValidDocs({ oldLcFileName: '', oldLcDataUrl: '' })
  );
  assert.equal(std4WithoutOldLc.isValid, true);

  const missingAadhaar = validateAdmissionInput(
    makeValidInput({ className: 'Std. 2' }),
    makeValidDocs({
      fatherAadhaarFileName: '',
      motherAadhaarDataUrl: '',
      studentAadhaarFileName: '',
      oldLcFileName: '',
      oldLcDataUrl: '',
    })
  );
  assert.equal(missingAadhaar.isValid, false);
  assert.ok(missingAadhaar.errors.fatherAadhaar);
  assert.ok(missingAadhaar.errors.motherAadhaar);
  assert.ok(missingAadhaar.errors.studentAadhaar);
});

test('requiresOldLc distinguishes Std. 1-4 from Std. 5-10', () => {
  for (const cls of ['Std. 1', 'Std. 2', 'Std. 3', 'Std. 4']) {
    assert.equal(requiresOldLc(cls), false);
  }
  for (const cls of ['Std. 5', 'Std. 6', 'Std. 7', 'Std. 8', 'Std. 9', 'Std. 10']) {
    assert.equal(requiresOldLc(cls), true);
  }
});

test('validateAdmissionInput rejects missing parent phone, bad pincode, and invalid DOB', () => {
  const result = validateAdmissionInput(
    makeValidInput({
      studentName: 'A',
      dateOfBirth: '2015-02-30',
      parentPhone: '12345',
      pincode: '4006',
      address: 'Road',
    })
  );
  assert.equal(result.isValid, false);
  assert.ok(result.errors.studentName);
  assert.ok(result.errors.dateOfBirth);
  assert.ok(result.errors.parentPhone);
  assert.ok(result.errors.pincode);
  assert.ok(result.errors.address);
});

test('generateAdmissionId, generateApplicationNo, generateLcNumber, and computeAdmissionStatusHash follow formats', async () => {
  const now = new Date('2026-12-14T01:02:03.000Z');
  const admId = generateAdmissionId(now);
  const appNo = generateApplicationNo(now);
  const lcNo = generateLcNumber(now);
  const hash1 = await computeAdmissionStatusHash('adm-2026-ab12cd', '2016-05-14');
  const hash2 = await computeAdmissionStatusHash('ADM-2026-AB12CD', '2016-05-14');

  assert.match(admId, /^[a-zA-Z0-9_-]{4,64}$/);
  assert.match(appNo, /^ADM-\d{4}-[A-Z0-9]+$/);
  assert.match(lcNo, /^LC-\d{4}-[A-Z0-9]+$/);
  assert.match(hash1, /^[a-f0-9]{64}$/);
  assert.equal(hash1, hash2);
});

test('normalizeWhatsAppPhone and buildParentApprovalNotificationMessage format parent alerts cleanly', () => {
  assert.equal(normalizeWhatsAppPhone('98765 43210'), '919876543210');
  assert.equal(normalizeWhatsAppPhone('09876543210'), '919876543210');
  assert.equal(normalizeWhatsAppPhone('+91 98765-43210'), '919876543210');

  const msg = buildParentApprovalNotificationMessage({
    studentName: 'Aarav Sharma',
    fatherName: 'Rajesh Sharma',
    className: 'Std. 5',
    medium: 'Hindi',
    applicationNo: 'ADM-2026-XYZ123',
    lcNumber: 'LC-2026-LC9876',
  });
  assert.ok(msg.includes('APPROVED'));
  assert.ok(msg.includes('ADM-2026-XYZ123'));
  assert.ok(msg.includes('LC-2026-LC9876'));
  assert.ok(msg.length <= 500);
});

test('buildAdmissionNotificationPayload pairs notificationId with admissionId and respects field caps', () => {
  const input = makeValidInput();
  const payload = buildAdmissionNotificationPayload({
    admissionId: 'adm_20261214010000_XYZ999',
    applicationNo: 'ADM-2026-XYZ999',
    input,
    submittedAtIso: '2026-12-14T01:00:00.000Z',
  });

  assert.equal(payload.notificationId, payload.admissionId);
  assert.equal(payload.isRead, false);
  assert.equal(payload.readBy, '');
  assert.equal(payload.type, 'NEW_ADMISSION');
  assert.ok(payload.title.includes('Aarav Rajesh Sharma'));
  assert.ok(payload.message.includes('9876543210'));
});

test('computeAdmissionStats, filterAdmissions, and countUnreadNotifications summarize data accurately', () => {
  const list: AdmissionRecord[] = [
    makeRecord({ admissionId: '1', applicationNo: 'ADM-2026-000001', status: 'PENDING', className: 'Std. 5', studentName: 'Aarav' }),
    makeRecord({ admissionId: '2', applicationNo: 'ADM-2026-000002', status: 'APPROVED', className: 'Std. 8', studentName: 'Isha', fatherName: 'Mohan Patil', lcNumber: 'LC-2026-000002' }),
    makeRecord({ admissionId: '3', applicationNo: 'ADM-2026-000003', status: 'UNDER_REVIEW', className: 'Std. 5', studentName: 'Kabir' }),
    makeRecord({ admissionId: '4', applicationNo: 'ADM-2026-000004', status: 'REJECTED', className: 'Std. 2', studentName: 'Riya' }),
  ];

  const stats = computeAdmissionStats(list);
  assert.deepEqual(stats, {
    total: 4,
    pending: 1,
    underReview: 1,
    approved: 1,
    rejected: 1,
  });

  assert.equal(filterAdmissions(list, { classFilter: 'Std. 5' }).length, 2);
  assert.equal(
    filterAdmissions(list, { statusFilter: 'APPROVED', query: 'patil' }).length,
    1
  );

  const notifications: AdminNotificationRecord[] = [
    {
      notificationId: '1',
      type: 'NEW_ADMISSION',
      admissionId: '1',
      applicationNo: 'ADM-2026-000001',
      studentName: 'Aarav',
      className: 'Std. 5',
      medium: 'Hindi',
      fatherName: 'Rajesh',
      parentPhone: '9876543210',
      title: 'New Admission',
      message: 'Details',
      isRead: false,
      readBy: '',
      createdAtIso: '2026-12-14T01:00:00.000Z',
    },
    {
      notificationId: '2',
      type: 'NEW_ADMISSION',
      admissionId: '2',
      applicationNo: 'ADM-2026-000002',
      studentName: 'Isha',
      className: 'Std. 8',
      medium: 'Marathi',
      fatherName: 'Mohan',
      parentPhone: '9876543211',
      title: 'New Admission',
      message: 'Details',
      isRead: true,
      readBy: 'admin1',
      createdAtIso: '2026-12-14T01:00:00.000Z',
    },
  ];
  assert.equal(countUnreadNotifications(notifications), 1);
});

test('isAdmissionLcDownloadable and resolveAdmissionLcNumber handle approved and legacy records', () => {
  assert.equal(isAdmissionLcDownloadable({ status: 'APPROVED' }), true);
  assert.equal(isAdmissionLcDownloadable({ status: 'PENDING' }), false);
  assert.equal(isAdmissionLcDownloadable({ status: 'UNDER_REVIEW' }), false);
  assert.equal(isAdmissionLcDownloadable({ status: 'REJECTED' }), false);

  assert.equal(
    resolveAdmissionLcNumber({
      lcNumber: 'LC-2026-XYZ999',
      applicationNo: 'ADM-2026-ABC123',
      submittedAtIso: '2026-12-14T01:00:00.000Z',
    }),
    'LC-2026-XYZ999'
  );

  assert.equal(
    resolveAdmissionLcNumber({
      lcNumber: '',
      applicationNo: 'ADM-2026-ABC123',
      submittedAtIso: '2026-12-14T01:00:00.000Z',
    }),
    'LC-2026-ABC123'
  );
});

