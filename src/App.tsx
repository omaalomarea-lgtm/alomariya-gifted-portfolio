import { useEffect, useMemo, useState } from 'react';
import rawManifest from './data/portfolioData.json';
import type { EvidenceItem, FileType, PortfolioManifest } from './types';
import { Header } from './components/Header';
import { ExecutiveDashboard } from './components/ExecutiveDashboard';
import { EvidenceExplorer } from './components/EvidenceExplorer';
import { LightboxViewer } from './components/LightboxViewer';
import { AdminSyncModal } from './components/AdminSyncModal';
import { PrintEngine, type PrintScope } from './components/PrintEngine';

import { CLOUD_CONFIG, resolveAssetUrl } from './config/cloudConfig';
const STORAGE_SCRIPT_URL = 'alomariya_gas_url';
const STORAGE_EXTRA_ITEMS = 'alomariya_extra_evidence';

export function App() {
  const manifest = rawManifest as unknown as PortfolioManifest;

  const [scriptUrl, setScriptUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_SCRIPT_URL) || CLOUD_CONFIG.gasWebAppUrl || '';
    } catch {
      return CLOUD_CONFIG.gasWebAppUrl || '';
    }
  });

  const [extraItems, setExtraItems] = useState<EvidenceItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_EXTRA_ITEMS);
      return raw ? (JSON.parse(raw) as EvidenceItem[]) : [];
    } catch {
      return [];
    }
  });

  const [cloudItems, setCloudItems] = useState<EvidenceItem[]>([]);
  const [cloudConnected, setCloudConnected] = useState(false);

  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | FileType>('all');

  const [lightboxState, setLightboxState] = useState<{
    item: EvidenceItem | null;
    list: EvidenceItem[];
  }>({ item: null, list: [] });

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [printConfig, setPrintConfig] = useState<{
    isOpen: boolean;
    scope: PrintScope;
    domainId: string;
    item?: EvidenceItem | null;
  }>({ isOpen: false, scope: 'full', domainId: 'all', item: null });

  const allItems = useMemo(() => {
    const map = new Map<string, EvidenceItem>();
    for (const item of manifest.items) map.set(item.id, item);
    for (const item of extraItems) map.set(item.id, item);
    for (const item of cloudItems) map.set(item.id, item);
    return Array.from(map.values());
  }, [manifest.items, extraItems, cloudItems]);

  const handleSaveScriptUrl = (url: string) => {
    setScriptUrl(url);
    try {
      localStorage.setItem(STORAGE_SCRIPT_URL, url);
    } catch {
      // ignore storage errors
    }
  };

  const handleSyncFromCloud = async (): Promise<{ ok: boolean; message: string }> => {
    if (!scriptUrl) {
      return { ok: false, message: 'لم يتم تحديد رابط Google Apps Script بعد.' };
    }
    try {
      const res = await fetch(`${scriptUrl}?action=list`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'فشل الجلب من السحابة');

      const mapped: EvidenceItem[] = (data.items || []).map(
        (row: Record<string, string>, idx: number) => {
          const matchedDomain = manifest.domains.find(
            (d) => d.title === row.domainTitle || d.id === row.domainId
          );
          return {
            id: row.id || `cloud-${idx}`,
            domainId: matchedDomain?.id || 'gifted-programs',
            domainTitle: row.domainTitle || matchedDomain?.title || 'شواهد سحابية',
            fileName: row.fileName || row.title || 'ملف سحابي',
            title: row.title || 'شاهد سحابي',
            extension: row.fileName?.split('.').pop() || 'link',
            sizeBytes: 0,
            modifiedDate: row.modifiedDate || '',
            source: 'cloud',
            fileType: (row.fileType as FileType) || 'other',
            assetUrl: row.driveUrl || '',
            participant: row.participant || undefined,
            description: row.description || undefined,
            driveUrl: row.driveUrl || undefined,
            driveFileId: row.driveFileId || undefined,
          };
        }
      );

      setCloudItems(mapped);
      setCloudConnected(true);
      return {
        ok: true,
        message: `تمت المزامنة بنجاح (${mapped.length} شاهد سحابي من Google Sheets).`,
      };
    } catch (err) {
      setCloudConnected(false);
      return {
        ok: false,
        message: `تعذر الاتصال بالسحابة: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  };

  useEffect(() => {
    if (scriptUrl) {
      handleSyncFromCloud();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddEvidence = (item: EvidenceItem) => {
    setExtraItems((prev) => {
      const next = [item, ...prev];
      try {
        localStorage.setItem(STORAGE_EXTRA_ITEMS, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const handleSelectDomainFromDashboard = (domainId: string) => {
    setSelectedDomain(domainId);
    const el = document.getElementById('evidence-explorer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handlePrintDomain = (domainId: string) => {
    setSelectedDomain(domainId);
    setPrintConfig({ isOpen: true, scope: 'single', domainId, item: null });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        metadata={manifest.metadata}
        totalItems={allItems.length}
        cloudConnected={cloudConnected}
        onOpenPrintModal={() =>
          setPrintConfig({
            isOpen: true,
            scope: selectedDomain !== 'all' ? 'single' : 'full',
            domainId: selectedDomain,
            item: null,
          })
        }
        onOpenAdminModal={() => setIsAdminOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        <ExecutiveDashboard
          summary={manifest.summary}
          domains={manifest.domains}
          items={allItems}
          rosters={manifest.rosters}
          onSelectDomain={handleSelectDomainFromDashboard}
          onPrintStudents={() =>
            setPrintConfig({ isOpen: true, scope: 'students', domainId: 'all', item: null })
          }
          onPrintDashboard={() =>
            setPrintConfig({ isOpen: true, scope: 'dashboard', domainId: 'all', item: null })
          }
        />

        <EvidenceExplorer
          domains={manifest.domains}
          items={allItems}
          selectedDomain={selectedDomain}
          onSelectDomain={setSelectedDomain}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          onOpenItem={(item, list) => setLightboxState({ item, list })}
          onPrintDomain={handlePrintDomain}
        />
      </main>

      <footer className="no-print mt-12 border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 px-4">
          <div className="flex flex-wrap items-center justify-center gap-4">
            <img
              src={resolveAssetUrl('/assets/branding/school-logo.png')}
              alt="شعار مدارس العمرية الأهلية"
              className="h-10 w-auto object-contain"
            />
            <img
              src={resolveAssetUrl('/assets/branding/ministry-logo.jpg')}
              alt="وزارة التعليم"
              className="h-8 w-auto object-contain"
            />
            <img
              src={resolveAssetUrl('/assets/branding/mawhiba-logo.svg')}
              alt="موهبة"
              className="h-8 w-auto object-contain"
            />
            <img
              src={resolveAssetUrl('/assets/branding/excellence-logo.jpg')}
              alt="جائزة التميز"
              className="h-9 w-auto object-contain"
            />
          </div>
          <p className="font-bold text-[#0F2547]">
            {manifest.metadata.schoolName} — {manifest.metadata.directorate}
          </p>
          <p>
            ملف إنجاز منسق الموهوبين الرقمي: <strong>{manifest.metadata.coordinator}</strong> •
            مدير المدرسة: <strong>{manifest.metadata.principal}</strong>
          </p>
        </div>
      </footer>

      <LightboxViewer
        item={lightboxState.item}
        itemsList={lightboxState.list}
        onClose={() => setLightboxState({ item: null, list: [] })}
        onNavigate={(nextItem) => setLightboxState((prev) => ({ ...prev, item: nextItem }))}
        onPrintItem={(item) => {
          setLightboxState({ item: null, list: [] });
          setPrintConfig({ isOpen: true, scope: 'item', domainId: item.domainId, item });
        }}
      />

      <AdminSyncModal
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        metadata={manifest.metadata}
        domains={manifest.domains}
        scriptUrl={scriptUrl}
        onSaveScriptUrl={handleSaveScriptUrl}
        onSyncFromCloud={handleSyncFromCloud}
        onAddEvidence={handleAddEvidence}
      />

      <PrintEngine
        isOpen={printConfig.isOpen}
        onClose={() => setPrintConfig((prev) => ({ ...prev, isOpen: false }))}
        initialScope={printConfig.scope}
        initialDomainId={printConfig.domainId}
        initialItem={printConfig.item}
        metadata={manifest.metadata}
        summary={manifest.summary}
        domains={manifest.domains}
        items={allItems}
        rosters={manifest.rosters}
      />
    </div>
  );
}

export default App;
