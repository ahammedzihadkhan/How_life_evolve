import { useState } from 'react';
import {
  BookOpen,
  Compass,
  ExternalLink,
  Layers,
  Maximize2,
  Scan,
  X,
} from 'lucide-react';
import { getNeanderthal3DData, type NeanderthalRegion } from '../../../content/loader';
import { useLanguage } from '../../../context/LanguageContext';
import { SimulationSelect, SimulationWindow } from '../SimulationTemplate';

type RegionId = NeanderthalRegion['id'];
type MuseumPairId = 'skeletons' | 'skulls' | 'thorax';

interface MuseumScanPair {
  id: MuseumPairId;
  tabEn: string;
  tabBn: string;
  descEn: string;
  descBn: string;
  neanderthal: {
    uid: string;
    titleEn: string;
    titleBn: string;
    credit: string;
    facesLabel: string;
  };
  sapiens: {
    uid: string;
    titleEn: string;
    titleBn: string;
    credit: string;
    facesLabel: string;
  };
}

const MUSEUM_SCAN_PAIRS: MuseumScanPair[] = [
  {
    id: 'skeletons',
    tabEn: 'Full Skeletons (Spy II vs Sapiens)',
    tabBn: 'পূর্ণাঙ্গ কঙ্কাল (Spy II বনাম স্যাপিয়েন্স)',
    descEn: 'RBINS Spy II Neanderthal skeleton vs modern human skeleton',
    descBn: 'Spy II নিয়ান্ডারথাল কঙ্কাল বনাম আধুনিক মানুষের পূর্ণাঙ্গ কঙ্কাল',
    neanderthal: {
      uid: '2a94886519944d809833c0436076af24',
      titleEn: 'Homo neanderthalensis: Spy II ("Spyrou") Skeleton Scan',
      titleBn: 'হোমো নিয়ান্ডারথালেনসিস: Spy II ("Spyrou") পূর্ণাঙ্গ কঙ্কাল স্ক্যান',
      credit: 'Royal Belgian Institute of Natural Sciences (RBINS)',
      facesLabel: '410k polygons',
    },
    sapiens: {
      uid: '4de7b96a351a4a35b1b6e5415277ff07',
      titleEn: 'Homo sapiens: Complete Anatomical Skeleton 3D Model',
      titleBn: 'হোমো স্যাপিয়েন্স: আধুনিক মানুষের পূর্ণাঙ্গ কঙ্কাল ৩ডি মডেল',
      credit: 'Diego Lujan Garcia Anatomical 3D Collection',
      facesLabel: '378k polygons',
    },
  },
  {
    id: 'skulls',
    tabEn: 'Fossil Skull CTs (La Ferrassie 1 vs Cro-Magnon 1)',
    tabBn: 'জীবাশ্ম খুলি সিটি স্ক্যান (La Ferrassie 1 বনাম Cro-Magnon 1)',
    descEn: 'High-resolution fossil CT scans comparing cranial vaults and faces',
    descBn: 'খুলির গড়ন, ভ্রু-হাড়, নাক ও চিবুকের সিটি স্ক্যান তুলনা',
    neanderthal: {
      uid: '22de4cdde5b545298159eea06a7f8a68',
      titleEn: 'La Ferrassie 1: Homo neanderthalensis Cranium CT Scan',
      titleBn: 'La Ferrassie 1: নিয়ান্ডারথাল খুলির মূল সিটি স্ক্যান',
      credit: 'paleoGlasnost CT Archive (Musee de l Homme specimen)',
      facesLabel: '2.24M polygons',
    },
    sapiens: {
      uid: 'a7be6ae42f1047b08bd5a8f022b21d08',
      titleEn: 'Cro-Magnon 1: Early European Homo sapiens Skull CT Scan',
      titleBn: 'Cro-Magnon 1: প্রাথমিক হোমো স্যাপিয়েন্স খুলির মূল সিটি স্ক্যান',
      credit: 'paleoGlasnost CT Archive (Cro-Magnon 1 specimen)',
      facesLabel: '2.58M polygons',
    },
  },
  {
    id: 'thorax',
    tabEn: 'Kebara 2 Axial Thorax CT vs Cranium',
    tabBn: 'Kebara 2 বক্ষপিঞ্জর ও মেরুদণ্ড সিটি স্ক্যান',
    descEn: 'Gomez-Olivencia et al. (2018) Nature Comms ribcage reconstruction',
    descBn: '২০১৮ সিটি স্ক্যানভিত্তিক বক্ষপিঞ্জর ও মেরুদণ্ড পুনর্গঠন',
    neanderthal: {
      uid: '4ea5a3ade3924eba8ac409f2a6ef68e2',
      titleEn: 'Kebara 2: 3D Virtual Neanderthal Axial Thorax & Spine CT',
      titleBn: 'Kebara 2: ৩ডি ভার্চুয়াল নিয়ান্ডারথাল বক্ষপিঞ্জর ও মেরুদণ্ড সিটি স্ক্যান',
      credit: 'paleoGlasnost / Gomez-Olivencia et al. (2018) Nature Comms (CC BY)',
      facesLabel: '2.82M polygons',
    },
    sapiens: {
      uid: 'dd181f777a444811a78c7d35b9736648',
      titleEn: 'Hotu Cave: Holocene Homo sapiens Cranium Scan',
      titleBn: 'Hotu Cave: হলোসিন যুগের হোমো স্যাপিয়েন্স খুলি স্ক্যান',
      credit: 'UNC Research Laboratories of Archaeology (RLA)',
      facesLabel: '414k polygons',
    },
  },
];

const REGION_TO_MUSEUM_PAIR: Record<RegionId, MuseumPairId> = {
  skull: 'skulls',
  thorax: 'thorax',
  spine: 'thorax',
  pelvis: 'skeletons',
  arms: 'skeletons',
  legs: 'skeletons',
};

export function Neanderthal3DLab() {
  const { lang } = useLanguage();
  const isBn = lang === 'bn';
  const data = getNeanderthal3DData(lang);

  const [museumPairId, setMuseumPairId] = useState<MuseumPairId>('skeletons');
  const [selectedRegion, setSelectedRegion] = useState<RegionId>('thorax');
  const [enlargedSpecimenId, setEnlargedSpecimenId] = useState<string | null>(null);

  const activeRegionInfo =
    data.regions.find((r) => r.id === selectedRegion) ?? data.regions[0];
  const activeMuseumPair =
    MUSEUM_SCAN_PAIRS.find((p) => p.id === museumPairId) ?? MUSEUM_SCAN_PAIRS[0];
  const enlargedSpecimen = data.specimens.find((s) => s.id === enlargedSpecimenId) ?? null;

  const handleSelectRegionId = (id: RegionId) => {
    setSelectedRegion(id);
    setMuseumPairId(REGION_TO_MUSEUM_PAIR[id]);
  };

  const resetMuseumView = () => {
    setMuseumPairId('skeletons');
    setSelectedRegion('thorax');
  };

  return (
    <SimulationWindow
      bare
      eyebrow={
        isBn
          ? 'আসল জাদুঘর ৩ডি সিটি স্ক্যান ও ফটোগ্রামেট্রি তুলনা ল্যাব'
          : 'Authentic Museum 3D CT & Photogrammetry Osteology Lab'
      }
      title={
        isBn
          ? '৩ডি হোমো নিয়ান্ডারথালেনসিস বনাম হোমো স্যাপিয়েন্স কঙ্কাল'
          : '3D Homo neanderthalensis vs. Homo sapiens Skeleton'
      }
      icon={<Compass className="h-3.5 w-3.5" strokeWidth={1.7} />}
      onReset={resetMuseumView}
      resetLabel={isBn ? 'রিসেট ভিউ' : 'Reset 3D View'}
      modeMenu={
        <SimulationSelect<MuseumPairId>
          ariaLabel={isBn ? 'জাদুঘর ৩ডি স্ক্যান নির্বাচন' : 'Select Museum 3D Scan Pair'}
          prefixIcon={<Scan className="h-3.5 w-3.5" />}
          value={museumPairId}
          onChange={setMuseumPairId}
          options={MUSEUM_SCAN_PAIRS.map((p) => ({
            value: p.id,
            label: isBn ? p.tabBn : p.tabEn,
            description: isBn ? p.descBn : p.descEn,
            badge: p.neanderthal.facesLabel.replace(' polygons', ''),
          }))}
        />
      }
      optionalLabel={isBn ? 'অঙ্গ বিশ্লেষণ অপশন' : 'Anatomy & Region Filter'}
      optionalBadge={activeRegionInfo.label}
      defaultOptionsOpen={true}
      optionalControls={
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="w-full sm:w-auto sm:min-w-[240px]">
              <SimulationSelect<RegionId>
                label={isBn ? 'অঙ্গ নির্বাচন ড্রপডাউন' : 'Anatomical Region Selector'}
                prefixIcon={<Layers className="h-3.5 w-3.5" />}
                fullWidth
                value={selectedRegion}
                onChange={handleSelectRegionId}
                options={data.regions.map((r) => ({
                  value: r.id,
                  label: r.label,
                  description: r.reference,
                }))}
              />
            </div>

            <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto pt-1 sm:w-auto sm:flex-wrap sm:pt-4">
              {data.regions.map((reg) => {
                const active = selectedRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => handleSelectRegionId(reg.id)}
                    aria-pressed={active}
                    className="btn-transition shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: 'var(--on-accent)',
                          }
                        : {
                            backgroundColor: 'var(--bg-card)',
                            borderColor: 'var(--hairline)',
                            color: 'var(--ink-secondary)',
                          }
                    }
                  >
                    {reg.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      }
      footer={
        <>
          {/* Anatomical Region Biomechanics Readout */}
          <div className="surface-card rounded-[12px] p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display text-sm sm:text-base text-[var(--ink-primary)]">
                {activeRegionInfo.label}
              </h4>
              <span className="font-code text-[10px] text-[var(--accent-ink)]">
                {activeRegionInfo.reference}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
              <div className="rounded-[10px] border border-amber-500/30 bg-amber-500/10 p-2.5">
                <div className="font-code text-[10px] font-medium text-amber-600 dark:text-amber-300">
                  Homo neanderthalensis
                </div>
                <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                  {activeRegionInfo.neanderthalStat}
                </div>
              </div>

              <div className="rounded-[10px] border border-teal-500/30 bg-teal-500/10 p-2.5">
                <div className="font-code text-[10px] font-medium text-teal-700 dark:text-teal-300">
                  Homo sapiens
                </div>
                <div className="mt-0.5 font-medium text-[var(--ink-primary)]">
                  {activeRegionInfo.sapiensStat}
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {activeRegionInfo.biomechanics}
            </p>
          </div>

          {/* Research-Accurate Museum Specimen Reference Figures */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-2 text-xs font-medium text-[var(--ink-primary)]">
              <span>
                {isBn
                  ? 'জাদুঘরের প্রমাণিত কঙ্কাল ও খুলির তুলনামূলক আলোকচিত্র'
                  : 'Verified Museum Osteology Reference Figures'}
              </span>
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                {isBn ? 'বড় করতে ট্যাপ করুন' : 'Tap to inspect'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.specimens.map((spec) => (
                <figure
                  key={spec.id}
                  className="surface-card overflow-hidden rounded-[12px] flex flex-col justify-between"
                >
                  <button
                    type="button"
                    onClick={() => setEnlargedSpecimenId(spec.id)}
                    className="group relative block aspect-[16/10] w-full overflow-hidden bg-[#11181c] text-left"
                  >
                    <img
                      src={spec.image}
                      alt={spec.title}
                      loading="lazy"
                      className="m-zoom-img h-full w-full object-cover"
                    />
                    <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm">
                      <Maximize2 className="h-3 w-3" />
                      <span>{isBn ? 'বড় দেখো' : 'Enlarge'}</span>
                    </span>
                  </button>
                  <figcaption className="p-3 space-y-1.5">
                    <div className="text-xs font-medium text-[var(--ink-primary)]">
                      {spec.title}
                    </div>
                    <p className="text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                      {spec.caption}
                    </p>
                    <div className="font-code text-[10px] text-[var(--ink-muted)]">
                      {spec.credit}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* 10-Trait Quantitative Comparison Table */}
          <div className="surface-card overflow-hidden rounded-[12px]">
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--hairline)] bg-[var(--bg-raised)]">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-primary)]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  {isBn
                    ? 'পিয়ার-রিভিউড অঙ্গসংস্থানিক তুলনা সারণি'
                    : 'Peer-Reviewed Osteometric Comparison Table'}
                </span>
              </div>
              <span className="font-code text-[10px] text-[var(--ink-muted)]">
                {data.metrics.length} {isBn ? 'টি মাপকাঠি' : 'metrics'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--hairline)] bg-[var(--bg-raised)]/60 text-[11px] font-medium text-[var(--ink-muted)]">
                    <th className="px-3.5 py-2">{isBn ? 'বৈশিষ্ট্য' : 'Trait'}</th>
                    <th className="px-3.5 py-2 text-amber-700 dark:text-amber-300">
                      H. neanderthalensis
                    </th>
                    <th className="px-3.5 py-2 text-[var(--accent-ink)]">H. sapiens</th>
                    <th className="px-3.5 py-2">{isBn ? 'সূত্র' : 'Source'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline)]">
                  {data.metrics.map((row) => (
                    <tr key={row.trait} className="hover:bg-[var(--bg-raised)]/50">
                      <td className="px-3.5 py-2 font-medium text-[var(--ink-primary)]">
                        {row.trait}
                      </td>
                      <td className="px-3.5 py-2 text-[var(--ink-secondary)]">
                        {row.neanderthal}
                      </td>
                      <td className="px-3.5 py-2 text-[var(--ink-secondary)]">
                        {row.sapiens}
                      </td>
                      <td className="px-3.5 py-2 font-code text-[10px] text-[var(--ink-muted)]">
                        {row.source}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Primary Peer-Reviewed Citations */}
          <details className="surface-card rounded-[12px] p-3 text-xs">
            <summary className="cursor-pointer select-none font-medium text-[var(--accent-ink)]">
              {isBn
                ? `গবেষণাপত্র ও জাদুঘরের মূল সূত্রসমূহ (${data.citations.length})`
                : `Peer-Reviewed Paleoanthropology Citations (${data.citations.length})`}
            </summary>
            <ol className="mt-2.5 space-y-1.5 pl-4 list-decimal text-[11px] text-[var(--ink-secondary)]">
              {data.citations.map((cit) => (
                <li key={cit.num} className="leading-relaxed">
                  <span>{cit.text} </span>
                  <a
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-medium text-[var(--accent-ink)] hover:underline"
                  >
                    <span>{isBn ? 'গবেষণাপত্র' : 'Source'}</span>
                    <ExternalLink className="h-2.5 w-2.5" />
                  </a>
                </li>
              ))}
            </ol>
          </details>

          {/* Enlarge Specimen Lightbox Modal */}
          {enlargedSpecimen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={enlargedSpecimen.title}
              onClick={() => setEnlargedSpecimenId(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="surface-card relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[16px] p-3.5 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-display text-sm sm:text-base text-[var(--ink-primary)]">
                    {enlargedSpecimen.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setEnlargedSpecimenId(null)}
                    aria-label={isBn ? 'বন্ধ করো' : 'Close viewer'}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <img
                  src={enlargedSpecimen.image}
                  alt={enlargedSpecimen.title}
                  className="max-h-[65vh] w-full rounded-[10px] object-contain bg-[#0c0f12]"
                />
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {enlargedSpecimen.caption}
                </p>
                <div className="font-code text-[10px] text-[var(--ink-muted)]">
                  {enlargedSpecimen.credit}
                </div>
              </div>
            </div>
          )}
        </>
      }
    >
      {/* Real Side-by-Side Interactive Museum 3D Scans Stage */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {[
          { species: 'neanderthal' as const, item: activeMuseumPair.neanderthal },
          { species: 'sapiens' as const, item: activeMuseumPair.sapiens },
        ].map(({ species, item }) => {
          const isNeand = species === 'neanderthal';
          const embedUrl = `https://sketchfab.com/models/${item.uid}/embed?autostart=1&preload=1&ui_theme=dark&ui_hint=2&dnt=1`;
          const directUrl = `https://sketchfab.com/3d-models/${item.uid}`;
          return (
            <div
              key={`${activeMuseumPair.id}-${species}`}
              className="surface-card overflow-hidden rounded-[14px] border border-[var(--hairline)]"
            >
              <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[var(--hairline)] bg-[var(--bg-raised)]">
                <div className="min-w-0">
                  <div
                    className={`font-code text-[10px] font-medium ${
                      isNeand ? 'text-amber-600 dark:text-amber-300' : 'text-[var(--accent-ink)]'
                    }`}
                  >
                    {isNeand ? 'Homo neanderthalensis' : 'Homo sapiens'} · {item.facesLabel}
                  </div>
                  <div className="truncate text-xs font-medium text-[var(--ink-primary)]">
                    {isBn ? item.titleBn : item.titleEn}
                  </div>
                </div>
                <a
                  href={directUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-transition inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[var(--hairline)] bg-[var(--bg-card)] px-2 py-1 text-[10px] font-medium text-[var(--accent-ink)] hover:underline"
                >
                  <span>{isBn ? 'খুলুন' : 'Full 3D'}</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>

              <div className="aspect-[4/3] sm:aspect-[16/11] w-full bg-[#070b0e]">
                <iframe
                  title={isBn ? item.titleBn : item.titleEn}
                  src={embedUrl}
                  allow="autoplay; fullscreen; xr-spatial-tracking"
                  allowFullScreen
                  loading="eager"
                  className="h-full w-full border-0"
                />
              </div>

              <div className="px-3 py-2 font-code text-[10px] text-[var(--ink-muted)]">
                {item.credit}
              </div>
            </div>
          );
        })}
      </div>
    </SimulationWindow>
  );
}
