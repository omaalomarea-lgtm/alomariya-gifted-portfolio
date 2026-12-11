import React from 'react';
import { Award, CloudCog, Printer, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { PortfolioMetadata } from '../types';

interface HeaderProps {
  metadata: PortfolioMetadata;
  totalItems: number;
  cloudConnected: boolean;
  onOpenPrintModal: () => void;
  onOpenAdminModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  metadata,
  totalItems,
  cloudConnected,
  onOpenPrintModal,
  onOpenAdminModal,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-amber-500/30 bg-[#0F2547] text-white shadow-lg">
      {/* Top thin institutional ribbon */}
      <div className="border-b border-white/10 bg-[#09172E] px-4 py-1.5 text-xs text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E5B84B]" />
            <span>{metadata.directorate}</span>
            <span className="text-white/30">|</span>
            <span>العام الدراسي {metadata.academicYear}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-3.5 w-3.5 text-[#E5B84B]" />
              <span>قائد المدرسة: {metadata.principal}</span>
            </span>
            <span className="hidden text-white/30 sm:inline">|</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                cloudConnected
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30'
                  : 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/25'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  cloudConnected ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              {cloudConnected ? 'متصل بالسحابة (Google Sheets)' : 'البيانات المحلية مفعّلة'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E5B84B] to-[#C89B3C] text-[#0F2547] shadow-md ring-2 ring-amber-300/40">
            <Award className="h-8 w-8" />
            <Sparkles className="absolute -top-1 -left-1 h-4 w-4 text-amber-200" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                ملف إنجاز منسق الموهوبين الرقمي
              </h1>
              <span className="rounded-md bg-[#C89B3C]/20 px-2.5 py-0.5 text-xs font-bold text-[#E5B84B] ring-1 ring-[#C89B3C]/40">
                {totalItems} شاهد موثّق
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-200">
              <span className="font-bold text-[#E5B84B]">{metadata.schoolName}</span>
              <span className="mx-2 text-white/30">•</span>
              <span>إعداد وتنسيق: </span>
              <strong className="font-bold text-white">{metadata.coordinator}</strong>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPrintModal}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[#E5B84B] to-[#C89B3C] px-4 py-2.5 text-sm font-bold text-[#0F2547] shadow-md transition hover:brightness-105 active:scale-[0.99] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة وتصدير PDF</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdminModal}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 cursor-pointer"
          >
            <CloudCog className="h-4 w-4 text-[#E5B84B]" />
            <span>الإدارة والمزامنة السحابية</span>
          </button>
        </div>
      </div>
    </header>
  );
};
