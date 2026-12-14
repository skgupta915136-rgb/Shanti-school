import type {
  AdminNotificationRecord,
  AdmissionDocumentsInput,
  AdmissionFieldErrors,
  AdmissionInput,
  AdmissionRecord,
  AdmissionStats,
  AdmissionStatus,
} from '../types/marksheet';

export const ADMISSION_CATEGORIES = [
  'General',
  'OBC',
  'SC',
  'ST',
  'VJNT / NT',
  'EWS',
  'Other',
] as const;

export const ADMISSION_ACADEMIC_YEARS = [
  '2026-2027',
  '2027-2028',
  '2025-2026',
] as const;

export const OLD_LC_REQUIRED_CLASSES = new Set<string>([
  'Std. 5',
  'Std. 6',
  'Std. 7',
  'Std. 8',
  'Std. 9',
  'Std. 10',
]);

export function requiresOldLc(className: string): boolean {
  return OLD_LC_REQUIRED_CLASSES.has(className.trim());
}

export function normalizePhone(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

export function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function isValidCalendarDob(dob: string): boolean {
  const clean = dob.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
  const [yStr, mStr, dStr] = clean.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) {
    return false;
  }
  if (y < 1995 || y > new Date().getFullYear()) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export async function computeAdmissionStatusHash(
  applicationNo: string,
  dob: string
): Promise<string> {
  const normalizedAppNo = applicationNo.trim().toUpperCase();
  const normalizedDob = dob.trim();
  const payload = `${normalizedAppNo}::${normalizedDob}`;
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function sanitizeAdmissionInput(input: AdmissionInput): AdmissionInput {
  return {
    studentName: input.studentName.trim().slice(0, 120),
    gender: input.gender,
    dateOfBirth: input.dateOfBirth.trim(),
    className: input.className.trim().slice(0, 32),
    medium: input.medium,
    academicYear: input.academicYear.trim().slice(0, 16),
    previousSchool: input.previousSchool.trim().slice(0, 120),
    previousClass: input.previousClass.trim().slice(0, 40),
    category: input.category.trim().slice(0, 40),
    fatherName: input.fatherName.trim().slice(0, 120),
    motherName: input.motherName.trim().slice(0, 120),
    parentPhone: normalizePhone(input.parentPhone).slice(0, 16),
    alternatePhone: normalizePhone(input.alternatePhone).slice(0, 16),
    parentEmail: input.parentEmail.trim().slice(0, 160),
    parentOccupation: input.parentOccupation.trim().slice(0, 80),
    address: input.address.trim().slice(0, 300),
    city: input.city.trim().slice(0, 80),
    pincode: input.pincode.trim(),
  };
}

export function validateAdmissionInput(
  raw: AdmissionInput,
  docs?: Partial<AdmissionDocumentsInput>
): {
  isValid: boolean;
  errors: AdmissionFieldErrors;
  sanitized: AdmissionInput;
} {
  const input = sanitizeAdmissionInput(raw);
  const errors: AdmissionFieldErrors = {};

  if (input.studentName.length < 2 || input.studentName.length > 120) {
    errors.studentName = 'Enter student full name (2–120 characters).';
  }
  if (!['Male', 'Female', 'Other'].includes(input.gender)) {
    errors.gender = 'Select student gender.';
  }
  if (!isValidCalendarDob(input.dateOfBirth)) {
    errors.dateOfBirth = 'Select a valid Date of Birth (YYYY-MM-DD).';
  }
  if (!input.className) {
    errors.className = 'Select the class applying for.';
  }
  if (!['Hindi', 'Marathi', 'English'].includes(input.medium)) {
    errors.medium = 'Select preferred medium.';
  }
  if (!/^\d{4}-\d{2,4}$/.test(input.academicYear)) {
    errors.academicYear = 'Enter valid academic year (e.g. 2026-2027).';
  }
  if (input.fatherName.length < 2 || input.fatherName.length > 120) {
    errors.fatherName = "Enter father's full name (2–120 characters).";
  }
  if (input.motherName.length < 2 || input.motherName.length > 120) {
    errors.motherName = "Enter mother's full name (2–120 characters).";
  }
  const phoneDigits = input.parentPhone.replace(/\D/g, '');
  if (
    !/^[0-9+\-\s]{10,16}$/.test(input.parentPhone) ||
    phoneDigits.length < 10
  ) {
    errors.parentPhone = 'Enter a valid 10–15 digit parent mobile number.';
  }
  if (input.alternatePhone) {
    const altDigits = input.alternatePhone.replace(/\D/g, '');
    if (
      !/^[0-9+\-\s]{10,16}$/.test(input.alternatePhone) ||
      altDigits.length < 10
    ) {
      errors.alternatePhone =
        'Enter a valid alternate phone number or leave blank.';
    }
  }
  if (
    input.parentEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.parentEmail)
  ) {
    errors.parentEmail = 'Enter a valid email address or leave blank.';
  }
  if (input.address.length < 6 || input.address.length > 300) {
    errors.address = 'Enter full residential address (at least 6 characters).';
  }
  if (input.city.length < 2 || input.city.length > 80) {
    errors.city = 'Enter city or village name.';
  }
  if (!/^\d{6}$/.test(input.pincode)) {
    errors.pincode = 'Enter a valid 6-digit PIN code.';
  }

  if (docs !== undefined) {
    if (!docs.fatherAadhaarFileName?.trim() || !docs.fatherAadhaarDataUrl?.trim()) {
      errors.fatherAadhaar = "Father's Aadhaar Card upload is mandatory.";
    }
    if (!docs.motherAadhaarFileName?.trim() || !docs.motherAadhaarDataUrl?.trim()) {
      errors.motherAadhaar = "Mother's Aadhaar Card upload is mandatory.";
    }
    if (!docs.studentAadhaarFileName?.trim() || !docs.studentAadhaarDataUrl?.trim()) {
      errors.studentAadhaar = "Student's Aadhaar Card upload is mandatory.";
    }
    if (
      requiresOldLc(input.className) &&
      (!docs.oldLcFileName?.trim() || !docs.oldLcDataUrl?.trim())
    ) {
      errors.oldLc =
        'Previous School Leaving Certificate (Old LC) is compulsory for Std. 5 to Std. 10.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: input,
  };
}

export function generateAdmissionId(now = new Date()): string {
  const stamp = now
    .toISOString()
    .replace(/[-:.TZ]/g, '')
    .slice(0, 14);
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `adm_${stamp}_${rand}`;
}

export function generateApplicationNo(now = new Date()): string {
  const year = now.getUTCFullYear();
  const suffix = Math.random()
    .toString(36)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
    .padEnd(6, 'X');
  return `ADM-${year}-${suffix}`;
}

export function generateLcNumber(now = new Date()): string {
  const year = now.getUTCFullYear();
  const suffix = Math.random()
    .toString(36)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
    .padEnd(6, 'L');
  return `LC-${year}-${suffix}`;
}

export function buildParentApprovalNotificationMessage(params: {
  studentName: string;
  fatherName: string;
  className: string;
  medium: string;
  applicationNo: string;
  lcNumber: string;
  portalUrl?: string;
}): string {
  const url = params.portalUrl || 'https://shantihindischool.vercel.app/admission';
  return `Namaste ${params.fatherName}, Admission for ${params.studentName} (${params.className}, ${params.medium} Medium) at Shanti Hindi / Marathi Medium & High School is APPROVED! App No: ${params.applicationNo} | Auto-LC No: ${params.lcNumber}. Check admission status: ${url}`.slice(
    0,
    500
  );
}

export function buildAdmissionNotificationPayload(params: {
  admissionId: string;
  applicationNo: string;
  input: AdmissionInput;
  submittedAtIso: string;
}): Omit<AdminNotificationRecord, 'notificationId'> & { notificationId: string } {
  const { admissionId, applicationNo, input, submittedAtIso } = params;
  const title = `New Admission: ${input.studentName} (${input.className})`.slice(
    0,
    140
  );
  const message =
    `Parent: ${input.fatherName} (${input.parentPhone}) · ${input.medium} Medium · App #${applicationNo}`.slice(
      0,
      280
    );

  return {
    notificationId: admissionId,
    type: 'NEW_ADMISSION',
    admissionId,
    applicationNo,
    studentName: input.studentName,
    className: input.className,
    medium: input.medium,
    fatherName: input.fatherName,
    parentPhone: input.parentPhone,
    title,
    message,
    isRead: false,
    readBy: '',
    createdAtIso: submittedAtIso,
  };
}

export function computeAdmissionStats(
  admissions: AdmissionRecord[]
): AdmissionStats {
  let pending = 0;
  let underReview = 0;
  let approved = 0;
  let rejected = 0;

  for (const item of admissions) {
    if (item.status === 'PENDING') pending += 1;
    else if (item.status === 'UNDER_REVIEW') underReview += 1;
    else if (item.status === 'APPROVED') approved += 1;
    else if (item.status === 'REJECTED') rejected += 1;
  }

  return {
    total: admissions.length,
    pending,
    underReview,
    approved,
    rejected,
  };
}

export function filterAdmissions(
  admissions: AdmissionRecord[],
  options: {
    query?: string;
    classFilter?: string;
    statusFilter?: 'ALL' | AdmissionStatus;
  }
): AdmissionRecord[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const cls = options.classFilter ?? 'ALL';
  const st = options.statusFilter ?? 'ALL';

  return admissions.filter((rec) => {
    if (cls !== 'ALL' && rec.className !== cls) return false;
    if (st !== 'ALL' && rec.status !== st) return false;
    if (!q) return true;
    return (
      rec.studentName.toLowerCase().includes(q) ||
      rec.applicationNo.toLowerCase().includes(q) ||
      rec.fatherName.toLowerCase().includes(q) ||
      rec.motherName.toLowerCase().includes(q) ||
      rec.parentPhone.toLowerCase().includes(q) ||
      rec.city.toLowerCase().includes(q)
    );
  });
}

export function countUnreadNotifications(
  notifications: AdminNotificationRecord[]
): number {
  return notifications.reduce((acc, n) => (n.isRead ? acc : acc + 1), 0);
}

export function isAdmissionLcDownloadable(
  record: Pick<AdmissionRecord, 'status'>
): boolean {
  return record.status === 'APPROVED';
}

export function resolveAdmissionLcNumber(
  record: Pick<AdmissionRecord, 'lcNumber' | 'applicationNo' | 'submittedAtIso'>
): string {
  const existing = record.lcNumber.trim();
  if (existing) return existing;
  const parsedYear = record.submittedAtIso.slice(0, 4);
  const year = /^\d{4}$/.test(parsedYear)
    ? parsedYear
    : String(new Date().getUTCFullYear());
  const suffix =
    record.applicationNo
      .split('-')
      .pop()
      ?.toUpperCase()
      .replace(/[^A-Z0-9]/g, '') || '001';
  return `LC-${year}-${suffix}`;
}

