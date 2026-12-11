import React, { useMemo } from 'react';
import {
  Award,
  BookOpenCheck,
  Bot,
  BrainCircuit,
  ClipboardCheck,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  Image as ImageIcon,
  Layers,
  Printer,
  QrCode,
  Search,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { DomainInfo, EvidenceItem, FileType } from '../types';
import { resolveAssetUrl } from '../config/cloudConfig';

interface EvidenceExplorerProps {
  domains: DomainInfo[];
  items: EvidenceItem[];
  selectedDomain: string;
  onSelectDomain: (domainId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  typeFilter: 'all' | FileType;
  onTypeFilterChange: (t: 'all' | FileType) => void;
  onOpenItem: (item: EvidenceItem, filteredList: EvidenceItem[]) => void;
  onPrintDomain: (domainId: string) => void;
}

const DOMAIN_ICONS: Record<string, React.FC<{ className?: string }>> = {
  ClipboardCheck,
  Sparkles,
  Trophy,
  BookOpenCheck,
  Layers,
  Award,
  BrainCircuit,
  Bot,
};

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const EvidenceExplorer: React.FC<EvidenceExplorerProps> = ({
  domains,
  items,
  selectedDomain,
  onSelectDomain,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  onOpenItem,
  onPrintDomain,
}) => {
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedDomain !== 'all' && item.domainId !== selectedDomain) return false;
      if (typeFilter !== 'all') {
        if (typeFilter === 'docx') {
          if (item.fileType !== 'docx' && item.fileType !== 'excel') return false;
        } else if (item.fileType !== typeFilter) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        item.title,
        item.fileName,
        item.domainTitle,
        item.description || '',
        item.participant || '',
        item.extractedText || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, selectedDomain, typeFilter, searchQuery]);

  const activeDomainObj = domains.find((d) => d.id === selectedDomain);

  return (
    <section id="evidence-explorer" className="no-print space-y-5">
      {/* Section Heading & Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F2547]">
              مستعرض الشواهد الذكي
              {activeDomainObj ? ` — ${activeDomainObj.title}` : ' — جميع المجالات'}
            </h2>
            <p className="text-xs text-slate-500">
              {activeDomainObj
                ? activeDomainObj.subtitle
                : 'تصفح وابحث في جميع الشواهد والوثائق المصنفة حسب المجالات الثمانية'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedDomain !== 'all' && (
              <button
                type="button"
                onClick={() => onPrintDomain(selectedDomain)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F2547] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#163461] cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5 text-[#E5B84B]" />
                <span>طباعة تقرير هذا المجال</span>
              </button>
            )}

            {/* Search Input */}
            <div className="relative min-w-[240px] flex-1 sm:w-72 sm:flex-initial">
              <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث بالعنوان، الطالب، أو محتوى المستند..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-8 text-xs font-medium text-slate-800 outline-none transition focus:border-[#0F2547] focus:bg-white focus:ring-2 focus:ring-[#0F2547]/15"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="مسح البحث"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Domain Tabs */}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => onSelectDomain('all')}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
              selectedDomain === 'all'
                ? 'bg-[#0F2547] text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
            }`}
          >
            <span>الكل</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                selectedDomain === 'all'
                  ? 'bg-[#C89B3C] text-[#0F2547]'
                  : 'bg-white text-slate-600'
              }`}
            >
              {items.length}
            </span>
          </button>

          {domains.map((domain) => {
            const Icon = DOMAIN_ICONS[domain.icon] || Layers;
            const count = items.filter((i) => i.domainId === domain.id).length;
            const isActive = selectedDomain === domain.id;
            return (
              <button
                key={domain.id}
                type="button"
                onClick={() => onSelectDomain(domain.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2547] text-white shadow-sm ring-2 ring-[#C89B3C]/60'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-[#E5B84B]' : 'text-slate-500'}`} />
                <span>{domain.title}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                    isActive ? 'bg-[#C89B3C] text-[#0F2547]' : 'bg-white text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* File Type Filter */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-slate-500">
              <Filter className="h-3.5 w-3.5" /> النوع:
            </span>
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'image', label: 'صور توثيقية' },
                { id: 'pdf', label: 'ملفات PDF' },
                { id: 'docx', label: 'مستندات Word/Excel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTypeFilterChange(opt.id)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  typeFilter === opt.id
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="font-semibold text-slate-500">
            عرض <strong className="text-[#0F2547]">{filteredItems.length}</strong> نتيجة
          </span>
        </div>
      </div>

      {/* Results Grid */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Search className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-700">لا توجد شواهد مطابقة لبحثك</p>
          <p className="mt-1 text-xs text-slate-500">جرّب تغيير كلمات البحث أو إعادة تعيين الفلاتر</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              onClick={() => onOpenItem(item, filteredItems)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#C89B3C]/60 hover:shadow-md"
            >
              {/* Preview Area */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                {item.fileType === 'image' ? (
                  <img
                    src={resolveAssetUrl(item.thumbUrl || item.assetUrl)}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 text-center">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ${
                        item.fileType === 'pdf'
                          ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200'
                          : item.fileType === 'docx'
                          ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                          : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      }`}
                    >
                      {item.fileType === 'excel' ? (
                        <FileSpreadsheet className="h-7 w-7" />
                      ) : (
                        <FileText className="h-7 w-7" />
                      )}
                    </div>
                    <span className="mt-2.5 rounded-md bg-white px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-slate-700 shadow-xs ring-1 ring-slate-200">
                      {item.extension || item.fileType}
                      {item.pageCount ? ` • ${item.pageCount} صفحات` : ''}
                    </span>
                    {item.extractedText && (
                      <p className="mt-2 line-clamp-2 text-[11px] text-slate-500">
                        {item.extractedText}
                      </p>
                    )}
                  </div>
                )}

                {/* Top badges */}
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <span className="rounded-lg bg-[#0F2547]/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                    {item.domainTitle}
                  </span>
                </div>

                {item.source === 'cloud' && (
                  <span className="absolute top-2.5 left-2.5 rounded-lg bg-emerald-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                    سحابي
                  </span>
                )}

                {/* Hover overlay */}
                <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[#0F2547]/50 opacity-0 backdrop-blur-[1px] transition group-hover:opacity-100">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#0F2547] shadow">
                    <Eye className="h-3.5 w-3.5" />
                    معاينة
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#C89B3C] px-2.5 py-1.5 text-xs font-bold text-[#0F2547] shadow">
                    <QrCode className="h-3.5 w-3.5" />
                    QR
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-[#0F2547]">
                    {item.title}
                  </h3>
                  {item.participant && (
                    <p className="mt-1 text-[11px] font-semibold text-amber-700">
                      المشارك: {item.participant}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    {item.fileType === 'image' ? (
                      <ImageIcon className="h-3 w-3 text-slate-400" />
                    ) : (
                      <FileText className="h-3 w-3 text-slate-400" />
                    )}
                    {formatBytes(item.sizeBytes)}
                  </span>
                  <span>{item.modifiedDate}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
