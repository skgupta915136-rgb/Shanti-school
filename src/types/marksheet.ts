export type Language = 'en' | 'hi';

export type MediumType = 'Hindi' | 'Marathi' | 'English';

export type ResultStatus = 'PASS' | 'FAIL';

export interface SubjectMark {
  subjectCode: string;
  subjectName: string;
  subjectNameHi: string;
  maxMarks: number;
  passingMarks: number;
  obtainedMarks: number;
  grade: string;
  status: ResultStatus;
}

export interface MarksheetInput {
  grNumber: string;
  rollNumber: string;
  studentName: string;
  studentNameHi: string;
  dateOfBirth: string;
  className: string;
  division: string;
  academicYear: string;
  examName: string;
  examNameHi: string;
  medium: MediumType;
  subjects: Array<{
    subjectCode: string;
    subjectName: string;
    subjectNameHi: string;
    maxMarks: number;
    passingMarks: number;
    obtainedMarks: number;
  }>;
  remarks: string;
}

export interface MarksheetRecord {
  id: string;
  grNumber: string;
  rollNumber: string;
  studentName: string;
  studentNameHi: string;
  dateOfBirth: string;
  className: string;
  division: string;
  academicYear: string;
  examName: string;
  examNameHi: string;
  medium: MediumType;
  lookupHash: string;
  subjects: SubjectMark[];
  totalMaxMarks: number;
  totalObtainedMarks: number;
  percentage: number;
  overallGrade: string;
  result: ResultStatus;
  remarks: string;
  createdBy: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PublicExamItem {
  marksheetId: string;
  examName: string;
  examNameHi: string;
  academicYear: string;
  className: string;
  division: string;
  rollNumber: string;
  subjects: SubjectMark[];
  totalMaxMarks: number;
  totalObtainedMarks: number;
  percentage: number;
  overallGrade: string;
  result: ResultStatus;
  remarks: string;
  updatedAt: string;
}

export interface PublicMarksheetBundle {
  grNumber: string;
  studentName: string;
  studentNameHi: string;
  dateOfBirth: string;
  rollNumber: string;
  className: string;
  division: string;
  academicYear: string;
  medium: MediumType;
  exams: PublicExamItem[];
}

export interface ClassCountStat {
  className: string;
  studentCount: number;
  marksheetCount: number;
  passCount: number;
}

export interface AdminDashboardStats {
  totalStudents: number;
  totalMarksheets: number;
  passedCount: number;
  failedCount: number;
  passPercentage: number;
  classWiseStats: ClassCountStat[];
  recentMarksheets: MarksheetRecord[];
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'principal';
  createdAtIso: string;
}

export interface ClassDivisionGroup {
  key: string;
  className: string;
  division: string;
  studentCount: number;
  marksheetCount: number;
  records: MarksheetRecord[];
}

export interface ClassOverview {
  className: string;
  studentCount: number;
  marksheetCount: number;
  records: MarksheetRecord[];
  divisions: ClassDivisionGroup[];
}

export type VaultTriggerType = 'MANUAL' | 'AUTO_DAILY' | 'AUTO_BATCH';

export type VaultAuditAction =
  | 'VAULT_INITIALIZED'
  | 'BACKUP_CREATED'
  | 'AUTO_DAILY_BACKUP'
  | 'AUTO_BATCH_BACKUP'
  | 'BACKUP_FAILED'
  | 'BACKUP_DELETED'
  | 'BACKUP_EXPIRED_PURGED'
  | 'DOWNLOAD_PDF'
  | 'DOWNLOAD_JSON'
  | 'DOWNLOAD_CSV'
  | 'RESTORE_EXECUTED'
  | 'RESTORE_FAILED';

export interface VaultBackupRecord {
  backupId: string;
  triggerType: VaultTriggerType;
  status: 'VERIFIED' | 'FAILED';
  encryptionAlgorithm: string;
  ivB64: string;
  checksumSha256: string;
  encryptedPayloadB64: string;
  totalStudents: number;
  totalMarksheets: number;
  academicYears: string[];
  classCounts: Record<string, number>;
  yearCounts: Record<string, number>;
  retentionYears: number;
  retentionUntilIso: string;
  storageTarget: string;
  storageRetentionLockVerified: boolean;
  notes: string;
  createdBy: string;
  createdByEmail: string;
  createdAtIso: string;
}

export interface VaultScheduleRecord {
  scheduleId: string;
  frequencyHours: number;
  batchThreshold: number;
  lastBackupId: string;
  lastSuccessfulBackupAtIso: string;
  lastAutoAttemptAtIso: string;
  nextScheduledBackupAtIso: string;
  lastStatus: 'IDLE' | 'SUCCESS' | 'FAILED';
  lastTriggerType: 'NONE' | VaultTriggerType;
  lastErrorMessage: string;
  updatedBy: string;
  updatedAtIso: string;
}

export interface VaultAuditLogRecord {
  logId: string;
  action: VaultAuditAction;
  backupId: string;
  actorUid: string;
  actorEmail: string;
  details: string;
  createdAtIso: string;
}

export interface VaultArchivePayload {
  schemaVersion: number;
  schoolName: string;
  backupId: string;
  triggerType: VaultTriggerType;
  createdAtIso: string;
  retentionYears: number;
  retentionUntilIso: string;
  totalStudents: number;
  totalMarksheets: number;
  records: MarksheetRecord[];
}

export interface VaultDashboardSummary {
  totalArchivedStudents: number;
  totalBackupFiles: number;
  lastBackupAtIso: string | null;
  nextScheduledBackupAtIso: string | null;
  academicYearBreakdown: Array<{ academicYear: string; count: number }>;
  classBreakdown: Array<{ className: string; count: number }>;
}

export type RestoreMode = 'missing_only' | 'upsert_backup';

export interface RestoreResult {
  backupId: string;
  mode: RestoreMode;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  totalInBackup: number;
}

export interface VaultMatchedStudentRecord {
  backupId: string;
  backupCreatedAtIso: string;
  record: MarksheetRecord;
}

export type AdmissionStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';

export type GenderType = 'Male' | 'Female' | 'Other';

export interface AdmissionInput {
  studentName: string;
  gender: GenderType;
  dateOfBirth: string;
  className: string;
  medium: MediumType;
  academicYear: string;
  previousSchool: string;
  previousClass: string;
  category: string;
  fatherName: string;
  motherName: string;
  parentPhone: string;
  alternatePhone: string;
  parentEmail: string;
  parentOccupation: string;
  address: string;
  city: string;
  pincode: string;
}

export interface AdmissionDocumentsInput {
  fatherAadhaarFileName: string;
  fatherAadhaarDataUrl: string;
  motherAadhaarFileName: string;
  motherAadhaarDataUrl: string;
  studentAadhaarFileName: string;
  studentAadhaarDataUrl: string;
  oldLcFileName: string;
  oldLcDataUrl: string;
}

export interface AdmissionDocumentsRecord extends AdmissionDocumentsInput {
  admissionId: string;
  applicationNo: string;
  createdAtIso: string;
}

export interface AdmissionRecord extends AdmissionInput {
  admissionId: string;
  applicationNo: string;
  statusHash: string;
  fatherAadhaarFileName: string;
  motherAadhaarFileName: string;
  studentAadhaarFileName: string;
  oldLcFileName: string;
  status: AdmissionStatus;
  adminRemarks: string;
  reviewedBy: string;
  lcNumber: string;
  lcIssuedAtIso: string;
  parentNotifiedAtIso: string;
  parentNotificationText: string;
  submittedAtIso: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface PublicAdmissionStatusRecord {
  admissionId: string;
  applicationNo: string;
  studentName: string;
  gender: GenderType;
  dateOfBirth: string;
  className: string;
  medium: MediumType;
  academicYear: string;
  category: string;
  previousSchool: string;
  previousClass: string;
  fatherName: string;
  motherName: string;
  parentPhone: string;
  address: string;
  city: string;
  pincode: string;
  status: AdmissionStatus;
  adminRemarks: string;
  lcNumber: string;
  lcIssuedAtIso: string;
  parentNotifiedAtIso: string;
  parentNotificationText: string;
  submittedAtIso: string;
  updatedAtIso: string;
}

export type AdmissionFieldErrors = Partial<
  Record<
    | keyof AdmissionInput
    | 'fatherAadhaar'
    | 'motherAadhaar'
    | 'studentAadhaar'
    | 'oldLc',
    string
  >
>;

export interface AdmissionStats {
  total: number;
  pending: number;
  underReview: number;
  approved: number;
  rejected: number;
}

export interface AdminNotificationRecord {
  notificationId: string;
  type: 'NEW_ADMISSION';
  admissionId: string;
  applicationNo: string;
  studentName: string;
  className: string;
  medium: MediumType;
  fatherName: string;
  parentPhone: string;
  title: string;
  message: string;
  isRead: boolean;
  readBy: string;
  createdAtIso: string;
}

