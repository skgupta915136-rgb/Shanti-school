import type { Language } from '../types/marksheet';

export interface Translations {
  schoolName: string;
  schoolShortName: string;
  organizationName: string;
  establishedText: string;
  motto: string;
  portalSubtitle: string;
  navStudentPortal: string;
  navAdmission: string;
  navGradingScale: string;
  navAdminPortal: string;
  adminLoginBtn: string;
  adminDashboardBtn: string;
  logoutBtn: string;
  languageSwitchLabel: string;
  heroTitle: string;
  heroDescription: string;
  searchCardTitle: string;
  searchCardHint: string;
  grNumberLabel: string;
  grNumberPlaceholder: string;
  dobLabel: string;
  searchButton: string;
  searchingButton: string;
  validationGrRequired: string;
  validationDobRequired: string;
  notFoundTitle: string;
  notFoundMessage: string;
  networkErrorTitle: string;
  networkErrorMessage: string;
  privacyNote: string;
  howItWorksTitle: string;
  howStep1Title: string;
  howStep1Desc: string;
  howStep2Title: string;
  howStep2Desc: string;
  howStep3Title: string;
  howStep3Desc: string;
  gradingSectionTitle: string;
  gradingSectionSubtitle: string;
  gradeCol: string;
  rangeCol: string;
  remarkCol: string;
  // Certificate
  certificateTitle: string;
  examSwitcherLabel: string;
  studentNameLabel: string;
  grNoLabel: string;
  rollNoLabel: string;
  classDivLabel: string;
  academicYearLabel: string;
  examNameLabel: string;
  dobFieldLabel: string;
  mediumLabel: string;
  subjectCodeCol: string;
  subjectNameCol: string;
  maxMarksCol: string;
  passingMarksCol: string;
  obtainedMarksCol: string;
  subjectGradeCol: string;
  subjectStatusCol: string;
  totalLabel: string;
  totalMarksLabel: string;
  percentageLabel: string;
  overallGradeLabel: string;
  finalResultLabel: string;
  passLabel: string;
  failLabel: string;
  remarksLabel: string;
  classTeacherSig: string;
  examControllerSig: string;
  principalSig: string;
  issuedNotice: string;
  downloadPdfBtn: string;
  downloadingPdfBtn: string;
  printBtn: string;
  searchAgainBtn: string;
  // Admin Login
  adminLoginTitle: string;
  adminLoginSubtitle: string;
  emailLabel: string;
  passwordLabel: string;
  signInBtn: string;
  signingInBtn: string;
  googleSignInBtn: string;
  orDivider: string;
  unauthorizedTitle: string;
  unauthorizedDesc: string;
  backToStudentPortal: string;
  securityNotice: string;
  // Admin Dashboard
  dashboardTitle: string;
  dashboardSubtitle: string;
  addMarksheetBtn: string;
  importCsvBtn: string;
  exportCsvBtn: string;
  kpiTotalStudents: string;
  kpiTotalMarksheets: string;
  kpiPassRate: string;
  kpiActiveClasses: string;
  classWiseTitle: string;
  classWiseEmpty: string;
  studentsCountLabel: string;
  marksheetsCountLabel: string;
  recentTitle: string;
  recentEmpty: string;
  allRecordsTitle: string;
  searchTablePlaceholder: string;
  filterAllClasses: string;
  filterAllDivisions: string;
  filterAllResults: string;
  classBulkPdfTitle: string;
  classBulkPdfSubtitle: string;
  classBulkPdfEmpty: string;
  downloadClassPdfBtn: string;
  downloadFilteredPdfBtn: string;
  generatingBulkPdfBtn: string;
  actionsCol: string;
  viewAction: string;
  editAction: string;
  deleteAction: string;
  noMatchingRecords: string;
  // Form Modal
  createModalTitle: string;
  editModalTitle: string;
  saveMarksheetBtn: string;
  savingBtn: string;
  cancelBtn: string;
  addSubjectBtn: string;
  loadClassPresetBtn: string;
  confirmDeleteTitle: string;
  confirmDeleteDesc: string;
  confirmDeleteBtn: string;
  clearAllBtn: string;
  confirmClearAllTitle: string;
  confirmClearAllDesc: string;
  confirmClearAllBtn: string;
  manageAdminsBtn: string;
  tryDifferentAccountBtn: string;
  adminRecordsTab: string;
  // School Data Vault
  vaultNavBtn: string;
  vaultEyebrow: string;
  vaultTitle: string;
  vaultSubtitle: string;
  vaultRefreshBtn: string;
  vaultCreateBackupBtn: string;
  vaultCreatingBtn: string;
  vaultFailureAlertTitle: string;
  vaultBackupFailedPrefix: string;
  vaultNoLiveRecordsError: string;
  vaultBackupCreatedSuccess: string;
  vaultDownloadSuccess: string;
  vaultDownloadFailed: string;
  vaultRestoreSuccess: string;
  vaultRestoreFailed: string;
  vaultNoteLabel: string;
  vaultNotePlaceholder: string;
  vaultAutoBatchInfo: string;
  vaultLiveCountLabel: string;
  vaultKpiArchivedStudents: string;
  vaultKpiBackupFiles: string;
  vaultImmutableRulesTag: string;
  vaultKpiLastBackup: string;
  vaultNoBackupYet: string;
  vaultKpiNextBackup: string;
  vaultDueOnNextAdminCheck: string;
  vaultDailyCadenceSub: string;
  vaultLatestSnapshotSub: string;
  vaultSecEncTitle: string;
  vaultSecEncDesc: string;
  vaultSecImmutTitle: string;
  vaultSecImmutDesc: string;
  vaultSecGcsTitle: string;
  vaultSecGcsDesc: string;
  vaultYearBreakdownTitle: string;
  vaultClassBreakdownTitle: string;
  vaultNoArchiveDataYet: string;
  vaultArchiveHistoryTab: string;
  vaultAuditLogTab: string;
  vaultNoAuditLogsYet: string;
  vaultRestoreBtn: string;
  vaultMarksheetPdfBtn: string;
  vaultDeleteBtn: string;
  vaultDeleteConfirmTitle: string;
  vaultDeleteConfirmDesc: string;
  vaultDeletingBtn: string;
  vaultDeleteSuccess: string;
  vaultDeleteFailed: string;
  vaultFinderTitle: string;
  vaultFinderSubtitle: string;
  vaultFinderGrLabel: string;
  vaultFinderDobLabel: string;
  vaultFinderClassLabel: string;
  vaultFinderAllClasses: string;
  vaultFinderSearchBtn: string;
  vaultFinderSearchingBtn: string;
  vaultFinderClearBtn: string;
  vaultFinderEmptyPrompt: string;
  vaultFinderNoMatch: string;
  vaultFinderRestoreOneBtn: string;
  vaultFinderRestoreOneSuccess: string;
  vaultFinderClassClickHint: string;
  vaultRestoreConfirmTitle: string;
  vaultRestoreWarningText: string;
  vaultRestoreModeMissingTitle: string;
  vaultRestoreModeMissingDesc: string;
  vaultRestoreModeUpsertTitle: string;
  vaultRestoreModeUpsertDesc: string;
  vaultConfirmRestoreBtn: string;
  vaultRestoringBtn: string;
  // Online Admission Portal & Admin Notifications
  admissionHeroEyebrow: string;
  admissionHeroTitle: string;
  admissionHeroSubtitle: string;
  admissionOpenCta: string;
  admissionBannerTitle: string;
  admissionBannerDesc: string;
  admissionSec1Title: string;
  admissionSec2Title: string;
  admissionSec3Title: string;
  admissionStudentFullName: string;
  admissionGender: string;
  admissionGenderMale: string;
  admissionGenderFemale: string;
  admissionGenderOther: string;
  admissionDob: string;
  admissionClassApplying: string;
  admissionMedium: string;
  admissionAcademicYear: string;
  admissionCategory: string;
  admissionPrevSchool: string;
  admissionPrevClass: string;
  admissionFatherName: string;
  admissionMotherName: string;
  admissionParentPhone: string;
  admissionAltPhone: string;
  admissionParentEmail: string;
  admissionParentOccupation: string;
  admissionAddress: string;
  admissionCity: string;
  admissionPincode: string;
  admissionDeclaration: string;
  admissionDeclarationErr: string;
  admissionSubmitBtn: string;
  admissionSubmittingBtn: string;
  admissionSubmitFailed: string;
  admissionSuccessTitle: string;
  admissionSuccessSubtitle: string;
  admissionAppNoLabel: string;
  admissionSubmittedAtLabel: string;
  admissionDownloadReceiptBtn: string;
  admissionSubmitAnotherBtn: string;
  admissionModeNewTab: string;
  admissionModeStatusTab: string;
  admissionSec4Title: string;
  admissionSec4Hint: string;
  admissionFatherAadhaarLabel: string;
  admissionMotherAadhaarLabel: string;
  admissionStudentAadhaarLabel: string;
  admissionOldLcLabel: string;
  admissionOldLcMandatoryHint: string;
  admissionOldLcOptionalHint: string;
  admissionDocChooseBtn: string;
  admissionDocChangeBtn: string;
  admissionDocProcessing: string;
  admissionDocUploadedLabel: string;
  admissionStatusCardTitle: string;
  admissionStatusCardHint: string;
  admissionStatusAppNoPlaceholder: string;
  admissionStatusCheckBtn: string;
  admissionStatusCheckingBtn: string;
  admissionStatusNotFound: string;
  admissionStatusParentNotifTitle: string;
  admissionAutoLcTitle: string;
  admissionAutoLcNumberLabel: string;
  admissionDownloadLcBtn: string;
  adminAdmissionsTab: string;
  adminNotifBellLabel: string;
  adminNotifEmpty: string;
  adminNotifMarkAllRead: string;
  adminNotifNewBannerTitle: string;
  adminNotifViewAppBtn: string;
  adminAdmTitle: string;
  adminAdmSubtitle: string;
  adminAdmSearchPlaceholder: string;
  adminAdmAllStatuses: string;
  adminAdmTotalKpi: string;
  adminAdmPendingKpi: string;
  adminAdmReviewKpi: string;
  adminAdmApprovedKpi: string;
  adminAdmEmpty: string;
  adminAdmViewDetailsBtn: string;
  adminAdmDetailModalTitle: string;
  adminAdmDocsTitle: string;
  adminAdmLoadingDocs: string;
  adminAdmDownloadDocBtn: string;
  adminAdmApproveQuickBtn: string;
  adminAdmParentAlertTitle: string;
  adminAdmSendWhatsappBtn: string;
  adminAdmSendSmsBtn: string;
  adminAdmCopyMsgBtn: string;
  adminAdmCopiedBtn: string;
  adminAdmStatusLabel: string;
  adminAdmRemarksLabel: string;
  adminAdmRemarksPlaceholder: string;
  adminAdmSaveReviewBtn: string;
  adminAdmSavingReviewBtn: string;
  adminAdmDeleteBtn: string;
  footerCopyright: string;
  footerRights: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    schoolName: 'SHANTI HINDI / MARATHI MEDIUM & HIGH SCHOOL',
    schoolShortName: 'Shanti School',
    organizationName: 'SHANTI SHIKSHAN PRACHAR MANDAL',
    establishedText: 'Established : 1970',
    motto: 'विद्या विनयेन शोभते',
    portalSubtitle: 'Official Online Examination Result & Marksheet Portal',
    navStudentPortal: 'Student Portal',
    navAdmission: 'Online Admission',
    navGradingScale: 'Grading System',
    navAdminPortal: 'Admin Portal',
    adminLoginBtn: 'Admin Login',
    adminDashboardBtn: 'Admin Dashboard',
    logoutBtn: 'Logout',
    languageSwitchLabel: 'हिन्दी',
    heroTitle: 'Verify & Download Official Student Marksheets Online',
    heroDescription:
      'Access authentic academic marksheets from home using your General Register (GR) Number and Date of Birth. Issued under Shanti Shikshan Prachar Mandal.',
    searchCardTitle: 'Student Marksheet Search',
    searchCardHint: 'Enter exact GR Number and Date of Birth to unlock only your record.',
    grNumberLabel: 'GR Number (General Register No.)',
    grNumberPlaceholder: 'e.g. SH2026001',
    dobLabel: 'Date of Birth',
    searchButton: 'View Marksheet',
    searchingButton: 'Verifying Record...',
    validationGrRequired: 'Please enter a valid GR Number (2–32 alphanumeric characters, - or /).',
    validationDobRequired: 'Please select a valid Date of Birth.',
    notFoundTitle: 'No Matching Marksheet Found',
    notFoundMessage:
      'We could not verify a marksheet for this GR Number and Date of Birth combination. Please check your details or contact the school examination office.',
    networkErrorTitle: 'Connection Issue',
    networkErrorMessage: 'Unable to connect to the school marksheet server. Please try again in a moment.',
    privacyNote:
      'Privacy Protected: Records are strictly verified by matching both GR Number and Date of Birth. Students cannot browse or view any other student’s marksheet.',
    howItWorksTitle: 'How to Check Your Marksheet',
    howStep1Title: '01. Enter GR Number',
    howStep1Desc: 'Provide your school General Register Number printed on your fee receipt or ID card.',
    howStep2Title: '02. Verify Date of Birth',
    howStep2Desc: 'Select your official Date of Birth registered in the school roll.',
    howStep3Title: '03. Download or Print',
    howStep3Desc: 'View subject-wise grades and save an official A4 PDF copy immediately.',
    gradingSectionTitle: 'Official Grading & Evaluation Scale',
    gradingSectionSubtitle:
      'Minimum 35% marks in every subject and overall aggregate are required to qualify as PASS.',
    gradeCol: 'Grade',
    rangeCol: 'Marks Percentage',
    remarkCol: 'Performance Level',
    certificateTitle: 'STATEMENT OF MARKS / PROGRESS REPORT',
    examSwitcherLabel: 'Select Examination:',
    studentNameLabel: 'Student Name',
    grNoLabel: 'GR Number',
    rollNoLabel: 'Roll Number',
    classDivLabel: 'Class & Division',
    academicYearLabel: 'Academic Year',
    examNameLabel: 'Examination',
    dobFieldLabel: 'Date of Birth',
    mediumLabel: 'Medium',
    subjectCodeCol: 'Code',
    subjectNameCol: 'Subject',
    maxMarksCol: 'Max Marks',
    passingMarksCol: 'Min Pass',
    obtainedMarksCol: 'Obtained',
    subjectGradeCol: 'Grade',
    subjectStatusCol: 'Status',
    totalLabel: 'Grand Total',
    totalMarksLabel: 'Total Marks',
    percentageLabel: 'Percentage',
    overallGradeLabel: 'Overall Grade',
    finalResultLabel: 'Final Result',
    passLabel: 'PASS',
    failLabel: 'FAIL',
    remarksLabel: 'Remarks',
    classTeacherSig: 'Class Teacher',
    examControllerSig: 'Examination Controller',
    principalSig: 'Principal',
    issuedNotice:
      'This digitally generated marksheet is issued by Shanti Hindi / Marathi Medium & High School for parent and student convenience.',
    downloadPdfBtn: 'Download Marksheet PDF',
    downloadingPdfBtn: 'Generating PDF...',
    printBtn: 'Print Marksheet',
    searchAgainBtn: 'Search Again',
    adminLoginTitle: 'Authorized School Administrator Login',
    adminLoginSubtitle:
      'Sign in with your authorized school administrator credentials to upload, edit, or remove student marksheets.',
    emailLabel: 'Administrator Email',
    passwordLabel: 'Password',
    signInBtn: 'Sign In to Dashboard',
    signingInBtn: 'Authenticating...',
    googleSignInBtn: 'Sign in with Authorized Google Account',
    orDivider: 'OR',
    unauthorizedTitle: 'Access Restricted',
    unauthorizedDesc:
      'This account is not listed as an authorized school administrator. Please sign in with an authorized administrator email or ask the primary school admin to add your UID to the administrators registry.',
    backToStudentPortal: 'Return to Student Portal',
    securityNotice:
      'Public registration is disabled. Only pre-authorized school administrators can modify examination records.',
    dashboardTitle: 'Examination Records Administration',
    dashboardSubtitle: 'Manage student marksheets, class statistics, and examination publications.',
    addMarksheetBtn: 'Upload Marksheet',
    importCsvBtn: 'Bulk CSV / PDF Import',
    exportCsvBtn: 'Export CSV',
    kpiTotalStudents: 'Total Students',
    kpiTotalMarksheets: 'Total Marksheets',
    kpiPassRate: 'Overall Pass Rate',
    kpiActiveClasses: 'Classes Covered',
    classWiseTitle: 'Class-wise Student Count',
    classWiseEmpty: 'No class records uploaded yet.',
    studentsCountLabel: 'Students',
    marksheetsCountLabel: 'Marksheets',
    recentTitle: 'Recently Added & Updated Marksheets',
    recentEmpty: 'No marksheets uploaded yet. Use "Upload Marksheet" or "Bulk CSV / PDF Import" to add your school records.',
    allRecordsTitle: 'All Student Marksheets',
    searchTablePlaceholder: 'Search by student name, GR number, or roll number...',
    filterAllClasses: 'All Classes',
    filterAllDivisions: 'All Divisions',
    filterAllResults: 'All Results',
    classBulkPdfTitle: 'One-Click Class & Division Bulk PDF Download',
    classBulkPdfSubtitle: 'Download all marksheets of any class and division together in a single print-ready A4 PDF.',
    classBulkPdfEmpty: 'Upload marksheets to download class-wise and division-wise bulk PDFs in one click.',
    downloadClassPdfBtn: 'Download All PDF',
    downloadFilteredPdfBtn: 'Download Filtered PDF',
    generatingBulkPdfBtn: 'Generating PDF...',
    actionsCol: 'Actions',
    viewAction: 'Preview',
    editAction: 'Edit',
    deleteAction: 'Delete',
    noMatchingRecords: 'No marksheets match the current search or filter criteria.',
    createModalTitle: 'Upload New Student Marksheet',
    editModalTitle: 'Edit Student Marksheet',
    saveMarksheetBtn: 'Save & Publish Marksheet',
    savingBtn: 'Publishing...',
    cancelBtn: 'Cancel',
    addSubjectBtn: 'Add Subject Row',
    loadClassPresetBtn: 'Load Standard Subjects',
    confirmDeleteTitle: 'Delete Marksheet Record',
    confirmDeleteDesc:
      'Are you sure you want to permanently delete this marksheet? The student will no longer be able to view it in the portal.',
    confirmDeleteBtn: 'Delete Marksheet',
    clearAllBtn: 'Clear All',
    confirmClearAllTitle: 'Delete All Marksheets',
    confirmClearAllDesc:
      'Are you sure you want to permanently delete all marksheets from the portal? This action cannot be undone.',
    confirmClearAllBtn: 'Yes, Delete All',
    manageAdminsBtn: 'Authorized Admins',
    tryDifferentAccountBtn: 'Sign in with Another Account',
    adminRecordsTab: 'Examination Records',
    vaultNavBtn: 'Data Vault',
    vaultEyebrow: '1-Year Auto-Expiry Encrypted Archive · Std. 1 – Std. 10',
    vaultTitle: 'School Data Vault',
    vaultSubtitle:
      'Encrypted cloud snapshots of all student marksheets, academic years, and class records — protected for 1 year and automatically deleted after 1 year.',
    vaultRefreshBtn: 'Refresh Vault',
    vaultCreateBackupBtn: 'Create Vault Backup Now',
    vaultCreatingBtn: 'Encrypting & Saving...',
    vaultFailureAlertTitle: 'Backup / Vault Warning',
    vaultBackupFailedPrefix: 'Backup failed',
    vaultNoLiveRecordsError: 'No live marksheet records available to back up yet.',
    vaultBackupCreatedSuccess: 'Encrypted School Data Vault backup created and verified',
    vaultDownloadSuccess: 'Decrypted & verified backup downloaded',
    vaultDownloadFailed: 'Backup download failed',
    vaultRestoreSuccess: 'Backup restored cleanly',
    vaultRestoreFailed: 'Backup restore failed',
    vaultNoteLabel: 'Backup Snapshot Note (Optional)',
    vaultNotePlaceholder: 'e.g. Annual Final Exam Std 1–10 Archive 2025-26',
    vaultAutoBatchInfo: 'Auto-backup runs daily & after ≥{count} bulk CSV uploads',
    vaultLiveCountLabel: 'Live Portal Marksheets',
    vaultKpiArchivedStudents: 'Archived Students',
    vaultKpiBackupFiles: 'Total Backup Files',
    vaultImmutableRulesTag: 'Locked 1 yr · auto-deletes after 1 yr',
    vaultKpiLastBackup: 'Last Backup Date',
    vaultNoBackupYet: 'No backup created yet',
    vaultKpiNextBackup: 'Next Scheduled Backup',
    vaultDueOnNextAdminCheck: 'Due on active admin session',
    vaultDailyCadenceSub: 'Automatic 24-hour check + batch trigger',
    vaultLatestSnapshotSub: 'From latest verified archive',
    vaultSecEncTitle: 'AES-256-GCM + SHA-256 Verified',
    vaultSecEncDesc:
      'Every backup payload is encrypted with AES-256-GCM before saving to Firestore and verified with a SHA-256 integrity digest on download or restore.',
    vaultSecImmutTitle: '1-Year Auto-Expiry & Audit Trail',
    vaultSecImmutDesc:
      'Backups cannot be altered once encrypted, automatically expire after 1 year, and any authorized admin deletion is permanently logged in the audit trail.',
    vaultSecGcsTitle: 'Firestore TTL Policy Note',
    vaultSecGcsDesc:
      'Each backup saves an expiresAt timestamp (+1 year). Expired backups auto-delete when Admin opens; enable Firestore TTL on "expiresAt" in Firebase Console to also purge while closed.',
    vaultYearBreakdownTitle: 'Academic-Year-Wise Records',
    vaultClassBreakdownTitle: 'Class-Wise Archived Records (1st to 10th)',
    vaultNoArchiveDataYet: 'No archived vault backups recorded yet.',
    vaultArchiveHistoryTab: 'Archive History',
    vaultAuditLogTab: 'Security Audit Log',
    vaultNoAuditLogsYet: 'No vault audit entries recorded yet.',
    vaultRestoreBtn: 'Restore',
    vaultMarksheetPdfBtn: 'Marksheet PDF',
    vaultDeleteBtn: 'Delete',
    vaultDeleteConfirmTitle: 'Delete Backup File',
    vaultDeleteConfirmDesc:
      'Are you sure you want to delete this backup snapshot? Live student marksheets will not be affected, and this deletion will be recorded in the Security Audit Log.',
    vaultDeletingBtn: 'Deleting...',
    vaultDeleteSuccess: 'Backup deleted from School Data Vault',
    vaultDeleteFailed: 'Failed to delete backup',
    vaultFinderTitle: 'Find Student Backup (GR No., DOB & Class-Wise)',
    vaultFinderSubtitle:
      'Enter GR Number and Date of Birth to retrieve any student’s backed-up marksheet across archives, or choose/click a class (Std. 1–10) to view class-wise archived records.',
    vaultFinderGrLabel: 'GR Number',
    vaultFinderDobLabel: 'Date of Birth',
    vaultFinderClassLabel: 'Class (Std. 1–10)',
    vaultFinderAllClasses: 'All Classes',
    vaultFinderSearchBtn: 'Find in Backup',
    vaultFinderSearchingBtn: 'Decrypting & Searching...',
    vaultFinderClearBtn: 'Clear',
    vaultFinderEmptyPrompt:
      'Enter a student’s GR Number & Date of Birth (or select any Class 1st–10th) and click "Find in Backup".',
    vaultFinderNoMatch: 'No archived student marksheet matched your GR Number / Date of Birth / Class.',
    vaultFinderRestoreOneBtn: 'Restore Student',
    vaultFinderRestoreOneSuccess: 'Restored student marksheet to live records',
    vaultFinderClassClickHint: 'Click any class below to view its archived students:',
    vaultRestoreConfirmTitle: 'Confirm Backup Restore',
    vaultRestoreWarningText:
      'Restoring an older archive will verify its AES-256-GCM signature and merge records into the live portal. Unrelated live marksheets outside this backup will NEVER be deleted.',
    vaultRestoreModeMissingTitle: 'Restore Missing Records Only (Safest)',
    vaultRestoreModeMissingDesc:
      'Adds deleted or missing marksheets from the backup while leaving all existing live records untouched.',
    vaultRestoreModeUpsertTitle: 'Restore Missing + Overwrite Matching Records',
    vaultRestoreModeUpsertDesc:
      'Replaces matching marksheet IDs with the backup snapshot and preserves unrelated live records.',
    vaultConfirmRestoreBtn: 'Confirm & Restore Now',
    vaultRestoringBtn: 'Decrypting & Restoring...',
    admissionHeroEyebrow: 'Online Admission Application · Std. 1 to Std. 10',
    admissionHeroTitle: 'Apply Online for School Admission',
    admissionHeroSubtitle:
      'Parents can submit complete student, parent/guardian, and residential details online. Upon submission, the school administration office receives an instant live notification.',
    admissionOpenCta: 'Apply for Admission',
    admissionBannerTitle: 'New Academic Admissions Open',
    admissionBannerDesc: 'Submit your child’s admission form online from home in 2 minutes.',
    admissionSec1Title: '1. Student Particulars',
    admissionSec2Title: '2. Parents / Guardian Contact Details',
    admissionSec3Title: '3. Residential Address & Declaration',
    admissionStudentFullName: 'Student Full Name',
    admissionGender: 'Gender',
    admissionGenderMale: 'Male',
    admissionGenderFemale: 'Female',
    admissionGenderOther: 'Other',
    admissionDob: 'Date of Birth',
    admissionClassApplying: 'Applying For Class',
    admissionMedium: 'Preferred Medium',
    admissionAcademicYear: 'Academic Year',
    admissionCategory: 'Category',
    admissionPrevSchool: 'Previous School Name (Optional)',
    admissionPrevClass: 'Previous Class Passed (Optional)',
    admissionFatherName: "Father's Full Name",
    admissionMotherName: "Mother's Full Name",
    admissionParentPhone: 'Parent Mobile Number',
    admissionAltPhone: 'Alternate Mobile Number (Optional)',
    admissionParentEmail: 'Parent Email Address (Optional)',
    admissionParentOccupation: 'Parent Occupation (Optional)',
    admissionAddress: 'Full Residential Address',
    admissionCity: 'City / Village',
    admissionPincode: 'PIN Code (6 Digits)',
    admissionDeclaration:
      'I hereby declare that all student, parent, and address details filled above are true and accurate to the best of my knowledge.',
    admissionDeclarationErr: 'Please check the parent declaration box before submitting.',
    admissionSubmitBtn: 'Submit Admission Application',
    admissionSubmittingBtn: 'Submitting & Notifying School Admin...',
    admissionSubmitFailed: 'Unable to submit admission application. Please try again.',
    admissionSuccessTitle: 'Admission Application Submitted Successfully',
    admissionSuccessSubtitle:
      'Your child’s admission form has been recorded and an instant live alert has been sent to the School Administrator.',
    admissionAppNoLabel: 'Application Number',
    admissionSubmittedAtLabel: 'Submitted On',
    admissionDownloadReceiptBtn: 'Download Admission Receipt PDF',
    admissionSubmitAnotherBtn: 'Submit Another Application',
    admissionModeNewTab: 'New Admission Form',
    admissionModeStatusTab: 'Check Admission Status',
    admissionSec4Title: '4. Compulsory Aadhaar & School Leaving Documents',
    admissionSec4Hint:
      "Upload clear JPG, PNG, WEBP image or PDF copies. Father's, Mother's, and Student's Aadhaar Cards are compulsory for all classes. Previous School Leaving Certificate (Old LC) is compulsory for Std. 5 to Std. 10.",
    admissionFatherAadhaarLabel: "Father's Aadhaar Card",
    admissionMotherAadhaarLabel: "Mother's Aadhaar Card",
    admissionStudentAadhaarLabel: "Student's Aadhaar Card",
    admissionOldLcLabel: 'Previous School Leaving Certificate (Old LC)',
    admissionOldLcMandatoryHint: 'Compulsory for Std. 5 to Std. 10 admissions',
    admissionOldLcOptionalHint: 'Optional for Std. 1 to Std. 4 (Recommended if applicable)',
    admissionDocChooseBtn: 'Upload File (Image / PDF)',
    admissionDocChangeBtn: 'Replace File',
    admissionDocProcessing: 'Optimizing document...',
    admissionDocUploadedLabel: 'Uploaded',
    admissionStatusCardTitle: 'Check Admission Approval Status & Notification',
    admissionStatusCardHint:
      'Enter your Application Number and Student Date of Birth to check admission approval status, school remarks, and registered mobile notification details.',
    admissionStatusAppNoPlaceholder: 'e.g. ADM-2026-XXXXXX',
    admissionStatusCheckBtn: 'Check Admission Status',
    admissionStatusCheckingBtn: 'Checking Status...',
    admissionStatusNotFound:
      'No admission application matched this Application Number and Date of Birth.',
    admissionStatusParentNotifTitle: 'Official Approval Notification Sent for Registered Mobile',
    admissionAutoLcTitle: 'Auto-Generated School Leaving Certificate (LC)',
    admissionAutoLcNumberLabel: 'Official LC Number',
    admissionDownloadLcBtn: 'Download Official LC PDF',
    adminAdmissionsTab: 'Admissions',
    adminNotifBellLabel: 'Live Notifications',
    adminNotifEmpty: 'No admission notifications received yet.',
    adminNotifMarkAllRead: 'Mark all read',
    adminNotifNewBannerTitle: 'New Online Admission Received',
    adminNotifViewAppBtn: 'View Full Details',
    adminAdmTitle: 'Online Admission Applications',
    adminAdmSubtitle:
      'Verify parent/student Aadhaar & Old LC uploads, auto-generate LC on approval, and notify parents on their registered mobile number.',
    adminAdmSearchPlaceholder: 'Search student, father/mother name, mobile, or application no...',
    adminAdmAllStatuses: 'All Statuses',
    adminAdmTotalKpi: 'Total Applications',
    adminAdmPendingKpi: 'New / Pending',
    adminAdmReviewKpi: 'Under Review',
    adminAdmApprovedKpi: 'Approved',
    adminAdmEmpty: 'No online admission applications submitted yet.',
    adminAdmViewDetailsBtn: 'View All Details',
    adminAdmDetailModalTitle: 'Complete Admission Application & Documents',
    adminAdmDocsTitle: 'Uploaded Aadhaar Cards & Previous LC',
    adminAdmLoadingDocs: 'Loading uploaded documents...',
    adminAdmDownloadDocBtn: 'Download File',
    adminAdmApproveQuickBtn: 'Approve Admission & Auto-Generate LC',
    adminAdmParentAlertTitle: 'Notify Parent on Registered Mobile Number',
    adminAdmSendWhatsappBtn: 'Send via WhatsApp',
    adminAdmSendSmsBtn: 'Send SMS',
    adminAdmCopyMsgBtn: 'Copy Message',
    adminAdmCopiedBtn: 'Copied!',
    adminAdmStatusLabel: 'Application Status',
    adminAdmRemarksLabel: 'School Office Remarks (Optional)',
    adminAdmRemarksPlaceholder: 'e.g. Documents verified, admission confirmed...',
    adminAdmSaveReviewBtn: 'Save Status & Remarks',
    adminAdmSavingReviewBtn: 'Updating...',
    adminAdmDeleteBtn: 'Delete Application',
    footerCopyright: 'Shanti Shikshan Prachar Mandal · Shanti Hindi / Marathi Medium & High School',
    footerRights: 'Established 1970 · Official Online Marksheet Portal',
  },
  hi: {
    schoolName: 'शांति हिंदी / मराठी माध्यम एवं उच्च विद्यालय',
    schoolShortName: 'शांति विद्यालय',
    organizationName: 'शांति शिक्षण प्रचार मंडल',
    establishedText: 'स्थापित : 1970',
    motto: 'विद्या विनयेन शोभते',
    portalSubtitle: 'आधिकारिक ऑनलाइन परीक्षा परिणाम एवं अंकपत्र पोर्टल',
    navStudentPortal: 'छात्र पोर्टल',
    navAdmission: 'ऑनलाइन प्रवेश',
    navGradingScale: 'ग्रेडिंग प्रणाली',
    navAdminPortal: 'प्रशासन पोर्टल',
    adminLoginBtn: 'एडमिन लॉगिन',
    adminDashboardBtn: 'एडमिन डैशबोर्ड',
    logoutBtn: 'लॉगआउट',
    languageSwitchLabel: 'English',
    heroTitle: 'आधिकारिक छात्र अंकपत्र ऑनलाइन देखें और डाउनलोड करें',
    heroDescription:
      'घर बैठे अपने जनरल रजिस्टर (GR) नंबर और जन्म तिथि की सहायता से अपना प्रमाणित अंकपत्र प्राप्त करें। शांति शिक्षण प्रचार मंडल द्वारा जारी।',
    searchCardTitle: 'छात्र अंकपत्र खोजें',
    searchCardHint: 'केवल अपना परिणाम देखने के लिए सटीक जीआर नंबर और जन्म तिथि दर्ज करें।',
    grNumberLabel: 'जीआर नंबर (जनरल रजिस्टर नंबर)',
    grNumberPlaceholder: 'उदा. SH2026001',
    dobLabel: 'जन्म तिथि',
    searchButton: 'अंकपत्र देखें',
    searchingButton: 'सत्यापन हो रहा है...',
    validationGrRequired: 'कृपया सही जीआर नंबर दर्ज करें (2–32 अक्षर/अंक, - या /)।',
    validationDobRequired: 'कृपया सही जन्म तिथि चुनें।',
    notFoundTitle: 'कोई अंकपत्र नहीं मिला',
    notFoundMessage:
      'इस जीआर नंबर और जन्म तिथि के लिए कोई अंकपत्र उपलब्ध नहीं है। कृपया विवरण जांचें या विद्यालय परीक्षा कार्यालय से संपर्क करें।',
    networkErrorTitle: 'कनेक्शन त्रुटि',
    networkErrorMessage: 'विद्यालय सर्वर से संपर्क नहीं हो सका। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
    privacyNote:
      'गोपनीयता सुरक्षित: जीआर नंबर और जन्म तिथि दोनों के मिलान से ही अंकपत्र खुलता है। कोई भी छात्र अन्य छात्रों का रिकॉर्ड नहीं देख सकता।',
    howItWorksTitle: 'अंकपत्र जांचने की प्रक्रिया',
    howStep1Title: '01. जीआर नंबर दर्ज करें',
    howStep1Desc: 'अपने शुल्क रसीद या पहचान पत्र पर अंकित जनरल रजिस्टर नंबर भरें।',
    howStep2Title: '02. जन्म तिथि सत्यापित करें',
    howStep2Desc: 'विद्यालय अभिलेख में दर्ज अपनी सही जन्म तिथि चुनें।',
    howStep3Title: '03. डाउनलोड या प्रिंट करें',
    howStep3Desc: 'विषयवार अंक देखें और आधिकारिक A4 पीडीएफ तुरंत सेव करें।',
    gradingSectionTitle: 'आधिकारिक ग्रेडिंग एवं मूल्यांकन प्रणाली',
    gradingSectionSubtitle:
      'उत्तीर्ण (PASS) होने के लिए प्रत्येक विषय तथा कुल योग में न्यूनतम 35% अंक अनिवार्य हैं।',
    gradeCol: 'ग्रेड',
    rangeCol: 'प्रतिशत सीमा',
    remarkCol: 'प्रदर्शन स्तर',
    certificateTitle: 'अंक तालिका / प्रगति पत्रक',
    examSwitcherLabel: 'परीक्षा चुनें:',
    studentNameLabel: 'छात्र / छात्रा का नाम',
    grNoLabel: 'जीआर नंबर',
    rollNoLabel: 'रोल नंबर',
    classDivLabel: 'कक्षा एवं विभाग',
    academicYearLabel: 'शैक्षणिक वर्ष',
    examNameLabel: 'परीक्षा का नाम',
    dobFieldLabel: 'जन्म तिथि',
    mediumLabel: 'माध्यम',
    subjectCodeCol: 'कोड',
    subjectNameCol: 'विषय',
    maxMarksCol: 'पूर्णांक',
    passingMarksCol: 'न्यूनतम',
    obtainedMarksCol: 'प्राप्तांक',
    subjectGradeCol: 'ग्रेड',
    subjectStatusCol: 'स्थिति',
    totalLabel: 'कुल योग',
    totalMarksLabel: 'कुल प्राप्तांक',
    percentageLabel: 'प्रतिशत',
    overallGradeLabel: 'समग्र ग्रेड',
    finalResultLabel: 'अंतिम परिणाम',
    passLabel: 'उत्तीर्ण (PASS)',
    failLabel: 'अनुत्तीर्ण (FAIL)',
    remarksLabel: 'विशेष टिप्पणी',
    classTeacherSig: 'कक्षा शिक्षक',
    examControllerSig: 'परीक्षा नियंत्रक',
    principalSig: 'प्रधानाचार्य',
    issuedNotice:
      'यह डिजिटल अंकपत्र शांति हिंदी / मराठी माध्यम एवं उच्च विद्यालय द्वारा छात्रों और अभिभावकों की सुविधा हेतु जारी किया गया है।',
    downloadPdfBtn: 'अंकपत्र PDF डाउनलोड करें',
    downloadingPdfBtn: 'PDF बन रहा है...',
    printBtn: 'अंकपत्र प्रिंट करें',
    searchAgainBtn: 'पुनः खोजें',
    adminLoginTitle: 'अधिकृत विद्यालय व्यवस्थापक लॉगिन',
    adminLoginSubtitle:
      'छात्र अंकपत्र अपलोड, संपादित या हटाने के लिए अपने अधिकृत व्यवस्थापक खाते से लॉगिन करें।',
    emailLabel: 'व्यवस्थापक ईमेल',
    passwordLabel: 'पासवर्ड',
    signInBtn: 'डैशबोर्ड में लॉगिन करें',
    signingInBtn: 'सत्यापन जारी है...',
    googleSignInBtn: 'अधिकृत Google खाते से साइन इन करें',
    orDivider: 'या',
    unauthorizedTitle: 'प्रवेश प्रतिबंधित',
    unauthorizedDesc:
      'यह खाता अधिकृत विद्यालय व्यवस्थापक के रूप में पंजीकृत नहीं है। कृपया अधिकृत ईमेल से लॉगिन करें।',
    backToStudentPortal: 'छात्र पोर्टल पर लौटें',
    securityNotice:
      'सार्वजनिक पंजीकरण बंद है। केवल अधिकृत विद्यालय प्रशासन ही परीक्षा अभिलेखों में बदलाव कर सकता है।',
    dashboardTitle: 'परीक्षा अभिलेख प्रबंधन डैशबोर्ड',
    dashboardSubtitle: 'छात्र अंकपत्र, कक्षावार संख्या और परीक्षा परिणाम प्रबंधित करें।',
    addMarksheetBtn: 'नया अंकपत्र अपलोड करें',
    importCsvBtn: 'CSV / PDF से आयात करें',
    exportCsvBtn: 'CSV निर्यात करें',
    kpiTotalStudents: 'कुल छात्र',
    kpiTotalMarksheets: 'कुल अंकपत्र',
    kpiPassRate: 'उत्तीर्ण प्रतिशत',
    kpiActiveClasses: 'सक्रिय कक्षाएं',
    classWiseTitle: 'कक्षावार छात्र संख्या',
    classWiseEmpty: 'अभी कोई कक्षा रिकॉर्ड अपलोड नहीं है।',
    studentsCountLabel: 'छात्र',
    marksheetsCountLabel: 'अंकपत्र',
    recentTitle: 'हाल ही में जोड़े व अपडेट किए गए अंकपत्र',
    recentEmpty: 'अभी कोई अंकपत्र उपलब्ध नहीं है। विद्यालय के रिकॉर्ड जोड़ने के लिए "नया अंकपत्र अपलोड करें" या "CSV / PDF से आयात करें" का उपयोग करें।',
    allRecordsTitle: 'सभी छात्र अंकपत्र',
    searchTablePlaceholder: 'छात्र का नाम, जीआर नंबर या रोल नंबर खोजें...',
    filterAllClasses: 'सभी कक्षाएं',
    filterAllDivisions: 'सभी विभाग',
    filterAllResults: 'सभी परिणाम',
    classBulkPdfTitle: 'कक्षा एवं विभाग अनुसार 1-क्लिक बल्क PDF डाउनलोड',
    classBulkPdfSubtitle: 'किसी भी कक्षा और विभाग के सभी छात्रों के अंकपत्र एक ही A4 PDF में एक साथ डाउनलोड करें।',
    classBulkPdfEmpty: 'एक क्लिक में कक्षा और विभागवार सभी अंकपत्र PDF डाउनलोड करने के लिए पहले अंकपत्र अपलोड करें।',
    downloadClassPdfBtn: 'सभी PDF डाउनलोड करें',
    downloadFilteredPdfBtn: 'चयनित PDF डाउनलोड करें',
    generatingBulkPdfBtn: 'PDF बन रहा है...',
    actionsCol: 'कार्य',
    viewAction: 'देखें',
    editAction: 'संपादित करें',
    deleteAction: 'हटाएं',
    noMatchingRecords: 'खोज मानदंड से मेल खाने वाला कोई अंकपत्र नहीं मिला।',
    createModalTitle: 'नया छात्र अंकपत्र अपलोड करें',
    editModalTitle: 'छात्र अंकपत्र संपादित करें',
    saveMarksheetBtn: 'सहेजें और प्रकाशित करें',
    savingBtn: 'सहेजा जा रहा है...',
    cancelBtn: 'रद्द करें',
    addSubjectBtn: 'विषय जोड़ें',
    loadClassPresetBtn: 'मानक विषय भरें',
    confirmDeleteTitle: 'अंकपत्र हटाएं',
    confirmDeleteDesc:
      'क्या आप वाकई इस अंकपत्र को स्थायी रूप से हटाना चाहते हैं? हटाने के बाद छात्र इसे पोर्टल पर नहीं देख सकेंगे।',
    confirmDeleteBtn: 'अंकपत्र हटाएं',
    clearAllBtn: 'सभी हटाएं',
    confirmClearAllTitle: 'सभी अंकपत्र हटाएं',
    confirmClearAllDesc:
      'क्या आप वाकई पोर्टल से सभी अंकपत्र स्थायी रूप से हटाना चाहते हैं? यह क्रिया पूर्ववत नहीं की जा सकती।',
    confirmClearAllBtn: 'हाँ, सभी हटाएं',
    manageAdminsBtn: 'अधिकृत एडमिन',
    tryDifferentAccountBtn: 'दूसरे खाते से लॉगिन करें',
    adminRecordsTab: 'परीक्षा अभिलेख',
    vaultNavBtn: 'डेटा वॉल्ट',
    vaultEyebrow: '1-वर्षीय ऑटो-एक्सपायरी एन्क्रिप्टेड आर्काइव · कक्षा 1 – 10',
    vaultTitle: 'स्कूल डेटा वॉल्ट (School Data Vault)',
    vaultSubtitle:
      'सभी छात्र अंकपत्रों, शैक्षणिक वर्षों और कक्षा रिकॉर्ड का सुरक्षित क्लाउड बैकअप — 1 वर्ष तक सुरक्षित और 1 वर्ष बाद स्वतः डिलीट होने की व्यवस्था।',
    vaultRefreshBtn: 'वॉल्ट रीफ़्रेश करें',
    vaultCreateBackupBtn: 'अभी वॉल्ट बैकअप बनाएं',
    vaultCreatingBtn: 'एन्क्रिप्ट व सेव हो रहा है...',
    vaultFailureAlertTitle: 'बैकअप / वॉल्ट चेतावनी',
    vaultBackupFailedPrefix: 'बैकअप विफल रहा',
    vaultNoLiveRecordsError: 'बैकअप के लिए अभी कोई लाइव अंकपत्र रिकॉर्ड उपलब्ध नहीं है।',
    vaultBackupCreatedSuccess: 'एन्क्रिप्टेड स्कूल डेटा वॉल्ट बैकअप सफलतापूर्वक सहेजा गया',
    vaultDownloadSuccess: 'सत्यापित बैकअप फ़ाइल डाउनलोड हो गई',
    vaultDownloadFailed: 'बैकअप डाउनलोड विफल रहा',
    vaultRestoreSuccess: 'बैकअप सफलतापूर्वक रीस्टोर किया गया',
    vaultRestoreFailed: 'बैकअप रीस्टोर विफल रहा',
    vaultNoteLabel: 'बैकअप टिप्पणी (वैकल्पिक)',
    vaultNotePlaceholder: 'उदा. वार्षिक परीक्षा कक्षा 1–10 आर्काइव 2025-26',
    vaultAutoBatchInfo: 'दैनिक ऑटो-बैकअप और ≥{count} CSV अपलोड पर स्वचालित बैकअप',
    vaultLiveCountLabel: 'लाइव पोर्टल अंकपत्र',
    vaultKpiArchivedStudents: 'आर्काइव किए गए छात्र',
    vaultKpiBackupFiles: 'कुल बैकअप फ़ाइलें',
    vaultImmutableRulesTag: '1 वर्ष लॉक · 1 वर्ष बाद स्वतः डिलीट',
    vaultKpiLastBackup: 'अंतिम बैकअप तिथि',
    vaultNoBackupYet: 'अभी कोई बैकअप नहीं बना है',
    vaultKpiNextBackup: 'अगला निर्धारित बैकअप',
    vaultDueOnNextAdminCheck: 'सक्रिय एडमिन सत्र पर देय',
    vaultDailyCadenceSub: 'स्वचालित 24-घंटे की जांच + बैच ट्रिगर',
    vaultLatestSnapshotSub: 'नवीनतम सत्यापित आर्काइव से',
    vaultSecEncTitle: 'AES-256-GCM + SHA-256 सत्यापित',
    vaultSecEncDesc:
      'प्रत्येक बैकअप डेटा को सहेजने से पहले AES-256-GCM से एन्क्रिप्ट किया जाता है और डाउनलोड या रीस्टोर पर SHA-256 से सत्यापित किया जाता है।',
    vaultSecImmutTitle: '1-वर्षीय ऑटो-एक्सपायरी और ऑडिट लॉग',
    vaultSecImmutDesc:
      'बैकअप बनने के बाद डेटा बदला नहीं जा सकता, 1 वर्ष बाद स्वतः डिलीट हो जाता है और एडमिन द्वारा किसी बैकअप को हटाने का विवरण ऑडिट लॉग में दर्ज होता है।',
    vaultSecGcsTitle: 'Firestore TTL नीति सूचना',
    vaultSecGcsDesc:
      'हर बैकअप में expiresAt (+1 वर्ष) समय दर्ज होता है। एडमिन डैशबोर्ड खुलने पर पुराने बैकअप स्वतः डिलीट होते हैं; वेबसाइट बंद रहने पर भी डिलीट के लिए Firebase Console में expiresAt पर TTL चालू करें।',
    vaultYearBreakdownTitle: 'शैक्षणिक वर्षवार रिकॉर्ड',
    vaultClassBreakdownTitle: 'कक्षावार आर्काइव रिकॉर्ड (कक्षा 1 से 10)',
    vaultNoArchiveDataYet: 'अभी कोई आर्काइव बैकअप उपलब्ध नहीं है।',
    vaultArchiveHistoryTab: 'आर्काइव इतिहास',
    vaultAuditLogTab: 'सुरक्षा ऑडिट लॉग',
    vaultNoAuditLogsYet: 'अभी कोई वॉल्ट ऑडिट लॉग दर्ज नहीं है।',
    vaultRestoreBtn: 'रीस्टोर करें',
    vaultMarksheetPdfBtn: 'अंकपत्र PDF',
    vaultDeleteBtn: 'हटाएं',
    vaultDeleteConfirmTitle: 'बैकअप फ़ाइल हटाएं',
    vaultDeleteConfirmDesc:
      'क्या आप वाकई इस बैकअप को हटाना चाहते हैं? इससे लाइव छात्र अंकपत्रों पर कोई असर नहीं पड़ेगा और यह क्रिया ऑडिट लॉग में दर्ज होगी।',
    vaultDeletingBtn: 'हटाया जा रहा है...',
    vaultDeleteSuccess: 'बैकअप फ़ाइल स्कूल डेटा वॉल्ट से हटा दी गई',
    vaultDeleteFailed: 'बैकअप हटाने में त्रुटि हुई',
    vaultFinderTitle: 'बैकअप में छात्र खोजें (GR नं., जन्म तिथि एवं कक्षावार)',
    vaultFinderSubtitle:
      'किसी भी छात्र का बैकअप निकालने के लिए उसका GR नंबर और जन्म तिथि दर्ज करें, या कक्षा 1 से 10 चुनकर कक्षावार बैकअप रिकॉर्ड देखें।',
    vaultFinderGrLabel: 'GR नंबर',
    vaultFinderDobLabel: 'जन्म तिथि',
    vaultFinderClassLabel: 'कक्षा (1 से 10)',
    vaultFinderAllClasses: 'सभी कक्षाएं',
    vaultFinderSearchBtn: 'बैकअप में खोजें',
    vaultFinderSearchingBtn: 'डिक्रिप्ट व खोज जारी है...',
    vaultFinderClearBtn: 'साफ़ करें',
    vaultFinderEmptyPrompt:
      'छात्र का GR नंबर और जन्म तिथि दर्ज करें (या कक्षा 1–10 चुनें) और "बैकअप में खोजें" पर क्लिक करें।',
    vaultFinderNoMatch: 'आपके GR नंबर / जन्म तिथि / कक्षा से मेल खाने वाला कोई बैकअप रिकॉर्ड नहीं मिला।',
    vaultFinderRestoreOneBtn: 'छात्र रीस्टोर करें',
    vaultFinderRestoreOneSuccess: 'छात्र का अंकपत्र लाइव रिकॉर्ड में वापस आ गया',
    vaultFinderClassClickHint: 'कक्षावार बैकअप देखने के लिए किसी भी कक्षा पर क्लिक करें:',
    vaultRestoreConfirmTitle: 'बैकअप रीस्टोर की पुष्टि करें',
    vaultRestoreWarningText:
      'पुराना बैकअप रीस्टोर करने से पहले उसकी AES-256-GCM अखंडता जांची जाएगी। इस बैकअप से बाहर के अन्य लाइव छात्र रिकॉर्ड कभी भी डिलीट नहीं होंगे।',
    vaultRestoreModeMissingTitle: 'केवल छूटे हुए रिकॉर्ड रीस्टोर करें (सबसे सुरक्षित)',
    vaultRestoreModeMissingDesc:
      'बैकअप से केवल वे रिकॉर्ड जोड़ता है जो लाइव पोर्टल से हट गए हैं; मौजूदा रिकॉर्ड अपरिवर्तित रहते हैं।',
    vaultRestoreModeUpsertTitle: 'छूटे हुए जोड़ें + मेल खाने वाले रिकॉर्ड अपडेट करें',
    vaultRestoreModeUpsertDesc:
      'बैकअप से मेल खाने वाले अंकपत्रों को अपडेट करता है और अन्य सभी लाइव रिकॉर्ड सुरक्षित रखता है।',
    vaultConfirmRestoreBtn: 'पुष्टि करें और रीस्टोर करें',
    vaultRestoringBtn: 'डिक्रिप्ट और रीस्टोर जारी है...',
    admissionHeroEyebrow: 'ऑनलाइन प्रवेश आवेदन · कक्षा 1 से कक्षा 10',
    admissionHeroTitle: 'विद्यालय में ऑनलाइन प्रवेश (Admission) के लिए आवेदन करें',
    admissionHeroSubtitle:
      'सभी अभिभावक घर बैठे अपने बच्चे, माता-पिता और पते का पूरा विवरण ऑनलाइन भर सकते हैं। फॉर्म सबमिट होते ही विद्यालय एडमिन को तुरंत लाइव सूचना मिल जाती है।',
    admissionOpenCta: 'नया प्रवेश फॉर्म भरें',
    admissionBannerTitle: 'नए सत्र के लिए ऑनलाइन प्रवेश शुरू',
    admissionBannerDesc: 'अभिभावक घर बैठे अपने बच्चे का प्रवेश फॉर्म आसानी से भर सकते हैं।',
    admissionSec1Title: '1. छात्र / छात्रा का विवरण',
    admissionSec2Title: '2. माता-पिता / अभिभावक एवं संपर्क विवरण',
    admissionSec3Title: '3. पूरा पता एवं घोषणा',
    admissionStudentFullName: 'छात्र / छात्रा का पूरा नाम',
    admissionGender: 'लिंग (Gender)',
    admissionGenderMale: 'बालक (Male)',
    admissionGenderFemale: 'बालिका (Female)',
    admissionGenderOther: 'अन्य (Other)',
    admissionDob: 'जन्म तिथि',
    admissionClassApplying: 'प्रवेश हेतु कक्षा',
    admissionMedium: 'माध्यम चुनें',
    admissionAcademicYear: 'शैक्षणिक वर्ष',
    admissionCategory: 'श्रेणी (Category)',
    admissionPrevSchool: 'पिछले विद्यालय का नाम (वैकल्पिक)',
    admissionPrevClass: 'पिछली उत्तीर्ण कक्षा (वैकल्पिक)',
    admissionFatherName: 'पिता का पूरा नाम',
    admissionMotherName: 'माता का पूरा नाम',
    admissionParentPhone: 'अभिभावक मोबाइल नंबर',
    admissionAltPhone: 'वैकल्पिक मोबाइल नंबर (वैकल्पिक)',
    admissionParentEmail: 'अभिभावक ईमेल (वैकल्पिक)',
    admissionParentOccupation: 'अभिभावक व्यवसाय (वैकल्पिक)',
    admissionAddress: 'पूरा आवासीय पता',
    admissionCity: 'शहर / गाँव',
    admissionPincode: 'पिन कोड (6 अंक)',
    admissionDeclaration:
      'मैं घोषणा करता/करती हूँ कि ऊपर भरी गई छात्र, अभिभावक और पते की सभी जानकारी पूर्णतः सत्य एवं सही है।',
    admissionDeclarationErr: 'कृपया फॉर्म जमा करने से पहले घोषणा बॉक्स पर टिक करें।',
    admissionSubmitBtn: 'प्रवेश आवेदन जमा करें',
    admissionSubmittingBtn: 'जमा हो रहा है व एडमिन को सूचना भेजी जा रही है...',
    admissionSubmitFailed: 'प्रवेश फॉर्म जमा नहीं हो सका। कृपया पुनः प्रयास करें।',
    admissionSuccessTitle: 'प्रवेश आवेदन सफलतापूर्वक जमा हो गया',
    admissionSuccessSubtitle:
      'आपके बच्चे का पूरा प्रवेश विवरण दर्ज कर लिया गया है और विद्यालय एडमिन को तुरंत लाइव नोटिफिकेशन भेज दिया गया है।',
    admissionAppNoLabel: 'आवेदन क्रमांक (Application No.)',
    admissionSubmittedAtLabel: 'जमा करने का समय',
    admissionDownloadReceiptBtn: 'प्रवेश रसीद PDF डाउनलोड करें',
    admissionSubmitAnotherBtn: 'एक और आवेदन भरें',
    admissionModeNewTab: 'नया प्रवेश फॉर्म भरें',
    admissionModeStatusTab: 'प्रवेश स्थिति जांचें',
    admissionSec4Title: '4. अनिवार्य दस्तावेज़ अपलोड (आधार कार्ड एवं पुरानी LC)',
    admissionSec4Hint:
      'स्पष्ट JPG, PNG, WEBP फोटो या PDF अपलोड करें। सभी कक्षाओं के लिए पिता, माता और छात्र का आधार कार्ड अनिवार्य है। कक्षा 5वीं से 10वीं में प्रवेश के लिए पिछले स्कूल की पुरानी LC अनिवार्य है।',
    admissionFatherAadhaarLabel: 'पिता का आधार कार्ड (Father Aadhaar)',
    admissionMotherAadhaarLabel: 'माता का आधार कार्ड (Mother Aadhaar)',
    admissionStudentAadhaarLabel: 'छात्र का आधार कार्ड (Student Aadhaar)',
    admissionOldLcLabel: 'पिछले विद्यालय की पुरानी LC (Old Leaving Certificate)',
    admissionOldLcMandatoryHint: 'कक्षा 5वीं से 10वीं में प्रवेश के लिए अनिवार्य',
    admissionOldLcOptionalHint: 'कक्षा 1 से 4 के लिए वैकल्पिक',
    admissionDocChooseBtn: 'फ़ाइल अपलोड करें (Image / PDF)',
    admissionDocChangeBtn: 'फ़ाइल बदलें',
    admissionDocProcessing: 'दस्तावेज़ तैयार हो रहा है...',
    admissionDocUploadedLabel: 'अपलोड पूर्ण',
    admissionStatusCardTitle: 'प्रवेश स्वीकृति की स्थिति एवं सूचना जांचें',
    admissionStatusCardHint:
      'अपना आवेदन क्रमांक (Application No.) और छात्र की जन्म तिथि दर्ज करके प्रवेश स्वीकृति की स्थिति और मोबाइल सूचना विवरण देखें।',
    admissionStatusAppNoPlaceholder: 'उदा. ADM-2026-XXXXXX',
    admissionStatusCheckBtn: 'प्रवेश स्थिति जांचें',
    admissionStatusCheckingBtn: 'जांच हो रही है...',
    admissionStatusNotFound:
      'इस आवेदन क्रमांक और जन्म तिथि से मेल खाने वाला कोई प्रवेश आवेदन नहीं मिला।',
    admissionStatusParentNotifTitle: 'पंजीकृत मोबाइल नंबर पर भेजी जाने वाली स्वीकृति सूचना',
    admissionAutoLcTitle: 'स्वतः जारी विद्यालय छोड़ने का प्रमाण पत्र (Auto-Generated LC)',
    admissionAutoLcNumberLabel: 'आधिकारिक LC क्रमांक',
    admissionDownloadLcBtn: 'आधिकारिक LC PDF डाउनलोड करें',
    adminAdmissionsTab: 'ऑनलाइन प्रवेश',
    adminNotifBellLabel: 'लाइव नोटिफिकेशन',
    adminNotifEmpty: 'अभी कोई नया प्रवेश नोटिफिकेशन नहीं आया है।',
    adminNotifMarkAllRead: 'सभी पढ़ा हुआ मानें',
    adminNotifNewBannerTitle: 'नया ऑनलाइन प्रवेश आवेदन प्राप्त हुआ',
    adminNotifViewAppBtn: 'पूरा विवरण देखें',
    adminAdmTitle: 'ऑनलाइन प्रवेश आवेदन सूची',
    adminAdmSubtitle:
      'माता-पिता व छात्र के आधार कार्ड और पुरानी LC जांचें, स्वीकृति पर स्वतः LC जारी करें और अभिभावक के नंबर पर सूचना भेजें।',
    adminAdmSearchPlaceholder: 'छात्र, माता-पिता का नाम, मोबाइल या आवेदन नं. खोजें...',
    adminAdmAllStatuses: 'सभी स्थितियाँ',
    adminAdmTotalKpi: 'कुल आवेदन',
    adminAdmPendingKpi: 'नए / लंबित',
    adminAdmReviewKpi: 'समीक्षाधीन',
    adminAdmApprovedKpi: 'स्वीकृत (Approved)',
    adminAdmEmpty: 'अभी कोई ऑनलाइन प्रवेश आवेदन प्राप्त नहीं हुआ है।',
    adminAdmViewDetailsBtn: 'पूरा विवरण देखें',
    adminAdmDetailModalTitle: 'प्रवेश आवेदन का संपूर्ण विवरण एवं दस्तावेज़',
    adminAdmDocsTitle: 'अपलोड किए गए आधार कार्ड व पुरानी LC',
    adminAdmLoadingDocs: 'दस्तावेज़ लोड हो रहे हैं...',
    adminAdmDownloadDocBtn: 'दस्तावेज़ डाउनलोड करें',
    adminAdmApproveQuickBtn: 'प्रवेश स्वीकृत करें व ऑटो-LC बनाएं',
    adminAdmParentAlertTitle: 'अभिभावक के मोबाइल नंबर पर सूचना भेजें',
    adminAdmSendWhatsappBtn: 'WhatsApp पर भेजें',
    adminAdmSendSmsBtn: 'SMS भेजें',
    adminAdmCopyMsgBtn: 'संदेश कॉपी करें',
    adminAdmCopiedBtn: 'कॉपी हो गया!',
    adminAdmStatusLabel: 'आवेदन स्थिति',
    adminAdmRemarksLabel: 'विद्यालय कार्यालय टिप्पणी (वैकल्पिक)',
    adminAdmRemarksPlaceholder: 'उदा. दस्तावेज़ सत्यापित, प्रवेश स्वीकृत...',
    adminAdmSaveReviewBtn: 'स्थिति व टिप्पणी सहेजें',
    adminAdmSavingReviewBtn: 'अपडेट हो रहा है...',
    adminAdmDeleteBtn: 'आवेदन हटाएं',
    footerCopyright: 'शांति शिक्षण प्रचार मंडल · शांति हिंदी / मराठी माध्यम एवं उच्च विद्यालय',
    footerRights: 'स्थापित 1970 · आधिकारिक ऑनलाइन अंकपत्र पोर्टल',
  },
};

export const GRADING_SCALE_ROWS: Array<{
  grade: string;
  range: string;
  en: string;
  hi: string;
}> = [
  { grade: 'A1', range: '91% – 100%', en: 'Outstanding Distinction', hi: 'सर्वोत्कृष्ट विशेष योग्यता' },
  { grade: 'A2', range: '81% – 90.99%', en: 'Excellent', hi: 'अति उत्तम' },
  { grade: 'B1', range: '71% – 80.99%', en: 'Very Good', hi: 'बहुत अच्छा' },
  { grade: 'B2', range: '61% – 70.99%', en: 'Good', hi: 'अच्छा' },
  { grade: 'C1', range: '51% – 60.99%', en: 'Above Average', hi: 'औसत से बेहतर' },
  { grade: 'C2', range: '41% – 50.99%', en: 'Average', hi: 'सामान्य' },
  { grade: 'D', range: '35% – 40.99%', en: 'Pass Grade', hi: 'उत्तीर्ण श्रेणी' },
  { grade: 'E', range: 'Below 35%', en: 'Needs Improvement (Fail)', hi: 'सुधार आवश्यक (अनुत्तीर्ण)' },
];
