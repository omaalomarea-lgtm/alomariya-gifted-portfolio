import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Maximize2,
  Printer,
  QrCode,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EvidenceItem } from '../types';
import { resolveAssetUrl } from '../config/cloudConfig';

interface LightboxViewerProps {
  item: EvidenceItem | null;
  itemsList: EvidenceItem[];
  onClose: () => void;
  onNavigate: (item: EvidenceItem) => void;
  onPrintItem?: (item: EvidenceItem) => void;
}

export const LightboxViewer: React.FC<LightboxViewerProps> = ({
  item,
  itemsList,
  onClose,
  onNavigate,
  onPrintItem,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pdfTab, setPdfTab] = useState<'preview' | 'text'>('preview');
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    setZoom(1);
    setPdfTab('preview');
    setShowQrModal(false);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') goNext();
      if (e.key === 'ArrowRight') goPrev();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  if (!item) return null;

  const currentIdx = itemsList.findIndex((i) => i.id === item.id);
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < itemsList.length - 1;

  const goPrev = () => {
    if (hasPrev) onNavigate(itemsList[currentIdx - 1]);
  };
  const goNext = () => {
    if (hasNext) onNavigate(itemsList[currentIdx + 1]);
  };

  const resolvedAssetUrl = resolveAssetUrl(item.assetUrl);
  const qrValue =
    item.driveUrl ||
    `${typeof window !== 'undefined' ? window.location.origin : ''}${resolvedAssetUrl} | ${
      item.domainTitle
    } - ${item.title} (أ. عماد غنيم - ابتدائية العمرية الأهلية)`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex h-[88vh] max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#0F2547] px-5 py-3.5 text-white">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#C89B3C] px-2 py-0.5 text-[11px] font-bold text-[#0F2547]">
                {item.domainTitle}
              </span>
              <span className="text-xs text-slate-300">
                {currentIdx + 1} / {itemsList.length}
              </span>
            </div>
            <h3 className="mt-1 truncate text-base font-extrabold">{item.title}</h3>
          </div>

          <div className="flex items-center gap-2">
            {item.fileType === 'image' && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
                  className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
                  title="تصغير"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
                  className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
                  title="تكبير"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </>
            )}

            {onPrintItem && (
              <button
                type="button"
                onClick={() => onPrintItem(item)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
                title="طباعة بطاقة الشاهد بهوية المدرسة"
              >
                <Printer className="h-4 w-4 text-[#E5B84B]" />
                <span className="hidden sm:inline">طباعة الشاهد</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowQrModal((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-xs font-bold text-[#E5B84B] hover:bg-white/20 cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              <span>رمز QR</span>
            </button>

            {(resolvedAssetUrl || item.driveUrl) && (
              <a
                href={item.driveUrl || resolvedAssetUrl}
                target="_blank"
                rel="noreferrer"
                download={item.driveUrl ? undefined : item.fileName}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C89B3C] px-3 py-2 text-xs font-bold text-[#0F2547] hover:brightness-105"
              >
                {item.driveUrl ? (
                  <ExternalLink className="h-4 w-4" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{item.driveUrl ? 'فتح في Drive' : 'تحميل'}</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 p-2 text-white hover:bg-rose-500/80 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          {/* Main Viewer */}
          <div className="relative min-h-[300px] flex-1 overflow-auto bg-slate-100 p-4 md:min-h-0">
            {item.fileType === 'image' && (
              <div className="flex min-h-[380px] items-center justify-center">
                <img
                  src={resolvedAssetUrl}
                  alt={item.title}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
                  className="max-h-[70vh] rounded-xl object-contain shadow-lg transition-transform duration-200"
                />
              </div>
            )}

            {item.fileType === 'pdf' && (
              <div className="flex h-full min-h-[480px] flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex rounded-lg bg-white p-1 shadow-xs ring-1 ring-slate-200">
                    <button
                      type="button"
                      onClick={() => setPdfTab('preview')}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        pdfTab === 'preview' ? 'bg-[#0F2547] text-white' : 'text-slate-600'
                      }`}
                    >
                      معاينة PDF المباشرة
                    </button>
                    <button
                      type="button"
                      onClick={() => setPdfTab('text')}
                      className={`rounded-md px-3 py-1.5 text-xs font-bold cursor-pointer ${
                        pdfTab === 'text' ? 'bg-[#0F2547] text-white' : 'text-slate-600'
                      }`}
                    >
                      النص المستخرج
                    </button>
                  </div>

                  {resolvedAssetUrl && (
                    <a
                      href={resolvedAssetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0F2547] hover:underline"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                      فتح في نافذة مستقلة
                    </a>
                  )}
                </div>

                {pdfTab === 'preview' ? (
                  <iframe
                    src={item.driveUrl || resolvedAssetUrl}
                    title={item.title}
                    className="h-[64vh] w-full rounded-xl border border-slate-200 bg-white"
                  />
                ) : (
                  <div className="max-h-[64vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
                    {item.extractedText || 'لا يوجد نص قابل للاستخراج في هذا الملف (قد يكون ممسوحاً ضوئياً).'}
                  </div>
                )}
              </div>
            )}

            {(item.fileType === 'docx' || item.fileType === 'excel' || item.fileType === 'other') && (
              <div className="max-h-[68vh] space-y-5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                  <FileText className="h-6 w-6 text-[#0F2547]" />
                  <div>
                    <h4 className="text-sm font-extrabold text-[#0F2547]">محتوى المستند المستخرج</h4>
                    <p className="text-xs text-slate-500">{item.fileName}</p>
                  </div>
                </div>

                {item.extractedText && (
                  <div className="rounded-xl bg-slate-50 p-4 text-sm leading-7 whitespace-pre-wrap text-slate-800">
                    {item.extractedText}
                  </div>
                )}

                {item.extractedTables &&
                  item.extractedTables.map((table, tIdx) => (
                    <div key={tIdx} className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-right text-xs">
                        <thead className="bg-[#0F2547] text-white">
                          <tr>
                            {table[0]?.map((cell, cIdx) => (
                              <th key={cIdx} className="px-3 py-2 font-bold">
                                {cell || '—'}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {table.slice(1).map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-slate-700">
                                  {cell || '—'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
              </div>
            )}

            {/* Prev / Next Navigation Buttons */}
            {hasPrev && (
              <button
                type="button"
                onClick={goPrev}
                className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#0F2547] shadow-lg ring-1 ring-slate-200 transition hover:bg-white cursor-pointer"
                title="الشاهد السابق"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
            {hasNext && (
              <button
                type="button"
                onClick={goNext}
                className="absolute top-1/2 left-4 -translate-y-1/2 rounded-full bg-white/90 p-2.5 text-[#0F2547] shadow-lg ring-1 ring-slate-200 transition hover:bg-white cursor-pointer"
                title="الشاهد التالي"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
          </div>

          {/* Side Metadata & QR Panel */}
          <aside className="w-full shrink-0 border-t border-slate-200 bg-white p-5 md:w-72 md:overflow-y-auto md:border-t-0 md:border-r lg:w-80">
            <h4 className="text-sm font-extrabold text-[#0F2547]">بطاقة توثيق الشاهد</h4>
            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">المجال:</dt>
                <dd className="font-bold text-slate-800">{item.domainTitle}</dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">اسم الملف:</dt>
                <dd
                  dir="ltr"
                  className="max-w-[165px] break-all text-left font-medium text-slate-700"
                  title={item.fileName}
                >
                  {item.fileName}
                </dd>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <dt className="text-slate-500">التاريخ:</dt>
                <dd className="font-semibold text-slate-700">{item.modifiedDate}</dd>
              </div>
              {item.dimensions && (
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">الأبعاد:</dt>
                  <dd className="font-semibold text-slate-700">{item.dimensions}</dd>
                </div>
              )}
              {item.participant && (
                <div className="flex justify-between border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">المشارك:</dt>
                  <dd className="font-bold text-amber-700">{item.participant}</dd>
                </div>
              )}
              {item.description && (
                <div className="pt-1">
                  <dt className="text-slate-500">الوصف:</dt>
                  <dd className="mt-1 text-slate-700">{item.description}</dd>
                </div>
              )}
            </dl>

            {/* QR Code Verification Box */}
            <div
              className={`mt-5 rounded-2xl border p-4 text-center transition ${
                showQrModal
                  ? 'border-[#C89B3C] bg-amber-50/60 ring-2 ring-[#C89B3C]/30'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <p className="mb-2.5 text-xs font-extrabold text-[#0F2547]">
                رمز التحقق السريع (QR Code)
              </p>
              <div className="mx-auto inline-block rounded-xl bg-white p-2.5 shadow-xs ring-1 ring-slate-200">
                <QRCodeSVG
                  value={qrValue}
                  size={showQrModal ? 170 : 120}
                  level="M"
                  fgColor="#0F2547"
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                امسح الرمز للوصول السريع إلى الشاهد الموثق
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
