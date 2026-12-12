import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bot,
  BrainCircuit,
  FileText,
  FolderKanban,
  GraduationCap,
  Image as ImageIcon,
  Printer,
  Trophy,
  Users,
} from 'lucide-react';
import type { BebrasStudent, DomainInfo, EvidenceItem, MawhibaStudent, PortfolioSummary } from '../types';

interface ExecutiveDashboardProps {
  summary: PortfolioSummary;
  domains: DomainInfo[];
  items: EvidenceItem[];
  rosters: {
    bebras: BebrasStudent[];
    mawhiba: MawhibaStudent[];
  };
  onSelectDomain: (domainId: string) => void;
  onPrintStudents: () => void;
  onPrintDashboard: () => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  summary,
  domains,
  items,
  rosters,
  onSelectDomain,
  onPrintStudents,
  onPrintDashboard,
}) => {
  const [rosterTab, setRosterTab] = useState<'mawhiba' | 'bebras'>('mawhiba');

  const liveTotal = items.length;
  const liveImages = items.filter((i) => i.fileType === 'image').length;
  const liveDocs = items.filter((i) => i.fileType === 'pdf' || i.fileType === 'docx' || i.fileType === 'excel').length;

  const olympiadCount = items.filter((i) => i.domainId === 'robotics-olympiad').length;
  const roboticsClubCount = items.filter((i) => i.domainId === 'robotics-club').length;
  const programsCount = items.filter((i) => i.domainId === 'gifted-programs').length;
  const maxDomainCount = Math.max(...domains.map((d) => d.counts.total), 1);

  const kpis = [
    {
      label: 'إجمالي الشواهد الموثقة',
      value: liveTotal,
      sub: `${liveImages} صورة • ${liveDocs} مستند وتقرير`,
      icon: FolderKanban,
      accent: 'from-[#0F2547] to-[#1D3E73]',
      badge: '8 مجالات معتمدة',
    },
    {
      label: 'الطلاب الموهوبون وبيبراس',
      value: summary.totalGiftedStudents,
      sub: `${summary.mawhibaStudentsCount} مقياس موهبة • ${summary.bebrasStudentsCount} بيبراس`,
      icon: GraduationCap,
      accent: 'from-[#B45309] to-[#C89B3C]',
      badge: 'سجل المرشحين',
    },
    {
      label: 'أولمبياد ونادي الروبوت',
      value: olympiadCount + roboticsClubCount,
      sub: `${olympiadCount} شواهد أولمبياد • ${roboticsClubCount} نادي الروبوت`,
      icon: Bot,
      accent: 'from-[#0F766E] to-[#0D9488]',
      badge: 'STEM والابتكار',
    },
    {
      label: 'البرامج الإثرائية والتكريم',
      value: programsCount + (domains.find((d) => d.id === 'honoring-photos')?.counts.total || 0),
      sub: `${programsCount} برامج متنوعة • ${domains.find((d) => d.id === 'honoring-photos')?.counts.total || 0} توثيق تكريم`,
      icon: Trophy,
      accent: 'from-[#4338CA] to-[#3730A3]',
      badge: 'أثر وتميز',
    },
  ];

  // Donut chart percentages
  const imgPct = liveTotal ? Math.round((liveImages / liveTotal) * 100) : 0;
  const pdfCount = items.filter((i) => i.fileType === 'pdf').length;
  const pdfPct = liveTotal ? Math.round((pdfCount / liveTotal) * 100) : 0;
  const otherPct = Math.max(0, 100 - imgPct - pdfPct);

  return (
    <section className="no-print space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                    {kpi.badge}
                  </span>
                  <p className="mt-2.5 text-sm font-semibold text-slate-600">{kpi.label}</p>
                  <p className="mt-1 text-3xl font-black text-[#0F2547]">{kpi.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
                </div>
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${kpi.accent} text-white shadow-sm`}
                >
                  <Icon className="h-6 w-6" />
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-l from-[#C89B3C] via-[#0F2547] to-transparent opacity-60" />
            </div>
          );
        })}
      </div>

      {/* Charts & Student Roster Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Domain Distribution Bar Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F2547]/10 text-[#0F2547]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#0F2547]">
                  توزيع الشواهد والإنجازات عبر المجالات الثمانية
                </h2>
                <p className="text-xs text-slate-500">انقر على أي مجال للانتقال مباشرة إلى شواهده</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onPrintDashboard}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547]/8 px-3 py-1.5 text-xs font-bold text-[#0F2547] transition hover:bg-[#0F2547] hover:text-white cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>تقرير الإحصاءات</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {domains.map((domain) => {
              const count = items.filter((i) => i.domainId === domain.id).length;
              const pct = Math.max(6, Math.round((count / maxDomainCount) * 100));
              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => onSelectDomain(domain.id)}
                  className="group block w-full rounded-xl p-1.5 text-right transition hover:bg-slate-50 cursor-pointer"
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 group-hover:text-[#0F2547]">
                      {domain.title}
                    </span>
                    <span className="font-bold text-[#0F2547]">
                      {count} {count === 1 ? 'شاهد' : 'شواهد'}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: domain.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: File Type Breakdown + Mawhiba & Bebras Roster */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* File Type Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0F2547]">تنوع الوسائط والوثائق</h3>
            <div className="mt-4 flex items-center gap-5">
              <div
                className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
                style={{
                  background: `conic-gradient(#0F2547 0% ${imgPct}%, #C89B3C ${imgPct}% ${
                    imgPct + pdfPct
                  }%, #0D9488 ${imgPct + pdfPct}% 100%)`,
                }}
              >
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
                  <span className="text-lg font-black text-[#0F2547]">{liveTotal}</span>
                  <span className="text-[10px] font-semibold text-slate-500">ملف</span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <ImageIcon className="h-3.5 w-3.5 text-[#0F2547]" />
                    صور توثيقية
                  </span>
                  <span className="font-bold text-[#0F2547]">
                    {liveImages} ({imgPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <FileText className="h-3.5 w-3.5 text-[#C89B3C]" />
                    تقارير وملفات PDF
                  </span>
                  <span className="font-bold text-[#B45309]">
                    {pdfCount} ({pdfPct}%)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <Award className="h-3.5 w-3.5 text-[#0D9488]" />
                    ملفات Word وسجلات
                  </span>
                  <span className="font-bold text-[#0F766E]">
                    {liveTotal - liveImages - pdfCount} ({otherPct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Student Roster Preview (from ملف_إنجاز_منسق_الموهوبين.docx) */}
          <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#C89B3C]" />
                <h3 className="text-sm font-extrabold text-[#0F2547]">
                  سجل الطلاب الموهوبين وبيبراس
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrintStudents}
                  title="توليد تقرير رسمي بسجل الطلاب المرشحين"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F2547]/8 px-2.5 py-1 text-[11px] font-bold text-[#0F2547] transition hover:bg-[#0F2547] hover:text-white cursor-pointer"
                >
                  <Printer className="h-3 w-3" />
                  <span>تقرير السجل</span>
                </button>
                <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setRosterTab('mawhiba')}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                    rosterTab === 'mawhiba'
                      ? 'bg-[#0F2547] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  موهبة ({rosters.mawhiba.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRosterTab('bebras')}
                  className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                    rosterTab === 'bebras'
                      ? 'bg-[#0F2547] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  بيبراس ({rosters.bebras.length})
                </button>
              </div>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-100">
              {rosterTab === 'mawhiba' ? (
                <table className="w-full text-right text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-bold">#</th>
                      <th className="px-3 py-2 font-bold">اسم الطالب</th>
                      <th className="px-3 py-2 font-bold">التصنيف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rosters.mawhiba.map((st) => (
                      <tr key={st.index + st.name} className="hover:bg-slate-50/70">
                        <td className="px-3 py-1.5 font-semibold text-slate-500">{st.index}</td>
                        <td className="px-3 py-1.5 font-bold text-slate-800">{st.name}</td>
                        <td className="px-3 py-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
                            <BrainCircuit className="h-3 w-3" />
                            {st.classification}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-right text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-bold">#</th>
                      <th className="px-3 py-2 font-bold">اسم الطالب</th>
                      <th className="px-3 py-2 font-bold">الصف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rosters.bebras.map((st) => (
                      <tr key={st.index + st.name} className="hover:bg-slate-50/70">
                        <td className="px-3 py-1.5 font-semibold text-slate-500">{st.index}</td>
                        <td className="px-3 py-1.5 font-bold text-slate-800">{st.name}</td>
                        <td className="px-3 py-1.5 text-slate-600">{st.grade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
