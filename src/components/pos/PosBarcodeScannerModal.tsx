"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ScanBarcode,
  Search,
  Volume2,
  X,
} from "lucide-react";
import { MenuItem } from "@/types/pos";

interface PosBarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  menuItems: MenuItem[];
  onItemScanned: (item: MenuItem, code: string) => void;
}

export function getItemSku(item: MenuItem, index: number): string {
  if (item.barcode) return item.barcode;
  if (item.sku) return item.sku;
  return `DP-${String(101 + index).padStart(3, "0")}`;
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1180, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // ignore audio restrictions
  }
}

export function PosBarcodeScannerModal({
  open,
  onClose,
  menuItems,
  onItemScanned,
}: PosBarcodeScannerModalProps) {
  const [scanInput, setScanInput] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const [filterText, setFilterText] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const lastCodeTimeRef = useRef<{ code: string; time: number }>({ code: "", time: 0 });

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      stopCamera();
      setLastScanned(null);
      setCameraError(null);
    }
    return () => stopCamera();
  }, [open]);

  const matchAndAdd = (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) return false;
    const lower = clean.toLowerCase();

    const matchedIndex = menuItems.findIndex((item, idx) => {
      if (!item.available || item.stockQuantity === 0) return false;
      const sku = getItemSku(item, idx).toLowerCase();
      return (
        sku === lower ||
        item.id.toLowerCase() === lower ||
        item.name.toLowerCase() === lower ||
        (lower.length >= 3 && item.name.toLowerCase().includes(lower))
      );
    });

    if (matchedIndex >= 0) {
      const item = menuItems[matchedIndex];
      const sku = getItemSku(item, matchedIndex);
      playBeep();
      onItemScanned(item, sku);
      setLastScanned(`Added "${item.name}" (${sku}) — ₹${item.price}`);
      setScanInput("");
      return true;
    }

    setLastScanned(`No item matched code "${clean}". Try DP-101 or item name.`);
    return false;
  };

  const startCamera = async () => {
    setCameraError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera access is not supported in this browser. Use a USB/Bluetooth barcode scanner or Quick-Scan below.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError("Camera permission denied or no camera detected. You can still use a USB/Bluetooth scanner or click any item barcode below.");
    }
  };

  // Continuous BarcodeDetector loop when camera is live
  useEffect(() => {
    if (!cameraActive) return;
    const win = window as unknown as {
      BarcodeDetector?: new (opts: { formats: string[] }) => {
        detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>;
      };
    };
    if (!win.BarcodeDetector) return;

    let cancelled = false;
    const detector = new win.BarcodeDetector({
      formats: ["qr_code", "ean_13", "ean_8", "code_128", "code_39", "upc_a"],
    });

    const interval = setInterval(async () => {
      if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
      try {
        const codes = await detector.detect(videoRef.current);
        if (codes.length > 0 && codes[0].rawValue) {
          const val = codes[0].rawValue;
          const now = Date.now();
          if (
            lastCodeTimeRef.current.code === val &&
            now - lastCodeTimeRef.current.time < 1800
          ) {
            return;
          }
          lastCodeTimeRef.current = { code: val, time: now };
          matchAndAdd(val);
        }
      } catch {
        // ignore single frame errors
      }
    }, 450);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraActive, menuItems]);

  if (!open) return null;

  const filteredItems = menuItems.filter((item, idx) => {
    if (!item.available || item.stockQuantity === 0) return false;
    if (!filterText.trim()) return true;
    const q = filterText.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      getItemSku(item, idx).toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-[#1D1645]/45 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-elevated border border-[#DFD8FF] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-[#2B1D73] to-[#4B36C7] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
              <ScanBarcode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">POS Barcode &amp; QR Item Scanner</h3>
              <p className="text-[11px] text-indigo-100">
                Scan via Camera, USB/Bluetooth Barcode Gun, or Tap Quick-Scan SKU
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/15 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Hardware / Manual Scanner Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              matchAndAdd(scanInput);
            }}
            className="space-y-2"
          >
            <label className="text-xs font-extrabold text-[#1E1548] flex items-center justify-between">
              <span>USB / Bluetooth Scanner Input (Auto-Focused)</span>
              <span className="text-[11px] font-semibold text-[#2E9240] inline-flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> Beep Ready
              </span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <ScanBarcode className="w-4 h-4 text-[#4B36C7] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={inputRef}
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  placeholder="Scan barcode or type SKU (e.g. DP-101) & press Enter..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-[#CFC5FF] bg-[#FAF9FF] text-sm font-mono font-bold text-[#16212E] focus:outline-none focus:border-[#4B36C7]"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2E9240] hover:bg-[#237432] text-white text-xs font-extrabold shadow-brand transition"
              >
                Add Item
              </button>
            </div>
          </form>

          {lastScanned && (
            <div className="p-3 rounded-2xl bg-[#ECF9E6] border border-[#BFEAC9] text-[#1E873C] text-xs font-extrabold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{lastScanned}</span>
            </div>
          )}

          {/* Camera Scanner Box */}
          <div className="rounded-2xl border border-[#E4E9F2] bg-[#F8FAFC] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#16212E] flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-[#4B36C7]" /> Live Camera Scanner (QR &amp; Barcode)
              </span>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold"
                >
                  <CameraOff className="w-3.5 h-3.5" /> Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4B36C7] hover:bg-[#3A27A6] text-white text-xs font-extrabold"
                >
                  <Camera className="w-3.5 h-3.5" /> Start Camera
                </button>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 font-semibold">
                {cameraError}
              </p>
            )}

            {cameraActive && (
              <div className="relative rounded-2xl overflow-hidden bg-black aspect-video max-h-56 mx-auto">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-56 h-32 border-2 border-[#6CE082] rounded-xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]">
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-[#6CE082] animate-pulse" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick-Scan SKU Directory */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#16212E] inline-flex items-center gap-1.5">
                Quick-Scan Item Barcodes (Tap to Scan)
              </span>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                  placeholder="Filter SKU or dish..."
                  className="pl-8 pr-3 py-1 rounded-full border border-gray-200 text-xs focus:outline-none focus:border-[#4B36C7]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
              {filteredItems.map((item) => {
                const realIdx = menuItems.findIndex((m) => m.id === item.id);
                const sku = getItemSku(item, realIdx);
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => matchAndAdd(sku)}
                    className="p-2.5 rounded-xl border border-gray-200 hover:border-[#4B36C7] hover:bg-[#FAF9FF] text-left flex items-center justify-between gap-2 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#16212E] truncate">{item.name}</p>
                      <p className="text-[11px] font-mono font-bold text-[#4B36C7]">{sku}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#ECF9E6] text-[#1E873C] text-[11px] font-extrabold shrink-0">
                      + ₹{item.price}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
