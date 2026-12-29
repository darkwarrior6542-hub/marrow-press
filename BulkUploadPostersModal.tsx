import { ChangeEvent, useRef, useState } from 'react';
import {
  Check,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_ORIENTATIONS,
  ALL_POSTER_SIZES,
  PosterOrientation,
  PosterSize,
} from '../types';

interface BulkItem {
  id: string;
  filename: string;
  imageUrl: string;
  title: string;
  artist: string;
  category: string;
  orientation: PosterOrientation;
  description: string;
  aiGenerated?: boolean;
  status: 'ready' | 'describing' | 'uploading' | 'saved' | 'error';
  error?: string;
}

interface BulkUploadPostersModalProps {
  token: string;
  categories: string[];
  onClose: () => void;
  onComplete: (addedCount: number) => Promise<void> | void;
}

function cleanTitleFromFilename(filename: string): string {
  const base = filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!base) return 'Untitled Studio Print';
  return base
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ')
    .slice(0, 80);
}

async function compressImageFile(file: File): Promise<{
  dataUrl: string;
  orientation: PosterOrientation;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const maxSide = 1400;
        let { width, height } = img;
        const ratio = width / Math.max(height, 1);
        const orientation: PosterOrientation =
          ratio > 1.15 ? 'Landscape' : ratio < 0.87 ? 'Portrait' : 'Square';

        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.86),
          orientation,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function BulkUploadPostersModal({
  token,
  categories,
  onClose,
  onComplete,
}: BulkUploadPostersModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const safeCategories =
    categories.length > 0 ? categories : ['Modernist', 'Botanical', 'Minimal'];

  const [items, setItems] = useState<BulkItem[]>([]);
  const [basePricePkr, setBasePricePkr] = useState('299');
  const [premiumPricePkr, setPremiumPricePkr] = useState('449');
  const [originalPricePkr, setOriginalPricePkr] = useState('400');
  const [defaultCategory, setDefaultCategory] = useState(safeCategories[0]);
  const [defaultArtist, setDefaultArtist] = useState('Studio Archive');
  const [defaultStock, setDefaultStock] = useState('25');
  const [defaultEdition, setDefaultEdition] = useState('Open Studio Edition');
  const [selectedSizes, setSelectedSizes] = useState<PosterSize[]>(['A4']);
  const [autoDescribeOnDrop, setAutoDescribeOnDrop] = useState(true);

  const [processingFiles, setProcessingFiles] = useState(false);
  const [runningAi, setRunningAi] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [globalError, setGlobalError] = useState('');

  const describeOne = async (item: BulkItem): Promise<Partial<BulkItem>> => {
    try {
      const res = await fetch('/api/posters/bulk-describe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imageUrl: item.imageUrl,
          filename: item.filename,
          categories: safeCategories,
          defaultCategory,
          defaultArtist,
        }),
      });
      if (!res.ok) return { status: 'ready' };
      const data = (await res.json()) as {
        title?: string;
        artist?: string;
        category?: string;
        description?: string;
        orientation?: PosterOrientation;
        aiGenerated?: boolean;
      };
      return {
        title: data.title || item.title,
        artist: data.artist || item.artist,
        category: data.category || item.category,
        description: data.description || item.description,
        orientation:
          data.orientation && ALL_ORIENTATIONS.includes(data.orientation)
            ? data.orientation
            : item.orientation,
        aiGenerated: Boolean(data.aiGenerated),
        status: 'ready',
      };
    } catch {
      return { status: 'ready' };
    }
  };

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const rawFiles = Array.from(e.target.files || []).filter((f) =>
      f.type.startsWith('image/')
    );
    e.target.value = '';
    if (rawFiles.length === 0) return;

    const remainingSlots = Math.max(0, 50 - items.length);
    const chosen = rawFiles.slice(0, remainingSlots);
    if (chosen.length === 0) {
      setGlobalError('Maximum 50 posters per batch.');
      return;
    }

    setGlobalError('');
    setProcessingFiles(true);
    const created: BulkItem[] = [];

    for (let i = 0; i < chosen.length; i++) {
      const file = chosen[i];
      setProgressText(`Preparing ${i + 1} of ${chosen.length}…`);
      try {
        const { dataUrl, orientation } = await compressImageFile(file);
        const title = cleanTitleFromFilename(file.name);
        created.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          filename: file.name,
          imageUrl: dataUrl,
          title,
          artist: defaultArtist.trim() || 'Studio Archive',
          category: defaultCategory,
          orientation,
          description: `Curated archival print "${title}" printed on heavyweight matte cotton paper.`,
          status: autoDescribeOnDrop ? 'describing' : 'ready',
        });
      } catch {
        // skip unreadable image
      }
    }

    setItems((prev) => [...prev, ...created]);
    setProcessingFiles(false);
    setProgressText('');

    if (autoDescribeOnDrop && created.length > 0) {
      setRunningAi(true);
      for (let i = 0; i < created.length; i++) {
        const current = created[i];
        setProgressText(`Auto-writing ${i + 1} of ${created.length}…`);
        const update = await describeOne(current);
        setItems((prev) =>
          prev.map((it) => (it.id === current.id ? { ...it, ...update } : it))
        );
      }
      setRunningAi(false);
      setProgressText('');
    }
  };

  const handleAutoFillAll = async () => {
    const targets = items.filter((it) => it.status !== 'saved');
    if (targets.length === 0) return;
    setRunningAi(true);
    setGlobalError('');
    for (let i = 0; i < targets.length; i++) {
      const current = targets[i];
      setItems((prev) =>
        prev.map((it) =>
          it.id === current.id ? { ...it, status: 'describing' } : it
        )
      );
      setProgressText(`Auto-writing ${i + 1} of ${targets.length}…`);
      const update = await describeOne(current);
      setItems((prev) =>
        prev.map((it) => (it.id === current.id ? { ...it, ...update } : it))
      );
    }
    setRunningAi(false);
    setProgressText('');
  };

  const toggleSize = (sz: PosterSize) => {
    setSelectedSizes((prev) =>
      prev.includes(sz)
        ? prev.length > 1
          ? prev.filter((s) => s !== sz)
          : prev
        : [...prev, sz]
    );
  };

  const updateItem = (id: string, patch: Partial<BulkItem>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...patch } : it))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handlePublishAll = async () => {
    setGlobalError('');
    const base = Math.round(Number(basePricePkr));
    const premium = Math.round(Number(premiumPricePkr));
    const orig = originalPricePkr.trim()
      ? Math.round(Number(originalPricePkr))
      : undefined;
    const stock = Math.round(Number(defaultStock));

    if (!Number.isFinite(base) || base < 50) {
      setGlobalError('Normal price must be at least PKR 50.');
      return;
    }
    if (!Number.isFinite(premium) || premium < base) {
      setGlobalError('Better / Premium price must be equal to or higher than Normal price.');
      return;
    }
    if (selectedSizes.length === 0) {
      setGlobalError('Select at least one size.');
      return;
    }

    const toPublish = items.filter((it) => it.status !== 'saved');
    if (toPublish.length === 0) return;

    setPublishing(true);
    let savedCount = 0;

    for (let i = 0; i < toPublish.length; i++) {
      const item = toPublish[i];
      setProgressText(`Publishing ${i + 1} of ${toPublish.length}…`);
      updateItem(item.id, { status: 'uploading', error: undefined });

      try {
        const cleanTitle =
          item.title.trim().length >= 2
            ? item.title.trim().slice(0, 100)
            : cleanTitleFromFilename(item.filename);
        const cleanDesc =
          item.description.trim().length >= 10
            ? item.description.trim().slice(0, 600)
            : `Curated archival print "${cleanTitle}" printed on heavyweight matte cotton paper.`;

        const res = await fetch('/api/posters', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: cleanTitle,
            artist: item.artist.trim() || 'Studio Archive',
            category: item.category.trim() || defaultCategory,
            basePricePkr: base,
            premiumPricePkr: premium,
            originalPricePkr: orig && orig > base ? orig : '',
            stock: Number.isFinite(stock) && stock >= 0 ? stock : 25,
            edition: defaultEdition.trim() || 'Open Studio Edition',
            orientation: item.orientation,
            frameAvailable: true,
            description: cleanDesc,
            imageUrl: item.imageUrl,
            sizes: selectedSizes,
            featured: false,
          }),
        });
        if (!res.ok) {
          const data = (await res.json()) as { error?: string };
          updateItem(item.id, {
            status: 'error',
            error: data.error || 'Failed to save poster.',
          });
        } else {
          savedCount += 1;
          updateItem(item.id, { status: 'saved' });
        }
      } catch {
        updateItem(item.id, {
          status: 'error',
          error: 'Network error.',
        });
      }
    }

    setPublishing(false);
    setProgressText('');
    if (savedCount > 0) {
      await onComplete(savedCount);
    }
  };

  const pendingCount = items.filter((it) => it.status !== 'saved').length;
  const savedCount = items.filter((it) => it.status === 'saved').length;
  const busy = processingFiles || runningAi || publishing;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#FBF9F5] border border-[#141413]/15 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#141413]/10">
          <div>
            <h2 className="font-editorial text-2xl font-medium text-[#141413] flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1C3D34]" />
              Bulk Upload Posters
            </h2>
            <p className="text-xs text-[#57554F] mt-0.5">
              Drop up to 50 images at once — titles, categories &amp; descriptions auto-fill for you.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close bulk upload"
            className="p-2 text-[#57554F] hover:text-[#141413] rounded-md cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Defaults bar */}
          <div className="bg-white border border-[#141413]/10 rounded-lg p-4 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#57554F]">
              Default Settings for All Posters in This Batch
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Normal Price (PKR)
                </label>
                <input
                  type="number"
                  min={50}
                  value={basePricePkr}
                  onChange={(e) => setBasePricePkr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Better Price (PKR)
                </label>
                <input
                  type="number"
                  min={50}
                  value={premiumPricePkr}
                  onChange={(e) => setPremiumPricePkr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Original Price (optional)
                </label>
                <input
                  type="number"
                  value={originalPricePkr}
                  onChange={(e) => setOriginalPricePkr(e.target.value)}
                  placeholder="400"
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Default Stock
                </label>
                <input
                  type="number"
                  min={0}
                  value={defaultStock}
                  onChange={(e) => setDefaultStock(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Default Category
                </label>
                <select
                  value={defaultCategory}
                  onChange={(e) => setDefaultCategory(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md bg-white"
                >
                  {safeCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Default Artist
                </label>
                <input
                  type="text"
                  value={defaultArtist}
                  onChange={(e) => setDefaultArtist(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#57554F] mb-1">
                  Edition Label
                </label>
                <input
                  type="text"
                  value={defaultEdition}
                  onChange={(e) => setDefaultEdition(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm border border-[#141413]/15 rounded-md"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-medium text-[#57554F] mr-1">
                  Sizes:
                </span>
                {ALL_POSTER_SIZES.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => toggleSize(sz)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer ${
                      selectedSizes.includes(sz)
                        ? 'bg-[#1C3D34] text-white border-[#1C3D34]'
                        : 'bg-white text-[#57554F] border-[#141413]/15'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoDescribeOnDrop}
                  onChange={(e) => setAutoDescribeOnDrop(e.target.checked)}
                  className="accent-[#1C3D34]"
                />
                Auto-write titles &amp; descriptions with AI
              </label>
            </div>
          </div>

          {/* File picker dropzone */}
          <div className="border-2 border-dashed border-[#1C3D34]/25 bg-white rounded-lg p-6 text-center">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <ImagePlus className="w-8 h-8 text-[#1C3D34] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#141413]">
              Select multiple poster images (JPG, PNG, WebP)
            </p>
            <p className="text-xs text-[#78756E] mt-1">
              Images are auto-compressed for fast loading &amp; saved permanently on your server volume.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose Poster Images
            </button>
          </div>

          {globalError && (
            <div className="p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md">
              {globalError}
            </div>
          )}

          {/* Review list */}
          {items.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#141413]">
                  {items.length} poster{items.length === 1 ? '' : 's'} queued
                  {savedCount > 0 ? ` · ${savedCount} published` : ''}
                </p>
                <button
                  type="button"
                  disabled={busy || pendingCount === 0}
                  onClick={handleAutoFillAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#1C3D34]/30 text-[#1C3D34] bg-white rounded-md hover:bg-[#1C3D34]/5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Fill All with AI
                </button>
              </div>

              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`flex gap-3 p-3 bg-white border rounded-lg ${
                      item.status === 'saved'
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : item.status === 'error'
                        ? 'border-red-300 bg-red-50/40'
                        : 'border-[#141413]/10'
                    }`}
                  >
                    <div className="w-16 h-20 rounded bg-[#ECE9E2] overflow-hidden shrink-0">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={item.title}
                          disabled={item.status === 'saved' || busy}
                          onChange={(e) =>
                            updateItem(item.id, { title: e.target.value })
                          }
                          placeholder="Poster title"
                          className="px-2.5 py-1 text-xs font-medium border border-[#141413]/15 rounded"
                        />
                        <select
                          value={item.category}
                          disabled={item.status === 'saved' || busy}
                          onChange={(e) =>
                            updateItem(item.id, { category: e.target.value })
                          }
                          className="px-2.5 py-1 text-xs border border-[#141413]/15 rounded bg-white"
                        >
                          {Array.from(
                            new Set([...safeCategories, item.category])
                          ).map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          value={item.orientation}
                          disabled={item.status === 'saved' || busy}
                          onChange={(e) =>
                            updateItem(item.id, {
                              orientation: e.target.value as PosterOrientation,
                            })
                          }
                          className="px-2.5 py-1 text-xs border border-[#141413]/15 rounded bg-white"
                        >
                          {ALL_ORIENTATIONS.map((o) => (
                            <option key={o} value={o}>
                              {o}
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        value={item.description}
                        disabled={item.status === 'saved' || busy}
                        onChange={(e) =>
                          updateItem(item.id, { description: e.target.value })
                        }
                        placeholder="Short description"
                        className="w-full px-2.5 py-1 text-xs text-[#57554F] border border-[#141413]/15 rounded"
                      />

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#78756E] truncate">
                          {item.status === 'describing' && 'Auto-writing title & description…'}
                          {item.status === 'uploading' && 'Publishing…'}
                          {item.status === 'saved' && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Check className="w-3.5 h-3.5" /> Published live!
                            </span>
                          )}
                          {item.status === 'error' && (
                            <span className="text-red-700">{item.error || 'Failed'}</span>
                          )}
                          {item.status === 'ready' && (
                            <>
                              {item.aiGenerated ? '✨ AI filled · ' : ''}
                              {item.filename}
                            </>
                          )}
                        </span>
                        {item.status !== 'saved' && !busy && (
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="inline-flex items-center gap-1 text-[#78756E] hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-white border-t border-[#141413]/10">
          <div className="text-xs text-[#57554F] flex items-center gap-2">
            {busy && <Loader2 className="w-4 h-4 animate-spin text-[#1C3D34]" />}
            <span>
              {progressText ||
                (savedCount > 0 && pendingCount === 0
                  ? `All ${savedCount} posters are live!`
                  : pendingCount > 0
                  ? `${pendingCount} poster${pendingCount === 1 ? '' : 's'} ready to publish`
                  : 'Add images above to start')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#57554F] border border-[#141413]/15 rounded-md hover:bg-[#F5F3EE] cursor-pointer disabled:opacity-40"
            >
              {savedCount > 0 && pendingCount === 0 ? 'Done' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={busy || pendingCount === 0}
              onClick={handlePublishAll}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              Publish All ({pendingCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
