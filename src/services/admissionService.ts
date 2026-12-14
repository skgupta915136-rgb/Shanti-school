import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AdminNotificationRecord,
  AdmissionDocumentsInput,
  AdmissionDocumentsRecord,
  AdmissionInput,
  AdmissionRecord,
  AdmissionStatus,
  PublicAdmissionStatusRecord,
} from '../types/marksheet';
import {
  buildAdmissionNotificationPayload,
  buildParentApprovalNotificationMessage,
  computeAdmissionStatusHash,
  generateAdmissionId,
  generateApplicationNo,
  generateLcNumber,
  validateAdmissionInput,
} from '../utils/admissionLogic';

const ADMISSIONS_COL = 'admissions';
const ADMISSION_DOCUMENTS_COL = 'admission_documents';
const PUBLIC_ADMISSION_STATUS_COL = 'public_admission_status';
const ADMIN_NOTIFICATIONS_COL = 'admin_notifications';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapDocToAdmission(
  id: string,
  data: Record<string, unknown>
): AdmissionRecord {
  return {
    admissionId: String(data.admissionId ?? id),
    applicationNo: String(data.applicationNo ?? ''),
    studentName: String(data.studentName ?? ''),
    gender:
      data.gender === 'Female' || data.gender === 'Other' ? data.gender : 'Male',
    dateOfBirth: String(data.dateOfBirth ?? ''),
    className: String(data.className ?? ''),
    medium:
      data.medium === 'Marathi' || data.medium === 'English'
        ? data.medium
        : 'Hindi',
    academicYear: String(data.academicYear ?? ''),
    previousSchool: String(data.previousSchool ?? ''),
    previousClass: String(data.previousClass ?? ''),
    category: String(data.category ?? 'General'),
    fatherName: String(data.fatherName ?? ''),
    motherName: String(data.motherName ?? ''),
    parentPhone: String(data.parentPhone ?? ''),
    alternatePhone: String(data.alternatePhone ?? ''),
    parentEmail: String(data.parentEmail ?? ''),
    parentOccupation: String(data.parentOccupation ?? ''),
    address: String(data.address ?? ''),
    city: String(data.city ?? ''),
    pincode: String(data.pincode ?? ''),
    statusHash: String(data.statusHash ?? ''),
    fatherAadhaarFileName: String(data.fatherAadhaarFileName ?? ''),
    motherAadhaarFileName: String(data.motherAadhaarFileName ?? ''),
    studentAadhaarFileName: String(data.studentAadhaarFileName ?? ''),
    oldLcFileName: String(data.oldLcFileName ?? ''),
    status:
      data.status === 'UNDER_REVIEW' ||
      data.status === 'APPROVED' ||
      data.status === 'REJECTED'
        ? data.status
        : 'PENDING',
    adminRemarks: String(data.adminRemarks ?? ''),
    reviewedBy: String(data.reviewedBy ?? ''),
    lcNumber: String(data.lcNumber ?? ''),
    lcIssuedAtIso: String(data.lcIssuedAtIso ?? ''),
    parentNotifiedAtIso: String(data.parentNotifiedAtIso ?? ''),
    parentNotificationText: String(data.parentNotificationText ?? ''),
    submittedAtIso: String(data.submittedAtIso ?? timestampToIso(data.createdAt)),
    createdAtIso: timestampToIso(data.createdAt),
    updatedAtIso: timestampToIso(data.updatedAt),
  };
}

function mapDocToNotification(
  id: string,
  data: Record<string, unknown>
): AdminNotificationRecord {
  return {
    notificationId: String(data.notificationId ?? id),
    type: 'NEW_ADMISSION',
    admissionId: String(data.admissionId ?? id),
    applicationNo: String(data.applicationNo ?? ''),
    studentName: String(data.studentName ?? ''),
    className: String(data.className ?? ''),
    medium:
      data.medium === 'Marathi' || data.medium === 'English'
        ? data.medium
        : 'Hindi',
    fatherName: String(data.fatherName ?? ''),
    parentPhone: String(data.parentPhone ?? ''),
    title: String(data.title ?? ''),
    message: String(data.message ?? ''),
    isRead: Boolean(data.isRead),
    readBy: String(data.readBy ?? ''),
    createdAtIso: String(data.createdAtIso ?? timestampToIso(data.createdAt)),
  };
}

export async function submitAdmissionApplication(
  rawInput: AdmissionInput,
  docsInput: AdmissionDocumentsInput
): Promise<AdmissionRecord> {
  const validation = validateAdmissionInput(rawInput, docsInput);
  if (!validation.isValid) {
    const firstMsg =
      Object.values(validation.errors)[0] || 'Invalid admission details.';
    throw new Error(firstMsg);
  }

  const input = validation.sanitized;
  const now = new Date();
  const submittedAtIso = now.toISOString();
  const admissionId = generateAdmissionId(now);
  const applicationNo = generateApplicationNo(now);
  const statusHash = await computeAdmissionStatusHash(
    applicationNo,
    input.dateOfBirth
  );

  const cleanDocs: AdmissionDocumentsInput = {
    fatherAadhaarFileName: docsInput.fatherAadhaarFileName.trim().slice(0, 140),
    fatherAadhaarDataUrl: docsInput.fatherAadhaarDataUrl,
    motherAadhaarFileName: docsInput.motherAadhaarFileName.trim().slice(0, 140),
    motherAadhaarDataUrl: docsInput.motherAadhaarDataUrl,
    studentAadhaarFileName: docsInput.studentAadhaarFileName.trim().slice(0, 140),
    studentAadhaarDataUrl: docsInput.studentAadhaarDataUrl,
    oldLcFileName: (docsInput.oldLcFileName || '').trim().slice(0, 140),
    oldLcDataUrl: docsInput.oldLcDataUrl || '',
  };

  const admissionPayload = {
    admissionId,
    applicationNo,
    ...input,
    statusHash,
    fatherAadhaarFileName: cleanDocs.fatherAadhaarFileName,
    motherAadhaarFileName: cleanDocs.motherAadhaarFileName,
    studentAadhaarFileName: cleanDocs.studentAadhaarFileName,
    oldLcFileName: cleanDocs.oldLcFileName,
    status: 'PENDING' as const,
    adminRemarks: '',
    reviewedBy: '',
    lcNumber: '',
    lcIssuedAtIso: '',
    parentNotifiedAtIso: '',
    parentNotificationText: '',
    submittedAtIso,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docsPayload = {
    admissionId,
    applicationNo,
    ...cleanDocs,
    createdAt: serverTimestamp(),
  };

  const publicStatusPayload = {
    admissionId,
    applicationNo,
    studentName: input.studentName,
    gender: input.gender,
    dateOfBirth: input.dateOfBirth,
    className: input.className,
    medium: input.medium,
    academicYear: input.academicYear,
    category: input.category,
    previousSchool: input.previousSchool,
    previousClass: input.previousClass,
    fatherName: input.fatherName,
    motherName: input.motherName,
    parentPhone: input.parentPhone,
    address: input.address,
    city: input.city,
    pincode: input.pincode,
    status: 'PENDING' as const,
    adminRemarks: '',
    lcNumber: '',
    lcIssuedAtIso: '',
    parentNotifiedAtIso: '',
    parentNotificationText: '',
    submittedAtIso,
    updatedAt: serverTimestamp(),
  };

  const notifBase = buildAdmissionNotificationPayload({
    admissionId,
    applicationNo,
    input,
    submittedAtIso,
  });

  const notificationPayload = {
    ...notifBase,
    createdAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, ADMISSIONS_COL, admissionId), admissionPayload);
  batch.set(doc(db, ADMISSION_DOCUMENTS_COL, admissionId), docsPayload);
  batch.set(doc(db, PUBLIC_ADMISSION_STATUS_COL, statusHash), publicStatusPayload);
  batch.set(doc(db, ADMIN_NOTIFICATIONS_COL, admissionId), notificationPayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${ADMISSIONS_COL}/${admissionId}`
    );
  }

  return {
    ...input,
    admissionId,
    applicationNo,
    statusHash,
    fatherAadhaarFileName: cleanDocs.fatherAadhaarFileName,
    motherAadhaarFileName: cleanDocs.motherAadhaarFileName,
    studentAadhaarFileName: cleanDocs.studentAadhaarFileName,
    oldLcFileName: cleanDocs.oldLcFileName,
    status: 'PENDING',
    adminRemarks: '',
    reviewedBy: '',
    lcNumber: '',
    lcIssuedAtIso: '',
    parentNotifiedAtIso: '',
    parentNotificationText: '',
    submittedAtIso,
    createdAtIso: submittedAtIso,
    updatedAtIso: submittedAtIso,
  };
}

export async function fetchPublicAdmissionStatus(
  applicationNo: string,
  dob: string
): Promise<PublicAdmissionStatusRecord | null> {
  const statusHash = await computeAdmissionStatusHash(applicationNo, dob);
  const path = `${PUBLIC_ADMISSION_STATUS_COL}/${statusHash}`;
  try {
    const snap = await getDoc(doc(db, PUBLIC_ADMISSION_STATUS_COL, statusHash));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      admissionId: String(data.admissionId ?? ''),
      applicationNo: String(data.applicationNo ?? ''),
      studentName: String(data.studentName ?? ''),
      gender:
        data.gender === 'Female' || data.gender === 'Other' ? data.gender : 'Male',
      dateOfBirth: String(data.dateOfBirth ?? ''),
      className: String(data.className ?? ''),
      medium:
        data.medium === 'Marathi' || data.medium === 'English'
          ? data.medium
          : 'Hindi',
      academicYear: String(data.academicYear ?? ''),
      category: String(data.category ?? ''),
      previousSchool: String(data.previousSchool ?? ''),
      previousClass: String(data.previousClass ?? ''),
      fatherName: String(data.fatherName ?? ''),
      motherName: String(data.motherName ?? ''),
      parentPhone: String(data.parentPhone ?? ''),
      address: String(data.address ?? ''),
      city: String(data.city ?? ''),
      pincode: String(data.pincode ?? ''),
      status:
        data.status === 'UNDER_REVIEW' ||
        data.status === 'APPROVED' ||
        data.status === 'REJECTED'
          ? data.status
          : 'PENDING',
      adminRemarks: String(data.adminRemarks ?? ''),
      lcNumber: String(data.lcNumber ?? ''),
      lcIssuedAtIso: String(data.lcIssuedAtIso ?? ''),
      parentNotifiedAtIso: String(data.parentNotifiedAtIso ?? ''),
      parentNotificationText: String(data.parentNotificationText ?? ''),
      submittedAtIso: String(data.submittedAtIso ?? ''),
      updatedAtIso: timestampToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAdmissionDocumentsAdmin(
  admissionId: string
): Promise<AdmissionDocumentsRecord | null> {
  const path = `${ADMISSION_DOCUMENTS_COL}/${admissionId}`;
  try {
    const snap = await getDoc(doc(db, ADMISSION_DOCUMENTS_COL, admissionId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      admissionId: String(data.admissionId ?? admissionId),
      applicationNo: String(data.applicationNo ?? ''),
      fatherAadhaarFileName: String(data.fatherAadhaarFileName ?? ''),
      fatherAadhaarDataUrl: String(data.fatherAadhaarDataUrl ?? ''),
      motherAadhaarFileName: String(data.motherAadhaarFileName ?? ''),
      motherAadhaarDataUrl: String(data.motherAadhaarDataUrl ?? ''),
      studentAadhaarFileName: String(data.studentAadhaarFileName ?? ''),
      studentAadhaarDataUrl: String(data.studentAadhaarDataUrl ?? ''),
      oldLcFileName: String(data.oldLcFileName ?? ''),
      oldLcDataUrl: String(data.oldLcDataUrl ?? ''),
      createdAtIso: timestampToIso(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllAdmissionsAdmin(): Promise<AdmissionRecord[]> {
  try {
    const q = query(
      collection(db, ADMISSIONS_COL),
      orderBy('createdAt', 'desc'),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      mapDocToAdmission(d.id, d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMISSIONS_COL);
  }
}

export function subscribeAdminNotifications(
  onUpdate: (notifications: AdminNotificationRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(
    collection(db, ADMIN_NOTIFICATIONS_COL),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) =>
        mapDocToNotification(d.id, d.data() as Record<string, unknown>)
      );
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ADMIN_NOTIFICATIONS_COL);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function updateAdmissionStatusAdmin(params: {
  record: AdmissionRecord;
  status: AdmissionStatus;
  adminRemarks: string;
  adminUid: string;
}): Promise<{ lcNumber: string; lcIssuedAtIso: string; parentNotificationText: string }> {
  const { record, status, adminRemarks, adminUid } = params;
  const path = `${ADMISSIONS_COL}/${record.admissionId}`;

  const nowIso = new Date().toISOString();
  let lcNumber = record.lcNumber;
  let lcIssuedAtIso = record.lcIssuedAtIso;
  let parentNotifiedAtIso = record.parentNotifiedAtIso;
  let parentNotificationText = record.parentNotificationText;

  if (status === 'APPROVED') {
    if (!lcNumber) {
      lcNumber = generateLcNumber();
      lcIssuedAtIso = nowIso;
    }
    parentNotifiedAtIso = nowIso;
    parentNotificationText = buildParentApprovalNotificationMessage({
      studentName: record.studentName,
      fatherName: record.fatherName,
      className: record.className,
      medium: record.medium,
      applicationNo: record.applicationNo,
      lcNumber,
      portalUrl:
        typeof window !== 'undefined'
          ? `${window.location.origin}/admission`
          : 'https://shantihindischool.vercel.app/admission',
    });
  }

  const cleanRemarks = adminRemarks.trim().slice(0, 300);

  const batch = writeBatch(db);
  batch.update(doc(db, ADMISSIONS_COL, record.admissionId), {
    status,
    adminRemarks: cleanRemarks,
    reviewedBy: adminUid,
    lcNumber,
    lcIssuedAtIso,
    parentNotifiedAtIso,
    parentNotificationText,
    updatedAt: serverTimestamp(),
  });

  if (record.statusHash) {
    batch.update(doc(db, PUBLIC_ADMISSION_STATUS_COL, record.statusHash), {
      status,
      adminRemarks: cleanRemarks,
      lcNumber,
      lcIssuedAtIso,
      parentNotifiedAtIso,
      parentNotificationText,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    lcNumber,
    lcIssuedAtIso,
    parentNotificationText,
  };
}

export async function markNotificationReadAdmin(
  notificationId: string,
  adminUid: string
): Promise<void> {
  const path = `${ADMIN_NOTIFICATIONS_COL}/${notificationId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, ADMIN_NOTIFICATIONS_COL, notificationId), {
      isRead: true,
      readBy: adminUid,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markAllNotificationsReadAdmin(
  notifications: AdminNotificationRecord[],
  adminUid: string
): Promise<void> {
  const unread = notifications.filter((n) => !n.isRead);
  if (unread.length === 0) return;

  const batch = writeBatch(db);
  for (const item of unread) {
    batch.update(doc(db, ADMIN_NOTIFICATIONS_COL, item.notificationId), {
      isRead: true,
      readBy: adminUid,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, ADMIN_NOTIFICATIONS_COL);
  }
}

export async function deleteAdmissionAdmin(
  record: AdmissionRecord
): Promise<void> {
  const path = `${ADMISSIONS_COL}/${record.admissionId}`;
  try {
    await deleteDoc(doc(db, ADMISSIONS_COL, record.admissionId));
    const optionalDeletes = [
      deleteDoc(doc(db, ADMISSION_DOCUMENTS_COL, record.admissionId)),
      deleteDoc(doc(db, ADMIN_NOTIFICATIONS_COL, record.admissionId)),
      record.statusHash
        ? deleteDoc(doc(db, PUBLIC_ADMISSION_STATUS_COL, record.statusHash))
        : Promise.resolve(),
    ];
    await Promise.allSettled(optionalDeletes);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllAdmissionsAdmin(
  records: AdmissionRecord[]
): Promise<number> {
  if (records.length === 0) return 0;

  let removed = 0;
  for (const record of records) {
    await deleteAdmissionAdmin(record);
    removed += 1;
  }
  return removed;
}

export async function deleteNotificationAdmin(
  notificationId: string
): Promise<void> {
  const path = `${ADMIN_NOTIFICATIONS_COL}/${notificationId}`;
  try {
    await deleteDoc(doc(db, ADMIN_NOTIFICATIONS_COL, notificationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllNotificationsAdmin(
  notifications: AdminNotificationRecord[]
): Promise<void> {
  if (notifications.length === 0) return;

  try {
    for (let i = 0; i < notifications.length; i += 400) {
      const chunk = notifications.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.delete(doc(db, ADMIN_NOTIFICATIONS_COL, item.notificationId));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, ADMIN_NOTIFICATIONS_COL);
  }
}
