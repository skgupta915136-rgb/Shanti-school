import type { User } from 'firebase/auth';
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
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import type {
  AdminUserRecord,
  MarksheetInput,
  MarksheetRecord,
  PublicExamItem,
  PublicMarksheetBundle,
} from '../types/marksheet';
import {
  computeLookupHash,
  computeMarksheetTotals,
  evaluateSubject,
  normalizeGrNumber,
  normalizeRollNumber,
} from '../utils/marksheetLogic';

const MARKSHEETS_COL = 'marksheets';
const PUBLIC_MARKSHEETS_COL = 'public_marksheets';
const ADMINS_COL = 'admins';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user) return false;

  if (
    user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
    user.emailVerified
  ) {
    return true;
  }

  try {
    const adminDoc = await getDoc(doc(db, ADMINS_COL, user.uid));
    return adminDoc.exists();
  } catch (error) {
    // Non-admins reading their own doc are allowed; permission error only if misconfigured
    console.warn('Admin status lookup error:', error);
    return false;
  }
}

export async function fetchStudentMarksheetByCredentials(
  grNumber: string,
  dob: string
): Promise<PublicMarksheetBundle | null> {
  const lookupHash = await computeLookupHash(grNumber, dob);
  const path = `${PUBLIC_MARKSHEETS_COL}/${lookupHash}`;

  try {
    const snap = await getDoc(doc(db, PUBLIC_MARKSHEETS_COL, lookupHash));
    if (snap.exists()) {
      const data = snap.data() as PublicMarksheetBundle;
      const nonSeedExams = (data.exams ?? []).filter(
        (ex) => !ex.marksheetId?.startsWith('seed_')
      );
      if (nonSeedExams.length === 0) {
        return null;
      }
      return {
        ...data,
        exams: nonSeedExams,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  return null;
}

export async function fetchAllMarksheetsAdmin(): Promise<MarksheetRecord[]> {
  try {
    const q = query(
      collection(db, MARKSHEETS_COL),
      orderBy('updatedAt', 'desc'),
      limit(200)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        grNumber: data.grNumber,
        rollNumber: data.rollNumber,
        studentName: data.studentName,
        studentNameHi: data.studentNameHi ?? '',
        dateOfBirth: data.dateOfBirth,
        className: data.className,
        division: data.division,
        academicYear: data.academicYear,
        examName: data.examName,
        examNameHi: data.examNameHi ?? '',
        medium: data.medium,
        lookupHash: data.lookupHash,
        subjects: data.subjects ?? [],
        totalMaxMarks: data.totalMaxMarks ?? 0,
        totalObtainedMarks: data.totalObtainedMarks ?? 0,
        percentage: data.percentage ?? 0,
        overallGrade: data.overallGrade ?? 'E',
        result: data.result ?? 'FAIL',
        remarks: data.remarks ?? '',
        createdBy: data.createdBy ?? '',
        createdAtIso: timestampToIso(data.createdAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MARKSHEETS_COL);
  }
}

async function rebuildPublicBundleForHash(lookupHash: string): Promise<void> {
  const publicDocRef = doc(db, PUBLIC_MARKSHEETS_COL, lookupHash);
  const path = `${PUBLIC_MARKSHEETS_COL}/${lookupHash}`;

  try {
    const q = query(
      collection(db, MARKSHEETS_COL),
      where('lookupHash', '==', lookupHash),
      limit(10)
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      await deleteDoc(publicDocRef);
      return;
    }

    const docs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
    docs.sort((a, b) =>
      timestampToIso(b.data.updatedAt).localeCompare(timestampToIso(a.data.updatedAt))
    );

    const primary = docs[0].data;
    const exams: PublicExamItem[] = docs.slice(0, 10).map(({ id, data }) => ({
      marksheetId: id,
      examName: String(data.examName ?? ''),
      examNameHi: String(data.examNameHi ?? ''),
      academicYear: String(data.academicYear ?? ''),
      className: String(data.className ?? ''),
      division: String(data.division ?? ''),
      rollNumber: String(data.rollNumber ?? ''),
      subjects: data.subjects ?? [],
      totalMaxMarks: Number(data.totalMaxMarks ?? 0),
      totalObtainedMarks: Number(data.totalObtainedMarks ?? 0),
      percentage: Number(data.percentage ?? 0),
      overallGrade: String(data.overallGrade ?? 'E'),
      result: data.result === 'PASS' ? 'PASS' : 'FAIL',
      remarks: String(data.remarks ?? ''),
      updatedAt: timestampToIso(data.updatedAt),
    }));

    const bundlePayload = {
      grNumber: String(primary.grNumber),
      studentName: String(primary.studentName),
      studentNameHi: String(primary.studentNameHi ?? ''),
      dateOfBirth: String(primary.dateOfBirth),
      rollNumber: String(primary.rollNumber),
      className: String(primary.className),
      division: String(primary.division),
      academicYear: String(primary.academicYear),
      medium: primary.medium ?? 'Hindi',
      exams,
      updatedAt: serverTimestamp(),
    };

    await setDoc(publicDocRef, bundlePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMarksheetAdmin(
  input: MarksheetInput,
  adminUid: string,
  existingRecord?: MarksheetRecord | null
): Promise<string> {
  const grNumber = normalizeGrNumber(input.grNumber);
  const rollNumber = normalizeRollNumber(input.rollNumber);
  const dateOfBirth = input.dateOfBirth.trim();
  const lookupHash = await computeLookupHash(grNumber, dateOfBirth);
  const subjects = input.subjects.map(evaluateSubject);
  const totals = computeMarksheetTotals(subjects);

  const docId = existingRecord?.id ?? doc(collection(db, MARKSHEETS_COL)).id;
  const docRef = doc(db, MARKSHEETS_COL, docId);
  const path = `${MARKSHEETS_COL}/${docId}`;

  try {
    if (existingRecord) {
      await setDoc(
        docRef,
        {
          grNumber,
          rollNumber,
          studentName: input.studentName.trim(),
          studentNameHi: input.studentNameHi.trim(),
          dateOfBirth,
          className: input.className.trim(),
          division: input.division.trim().toUpperCase(),
          academicYear: input.academicYear.trim(),
          examName: input.examName.trim(),
          examNameHi: input.examNameHi.trim(),
          medium: input.medium,
          lookupHash,
          subjects,
          ...totals,
          remarks: input.remarks.trim(),
          createdBy: existingRecord.createdBy,
          createdAt: Timestamp.fromDate(new Date(existingRecord.createdAtIso)),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(docRef, {
        grNumber,
        rollNumber,
        studentName: input.studentName.trim(),
        studentNameHi: input.studentNameHi.trim(),
        dateOfBirth,
        className: input.className.trim(),
        division: input.division.trim().toUpperCase(),
        academicYear: input.academicYear.trim(),
        examName: input.examName.trim(),
        examNameHi: input.examNameHi.trim(),
        medium: input.medium,
        lookupHash,
        subjects,
        ...totals,
        remarks: input.remarks.trim(),
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingRecord ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }

  // Sync public verification bundle(s)
  if (existingRecord && existingRecord.lookupHash !== lookupHash) {
    await rebuildPublicBundleForHash(existingRecord.lookupHash);
  }
  await rebuildPublicBundleForHash(lookupHash);

  return docId;
}

export async function deleteMarksheetAdmin(record: MarksheetRecord): Promise<void> {
  const path = `${MARKSHEETS_COL}/${record.id}`;
  try {
    await deleteDoc(doc(db, MARKSHEETS_COL, record.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await rebuildPublicBundleForHash(record.lookupHash);
}

export async function deleteMarksheetsBatchAdmin(
  recordsToDelete: MarksheetRecord[]
): Promise<number> {
  if (recordsToDelete.length === 0) return 0;

  const touchedHashes = new Set<string>();
  const batchSize = 400;

  try {
    for (let i = 0; i < recordsToDelete.length; i += batchSize) {
      const chunk = recordsToDelete.slice(i, i + batchSize);
      const batch = writeBatch(db);
      for (const rec of chunk) {
        batch.delete(doc(db, MARKSHEETS_COL, rec.id));
        touchedHashes.add(rec.lookupHash);
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, MARKSHEETS_COL);
  }

  for (const hash of touchedHashes) {
    await rebuildPublicBundleForHash(hash);
  }

  return recordsToDelete.length;
}

export async function cleanupLegacySeedRecordsAdmin(
  records: MarksheetRecord[]
): Promise<number> {
  const seedRecords = records.filter((r) => r.id.startsWith('seed_'));
  if (seedRecords.length === 0) return 0;
  return deleteMarksheetsBatchAdmin(seedRecords);
}

export async function fetchAdminsListAdmin(): Promise<AdminUserRecord[]> {
  try {
    const q = query(collection(db, ADMINS_COL), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid ?? d.id),
        email: String(data.email ?? ''),
        displayName: String(data.displayName ?? ''),
        role: data.role === 'principal' ? 'principal' : 'admin',
        createdAtIso: timestampToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ADMINS_COL);
  }
}

export async function addAdminUserAdmin(input: {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'principal';
}): Promise<void> {
  const cleanUid = input.uid.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.displayName.trim();

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error('Invalid Firebase UID format (1–128 alphanumeric, _ or - characters).');
  }
  if (cleanEmail.length < 3 || cleanEmail.length > 160 || !cleanEmail.includes('@')) {
    throw new Error('Please enter a valid administrator email address.');
  }
  if (cleanName.length < 1 || cleanName.length > 120) {
    throw new Error('Please enter the administrator display name.');
  }

  const path = `${ADMINS_COL}/${cleanUid}`;
  try {
    await setDoc(doc(db, ADMINS_COL, cleanUid), {
      uid: cleanUid,
      email: cleanEmail,
      displayName: cleanName,
      role: input.role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminUserAdmin(uid: string): Promise<void> {
  const cleanUid = uid.trim();
  const path = `${ADMINS_COL}/${cleanUid}`;
  try {
    await deleteDoc(doc(db, ADMINS_COL, cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllMarksheetsForBackupAdmin(): Promise<MarksheetRecord[]> {
  try {
    const q = query(
      collection(db, MARKSHEETS_COL),
      orderBy('updatedAt', 'desc'),
      limit(5000)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        grNumber: data.grNumber,
        rollNumber: data.rollNumber,
        studentName: data.studentName,
        studentNameHi: data.studentNameHi ?? '',
        dateOfBirth: data.dateOfBirth,
        className: data.className,
        division: data.division,
        academicYear: data.academicYear,
        examName: data.examName,
        examNameHi: data.examNameHi ?? '',
        medium: data.medium,
        lookupHash: data.lookupHash,
        subjects: data.subjects ?? [],
        totalMaxMarks: data.totalMaxMarks ?? 0,
        totalObtainedMarks: data.totalObtainedMarks ?? 0,
        percentage: data.percentage ?? 0,
        overallGrade: data.overallGrade ?? 'E',
        result: data.result ?? 'FAIL',
        remarks: data.remarks ?? '',
        createdBy: data.createdBy ?? '',
        createdAtIso: timestampToIso(data.createdAt),
        updatedAtIso: timestampToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, MARKSHEETS_COL);
  }
}

export async function restoreMarksheetsFromPlanAdmin(
  plans: Array<{
    record: MarksheetRecord;
    action: 'create' | 'update' | 'skip';
    existingCreatedBy?: string;
    existingCreatedAtIso?: string;
  }>,
  adminUid: string
): Promise<{ createdCount: number; updatedCount: number; skippedCount: number }> {
  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const touchedHashes = new Set<string>();

  const writes = plans.filter((p) => p.action !== 'skip');
  skippedCount = plans.length - writes.length;

  const batchSize = 350;
  try {
    for (let i = 0; i < writes.length; i += batchSize) {
      const chunk = writes.slice(i, i + batchSize);
      const batch = writeBatch(db);

      for (const item of chunk) {
        const rec = item.record;
        const grNumber = normalizeGrNumber(rec.grNumber);
        const rollNumber = normalizeRollNumber(rec.rollNumber);
        const dateOfBirth = rec.dateOfBirth.trim();
        const lookupHash = await computeLookupHash(grNumber, dateOfBirth);
        const subjects = rec.subjects.map((s) => evaluateSubject(s));
        const totals = computeMarksheetTotals(subjects);
        const docRef = doc(db, MARKSHEETS_COL, rec.id);

        if (item.action === 'update') {
          const origCreatedBy = item.existingCreatedBy || rec.createdBy || adminUid;
          const origCreatedAt = item.existingCreatedAtIso
            ? Timestamp.fromDate(new Date(item.existingCreatedAtIso))
            : serverTimestamp();
          batch.set(
            docRef,
            {
              grNumber,
              rollNumber,
              studentName: rec.studentName.trim(),
              studentNameHi: (rec.studentNameHi ?? '').trim(),
              dateOfBirth,
              className: rec.className.trim(),
              division: rec.division.trim().toUpperCase(),
              academicYear: rec.academicYear.trim(),
              examName: rec.examName.trim(),
              examNameHi: (rec.examNameHi ?? '').trim(),
              medium: rec.medium,
              lookupHash,
              subjects,
              ...totals,
              remarks: (rec.remarks ?? '').trim(),
              createdBy: origCreatedBy,
              createdAt: origCreatedAt,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
          updatedCount += 1;
        } else {
          batch.set(docRef, {
            grNumber,
            rollNumber,
            studentName: rec.studentName.trim(),
            studentNameHi: (rec.studentNameHi ?? '').trim(),
            dateOfBirth,
            className: rec.className.trim(),
            division: rec.division.trim().toUpperCase(),
            academicYear: rec.academicYear.trim(),
            examName: rec.examName.trim(),
            examNameHi: (rec.examNameHi ?? '').trim(),
            medium: rec.medium,
            lookupHash,
            subjects,
            ...totals,
            remarks: (rec.remarks ?? '').trim(),
            createdBy: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          createdCount += 1;
        }

        touchedHashes.add(lookupHash);
      }

      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, MARKSHEETS_COL);
  }

  for (const hash of touchedHashes) {
    await rebuildPublicBundleForHash(hash);
  }

  return { createdCount, updatedCount, skippedCount };
}
