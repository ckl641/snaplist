'use client';
import { useState, useRef, useCallback } from 'react';
import Link from 'next/link';

type Identification = {
  brand: string; model: string; category: string; subcategory: string;
  size: string; color: string; condition: string; conditionNotes: string;
  estimatedWeight: string; estimatedDimensions: string; keywords: string[];
  confidence: number;
};

type CompsData = {
  query: string; totalResults: number; avgPrice: number; minPrice: number;
  maxPrice: number; soldItems: { title: string; price: string; url: string; condition: string }[];
};

type ListingData = {
  title: string; description: string; itemSpecifics: Record<string, string>;
  suggestedPrice: number; pricingStrategy: string; shippingWeight: string;
  packageDimensions: string; category: string;
};

type Step = 'capture' | 'identifying' | 'identified' | 'comps' | 'generating' | 'review';

export default function ScanPage() {
  const [step, setStep] = useState<Step>('capture');
  const [imageData, setImageData] = useState<string>('');
  const [identification, setIdentification] = useState<Identification | null>(null);
  const [comps, setComps] = useState<CompsData | null>(null);
  const [listing, setListing] = useState<ListingData | null>(null);
  const [error, setError] = useState('');
  const [editableTitle, setEditableTitle] = useState('');
  const [editableDescription, setEditableDescription] = useState('');
  const [editablePrice, setEditablePrice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch {
      setError('Camera access denied. Please use file upload.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    setImageData(dataUrl);
    // Stop camera
    const stream = videoRef.current.srcObject as MediaStream;
    stream?.getTracks().forEach(t => t.stop());
    setCameraActive(false);
    processImage(dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setImageData(dataUrl);
      processImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (dataUrl: string) => {
    setStep('identifying');
    setError('');
    try {
      // Step 1: Identify
      const idRes = await fetch('/api/identify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
      });
      if (!idRes.ok) throw new Error('Identification failed');
      const idData: Identification = await idRes.json();
      setIdentification(idData);
      setStep('identified');

      // Step 2: Get comps
      const compsRes = await fetch('/api/comps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: idData.keywords }),
      });
      if (compsRes.ok) {
        const compsData: CompsData = await compsRes.json();
        setComps(compsData);
      }
      setStep('comps');

      // Step 3: Generate listing
      setStep('generating');
      const listRes = await fetch('/api/generate-listing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identification: idData, comps }),
      });
      if (!listRes.ok) throw new Error('Listing generation failed');
      const listData: ListingData = await listRes.json();
      setListing(listData);
      setEditableTitle(listData.title);
      setEditableDescription(listData.description);
      setEditablePrice(String(listData.suggestedPrice));
      setStep('review');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStep('capture');
    }
  };

  const reset = useCallback(() => {
    setStep('capture');
    setImageData('');
    setIdentification(null);
    setComps(null);
    setListing(null);
    setError('');
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <nav className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <Link href="/" className="text-lg font-bold text-emerald-500">SnapList</Link>
        <button onClick={reset} className="text-sm text-zinc-400 hover:text-white">New Scan</button>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Progress */}
        <div className="flex items-center gap-2 mb-6">
          {(['capture', 'identified', 'comps', 'review'] as const).map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`h-1.5 flex-1 rounded-full ${
                ['capture','identifying'].includes(step) && i === 0 ? 'bg-emerald-500' :
                step === 'identified' && i <= 1 ? 'bg-emerald-500' :
                ['comps','generating'].includes(step) && i <= 2 ? 'bg-emerald-500' :
                step === 'review' ? 'bg-emerald-500' :
                'bg-zinc-800'
              }`} />
            </div>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">{error}</div>
        )}

        {/* CAPTURE STEP */}
        {step === 'capture' && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Scan an Item</h2>
            <p className="text-zinc-400 text-sm">Take a photo or upload an image to get started.</p>
            
            {cameraActive ? (
              <div className="relative rounded-xl overflow-hidden">
                <video ref={videoRef} autoPlay playsInline className="w-full rounded-xl" />
                <button onClick={capturePhoto}
                  className="absolute bottom-4 left-1/2 -translate-x-1/2 w-16 h-16 bg-white rounded-full border-4 border-emerald-500 shadow-lg" />
              </div>
            ) : (
              <div className="space-y-3">
                <button onClick={startCamera}
                  className="w-full py-12 border-2 border-dashed border-zinc-700 hover:border-emerald-500 rounded-xl flex flex-col items-center gap-3 transition">
                  <span className="text-4xl">📸</span>
                  <span className="font-medium">Open Camera</span>
                  <span className="text-xs text-zinc-500">Uses rear camera</span>
                </button>
                <button onClick={() => fileInputRef.current?.click()}
                  className="w-full py-6 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl flex items-center justify-center gap-2 transition">
                  <span>📁</span>
                  <span className="font-medium">Upload Photo</span>
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </div>
            )}
          </div>
        )}

        {/* IDENTIFYING STEP */}
        {step === 'identifying' && (
          <div className="text-center py-12">
            {imageData && <img src={imageData} alt="Item" className="w-48 h-48 object-cover rounded-xl mx-auto mb-6" />}
            <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
            <h2 className="text-lg font-bold">Identifying item...</h2>
            <p className="text-sm text-zinc-400 mt-2">AI is analyzing your photo</p>
          </div>
        )}

        {/* IDENTIFIED STEP */}
        {step === 'identified' && identification && (
          <div className="space-y-4">
            {imageData && <img src={imageData} alt="Item" className="w-32 h-32 object-cover rounded-xl mx-auto" />}
            <h2 className="text-lg font-bold text-center">Item Identified!</h2>
            <div className="bg-zinc-900 rounded-xl p-4 border border-zinc-800 space-y-2">
              <div className="flex justify-between"><span className="text-zinc-400">Brand</span><span className="font-medium">{identification.brand}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">Model</span><span className="font-medium">{identification.model}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">Category</span><span className="font-medium">{identification.category}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">Condition</span><span className="font-medium">{identification.condition}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">Confidence</span><span className="font-medium text-emerald-400">{identification.confidence}%</span></div>
            </div>
            <div className="animate-pulse text-center text-sm text-zinc-400">Fetching comparable sales...</div>
          </div>
        )}

        {/* COMPS STEP */}
        {step === 'comps' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">Comparable Sales</h2>
            {comps ? (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-zinc-900 rounded-xl p-3 text-center border border-zinc-800">
                    <p className="text-xs text-zinc-400">Low</p>
                    <p className="text-lg font-bold text-red-400">${comps.minPrice}</p>
                  </div>
                  <div className="bg-zinc-900 rounded-xl p-3 text-center border border-emerald-500/30">
                    <p className="text-xs text-zinc-400">Average</p>
                    <p className="text-lg font-bold text-emerald-400">${comps.avgPrice}</p>
                  </div>
                  <div className="bg-zinc-900 rounded-xl p-3 text-center border border-zinc-800">
                    <p className="text-xs text-zinc-400">High</p>
                    <p className="text-lg font-bold text-blue-400">${comps.maxPrice}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {comps.soldItems.slice(0, 5).map((item, i) => (
                    <div key={i} className="flex justify-between items-center bg-zinc-900 rounded-lg p-3 border border-zinc-800">
                      <span className="text-sm text-zinc-300 truncate flex-1 mr-2">{item.title}</span>
                      <span className="text-sm font-bold text-emerald-400 shrink-0">${item.price}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-zinc-400 text-sm">No comparable sales found. Pricing will be estimated.</p>
            )}
            <div className="animate-pulse text-center text-sm text-zinc-400">Generating listing...</div>
          </div>
        )}

        {/* GENERATING STEP */}
        {step === 'generating' && (
          <div className="text-center py-12">
            <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
            <h2 className="text-lg font-bold">Generating listing...</h2>
            <p className="text-sm text-zinc-400 mt-2">Creating optimized title, description & pricing</p>
          </div>
        )}

        {/* REVIEW STEP */}
        {step === 'review' && listing && (
          <div className="space-y-4 pb-24">
            <h2 className="text-lg font-bold">Review Listing</h2>
            
            {imageData && <img src={imageData} alt="Item" className="w-full h-48 object-cover rounded-xl" />}

            <div className="space-y-3">
              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Title</label>
                <input value={editableTitle} onChange={e => setEditableTitle(e.target.value)} maxLength={80}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg focus:border-emerald-500 focus:outline-none text-sm" />
                <span className="text-xs text-zinc-500">{editableTitle.length}/80</span>
              </div>

              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Price</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-zinc-400">$</span>
                  <input value={editablePrice} onChange={e => setEditablePrice(e.target.value)} type="number" step="0.01"
                    className="w-full pl-7 pr-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg focus:border-emerald-500 focus:outline-none text-sm" />
                </div>
                {comps && <p className="text-xs text-zinc-500 mt-1">Avg comp: ${comps.avgPrice} · {listing.pricingStrategy}</p>}
              </div>

              <div>
                <label className="text-xs text-zinc-400 mb-1 block">Description</label>
                <textarea value={editableDescription} onChange={e => setEditableDescription(e.target.value)} rows={6}
                  className="w-full px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg focus:border-emerald-500 focus:outline-none text-sm" />
              </div>

              {listing.itemSpecifics && (
                <div>
                  <label className="text-xs text-zinc-400 mb-1 block">Item Specifics</label>
                  <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800 space-y-1">
                    {Object.entries(listing.itemSpecifics).map(([k, v]) => (
                      <div key={k} className="flex justify-between text-sm">
                        <span className="text-zinc-400">{k}</span>
                        <span>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800">
                  <p className="text-xs text-zinc-400">Weight</p>
                  <p className="text-sm font-medium">{listing.shippingWeight}</p>
                </div>
                <div className="bg-zinc-900 rounded-lg p-3 border border-zinc-800">
                  <p className="text-xs text-zinc-400">Dimensions</p>
                  <p className="text-sm font-medium">{listing.packageDimensions}</p>
                </div>
              </div>
            </div>

            {/* Fixed bottom bar */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-zinc-950 border-t border-zinc-800">
              <div className="max-w-lg mx-auto flex gap-3">
                <button onClick={reset} className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 rounded-lg font-semibold transition">
                  Scan Another
                </button>
                <button className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-semibold transition"
                  onClick={() => alert('eBay listing creation coming in Phase 2!')}>
                  List on eBay
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
