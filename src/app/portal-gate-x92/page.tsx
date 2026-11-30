"use client";

import React, { useState, useEffect, useTransition } from "react";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import {
  loginAdminAction,
  logoutAdminAction,
  verifyAdminSessionAction,
  uploadBatchAction,
  getBatchesAction,
  deleteBatchAction,
  purgeOldBatchesAction,
  BatchRecord,
  ParcelInsertItem,
} from "@/app/actions/admin";
import { cleanPhoneNumber } from "@/lib/phone";
import {
  Lock,
  Upload,
  FileSpreadsheet,
  CheckCircle,
  AlertTriangle,
  Trash2,
  RefreshCw,
  Layers,
  Calendar,
  LogOut,
  Clock,
  BookOpen,
} from "lucide-react";

interface ParsedFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  headers: string[];
  rows: Record<string, unknown>[];
  phoneColumn: string;
  trackingColumn: string;
  year: number;
  month: string;
  materialType: string;
  monthTag: string;
  status: "ready" | "uploading" | "completed" | "error";
  progress: number;
  uploadedCount?: number;
  errorMessage?: string;
}

const MONTHS_LIST = [
  { value: "ජනවාරි", label: "ජනවාරි (January)" },
  { value: "පෙබරවාරි", label: "පෙබරවාරි (February)" },
  { value: "මාර්තු", label: "මාර්තු (March)" },
  { value: "අප්‍රේල්", label: "අප්‍රේල් (April)" },
  { value: "මැයි", label: "මැයි (May)" },
  { value: "ජූනි", label: "ජූනි (June)" },
  { value: "ජූලි", label: "ජූලි (July)" },
  { value: "අගෝස්තු", label: "අගෝස්තු (August)" },
  { value: "සැප්තැම්බර්", label: "සැප්තැම්බර් (September)" },
  { value: "ඔක්තෝබර්", label: "ඔක්තෝබර් (October)" },
  { value: "නොවැම්බර්", label: "නොවැම්බර් (November)" },
  { value: "දෙසැම්බර්", label: "දෙසැම්බර් (December)" },
];

const MATERIAL_TYPES = [
  "නිබන්ධන (Tute Pack)",
  "Revision Tutes",
  "Past Papers",
  "Model Papers",
  "Special Workshop Tute",
];

export default function AdminPortalPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthPending, startAuthTransition] = useTransition();

  // Active portal tab: 'uploader' | 'batches'
  const [activeTab, setActiveTab] = useState<"uploader" | "batches">("uploader");

  // File Uploader state
  const [files, setFiles] = useState<ParsedFileItem[]>([]);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [overallProgress, setOverallProgress] = useState<number>(0);
  const [isUploadingAll, setIsUploadingAll] = useState(false);

  // Global batch defaults for quick multi-file configuration
  const currentYear = 2026;
  const [globalYear, setGlobalYear] = useState<number>(currentYear);
  const [globalMonth, setGlobalMonth] = useState<string>("නොවැම්බර්");
  const [globalMaterial, setGlobalMaterial] = useState<string>("නිබන්ධන (Tute Pack)");

  // Batches state
  const [batches, setBatches] = useState<BatchRecord[]>([]);
  const [totalParcelsCount, setTotalParcelsCount] = useState<number>(0);
  const [isLoadingBatches, setIsLoadingBatches] = useState(false);
  const [purgeDays, setPurgeDays] = useState(30);
  const [batchActionMsg, setBatchActionMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadBatches = async () => {
    setIsLoadingBatches(true);
    setBatchActionMsg(null);
    try {
      const res = await getBatchesAction();
      if (res.success && res.batches) {
        setBatches(res.batches);
        setTotalParcelsCount(res.totalParcelsCount || 0);
      } else if (res.error) {
        setBatchActionMsg({ type: "error", text: res.error });
      }
    } catch {
      setBatchActionMsg({ type: "error", text: "Failed to load batches" });
    } finally {
      setIsLoadingBatches(false);
    }
  };

  // Check auth status on load
  useEffect(() => {
    async function checkAuth() {
      const res = await verifyAdminSessionAction();
      setIsAuthenticated(res.authenticated);
      if (res.authenticated) {
        loadBatches();
      }
    }
    checkAuth();
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    startAuthTransition(async () => {
      const res = await loginAdminAction(passcode);
      if (res.success) {
        setIsAuthenticated(true);
        loadBatches();
      } else {
        setAuthError(res.error || "Authentication failed");
      }
    });
  };

  const handleLogout = async () => {
    await logoutAdminAction();
    setIsAuthenticated(false);
    setPasscode("");
    setFiles([]);
  };

  const buildTag = (year: number, month: string, material: string) => {
    const cleanMaterial = material.split(" ")[0]; // e.g. "නිබන්ධන"
    return `${year} ${month} ${cleanMaterial}`;
  };

  // Header column auto-detect heuristics
  const detectPhoneColumn = (headers: string[]): string => {
    const phoneRegex = /phone|mobile|tel|contact|cell|tp|number|අංකය|දුරකථන/i;
    const match = headers.find((h) => phoneRegex.test(h));
    return match || headers[0] || "";
  };

  const detectTrackingColumn = (headers: string[]): string => {
    const trackingRegex = /track|bg|code|waybill|barcode|postal|delivery|slip|කේතය/i;
    const match = headers.find((h) => trackingRegex.test(h));
    if (match) return match;
    return headers.length > 1 ? headers[1] : headers[0] || "";
  };

  // Handle multi-file selection (supports 5 to 6 files simultaneously)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setIsProcessingFiles(true);
    const newItems: ParsedFileItem[] = [];

    for (let i = 0; i < selectedFiles.length; i++) {
      const file = selectedFiles[i];
      const ext = file.name.split(".").pop()?.toLowerCase();

      try {
        let headers: string[] = [];
        let rows: Record<string, unknown>[] = [];

        if (ext === "csv") {
          const text = await file.text();
          const parsed = Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
          });
          headers = parsed.meta.fields || [];
          rows = parsed.data as Record<string, unknown>[];
        } else if (ext === "xlsx" || ext === "xls") {
          const buffer = await file.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: "array" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
            defval: "",
          });
          if (jsonData.length > 0) {
            headers = Object.keys(jsonData[0]);
            rows = jsonData;
          }
        }

        if (headers.length > 0) {
          const y = globalYear;
          const m = globalMonth;
          const mat = globalMaterial;

          newItems.push({
            id: `${file.name}-${Date.now()}-${i}`,
            file,
            name: file.name,
            size: file.size,
            headers,
            rows,
            phoneColumn: detectPhoneColumn(headers),
            trackingColumn: detectTrackingColumn(headers),
            year: y,
            month: m,
            materialType: mat,
            monthTag: buildTag(y, m, mat),
            status: "ready",
            progress: 0,
          });
        }
      } catch (err) {
        console.error("Failed to parse file:", file.name, err);
      }
    }

    setFiles((prev) => [...prev, ...newItems]);
    setIsProcessingFiles(false);
    e.target.value = "";
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const updateFileMeta = (
    id: string,
    updates: Partial<Pick<ParsedFileItem, "phoneColumn" | "trackingColumn" | "year" | "month" | "materialType">>
  ) => {
    setFiles((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const newYear = updates.year !== undefined ? updates.year : f.year;
        const newMonth = updates.month !== undefined ? updates.month : f.month;
        const newMat = updates.materialType !== undefined ? updates.materialType : f.materialType;
        return {
          ...f,
          ...updates,
          year: newYear,
          month: newMonth,
          materialType: newMat,
          monthTag: buildTag(newYear, newMonth, newMat),
        };
      })
    );
  };

  const applyGlobalConfigToAll = () => {
    setFiles((prev) =>
      prev.map((f) => ({
        ...f,
        year: globalYear,
        month: globalMonth,
        materialType: globalMaterial,
        monthTag: buildTag(globalYear, globalMonth, globalMaterial),
      }))
    );
  };

  // Upload single file
  const uploadSingleFile = async (item: ParsedFileItem): Promise<boolean> => {
    if (!item.phoneColumn || !item.trackingColumn) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: "error", errorMessage: "Phone and Tracking columns are required." }
            : f
        )
      );
      return false;
    }

    setFiles((prev) =>
      prev.map((f) => (f.id === item.id ? { ...f, status: "uploading", progress: 10 } : f))
    );

    const parcels: ParcelInsertItem[] = [];
    for (const row of item.rows) {
      const rawPhone = String(row[item.phoneColumn] || "").trim();
      const rawTracking = String(row[item.trackingColumn] || "").trim();

      if (!rawPhone || !rawTracking) continue;

      const cleanPhone = cleanPhoneNumber(rawPhone);
      if (cleanPhone) {
        parcels.push({
          raw_phone: rawPhone,
          clean_phone: cleanPhone,
          tracking_code: rawTracking,
          month_tag: item.monthTag,
          status: "Dispatched",
        });
      }
    }

    if (parcels.length === 0) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: "error", errorMessage: "No valid rows with phone and tracking codes found." }
            : f
        )
      );
      return false;
    }

    setFiles((prev) =>
      prev.map((f) => (f.id === item.id ? { ...f, progress: 40 } : f))
    );

    const res = await uploadBatchAction({
      filename: item.name,
      month_tag: item.monthTag,
      parcels,
    });

    if (res.success) {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: "completed", progress: 100, uploadedCount: res.insertedCount }
            : f
        )
      );
      return true;
    } else {
      setFiles((prev) =>
        prev.map((f) =>
          f.id === item.id
            ? { ...f, status: "error", errorMessage: res.error || "Upload failed." }
            : f
        )
      );
      return false;
    }
  };

  // Upload all queued files
  const handleUploadAll = async () => {
    const readyFiles = files.filter((f) => f.status === "ready" || f.status === "error");
    if (readyFiles.length === 0) return;

    setIsUploadingAll(true);
    let completed = 0;

    for (let i = 0; i < readyFiles.length; i++) {
      const item = readyFiles[i];
      await uploadSingleFile(item);
      completed++;
      setOverallProgress(Math.round((completed / readyFiles.length) * 100));
    }

    setIsUploadingAll(false);
    loadBatches();
  };

  // Batch deletion
  const handleDeleteBatch = async (batchId: string) => {
    if (!confirm("Are you sure you want to delete this batch and all its parcels?")) return;
    const res = await deleteBatchAction(batchId);
    if (res.success) {
      setBatchActionMsg({ type: "success", text: "Batch deleted successfully." });
      loadBatches();
    } else {
      setBatchActionMsg({ type: "error", text: res.error || "Failed to delete batch." });
    }
  };

  // Purge old batches
  const handlePurgeOld = async () => {
    if (!confirm(`Are you sure you want to permanently purge batches older than ${purgeDays} days?`)) {
      return;
    }
    const res = await purgeOldBatchesAction(purgeDays);
    if (res.success) {
      setBatchActionMsg({ type: "success", text: res.message || "Purge completed." });
      loadBatches();
    } else {
      setBatchActionMsg({ type: "error", text: res.error || "Failed to purge old batches." });
    }
  };

  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen text-[#0F172A] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-300 border-t-[#0F172A] rounded-full animate-spin" />
      </div>
    );
  }

  // 1. Passcode Gatekeeper
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen text-[#0F172A] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#CBD5E1] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="w-12 h-12 rounded-full bg-[#0F172A] flex items-center justify-center text-[#FACC15]">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
              Admin Gate &bull; Suranga Gamage Media
            </h1>
            <p className="text-xs text-slate-500">
              Enter secret passcode to access batch manager and SL Post dispatch upload system.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Admin Passcode
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter passcode..."
                required
                className="w-full h-11 px-3.5 bg-white border border-[#CBD5E1] focus:border-[#0F172A] rounded-xl text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10 font-mono tracking-wider transition-all"
              />
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isAuthPending || !passcode}
              className="w-full h-11 bg-[#0F172A] hover:bg-slate-800 active:scale-[0.99] disabled:opacity-50 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {isAuthPending ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-[#FACC15] rounded-full animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <span>Authorize &amp; Unlock</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Authenticated Admin Dashboard
  return (
    <div className="min-h-screen text-[#0F172A] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#CBD5E1] bg-white/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F172A] flex items-center justify-center text-[#FACC15] shadow-sm shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold flex items-center gap-2 flex-wrap">
                <span className="truncate text-[#0F172A]">Suranga Gamage Media &bull; Tute Dispatch</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FACC15] text-[#0F172A] font-bold shrink-0">
                  SL Post Bulk Manager
                </span>
              </div>
              <div className="text-[11px] text-slate-500">
                Total Live Parcels:{" "}
                <span className="font-bold text-[#0F172A] tabular-nums">
                  {totalParcelsCount.toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-[#CBD5E1] bg-white/70 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab("uploader")}
            className={`py-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "uploader"
                ? "border-[#0F172A] text-[#0F172A]"
                : "border-transparent text-slate-500 hover:text-[#0F172A]"
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Multi-File Uploader ({files.length})</span>
          </button>

          <button
            onClick={() => {
              setActiveTab("batches");
              loadBatches();
            }}
            className={`py-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "batches"
                ? "border-[#0F172A] text-[#0F172A]"
                : "border-transparent text-slate-500 hover:text-[#0F172A]"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Uploaded Batches ({batches.length})</span>
          </button>
        </div>
      </div>

      {/* Main Tab Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
        {/* Tab 1: Multi-File Uploader with Month/Year Pickers */}
        {activeTab === "uploader" && (
          <div className="space-y-6">
            {/* Global Month/Year Batch Picker Bar */}
            <div className="bg-white border border-[#CBD5E1] rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
                  <Calendar className="w-4 h-4 text-[#0F172A]" />
                  <span>Batch Tag Selector (Year &amp; Month Pickers)</span>
                </div>
                {files.length > 0 && (
                  <button
                    onClick={applyGlobalConfigToAll}
                    className="text-xs text-[#0F172A] hover:underline font-semibold cursor-pointer"
                  >
                    Apply to all {files.length} queued files
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                {/* Year Select */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Year (වර්ෂය)
                  </label>
                  <select
                    value={globalYear}
                    onChange={(e) => setGlobalYear(Number(e.target.value))}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10"
                  >
                    {[2025, 2026, 2027, 2028].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Month Select */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Month (අදාළ මාසය)
                  </label>
                  <select
                    value={globalMonth}
                    onChange={(e) => setGlobalMonth(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10"
                  >
                    {MONTHS_LIST.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Material Type */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Material Type (කාණ්ඩය)
                  </label>
                  <select
                    value={globalMaterial}
                    onChange={(e) => setGlobalMaterial(e.target.value)}
                    className="w-full h-10 px-3 bg-white border border-[#CBD5E1] rounded-xl text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#0F172A] focus:ring-2 focus:ring-[#0F172A]/10"
                  >
                    {MATERIAL_TYPES.map((mat) => (
                      <option key={mat} value={mat}>
                        {mat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Generated Batch Tag Preview */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 uppercase tracking-wider mb-1">
                    Generated Batch Tag
                  </label>
                  <div className="h-10 px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl text-xs font-bold text-[#0F172A] font-mono flex items-center truncate">
                    {buildTag(globalYear, globalMonth, globalMaterial)}
                  </div>
                </div>
              </div>
            </div>

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-[#CBD5E1] hover:border-[#0F172A] rounded-2xl p-8 text-center bg-white/85 hover:bg-white transition-all cursor-pointer relative shadow-sm">
              <input
                type="file"
                multiple
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                disabled={isProcessingFiles || isUploadingAll}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
              />
              <div className="flex flex-col items-center justify-center space-y-3 pointer-events-none">
                <div className="w-12 h-12 rounded-xl bg-[#0F172A] text-[#FACC15] flex items-center justify-center shadow-sm">
                  <FileSpreadsheet className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Select 5 to 6 Excel (`.xlsx`, `.xls`) or `.csv` files
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Drag and drop or click to browse. Files can have different headers.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F8FAFC] border border-[#CBD5E1] text-[11px] font-semibold text-[#0F172A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15]" />
                  <span>Auto-detects phone &amp; SL Post tracking barcode columns</span>
                </div>
              </div>
            </div>

            {/* Selected Files Header & Upload All Button */}
            {files.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#CBD5E1] rounded-2xl p-4 shadow-sm">
                <div className="text-xs text-slate-600">
                  <span className="font-bold text-[#0F172A] text-sm">{files.length} File(s)</span> ready for column confirmation and Supabase upload.
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setFiles([])}
                    disabled={isUploadingAll}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 border border-[#CBD5E1] bg-white transition-colors cursor-pointer"
                  >
                    Clear All
                  </button>

                  <button
                    onClick={handleUploadAll}
                    disabled={isUploadingAll || files.every((f) => f.status === "completed")}
                    className="px-5 py-2.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-sm active:scale-[0.98] disabled:opacity-50 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    {isUploadingAll ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-[#FACC15] rounded-full animate-spin" />
                        <span>Uploading ({overallProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-[#FACC15]" />
                        <span>Upload All Batches to Supabase</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Overall Progress Bar */}
            {isUploadingAll && (
              <div className="w-full bg-white rounded-full h-2.5 overflow-hidden border border-[#CBD5E1]">
                <div
                  className="bg-[#0F172A] h-2.5 transition-all duration-300 rounded-full"
                  style={{ width: `${overallProgress}%` }}
                />
              </div>
            )}

            {/* File Cards with Dynamic Column Mapping & Month Pickers */}
            <div className="space-y-4">
              {files.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-[#CBD5E1] rounded-2xl p-5 space-y-4 shadow-sm transition-all"
                >
                  {/* File Title and Controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] flex items-center justify-center text-[#0F172A] shrink-0">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F172A] flex items-center gap-2 flex-wrap">
                          <span className="truncate">{item.name}</span>
                          <span className="text-[10px] font-mono text-slate-500">
                            ({(item.size / 1024).toFixed(1)} KB)
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.rows.length.toLocaleString()} total rows detected
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      {item.status === "completed" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Uploaded ({item.uploadedCount || item.rows.length} records)</span>
                        </span>
                      )}

                      {item.status === "uploading" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#0F172A] border border-blue-200 text-xs font-semibold">
                          <div className="w-3 h-3 border-2 border-blue-300 border-t-[#0F172A] rounded-full animate-spin" />
                          <span>Processing...</span>
                        </span>
                      )}

                      {item.status === "error" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                          <span>Error</span>
                        </span>
                      )}

                      {item.status === "ready" && (
                        <button
                          onClick={() => uploadSingleFile(item)}
                          disabled={isUploadingAll}
                          className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3 h-3 text-[#FACC15]" />
                          <span>Upload File</span>
                        </button>
                      )}

                      <button
                        onClick={() => removeFile(item.id)}
                        disabled={item.status === "uploading"}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Error display */}
                  {item.errorMessage && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2 font-medium">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{item.errorMessage}</span>
                    </div>
                  )}

                  {/* Column Mapping & Month Tag Customizers */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-1">
                    {/* Dropdown 1: Phone Column */}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Phone Column
                      </label>
                      <select
                        value={item.phoneColumn}
                        onChange={(e) => updateFileMeta(item.id, { phoneColumn: e.target.value })}
                        disabled={item.status === "completed" || item.status === "uploading"}
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] focus:border-[#0F172A] rounded-xl text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                      >
                        {item.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Auto: <span className="text-[#0F172A] font-mono font-semibold">{item.phoneColumn}</span>
                      </div>
                    </div>

                    {/* Dropdown 2: Tracking Column */}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Tracking / BG Code Column
                      </label>
                      <select
                        value={item.trackingColumn}
                        onChange={(e) => updateFileMeta(item.id, { trackingColumn: e.target.value })}
                        disabled={item.status === "completed" || item.status === "uploading"}
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] focus:border-[#0F172A] rounded-xl text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                      >
                        {item.headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Auto: <span className="text-[#0F172A] font-mono font-semibold">{item.trackingColumn}</span>
                      </div>
                    </div>

                    {/* File-specific Month Picker */}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Month Selection
                      </label>
                      <select
                        value={item.month}
                        onChange={(e) => updateFileMeta(item.id, { month: e.target.value })}
                        disabled={item.status === "completed" || item.status === "uploading"}
                        className="w-full h-10 px-3 bg-white border border-[#CBD5E1] focus:border-[#0F172A] rounded-xl text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                      >
                        {MONTHS_LIST.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                      <div className="text-[10px] text-slate-500 mt-1">
                        Year: <span className="font-semibold text-[#0F172A]">{item.year}</span>
                      </div>
                    </div>

                    {/* Final Batch Tag Preview */}
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                        Final Batch Tag
                      </label>
                      <input
                        type="text"
                        value={item.monthTag}
                        onChange={(e) =>
                          setFiles((prev) =>
                            prev.map((f) => (f.id === item.id ? { ...f, monthTag: e.target.value } : f))
                          )
                        }
                        disabled={item.status === "completed" || item.status === "uploading"}
                        className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#CBD5E1] focus:border-[#0F172A] rounded-xl text-xs font-bold text-[#0F172A] font-mono focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10"
                      />
                      <div className="text-[10px] text-slate-500 mt-1">
                        Editable tag
                      </div>
                    </div>
                  </div>

                  {/* Data Preview */}
                  <div className="mt-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl p-3 overflow-x-auto text-[11px]">
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
                      Sample Data Preview (First {Math.min(item.rows.length, 3)} rows):
                    </div>
                    <table className="w-full text-left font-mono">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-600">
                          <th className="pb-1.5 pr-4 font-semibold">#</th>
                          <th className="pb-1.5 pr-4 font-semibold text-[#0F172A]">
                            Phone ({item.phoneColumn})
                          </th>
                          <th className="pb-1.5 pr-4 font-semibold text-blue-700">
                            Tracking ({item.trackingColumn})
                          </th>
                          <th className="pb-1.5 font-semibold text-slate-500">Normalized Phone</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70">
                        {item.rows.slice(0, 3).map((r, rIdx) => {
                          const rawPhone = String(r[item.phoneColumn] || "");
                          const rawCode = String(r[item.trackingColumn] || "");
                          const norm = cleanPhoneNumber(rawPhone);
                          return (
                            <tr key={rIdx} className="text-slate-700">
                              <td className="py-1.5 pr-4 text-slate-400">{rIdx + 1}</td>
                              <td className="py-1.5 pr-4 font-semibold text-[#0F172A]">{rawPhone}</td>
                              <td className="py-1.5 pr-4 font-semibold text-blue-700">{rawCode}</td>
                              <td className="py-1.5 text-slate-600">{norm || "Invalid"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Uploaded Batches & Purge Old Data */}
        {activeTab === "batches" && (
          <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#CBD5E1] rounded-2xl p-4 shadow-sm">
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  onClick={loadBatches}
                  disabled={isLoadingBatches}
                  className="px-3.5 py-2 bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] text-[#0F172A] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBatches ? "animate-spin" : ""}`} />
                  <span>Refresh Batches</span>
                </button>

                <div className="text-xs text-slate-600">
                  <span className="font-bold text-[#0F172A] tabular-nums">{batches.length}</span> batches &bull;{" "}
                  <span className="font-bold text-[#0F172A] tabular-nums">{totalParcelsCount.toLocaleString()}</span> parcels
                </div>
              </div>

              {/* Purge older than X days */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl px-3 py-1.5 text-xs text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Older than:</span>
                  <select
                    value={purgeDays}
                    onChange={(e) => setPurgeDays(Number(e.target.value))}
                    className="bg-transparent text-[#0F172A] font-semibold focus:outline-none"
                  >
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days</option>
                  </select>
                </div>

                <button
                  onClick={handlePurgeOld}
                  className="px-4 py-2 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 text-xs font-semibold rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purge Old Batches</span>
                </button>
              </div>
            </div>

            {/* Action message */}
            {batchActionMsg && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 font-medium ${
                  batchActionMsg.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                    : "bg-red-50 border-red-200 text-red-700"
                }`}
              >
                {batchActionMsg.type === "success" ? (
                  <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                )}
                <span>{batchActionMsg.text}</span>
              </div>
            )}

            {/* Batches Table */}
            <div className="bg-white border border-[#CBD5E1] rounded-2xl overflow-hidden shadow-sm">
              {batches.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-sm">
                  {isLoadingBatches ? "Loading batches from Supabase..." : "No batches uploaded yet. Go to Uploader tab to upload files."}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#CBD5E1] bg-[#F8FAFC] text-slate-600 uppercase tracking-wider font-semibold">
                        <th className="py-3 px-4">Filename</th>
                        <th className="py-3 px-4">Month / Batch Tag</th>
                        <th className="py-3 px-4">Record Count</th>
                        <th className="py-3 px-4">Uploaded At</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/80">
                      {batches.map((b) => (
                        <tr key={b.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-[#0F172A] flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-[#0F172A] shrink-0" />
                            <span>{b.filename}</span>
                          </td>
                          <td className="py-3.5 px-4 text-[#0F172A]">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FACC15]/25 border border-[#FACC15]/60 font-semibold text-[#0F172A]">
                              <Calendar className="w-3 h-3 text-[#0F172A]" />
                              {b.month_tag}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <span className="font-mono font-bold text-[#0F172A] tabular-nums">
                              {b.total_records.toLocaleString()}
                            </span>{" "}
                            parcels
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px] tabular-nums">
                            {new Date(b.uploaded_at).toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleDeleteBatch(b.id)}
                              className="px-2.5 py-1 text-red-600 hover:text-red-800 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
