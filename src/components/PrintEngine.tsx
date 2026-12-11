import React, { useRef, useState } from 'react';
import { Award, CheckCircle2, FileDown, Printer, X } from 'lucide-react';
import type {
  BebrasStudent,
  DomainInfo,
  EvidenceItem,
  MawhibaStudent,
  PortfolioMetadata,
  PortfolioSummary,
} from '../types';
import { resolveAssetUrl } from '../config/cloudConfig';

interface PrintEngineProps {
  isOpen: boolean;
  onClose: () => void;
  initialDomainId?: string;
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
  initialDomainId = 'all',
  metadata,
  summary,
  domains,
  items,
  rosters,
}) => {
  const [reportScope, setReportScope] = useState<'full' | 'single'>(
    initialDomainId !== 'all' ? 'single' : 'full'
  );
  const [selectedDomainId, setSelectedDomainId] = useState<string>(
    initialDomainId !== 'all' ? initialDomainId : domains[0]?.id || 'traits-form'
  );
  const [includeImages, setIncludeImages] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      if (initialDomainId && initialDomainId !== 'all') {
        setReportScope('single');
        setSelectedDomainId(initialDomainId);
      } else {
        setReportScope('full');
      }
    }
  }, [isOpen, initialDomainId]);

  const targetDomains =
    reportScope === 'full'
      ? domains
      : domains.filter((d) => d.id === selectedDomainId);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printAreaRef.current) return;
    setExportingPdf(true);
    try {
      const html2pdfModule = await import('html2pdf.js');
      const html2pdf = html2pdfModule.default;
      const filename =
        reportScope === 'full'
          ? 'ملف-إنجاز-منسق-الموهوبين-الشامل.pdf'
          : `تقرير-${targetDomains[0]?.title || 'المجال'}.pdf`;

      await html2pdf()
        .set({
          margin: [10, 10, 12, 10],
          filename,
          image: { type: 'jpeg', quality: 0.88 },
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

  return (
    <>
      {/* Print Configuration Modal (Hidden during actual print) */}
      {isOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F2547] px-5 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Printer className="h-5 w-5 text-[#E5B84B]" />
                <div>
                  <h3 className="text-base font-extrabold">محرك الطباعة وتصدير التقارير الرسمية</h3>
                  <p className="text-xs text-slate-300">تنسيق A4 معتمد بترويسة وتذييل رسمي</p>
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

            <div className="space-y-4 p-5 text-xs">
              <div className="space-y-2">
                <label className="block font-extrabold text-[#0F2547]">نوع التقرير المطلوب:</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setReportScope('full')}
                    className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                      reportScope === 'full'
                        ? 'border-[#0F2547] bg-[#0F2547]/5 ring-2 ring-[#0F2547]/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-extrabold text-[#0F2547]">تقرير شامل لملف الإنجاز</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      غلاف رسمي + فهرس + إحصاءات + المجالات الثمانية
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportScope('single')}
                    className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                      reportScope === 'single'
                        ? 'border-[#0F2547] bg-[#0F2547]/5 ring-2 ring-[#0F2547]/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <p className="font-extrabold text-[#0F2547]">تقرير مخصص لمجال واحد</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      طباعة شواهد مجال محدد بشكل مستقل
                    </p>
                  </button>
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

              <div className="rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900 ring-1 ring-amber-200">
                <CheckCircle2 className="mb-1 inline-block h-3.5 w-3.5 ml-1 text-amber-700" />
                تتضمن كل صفحة مطبوعة ترويسة المدرسة الرسمية، بيانات المنسق أ. عماد غنيم، وتذييل
                الاعتماد الرسمي، مع منع انقسام البطاقات والجداول بين الصفحات.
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
          {/* Repeating Header on Every Printed Page */}
          <thead className="print-table-header">
            <tr>
              <td>
                <div className="mb-4 flex items-center justify-between border-b-2 border-[#0F2547] pb-2.5">
                  <div className="text-right">
                    <p className="text-[11px] font-bold text-slate-600">{metadata.directorate}</p>
                    <p className="text-sm font-black text-[#0F2547]">{metadata.schoolName}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-extrabold text-[#B45309]">
                      ملف إنجاز منسق الموهوبين الرقمي
                    </p>
                    <p className="text-[10px] text-slate-500">العام الدراسي {metadata.academicYear}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[11px] font-bold text-slate-600">منسق الموهوبين</p>
                    <p className="text-xs font-extrabold text-[#0F2547]">{metadata.coordinator}</p>
                  </div>
                </div>
              </td>
            </tr>
          </thead>

          {/* Repeating Accreditation Footer on Every Printed Page */}
          <tfoot className="print-table-footer">
            <tr>
              <td>
                <div className="mt-4 flex items-center justify-between border-t border-slate-300 pt-2 text-[10px] text-slate-600">
                  <span>منسق الموهوبين: {metadata.coordinator}</span>
                  <span>يعتمد / قائد المدرسة: {metadata.principal}</span>
                  <span>
                    الصفحة <span className="print-page-number font-bold text-[#0F2547]" />
                  </span>
                </div>
              </td>
            </tr>
          </tfoot>

          <tbody>
            <tr>
              <td>
                {/* Cover Page & TOC for Comprehensive Report */}
                {reportScope === 'full' && (
                  <>
                    <div className="print-page-break flex min-h-[210mm] flex-col items-center justify-between rounded-2xl border-4 border-double border-[#0F2547] p-8 text-center">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-600">المملكة العربية السعودية</p>
                        <p className="text-sm font-bold text-slate-600">وزارة التعليم</p>
                        <p className="text-base font-extrabold text-[#0F2547]">
                          {metadata.directorate}
                        </p>
                        <p className="text-lg font-black text-[#B45309]">{metadata.schoolName}</p>
                      </div>

                      <div className="my-8 space-y-4">
                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0F2547] text-[#E5B84B]">
                          <Award className="h-11 w-11" />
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
                      </div>

                      <div className="grid w-full grid-cols-2 gap-6 border-t border-slate-200 pt-6 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">إعداد وتنسيق</p>
                          <p className="font-extrabold text-[#0F2547]">{metadata.coordinator}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">قائد المدرسة</p>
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

                      {/* Mawhiba & Bebras Roster in Print */}
                      <div className="print-avoid-break space-y-2 pt-2">
                        <h3 className="text-sm font-extrabold text-[#0F2547]">
                          سجل الطلاب المرشحين (مقياس موهبة ومسابقة بيبراس)
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                          <table className="w-full border-collapse border border-slate-300 text-[11px]">
                            <thead>
                              <tr className="bg-slate-100">
                                <th className="border border-slate-300 px-2 py-1">#</th>
                                <th className="border border-slate-300 px-2 py-1">طالب موهبة</th>
                                <th className="border border-slate-300 px-2 py-1">التصنيف</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rosters.mawhiba.map((s) => (
                                <tr key={s.index + s.name}>
                                  <td className="border border-slate-300 px-2 py-1">{s.index}</td>
                                  <td className="border border-slate-300 px-2 py-1 font-bold">
                                    {s.name}
                                  </td>
                                  <td className="border border-slate-300 px-2 py-1">
                                    {s.classification}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>

                          <table className="w-full border-collapse border border-slate-300 text-[11px]">
                            <thead>
                              <tr className="bg-slate-100">
                                <th className="border border-slate-300 px-2 py-1">#</th>
                                <th className="border border-slate-300 px-2 py-1">طالب بيبراس</th>
                                <th className="border border-slate-300 px-2 py-1">الصف</th>
                              </tr>
                            </thead>
                            <tbody>
                              {rosters.bebras.map((s) => (
                                <tr key={s.index + s.name}>
                                  <td className="border border-slate-300 px-2 py-1">{s.index}</td>
                                  <td className="border border-slate-300 px-2 py-1 font-bold">
                                    {s.name}
                                  </td>
                                  <td className="border border-slate-300 px-2 py-1">{s.grade}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Domain Sections */}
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
                              <th className="border border-slate-300 px-2.5 py-1.5 text-right">#</th>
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
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
};
