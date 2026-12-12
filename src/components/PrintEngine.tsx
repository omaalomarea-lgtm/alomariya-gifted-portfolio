import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BarChart3,
  FileDown,
  FileText,
  FolderKanban,
  GraduationCap,
  Layers,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  BebrasStudent,
  DomainInfo,
  EvidenceItem,
  MawhibaStudent,
  PortfolioMetadata,
  PortfolioSummary,
} from '../types';
import { resolveAssetUrl } from '../config/cloudConfig';

export type PrintScope = 'full' | 'single' | 'students' | 'dashboard' | 'item';

interface PrintEngineProps {
  isOpen: boolean;
  onClose: () => void;
  initialScope?: PrintScope;
  initialDomainId?: string;
  initialItem?: EvidenceItem | null;
  metadata: PortfolioMetadata;
  summary: PortfolioSummary;
  domains: DomainInfo[];
  items: EvidenceItem[];
  rosters: {
    bebras: BebrasStudent[];
    mawhiba: MawhibaStudent[];
  };
}

export const PrintEngine: React.FC<PrintEngineProps> = ({
  isOpen,
  onClose,
  initialScope = 'full',
  initialDomainId = 'all',
  initialItem = null,
  metadata,
  summary,
  domains,
  items,
  rosters,
}) => {
  const [reportScope, setReportScope] = useState<PrintScope>(initialScope);
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    initialDomainId !== 'all' ? initialDomainId : domains[0]?.id || 'traits-form'
  );
  const [selectedItemId, setSelectedItemId] = useState<string>(
    initialItem?.id || items[0]?.id || ''
  );
  const [includeImages, setIncludeImages] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      if (initialItem) {
        setReportScope('item');
        setSelectedItemId(initialItem.id);
      } else if (initialScope && initialScope !== 'full') {
        setReportScope(initialScope);
        if (initialDomainId && initialDomainId !== 'all') {
          setSelectedDomainId(initialDomainId);
        }
      } else if (initialDomainId && initialDomainId !== 'all') {
        setReportScope('single');
        setSelectedDomainId(initialDomainId);
      } else {
        setReportScope('full');
      }
    }
  }, [isOpen, initialScope, initialDomainId, initialItem]);

  const targetDomains =
    reportScope === 'full'
      ? domains
      : domains.filter((d) => d.id === selectedDomainId);

  const selectedItem = items.find((i) => i.id === selectedItemId) || items[0] || null;

  const liveImages = items.filter((i) => i.fileType === 'image').length;
  const pdfCount = items.filter((i) => i.fileType === 'pdf').length;
  const otherDocs = items.length - liveImages - pdfCount;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current) return;
    setExportingPdf(true);
    try {
      const html2pdfModule = await import('html2pdf.js');
      const html2pdf = html2pdfModule.default;
      const filenameMap: Record<PrintScope, string> = {
        full: 'ملف-إنجاز-منسق-الموهوبين-الشامل.pdf',
        single: `تقرير-${targetDomains[0]?.title || 'المجال'}.pdf`,
        students: 'تقرير-سجل-الطلاب-المرشحين-موهبة-وبيبراس.pdf',
        dashboard: 'تقرير-الإحصاءات-ومؤشرات-الأداء.pdf',
        item: `بطاقة-شاهد-${selectedItem?.title || 'موثق'}.pdf`,
      };

      await html2pdf()
        .set({
          margin: [10, 10, 12, 10],
          filename: filenameMap[reportScope],
          image: { type: 'jpeg', quality: 0.9 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
        })
        .from(printAreaRef.current)
        .save();
    } catch {
      window.print();
    } finally {
      setExportingPdf(false);
    }
  };

  const scopeOptions: Array<{
    id: PrintScope;
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'full',
      title: 'تقرير شامل لملف الإنجاز',
      desc: 'غلاف رسمي + فهرس + إحصاءات + الطلاب + المجالات الثمانية',
      icon: FolderKanban,
    },
    {
      id: 'single',
      title: 'تقرير مخصص لمجال واحد',
      desc: 'توليد تقرير مستقل لأي مجال من المجالات الثمانية',
      icon: Layers,
    },
    {
      id: 'students',
      title: 'تقرير الطلاب المرشحين',
      desc: 'سجل طلاب مقياس موهبة (42) ومسابقة بيبراس (8)',
      icon: GraduationCap,
    },
    {
      id: 'dashboard',
      title: 'تقرير لوحة القيادة والإحصاءات',
      desc: 'ملخص مؤشرات الأداء وتوزيع الشواهد عبر المجالات',
      icon: BarChart3,
    },
    {
      id: 'item',
      title: 'بطاقة شاهد موثّق مفردة',
      desc: 'مخرج رسمي لشاهد محدد مع صورته/محتواه ورمز QR',
      icon: FileText,
    },
  ];

  return (
    <>
      {/* Print Configuration Modal (Hidden during actual print) */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F2547] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Printer className="h-5 w-5 text-[#E5B84B]" />
                <div>
                  <h3 className="text-base font-extrabold">محرك التقارير الرسمية والطباعة (PDF)</h3>
                  <p className="text-xs text-slate-300">
                    جميع المخرجات مزودة بالهوية الرسمية لمدارس العمرية الأهلية والشعارات المعتمدة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="space-y-2">
                <label className="block font-extrabold text-[#0F2547]">
                  اختر نوع التقرير / الجزء المطلوب تصديره:
                </label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {scopeOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = reportScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReportScope(opt.id)}
                        className={`flex items-start gap-2.5 rounded-xl border p-3 text-right transition cursor-pointer ${
                          active
                            ? 'border-[#0F2547] bg-[#0F2547]/5 ring-2 ring-[#0F2547]/20'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            active
                              ? 'bg-[#0F2547] text-[#E5B84B]'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-extrabold text-[#0F2547]">{opt.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {reportScope === 'single' && (
                <div>
                  <label className="mb-1.5 block font-bold text-slate-700">اختر المجال:</label>
                  <select
                    value={selectedDomainId}
                    onChange={(e) => setSelectedDomainId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-800 outline-none focus:border-[#0F2547]"
                  >
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title} ({items.filter((i) => i.domainId === d.id).length} شواهد)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportScope === 'item' && (
                <div>
                  <label className="mb-1.5 block font-bold text-slate-700">اختر الشاهد:</label>
                  <select
                    value={selectedItemId}
                    onChange={(e) => setSelectedItemId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-800 outline-none focus:border-[#0F2547]"
                  >
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        [{it.domainTitle}] {it.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(reportScope === 'full' || reportScope === 'single') && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <input
                    type="checkbox"
                    checked={includeImages}
                    onChange={(e) => setIncludeImages(e.target.checked)}
                    className="h-4 w-4 accent-[#0F2547]"
                  />
                  <span className="font-bold text-slate-700">
                    تضمين الصور التوثيقية داخل التقرير المطبوع
                  </span>
                </label>
              )}

              <div className="rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900 ring-1 ring-amber-200">
                <ShieldCheck className="mb-0.5 ml-1 inline-block h-4 w-4 text-amber-700" />
                يصدر كل تقرير بترويسة <strong>مدارس العمرية الأهلية</strong> الرسمية وشعارات{' '}
                <strong>وزارة التعليم</strong> و<strong>موهبة</strong> و<strong>جائزة التميز</strong>،
                مع اعتماد منسق الموهوبين <strong>{metadata.coordinator}</strong> ومدير المدرسة{' '}
                <strong>{metadata.principal}</strong>.
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={exportingPdf}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#0F2547] bg-white px-4 py-2.5 font-bold text-[#0F2547] transition hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
                >
                  <FileDown className="h-4 w-4" />
                  <span>{exportingPdf ? 'جاري التصدير...' : 'تنزيل PDF مباشرة'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#E5B84B] to-[#C89B3C] px-5 py-2.5 font-bold text-[#0F2547] shadow transition hover:brightness-105 cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  <span>معاينة وطباعة</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Official Document (Visible in @media print) */}
      <div className="print-only" ref={printAreaRef} dir="rtl">
        <table className="print-table-layout">
          {/* Repeating Official School Letterhead on Every Printed Page */}
          <thead className="print-table-header">
            <tr>
              <td>
                <div className="mb-4 flex items-center justify-between border-b-2 border-[#0F2547] pb-2.5">
                  {/* Right: School Logo */}
                  <div className="flex items-center gap-2">
                    <img
                      src={resolveAssetUrl('/assets/branding/school-logo.png')}
                      alt="شعار مدارس العمرية الأهلية"
                      className="h-14 w-auto object-contain"
                    />
                  </div>

                  {/* Center: Official Kingdom / Directorate / School Block */}
                  <div className="text-center leading-tight">
                    <p className="text-[10px] font-bold text-slate-500">المملكة العربية السعودية</p>
                    <p className="text-[11px] font-bold text-slate-700">{metadata.directorate}</p>
                    <p className="text-sm font-black text-[#0F2547]">{metadata.schoolName}</p>
                    <p className="mt-0.5 text-[10px] font-extrabold text-[#B45309]">
                      ملف إنجاز منسق الموهوبين • العام الدراسي {metadata.academicYear}
                    </p>
                  </div>

                  {/* Left: Ministry, Mawhiba & Excellence Logos */}
                  <div className="flex items-center gap-2">
                    <img
                      src={resolveAssetUrl('/assets/branding/mawhiba-logo.jpg')}
                      alt="موهبة"
                      className="h-10 w-auto object-contain"
                    />
                    <img
                      src={resolveAssetUrl('/assets/branding/ministry-logo.jpg')}
                      alt="وزارة التعليم"
                      className="h-10 w-auto object-contain"
                    />
                    <img
                      src={resolveAssetUrl('/assets/branding/excellence-logo.jpg')}
                      alt="جائزة التميز"
                      className="h-11 w-auto object-contain"
                    />
                  </div>
                </div>
              </td>
            </tr>
          </thead>

          {/* Repeating Official Accreditation Footer on Every Printed Page */}
          <tfoot className="print-table-footer">
            <tr>
              <td>
                <div className="mt-4 border-t-2 border-[#0F2547]/40 pt-2">
                  <div className="flex items-center justify-between text-[10px] font-bold text-[#0F2547]">
                    <span>منسق الموهوبين: {metadata.coordinator}</span>
                    <span>مدير المدرسة: {metadata.principal}</span>
                    <span>
                      الصفحة <span className="print-page-number font-black" />
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[9px] text-slate-500">
                    <span>ترخيص المدارس ٦٧٠٦ - ٥٢٠٠ • تأسست عام ١٤٢١ هـ</span>
                    <span>www.alomariah.com</span>
                  </div>
                </div>
              </td>
            </tr>
          </tfoot>

          <tbody>
            <tr>
              <td>
                {/* 1. COMPREHENSIVE REPORT: Cover Page + TOC */}
                {reportScope === 'full' && (
                  <>
                    <div className="print-page-break flex min-h-[205mm] flex-col items-center justify-between rounded-2xl border-4 border-double border-[#0F2547] p-8 text-center">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-600">المملكة العربية السعودية</p>
                        <p className="text-sm font-bold text-slate-600">وزارة التعليم</p>
                        <p className="text-base font-extrabold text-[#0F2547]">
                          {metadata.directorate}
                        </p>
                        <p className="text-lg font-black text-[#B45309]">{metadata.schoolName}</p>
                      </div>

                      <div className="my-6 space-y-4">
                        <div className="mx-auto flex items-center justify-center gap-4">
                          <img
                            src={resolveAssetUrl('/assets/branding/school-logo.png')}
                            alt="شعار المدرسة"
                            className="h-24 w-auto object-contain"
                          />
                        </div>
                        <h1 className="text-3xl font-black text-[#0F2547]">
                          ملف إنجاز منسق الموهوبين
                        </h1>
                        <p className="text-base font-bold text-slate-600">
                          توثيق شامل لبرامج رعاية الموهوبين، مقياس موهبة وبيبراس، والأولمبياد الدولية للروبوت
                        </p>
                        <div className="mx-auto inline-block rounded-xl bg-slate-100 px-6 py-2 text-sm font-extrabold text-[#0F2547]">
                          العام الدراسي {metadata.academicYear}
                        </div>
                        <div className="flex items-center justify-center gap-6 pt-3">
                          <img
                            src={resolveAssetUrl('/assets/branding/ministry-logo.jpg')}
                            alt="وزارة التعليم"
                            className="h-12 w-auto object-contain"
                          />
                          <img
                            src={resolveAssetUrl('/assets/branding/mawhiba-logo.jpg')}
                            alt="موهبة"
                            className="h-12 w-auto object-contain"
                          />
                          <img
                            src={resolveAssetUrl('/assets/branding/excellence-logo.jpg')}
                            alt="جائزة التميز"
                            className="h-14 w-auto object-contain"
                          />
                        </div>
                      </div>

                      <div className="grid w-full grid-cols-2 gap-6 border-t border-slate-200 pt-6 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">إعداد وتنسيق</p>
                          <p className="font-extrabold text-[#0F2547]">{metadata.coordinator}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">مدير المدرسة</p>
                          <p className="font-extrabold text-[#0F2547]">{metadata.principal}</p>
                        </div>
                      </div>
                    </div>

                    {/* Table of Contents & Executive Summary */}
                    <div className="print-page-break space-y-5">
                      <h2 className="border-r-4 border-[#C89B3C] pr-3 text-lg font-black text-[#0F2547]">
                        فهرس المجالات والإحصاءات العامة
                      </h2>

                      <div className="grid grid-cols-4 gap-3">
                        <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                          <p className="text-xl font-black text-[#0F2547]">{items.length}</p>
                          <p className="text-[11px] font-bold text-slate-600">إجمالي الشواهد</p>
                        </div>
                        <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                          <p className="text-xl font-black text-[#0F2547]">{domains.length}</p>
                          <p className="text-[11px] font-bold text-slate-600">المجالات المعتمدة</p>
                        </div>
                        <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                          <p className="text-xl font-black text-[#B45309]">
                            {summary.mawhibaStudentsCount}
                          </p>
                          <p className="text-[11px] font-bold text-slate-600">طلاب مقياس موهبة</p>
                        </div>
                        <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                          <p className="text-xl font-black text-[#0F766E]">
                            {summary.bebrasStudentsCount}
                          </p>
                          <p className="text-[11px] font-bold text-slate-600">مشاركو بيبراس</p>
                        </div>
                      </div>

                      <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                          <tr className="bg-[#0F2547] text-white">
                            <th className="border border-slate-300 px-3 py-2 text-right">م</th>
                            <th className="border border-slate-300 px-3 py-2 text-right">المجال</th>
                            <th className="border border-slate-300 px-3 py-2 text-right">الوصف</th>
                            <th className="border border-slate-300 px-3 py-2 text-center">
                              عدد الشواهد
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {domains.map((d, idx) => (
                            <tr key={d.id} className="print-avoid-break">
                              <td className="border border-slate-300 px-3 py-2 font-bold">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-300 px-3 py-2 font-bold text-[#0F2547]">
                                {d.title}
                              </td>
                              <td className="border border-slate-300 px-3 py-2 text-slate-600">
                                {d.subtitle}
                              </td>
                              <td className="border border-slate-300 px-3 py-2 text-center font-extrabold">
                                {items.filter((i) => i.domainId === d.id).length}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* 2. STUDENTS ROSTER REPORT (for 'full' and 'students') */}
                {(reportScope === 'full' || reportScope === 'students') && (
                  <div className={reportScope === 'full' ? 'print-page-break space-y-4' : 'space-y-4'}>
                    <div className="print-avoid-break rounded-xl border-r-4 border-[#C89B3C] bg-slate-50 px-4 py-2.5">
                      <h2 className="text-base font-black text-[#0F2547]">
                        تقرير سجل الطلاب المرشحين (مقياس موهبة ومسابقة بيبراس)
                      </h2>
                      <p className="text-[11px] text-slate-600">
                        إجمالي الطلاب المسجلين: {summary.totalGiftedStudents} طالباً (
                        {rosters.mawhiba.length} مقياس موهبة • {rosters.bebras.length} مسابقة بيبراس)
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="print-avoid-break">
                        <h3 className="mb-1.5 text-xs font-extrabold text-[#0F2547]">
                          أولاً: قائمة طلاب مقياس موهبة ({rosters.mawhiba.length} طالباً)
                        </h3>
                        <table className="w-full border-collapse border border-slate-300 text-[11px]">
                          <thead>
                            <tr className="bg-[#0F2547] text-white">
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">#</th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                اسم الطالب
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                                التصنيف
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                مقياس آخر
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {rosters.mawhiba.map((s) => (
                              <tr key={s.index + s.name} className="print-avoid-break">
                                <td className="border border-slate-300 px-2.5 py-1">{s.index}</td>
                                <td className="border border-slate-300 px-2.5 py-1 font-bold text-slate-800">
                                  {s.name}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1 text-center font-bold text-[#B45309]">
                                  {s.classification}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1 text-slate-600">
                                  {s.otherScale || '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="print-avoid-break">
                        <h3 className="mb-1.5 text-xs font-extrabold text-[#0F2547]">
                          ثانياً: قائمة المشاركين في مسابقة بيبراس ({rosters.bebras.length} طلاب)
                        </h3>
                        <table className="w-full border-collapse border border-slate-300 text-[11px]">
                          <thead>
                            <tr className="bg-[#0F2547] text-white">
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">#</th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                اسم الطالب
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                                الصف الدراسي
                              </th>
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                المسار
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {rosters.bebras.map((s) => (
                              <tr key={s.index + s.name} className="print-avoid-break">
                                <td className="border border-slate-300 px-2.5 py-1">{s.index}</td>
                                <td className="border border-slate-300 px-2.5 py-1 font-bold text-slate-800">
                                  {s.name}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1 text-center">
                                  {s.grade}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1 text-slate-600">
                                  {s.track}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. DASHBOARD & STATS REPORT */}
                {reportScope === 'dashboard' && (
                  <div className="space-y-5">
                    <div className="print-avoid-break rounded-xl border-r-4 border-[#0F2547] bg-slate-50 px-4 py-2.5">
                      <h2 className="text-base font-black text-[#0F2547]">
                        تقرير لوحة القيادة ومؤشرات الأداء العامة
                      </h2>
                      <p className="text-[11px] text-slate-600">
                        إحصاءات الشواهد والوسائط والطلاب الموهوبين عبر المجالات الثمانية
                      </p>
                    </div>

                    <div className="grid grid-cols-4 gap-3">
                      <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                        <p className="text-xl font-black text-[#0F2547]">{items.length}</p>
                        <p className="text-[11px] font-bold text-slate-600">إجمالي الشواهد</p>
                      </div>
                      <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                        <p className="text-xl font-black text-[#0F2547]">{liveImages}</p>
                        <p className="text-[11px] font-bold text-slate-600">صور توثيقية</p>
                      </div>
                      <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                        <p className="text-xl font-black text-[#B45309]">{pdfCount}</p>
                        <p className="text-[11px] font-bold text-slate-600">ملفات PDF</p>
                      </div>
                      <div className="print-avoid-break rounded-xl border border-slate-200 p-3 text-center">
                        <p className="text-xl font-black text-[#0F766E]">{otherDocs}</p>
                        <p className="text-[11px] font-bold text-slate-600">ملفات Word وسجلات</p>
                      </div>
                    </div>

                    <table className="w-full border-collapse border border-slate-300 text-xs">
                      <thead>
                        <tr className="bg-[#0F2547] text-white">
                          <th className="border border-slate-300 px-3 py-2 text-right">م</th>
                          <th className="border border-slate-300 px-3 py-2 text-right">المجال</th>
                          <th className="border border-slate-300 px-3 py-2 text-center">صور</th>
                          <th className="border border-slate-300 px-3 py-2 text-center">PDF</th>
                          <th className="border border-slate-300 px-3 py-2 text-center">Word/أخرى</th>
                          <th className="border border-slate-300 px-3 py-2 text-center">الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody>
                        {domains.map((d, idx) => {
                          const dItems = items.filter((i) => i.domainId === d.id);
                          const dImg = dItems.filter((i) => i.fileType === 'image').length;
                          const dPdf = dItems.filter((i) => i.fileType === 'pdf').length;
                          const dOth = dItems.length - dImg - dPdf;
                          return (
                            <tr key={d.id} className="print-avoid-break">
                              <td className="border border-slate-300 px-3 py-2 font-bold">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-300 px-3 py-2 font-bold text-[#0F2547]">
                                {d.title}
                              </td>
                              <td className="border border-slate-300 px-3 py-2 text-center">{dImg}</td>
                              <td className="border border-slate-300 px-3 py-2 text-center">{dPdf}</td>
                              <td className="border border-slate-300 px-3 py-2 text-center">{dOth}</td>
                              <td className="border border-slate-300 px-3 py-2 text-center font-black">
                                {dItems.length}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* 4. SINGLE ITEM CERTIFICATE / CARD REPORT */}
                {reportScope === 'item' && selectedItem && (
                  <div className="print-avoid-break space-y-5">
                    <div className="rounded-xl border-r-4 border-[#C89B3C] bg-slate-50 px-4 py-3">
                      <p className="text-xs font-bold text-[#B45309]">
                        بطاقة توثيق شاهد — {selectedItem.domainTitle}
                      </p>
                      <h2 className="mt-1 text-lg font-black text-[#0F2547]">
                        {selectedItem.title}
                      </h2>
                    </div>

                    {selectedItem.fileType === 'image' && (
                      <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                        <img
                          src={resolveAssetUrl(selectedItem.assetUrl)}
                          alt={selectedItem.title}
                          className="mx-auto max-h-[115mm] rounded-xl object-contain"
                        />
                      </div>
                    )}

                    {selectedItem.extractedText && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
                        {selectedItem.extractedText}
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 p-4 text-xs">
                      <div className="col-span-2 space-y-2">
                        <p>
                          <strong>المجال:</strong> {selectedItem.domainTitle}
                        </p>
                        <p>
                          <strong>اسم الملف:</strong>{' '}
                          <span dir="ltr">{selectedItem.fileName}</span>
                        </p>
                        <p>
                          <strong>التاريخ:</strong> {selectedItem.modifiedDate}
                        </p>
                        {selectedItem.participant && (
                          <p>
                            <strong>المشارك:</strong> {selectedItem.participant}
                          </p>
                        )}
                        {selectedItem.description && (
                          <p>
                            <strong>الوصف:</strong> {selectedItem.description}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-center justify-center border-r border-slate-200 pr-3">
                        <QRCodeSVG
                          value={
                            selectedItem.driveUrl ||
                            `${selectedItem.domainTitle} - ${selectedItem.title} (${metadata.schoolName})`
                          }
                          size={96}
                          level="M"
                          fgColor="#0F2547"
                        />
                        <span className="mt-1.5 text-[10px] font-bold text-slate-500">
                          رمز التحقق الرقمي
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. DOMAIN SECTIONS (for 'full' and 'single') */}
                {(reportScope === 'full' || reportScope === 'single') && (
                  <div className="space-y-6">
                    {targetDomains.map((domain, dIdx) => {
                      const domainItems = items.filter((i) => i.domainId === domain.id);
                      const domainImages = domainItems.filter((i) => i.fileType === 'image');

                      return (
                        <div key={domain.id} className="space-y-3">
                          <div className="print-avoid-break rounded-xl border-r-4 border-[#0F2547] bg-slate-50 px-4 py-2.5">
                            <h2 className="text-base font-black text-[#0F2547]">
                              {reportScope === 'full' ? `${dIdx + 1}. ` : ''}
                              {domain.title} ({domainItems.length} شواهد)
                            </h2>
                            <p className="text-[11px] text-slate-600">{domain.subtitle}</p>
                          </div>

                          {/* Evidence Index Table */}
                          <table className="w-full border-collapse border border-slate-300 text-[11px]">
                            <thead>
                              <tr className="bg-[#0F2547] text-white">
                                <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                  #
                                </th>
                                <th className="border border-slate-300 px-2.5 py-1.5 text-right">
                                  عنوان الشاهد
                                </th>
                                <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                                  النوع
                                </th>
                                <th className="border border-slate-300 px-2.5 py-1.5 text-center">
                                  التاريخ
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {domainItems.map((item, idx) => (
                                <tr key={item.id} className="print-avoid-break">
                                  <td className="border border-slate-300 px-2.5 py-1.5 font-bold">
                                    {idx + 1}
                                  </td>
                                  <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-800">
                                    {item.title}
                                  </td>
                                  <td className="border border-slate-300 px-2.5 py-1.5 text-center uppercase">
                                    {item.extension || item.fileType}
                                  </td>
                                  <td className="border border-slate-300 px-2.5 py-1.5 text-center">
                                    {item.modifiedDate}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          {/* Photo Grid */}
                          {includeImages && domainImages.length > 0 && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                              {domainImages.map((imgItem) => (
                                <div
                                  key={imgItem.id}
                                  className="print-avoid-break overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-center"
                                >
                                  <img
                                    src={resolveAssetUrl(imgItem.thumbUrl || imgItem.assetUrl)}
                                    alt={imgItem.title}
                                    className="mx-auto h-40 w-full rounded-lg object-cover"
                                  />
                                  <p className="mt-1.5 text-[11px] font-bold text-slate-800">
                                    {imgItem.title}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Official Accreditation Block at end of standalone reports */}
                {reportScope !== 'full' && (
                  <div className="print-avoid-break mt-8 grid grid-cols-2 gap-6 border-t-2 border-slate-200 pt-5 text-center text-xs">
                    <div>
                      <p className="text-slate-500">إعداد وتنسيق منسق الموهوبين</p>
                      <p className="mt-1 font-extrabold text-[#0F2547]">{metadata.coordinator}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">يعتمد / مدير المدرسة</p>
                      <p className="mt-1 font-extrabold text-[#0F2547]">{metadata.principal}</p>
                    </div>
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
};
