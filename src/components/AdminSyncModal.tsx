import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  ExternalLink,
  FilePlus2,
  FolderOpen,
  Loader2,
  RefreshCw,
  Settings,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import type { DomainInfo, EvidenceItem, PortfolioMetadata } from '../types';

interface AdminSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  metadata: PortfolioMetadata;
  domains: DomainInfo[];
  scriptUrl: string;
  onSaveScriptUrl: (url: string) => void;
  onSyncFromCloud: () => Promise<{ ok: boolean; message: string }>;
  onAddEvidence: (item: EvidenceItem) => void;
}

export const AdminSyncModal: React.FC<AdminSyncModalProps> = ({
  isOpen,
  onClose,
  metadata,
  domains,
  scriptUrl,
  onSaveScriptUrl,
  onSyncFromCloud,
  onAddEvidence,
}) => {
  const [tab, setTab] = useState<'add' | 'cloud'>('add');
  const [urlInput, setUrlInput] = useState(scriptUrl);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Add evidence form
  const [domainId, setDomainId] = useState(domains[0]?.id || 'traits-form');
  const [title, setTitle] = useState('');
  const [participant, setParticipant] = useState('');
  const [modifiedDate, setModifiedDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSaveAndSync = async () => {
    onSaveScriptUrl(urlInput.trim());
    if (!urlInput.trim()) {
      setStatusMsg({ ok: false, text: 'يرجى إدخال رابط Google Apps Script Web App أولاً.' });
      return;
    }
    setSyncing(true);
    setStatusMsg(null);
    const res = await onSyncFromCloud();
    setStatusMsg({ ok: res.ok, text: res.message });
    setSyncing(false);
  };

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setStatusMsg({ ok: false, text: 'يرجى كتابة عنوان الشاهد.' });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    const domainObj = domains.find((d) => d.id === domainId);
    const domainTitle = domainObj?.title || '';

    try {
      let fileType: EvidenceItem['fileType'] = 'other';
      let objectUrl = '';
      if (selectedFile) {
        objectUrl = URL.createObjectURL(selectedFile);
        if (selectedFile.type.startsWith('image/')) fileType = 'image';
        else if (selectedFile.type === 'application/pdf') fileType = 'pdf';
        else if (selectedFile.name.endsWith('.docx')) fileType = 'docx';
        else if (selectedFile.name.endsWith('.xlsx')) fileType = 'excel';
      }

      if (urlInput.trim()) {
        const fileBase64 = selectedFile ? await fileToBase64(selectedFile) : undefined;
        const response = await fetch(urlInput.trim(), {
          method: 'POST',
          body: JSON.stringify({
            action: 'addEvidence',
            domainId,
            domainTitle,
            title: title.trim(),
            participant: participant.trim(),
            modifiedDate,
            description: description.trim(),
            fileName: selectedFile?.name || '',
            mimeType: selectedFile?.type || '',
            fileBase64,
          }),
        });
        const data = await response.json();
        if (!data.ok) throw new Error(data.error || 'فشل الحفظ في السحابة');

        onAddEvidence({
          id: data.item?.id || `cloud-${Date.now()}`,
          domainId,
          domainTitle,
          fileName: selectedFile?.name || title.trim(),
          title: title.trim(),
          extension: selectedFile?.name.split('.').pop() || 'link',
          sizeBytes: selectedFile?.size || 0,
          modifiedDate,
          source: 'cloud',
          fileType,
          assetUrl: objectUrl || data.item?.driveUrl || '',
          thumbUrl: fileType === 'image' ? objectUrl : undefined,
          participant: participant.trim() || undefined,
          description: description.trim() || undefined,
          driveUrl: data.item?.driveUrl,
          driveFileId: data.item?.driveFileId,
        });

        setStatusMsg({
          ok: true,
          text: 'تم رفع المرفق إلى Google Drive وتسجيل الشاهد في Google Sheets بنجاح!',
        });
      } else {
        // Local browser persistence fallback
        onAddEvidence({
          id: `local-added-${Date.now()}`,
          domainId,
          domainTitle,
          fileName: selectedFile?.name || `${title.trim()}.txt`,
          title: title.trim(),
          extension: selectedFile?.name.split('.').pop() || 'note',
          sizeBytes: selectedFile?.size || 0,
          modifiedDate,
          source: 'local',
          fileType,
          assetUrl: objectUrl,
          thumbUrl: fileType === 'image' ? objectUrl : undefined,
          participant: participant.trim() || undefined,
          description: description.trim() || undefined,
          extractedText: description.trim() || undefined,
        });

        setStatusMsg({
          ok: true,
          text: 'تمت إضافة الشاهد محلياً بنجاح (للمزامنة السحابية أدخل رابط Apps Script في تبويب الإعدادات).',
        });
      }

      setTitle('');
      setParticipant('');
      setDescription('');
      setSelectedFile(null);
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: `حدث خطأ أثناء الحفظ: ${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0F2547] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-[#E5B84B]" />
            <div>
              <h3 className="text-base font-extrabold">إدارة الشواهد والمزامنة السحابية</h3>
              <p className="text-xs text-slate-300">
                الربط المباشر مع Google Drive و Google Sheets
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

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-3">
          <button
            type="button"
            onClick={() => setTab('add')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === 'add'
                ? 'border-[#0F2547] text-[#0F2547]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FilePlus2 className="h-4 w-4" />
            إضافة شاهد جديد
          </button>
          <button
            type="button"
            onClick={() => setTab('cloud')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              tab === 'cloud'
                ? 'border-[#0F2547] text-[#0F2547]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Settings className="h-4 w-4" />
            إعدادات الربط السحابي (Google)
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {statusMsg && (
            <div
              className={`mb-4 flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold ${
                statusMsg.ok
                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                  : 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          {tab === 'add' ? (
            <form onSubmit={handleSubmitEvidence} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">المجال</label>
                  <select
                    value={domainId}
                    onChange={(e) => setDomainId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                  >
                    {domains.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">التاريخ</label>
                  <input
                    type="date"
                    value={modifiedDate}
                    onChange={(e) => setModifiedDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">عنوان الشاهد *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: تكريم الطالب المتميز في مسابقة بيبراس"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  اسم الطالب / المعلم المشارك (اختياري)
                </label>
                <input
                  type="text"
                  value={participant}
                  onChange={(e) => setParticipant(e.target.value)}
                  placeholder="مثال: غيث زياد السرحاني"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">وصف وملاحظات</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="تفاصيل مختصرة عن الشاهد أو الأثر التعليمي..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  إرفاق ملف (صورة، PDF، Word)
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-xs font-semibold text-slate-600 transition hover:border-[#0F2547] hover:bg-slate-100">
                  <Upload className="h-4 w-4 text-[#0F2547]" />
                  <span>
                    {selectedFile ? selectedFile.name : 'اختر ملفاً من جهازك للرفع والأرشفة'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.xlsx"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0F2547] px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#163461] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{scriptUrl ? 'رفع إلى Drive وحفظ في Sheets' : 'حفظ الشاهد'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={metadata.driveFolderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-bold text-[#0F2547] transition hover:border-[#C89B3C] hover:bg-amber-50/40"
                >
                  <span className="inline-flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-[#C89B3C]" />
                    مجلد Google Drive المستهدف
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>

                <a
                  href={metadata.sheetsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs font-bold text-[#0F2547] transition hover:border-[#C89B3C] hover:bg-amber-50/40"
                >
                  <span className="inline-flex items-center gap-2">
                    <Table2 className="h-4 w-4 text-emerald-600" />
                    جدول Google Sheets السحابي
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                  رابط نشر Google Apps Script (Web App URL)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-mono text-slate-800 outline-none focus:border-[#0F2547] focus:bg-white"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  انشر ملف <code className="rounded bg-slate-100 px-1 py-0.5">google-apps-script/Code.gs</code> كتطبيق ويب (Web App) بصلاحية «أي شخص» ثم الصق الرابط هنا.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveAndSync}
                  disabled={syncing}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#E5B84B] to-[#C89B3C] px-5 py-2.5 text-xs font-bold text-[#0F2547] shadow transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  {syncing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  <span>حفظ الرابط ومزامنة البيانات</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
