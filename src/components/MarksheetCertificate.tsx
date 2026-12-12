import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { Language, PublicMarksheetBundle } from '../types/marksheet';
import { formatDisplayDate } from '../utils/marksheetLogic';
import { downloadMarksheetPdf } from '../utils/pdfGenerator';
import { SchoolCrest } from './SchoolCrest';

interface MarksheetCertificateProps {
  bundle: PublicMarksheetBundle;
  t: Translations;
  lang: Language;
  onSearchAgain: () => void;
}

export function MarksheetCertificate({
  bundle,
  t,
  lang,
  onSearchAgain,
}: MarksheetCertificateProps) {
  const [selectedExamIndex, setSelectedExamIndex] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);

  const exam = bundle.exams[selectedExamIndex] ?? bundle.exams[0];
  if (!exam) return null;

  const displayStudentName =
    lang === 'hi' && bundle.studentNameHi ? bundle.studentNameHi : bundle.studentName;
  const displayExamName =
    lang === 'hi' && exam.examNameHi ? exam.examNameHi : exam.examName;

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      await downloadMarksheetPdf(bundle, exam, lang);
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Action Toolbar (Hidden when printing) */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onSearchAgain}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t.searchAgainBtn}</span>
        </button>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#0B1F3A] bg-white text-[#0B1F3A] text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t.printBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-amber-400" />
            <span>{isDownloading ? t.downloadingPdfBtn : t.downloadPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Multi-Exam Selector when student has more than one published exam */}
      {bundle.exams.length > 1 && (
        <div className="no-print mb-6 flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t.examSwitcherLabel}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {bundle.exams.map((ex, idx) => {
              const label = lang === 'hi' && ex.examNameHi ? ex.examNameHi : ex.examName;
              const isSelected = idx === selectedExamIndex;
              return (
                <button
                  key={ex.marksheetId}
                  type="button"
                  onClick={() => setSelectedExamIndex(idx)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {label} ({ex.academicYear})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Official Printable Marksheet Certificate */}
      <article
        aria-label="Official Student Marksheet"
        className="print-only-sheet bg-white border-2 border-[#0B1F3A] rounded-xl overflow-hidden shadow-sm"
      >
        <div className="p-1.5 bg-white">
          <div className="border border-amber-500/70 rounded-lg overflow-hidden">
            {/* Institutional Header Band */}
            <div className="bg-[#0B1F3A] text-white px-6 py-6 sm:px-8 border-b-4 border-amber-500">
              <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                <SchoolCrest sizeClass="w-20 h-20" alt={t.schoolName} />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold tracking-widest uppercase text-amber-400">
                    {t.organizationName}
                  </p>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white mt-1 text-balance">
                    {t.schoolName}
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs text-slate-200">
                    <span>{t.establishedText}</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.motto}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Certificate Heading */}
            <div className="px-6 sm:px-8 pt-6 pb-4 text-center border-b border-slate-200 bg-slate-50/70">
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A] tracking-tight">
                {t.certificateTitle}
              </h2>
              <p className="text-sm font-medium text-amber-700 mt-1">
                {displayExamName} · {exam.academicYear}
              </p>
            </div>

            {/* Student Details Grid */}
            <div className="px-6 sm:px-8 py-6">
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 border border-slate-200 rounded-lg p-4 bg-slate-50/50">
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-500">
                    {t.studentNameLabel}
                  </dt>
                  <dd className="text-base font-bold text-[#0B1F3A] mt-0.5">
                    {displayStudentName}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.grNoLabel}</dt>
                  <dd className="font-mono text-sm font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                    {bundle.grNumber}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.rollNoLabel}</dt>
                  <dd className="font-mono text-sm font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">
                    {exam.rollNumber}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.classDivLabel}</dt>
                  <dd className="text-sm font-semibold text-slate-800 mt-0.5">
                    {exam.className} — {exam.division}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.academicYearLabel}</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">
                    {exam.academicYear}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.dobFieldLabel}</dt>
                  <dd className="font-mono text-sm font-semibold text-slate-800 mt-0.5 tabular-nums">
                    {formatDisplayDate(bundle.dateOfBirth, lang)}
                  </dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">{t.mediumLabel}</dt>
                  <dd className="text-sm font-semibold text-slate-800 mt-0.5">
                    {bundle.medium}
                  </dd>
                </div>
              </dl>

              {/* Subject-wise Marks Table */}
              <div className="mt-6 overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0B1F3A] text-white text-xs font-semibold">
                      <th className="py-3 px-3 sm:px-4">{t.subjectCodeCol}</th>
                      <th className="py-3 px-3 sm:px-4">{t.subjectNameCol}</th>
                      <th className="py-3 px-3 text-right tabular-nums">{t.maxMarksCol}</th>
                      <th className="py-3 px-3 text-right tabular-nums">{t.passingMarksCol}</th>
                      <th className="py-3 px-3 text-right tabular-nums">{t.obtainedMarksCol}</th>
                      <th className="py-3 px-3 text-center">{t.subjectGradeCol}</th>
                      <th className="py-3 px-3 sm:px-4 text-center">{t.subjectStatusCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {exam.subjects.map((subj) => {
                      const subjLabel =
                        lang === 'hi' && subj.subjectNameHi
                          ? subj.subjectNameHi
                          : subj.subjectName;
                      const isSubPass = subj.status === 'PASS';
                      return (
                        <tr key={`${subj.subjectCode}-${subj.subjectName}`} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3 sm:px-4 font-mono text-xs text-slate-600">
                            {subj.subjectCode}
                          </td>
                          <td className="py-3 px-3 sm:px-4 font-medium text-slate-900">
                            {subjLabel}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                            {subj.maxMarks}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">
                            {subj.passingMarks}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-[#0B1F3A]">
                            {subj.obtainedMarks}
                          </td>
                          <td className="py-3 px-3 text-center font-mono font-semibold text-slate-800">
                            {subj.grade}
                          </td>
                          <td className="py-3 px-3 sm:px-4 text-center">
                            <span
                              className={`inline-flex items-center justify-center gap-1 text-xs font-bold ${
                                isSubPass ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {isSubPass ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5" />
                              )}
                              <span>{isSubPass ? t.passLabel : t.failLabel}</span>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 border-t-2 border-[#0B1F3A] text-sm font-bold text-[#0B1F3A]">
                      <td className="py-3.5 px-3 sm:px-4" colSpan={2}>
                        {t.totalLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                        {exam.totalMaxMarks}
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-400">—</td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                        {exam.totalObtainedMarks}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono">{exam.overallGrade}</td>
                      <td className="py-3.5 px-3 sm:px-4 text-center">
                        <span
                          className={
                            exam.result === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                          }
                        >
                          {exam.result === 'PASS' ? t.passLabel : t.failLabel}
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Result Summary Strip */}
              <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/70">
                <div className="p-4 text-center">
                  <p className="text-xs font-medium text-slate-500">{t.totalMarksLabel}</p>
                  <p className="font-mono text-xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
                    {exam.totalObtainedMarks} / {exam.totalMaxMarks}
                  </p>
                </div>

                <div className="p-4 text-center">
                  <p className="text-xs font-medium text-slate-500">{t.percentageLabel}</p>
                  <p className="font-mono text-xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
                    {exam.percentage.toFixed(2)}%
                  </p>
                </div>

                <div className="p-4 text-center">
                  <p className="text-xs font-medium text-slate-500">{t.overallGradeLabel}</p>
                  <p className="font-mono text-xl font-bold text-amber-700 mt-1">
                    {exam.overallGrade}
                  </p>
                </div>

                <div className="p-4 text-center">
                  <p className="text-xs font-medium text-slate-500">{t.finalResultLabel}</p>
                  <p
                    className={`inline-flex items-center justify-center gap-1.5 text-xl font-bold mt-1 ${
                      exam.result === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {exam.result === 'PASS' ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                    <span>{exam.result === 'PASS' ? t.passLabel : t.failLabel}</span>
                  </p>
                </div>
              </div>

              {/* Remarks */}
              {exam.remarks && (
                <div className="mt-5 px-4 py-3 rounded-lg border border-slate-200 bg-white text-sm">
                  <span className="font-semibold text-[#0B1F3A]">{t.remarksLabel}: </span>
                  <span className="text-slate-700">{exam.remarks}</span>
                </div>
              )}

              {/* Signatures */}
              <div className="mt-12 pt-4 grid grid-cols-3 gap-4 sm:gap-8 text-center">
                <div className="pt-8 border-t border-slate-300">
                  <p className="text-xs sm:text-sm font-semibold text-[#0B1F3A]">
                    {t.classTeacherSig}
                  </p>
                </div>
                <div className="pt-8 border-t border-slate-300">
                  <p className="text-xs sm:text-sm font-semibold text-[#0B1F3A]">
                    {t.examControllerSig}
                  </p>
                </div>
                <div className="pt-8 border-t border-slate-300">
                  <p className="text-xs sm:text-sm font-semibold text-[#0B1F3A]">
                    {t.principalSig}
                  </p>
                </div>
              </div>

              <p className="mt-6 text-center text-xs text-slate-500">{t.issuedNotice}</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
