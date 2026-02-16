'use client';
import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';

type BulkItem = {
  id: string;
  imageData: string;
  status: 'pending' | 'processing' | 'done' | 'error';
  category: string;
  title: string;
  brand: string;
  detail: string; // fragrance name, product type, model number
  condition: string;
  price: string;
  description: string;
  keywords: string[];
  confidence: number;
  selected: boolean;
  error?: string;
  raw?: Record<string, unknown>; // full identification data
};

const CATEGORY_ICONS: Record<string, string> = {
  'Perfume': '🧴',
  'Makeup': '💄',
  'Sony Headphones': '🎧',
  'Soundbar': '🔊',
};

const CATEGORY_COLORS: Record<string, string> = {
  'Perfume': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Makeup': 'bg-pink-500/20 text-pink-400 border-pink-500/30',
  'Sony Headphones': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Soundbar': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
};

function getCategoryDetail(raw: Record<string, unknown>): string {
  const cat = String(raw.category || '');
  if (cat === 'Perfume') {
    return [raw.fragranceName, raw.concentration, raw.sizeOz].filter(Boolean).join(' · ');
  }
  if (cat === 'Makeup') {
    return [raw.productType, raw.shadeName || raw.shadeNumber].filter(Boolean).join(' · ');
  }
  if (cat === 'Sony Headphones') {
    return [raw.modelNumber, raw.color, raw.type].filter(Boolean).join(' · ');
  }
  if (cat === 'Soundbar') {
    return [raw.modelNumber, raw.channels, raw.wattage].filter(Boolean).join(' · ');
  }
  return String(raw.model || raw.modelNumber || '');
}

function getConditionBadge(condition: string, raw: Record<string, unknown>): string {
  const cat = String(raw.category || '');
  if (cat === 'Perfume') {
    const sealed = raw.sealed ? '🔒 Sealed' : `📖 ${raw.fillLevel || 'Open'}`;
    const box = raw.hasBox ? ' 📦' : '';
    return `${sealed}${box}`;
  }
  if (cat === 'Makeup') {
    const sealed = raw.sealed ? '🔒 Sealed' : raw.opened ? '✋ Used' : '📖 Open';
    const box = raw.hasBox ? ' 📦' : '';
    const le = raw.isLimitedEdition ? ' ⭐LE' : '';
    return `${sealed}${box}${le}`;
  }
  return condition;
}

export default function BulkPage() {
  const [items, setItems] = useState<BulkItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const addImages = useCallback((files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const newItems: BulkItem[] = [];
    let loaded = 0;
    fileArray.forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        // Resize to max 1200px for faster upload while keeping detail
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1200;
          let w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = (h / w) * maxDim; w = maxDim; }
            else { w = (w / h) * maxDim; h = maxDim; }
          }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext('2d')?.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          newItems.push({
            id: `${Date.now()}-${i}`,
            imageData: dataUrl,
            status: 'pending',
            category: '',
            title: '',
            brand: '',
            detail: '',
            condition: '',
            price: '',
            description: '',
            keywords: [],
            confidence: 0,
            selected: true,
          });
          loaded++;
          if (loaded === fileArray.length) {
            setItems(prev => [...prev, ...newItems]);
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) addImages(e.dataTransfer.files);
  }, [addImages]);

  const processAll = async () => {
    const pending = items.filter(i => i.status === 'pending');
    if (pending.length === 0) return;
    setProcessing(true);
    setProcessedCount(0);

    const BATCH = 5;
    for (let i = 0; i < pending.length; i += BATCH) {
      const batch = pending.slice(i, i + BATCH);
      setItems(prev => prev.map(item =>
        batch.find(b => b.id === item.id) ? { ...item, status: 'processing' as const } : item
      ));

      try {
        const res = await fetch('/api/bulk-identify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ images: batch.map(b => b.imageData) }),
        });
        if (!res.ok) throw new Error('API error');
        const data = await res.json();

        setItems(prev => prev.map(item => {
          const batchIdx = batch.findIndex(b => b.id === item.id);
          if (batchIdx === -1) return item;
          const result = data.results?.find((r: { index: number }) => r.index === batchIdx);
          if (!result || result.error) {
            return { ...item, status: 'error' as const, error: result?.error || 'Failed' };
          }
          const id = result.identification;
          return {
            ...item,
            status: 'done' as const,
            category: id.category || 'Unknown',
            title: id.suggestedTitle || `${id.brand} ${id.model || id.modelNumber || id.fragranceName || ''}`,
            brand: id.brand || '',
            detail: getCategoryDetail(id),
            condition: id.condition || '',
            price: String(id.suggestedPrice || ''),
            description: id.suggestedDescription || '',
            keywords: id.ebaySearchKeywords || id.keywords || [],
            confidence: id.confidence || 0,
            raw: id,
          };
        }));
        setProcessedCount(prev => prev + batch.length);
      } catch {
        setItems(prev => prev.map(item =>
          batch.find(b => b.id === item.id) ? { ...item, status: 'error' as const, error: 'Network error' } : item
        ));
        setProcessedCount(prev => prev + batch.length);
      }
    }
    setProcessing(false);
  };

  const toggleAll = (selected: boolean) => setItems(prev => prev.map(i => ({ ...i, selected })));
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const doneItems = items.filter(i => i.status === 'done');
  const pendingItems = items.filter(i => i.status === 'pending');
  const totalValue = doneItems.reduce((sum, i) => sum + (parseFloat(i.price) || 0), 0);

  const categoryCounts = doneItems.reduce((acc, i) => {
    acc[i.category] = (acc[i.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const filteredDone = filterCategory === 'all' ? doneItems : doneItems.filter(i => i.category === filterCategory);

  return (
    <div className="min-h-screen bg-zinc-950">
      <nav className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <Link href="/" className="text-lg font-bold text-emerald-500">SnapList</Link>
        <div className="flex items-center gap-3">
          <Link href="/app/scan" className="text-sm text-zinc-400 hover:text-white">Single Scan</Link>
          <span className="text-emerald-500 font-semibold text-sm">⚡ Bulk Mode</span>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Category quick-info */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          {(['Perfume', 'Makeup', 'Sony Headphones', 'Soundbar'] as const).map(cat => (
            <div key={cat} className={`rounded-lg px-3 py-2 border text-center text-xs ${CATEGORY_COLORS[cat] || 'bg-zinc-800 text-zinc-400 border-zinc-700'}`}>
              <span className="text-lg">{CATEGORY_ICONS[cat]}</span>
              <p className="font-medium mt-0.5">{cat}</p>
              {categoryCounts[cat] && <p className="text-[10px] opacity-70">{categoryCounts[cat]} items</p>}
            </div>
          ))}
        </div>

        {/* Stats bar */}
        {items.length > 0 && (
          <div className="grid grid-cols-4 gap-3 mb-6">
            <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 text-center">
              <p className="text-2xl font-bold">{items.length}</p>
              <p className="text-xs text-zinc-400">Total</p>
            </div>
            <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 text-center">
              <p className="text-2xl font-bold text-emerald-400">{doneItems.length}</p>
              <p className="text-xs text-zinc-400">Processed</p>
            </div>
            <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 text-center">
              <p className="text-2xl font-bold text-yellow-400">{pendingItems.length}</p>
              <p className="text-xs text-zinc-400">Pending</p>
            </div>
            <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 text-center">
              <p className="text-2xl font-bold text-blue-400">${totalValue.toFixed(0)}</p>
              <p className="text-xs text-zinc-400">Est. Value</p>
            </div>
          </div>
        )}

        {/* Upload area */}
        {!processing && (
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={handleDrop}
            className="mb-6 border-2 border-dashed border-zinc-700 hover:border-emerald-500 rounded-xl p-8 text-center transition cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <span className="text-4xl block mb-2">🧴💄🎧🔊</span>
            <h2 className="text-xl font-bold mb-1">Drop photos or click to upload</h2>
            <p className="text-zinc-400 text-sm mb-4">Perfumes · Makeup · Sony Headphones · Soundbars — AI identifies exact models & generates listings</p>
            <div className="flex justify-center gap-3">
              <button onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm font-medium transition">
                📁 Choose Files
              </button>
              <button onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm font-medium transition">
                📸 Rapid Camera
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden"
              onChange={e => e.target.files && addImages(e.target.files)} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden"
              onChange={e => { if (e.target.files) addImages(e.target.files); e.target.value = ''; }} />
          </div>
        )}

        {/* Processing progress */}
        {processing && (
          <div className="mb-6 bg-zinc-900 rounded-xl p-6 border border-emerald-500/30">
            <div className="flex items-center gap-3 mb-3">
              <div className="animate-spin w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full" />
              <span className="font-semibold">Identifying {processedCount}/{pendingItems.length + processedCount} items...</span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-2">
              <div className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${items.length > 0 ? (processedCount / items.length) * 100 : 0}%` }} />
            </div>
            <p className="text-xs text-zinc-500 mt-2">Processing 5 items in parallel · Detecting brands, models, sizes, conditions</p>
          </div>
        )}

        {/* Action bar */}
        {items.length > 0 && !processing && (
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <button onClick={() => toggleAll(true)} className="text-xs text-zinc-400 hover:text-white">Select All</button>
              <button onClick={() => toggleAll(false)} className="text-xs text-zinc-400 hover:text-white">Deselect</button>
              <span className="text-xs text-zinc-500">{items.filter(i => i.selected).length} selected</span>
              {doneItems.length > 0 && (
                <div className="flex gap-1 ml-2">
                  <button onClick={() => setFilterCategory('all')}
                    className={`text-xs px-2 py-1 rounded ${filterCategory === 'all' ? 'bg-emerald-600' : 'bg-zinc-800'}`}>All</button>
                  {Object.keys(categoryCounts).map(cat => (
                    <button key={cat} onClick={() => setFilterCategory(cat)}
                      className={`text-xs px-2 py-1 rounded ${filterCategory === cat ? 'bg-emerald-600' : 'bg-zinc-800'}`}>
                      {CATEGORY_ICONS[cat]} {categoryCounts[cat]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              {pendingItems.length > 0 && (
                <button onClick={processAll}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-semibold transition">
                  ⚡ Process {pendingItems.length} Items
                </button>
              )}
              {doneItems.length > 0 && (
                <button onClick={() => alert('eBay batch listing coming in Phase 2!')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-semibold transition">
                  🚀 List {items.filter(i => i.selected && i.status === 'done').length} on eBay
                </button>
              )}
            </div>
          </div>
        )}

        {/* Pending thumbnails */}
        {pendingItems.length > 0 && doneItems.length === 0 && (
          <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-2 mb-6">
            {pendingItems.map(item => (
              <div key={item.id} className="relative aspect-square rounded-lg overflow-hidden border border-zinc-800">
                <img src={item.imageData} alt="" className="w-full h-full object-cover" />
                <button onClick={() => removeItem(item.id)}
                  className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full text-[10px] flex items-center justify-center hover:bg-red-400">✕</button>
              </div>
            ))}
          </div>
        )}

        {/* Results table */}
        {filteredDone.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-left">
                  <th className="pb-2 pr-2 w-8"><input type="checkbox" checked={filteredDone.every(i => i.selected)}
                    onChange={e => toggleAll(e.target.checked)} className="accent-emerald-500" /></th>
                  <th className="pb-2 pr-2 w-14">Photo</th>
                  <th className="pb-2 pr-2 w-16">Type</th>
                  <th className="pb-2 pr-2">Title</th>
                  <th className="pb-2 pr-2 w-40">Details</th>
                  <th className="pb-2 pr-2 w-28">Condition</th>
                  <th className="pb-2 pr-2 w-20">Price</th>
                  <th className="pb-2 pr-2 w-12">AI%</th>
                  <th className="pb-2 w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.filter(i => (i.status === 'done' || i.status === 'error') && (filterCategory === 'all' || i.category === filterCategory)).map(item => (
                  <>
                    <tr key={item.id} className="border-b border-zinc-800/50 hover:bg-zinc-900/50">
                      <td className="py-2 pr-2">
                        <input type="checkbox" checked={item.selected}
                          onChange={() => setItems(prev => prev.map(i => i.id === item.id ? { ...i, selected: !i.selected } : i))}
                          className="accent-emerald-500" />
                      </td>
                      <td className="py-2 pr-2">
                        <img src={item.imageData} alt="" className="w-12 h-12 object-cover rounded cursor-pointer"
                          onClick={() => setExpandedId(expandedId === item.id ? null : item.id)} />
                      </td>
                      <td className="py-2 pr-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${CATEGORY_COLORS[item.category] || 'bg-zinc-800 text-zinc-400 border-zinc-700'}`}>
                          {CATEGORY_ICONS[item.category]} {item.category}
                        </span>
                      </td>
                      <td className="py-2 pr-2">
                        {item.status === 'error' ? (
                          <span className="text-red-400">{item.error}</span>
                        ) : editingId === item.id ? (
                          <input value={item.title}
                            onChange={e => setItems(prev => prev.map(i => i.id === item.id ? { ...i, title: e.target.value } : i))}
                            className="w-full bg-zinc-800 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500" maxLength={80} />
                        ) : (
                          <span className="text-zinc-200 cursor-pointer hover:text-white" onClick={() => setEditingId(item.id)}>
                            {item.title}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2 text-zinc-400 text-xs">{item.detail}</td>
                      <td className="py-2 pr-2 text-xs">
                        {item.raw ? getConditionBadge(item.condition, item.raw) : item.condition}
                      </td>
                      <td className="py-2 pr-2">
                        {editingId === item.id ? (
                          <input value={item.price}
                            onChange={e => setItems(prev => prev.map(i => i.id === item.id ? { ...i, price: e.target.value } : i))}
                            className="w-16 bg-zinc-800 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500" type="number" />
                        ) : (
                          <span className="text-emerald-400 font-semibold cursor-pointer" onClick={() => setEditingId(item.id)}>
                            ${item.price}
                          </span>
                        )}
                      </td>
                      <td className="py-2 pr-2">
                        <span className={`text-xs font-medium ${item.confidence >= 80 ? 'text-emerald-400' : item.confidence >= 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                          {item.confidence}%
                        </span>
                      </td>
                      <td className="py-2">
                        <div className="flex gap-1">
                          <button onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                            className="text-xs px-2 py-1 bg-zinc-800 rounded hover:bg-zinc-700">
                            {expandedId === item.id ? '▲' : '▼'}
                          </button>
                          {editingId === item.id ? (
                            <button onClick={() => setEditingId(null)} className="text-xs px-2 py-1 bg-emerald-600 rounded hover:bg-emerald-500">✓</button>
                          ) : (
                            <button onClick={() => setEditingId(item.id)} className="text-xs px-2 py-1 bg-zinc-800 rounded hover:bg-zinc-700">✎</button>
                          )}
                          <button onClick={() => removeItem(item.id)} className="text-xs px-1.5 py-1 bg-zinc-800 rounded hover:bg-zinc-700 text-red-400">✕</button>
                        </div>
                      </td>
                    </tr>
                    {/* Expanded detail row */}
                    {expandedId === item.id && item.raw && (
                      <tr key={`${item.id}-detail`} className="bg-zinc-900/70">
                        <td colSpan={9} className="px-4 py-3">
                          <div className="grid grid-cols-3 gap-4">
                            <div>
                              <p className="text-xs text-zinc-500 mb-1 font-semibold">IDENTIFICATION</p>
                              <div className="space-y-0.5 text-xs">
                                {Object.entries(item.raw).filter(([k]) =>
                                  !['suggestedTitle', 'suggestedDescription', 'suggestedPrice', 'ebaySearchKeywords', 'keywords',
                                    'confidence', 'itemSpecifics', 'shippingWeight', 'packageDimensions', 'category'].includes(k)
                                ).map(([k, v]) => (
                                  <div key={k} className="flex gap-2">
                                    <span className="text-zinc-500 min-w-[100px]">{k}:</span>
                                    <span className="text-zinc-300">{typeof v === 'boolean' ? (v ? '✅' : '❌') : Array.isArray(v) ? v.join(', ') : String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs text-zinc-500 mb-1 font-semibold">EBAY SEARCH KEYWORDS</p>
                              <div className="flex flex-wrap gap-1">
                                {item.keywords.map((kw, i) => (
                                  <span key={i} className="text-[10px] px-1.5 py-0.5 bg-zinc-800 rounded text-zinc-300">{kw}</span>
                                ))}
                              </div>
                              {item.raw.itemSpecifics && (
                                <>
                                  <p className="text-xs text-zinc-500 mt-2 mb-1 font-semibold">ITEM SPECIFICS</p>
                                  <div className="space-y-0.5 text-xs">
                                    {Object.entries(item.raw.itemSpecifics as Record<string, string>).map(([k, v]) => (
                                      <div key={k} className="flex gap-2">
                                        <span className="text-zinc-500">{k}:</span>
                                        <span className="text-zinc-300">{v}</span>
                                      </div>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                            <div>
                              <p className="text-xs text-zinc-500 mb-1 font-semibold">LISTING DESCRIPTION</p>
                              <div className="text-xs text-zinc-300 max-h-32 overflow-y-auto" dangerouslySetInnerHTML={{ __html: item.description }} />
                              <div className="flex gap-4 mt-2 text-xs">
                                <span className="text-zinc-500">Weight: <span className="text-zinc-300">{String(item.raw.shippingWeight || 'N/A')}</span></span>
                                <span className="text-zinc-500">Dims: <span className="text-zinc-300">{String(item.raw.packageDimensions || 'N/A')}</span></span>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Empty state */}
        {items.length === 0 && (
          <div className="text-center py-12 text-zinc-500">
            <p className="text-5xl mb-4">🧴💄🎧🔊</p>
            <h3 className="text-lg font-semibold text-zinc-300 mb-2">Bulk Listing — 500 Items Fast</h3>
            <p>Upload photos of perfumes, makeup, Sony headphones, and soundbars.</p>
            <p className="mt-1">AI detects exact models, fragrance names, shade numbers, batch codes & more.</p>
            <p className="mt-1 text-zinc-600">Processes 5 items in parallel · Generates eBay-ready listings instantly</p>
          </div>
        )}
      </div>
    </div>
  );
}
