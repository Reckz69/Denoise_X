"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api, authStorage, ImageAnalysisResult, User } from "@/lib/api";

function FullscreenModal({
  src,
  title,
  onClose,
}: {
  src: string;
  title: string;
  onClose: () => void;
}) {
  return (
    // Kept dark for clinical accuracy (radiologists need dark backgrounds to read X-rays)
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all"
      >
        <svg
          className="w-6 h-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
      <h3 className="absolute top-4 left-4 text-xl font-semibold text-white">
        {title}
      </h3>
      <img
        src={src}
        alt={title}
        className="max-w-full max-h-full object-contain"
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
}

function ImageBlock({
  src,
  title,
  subtitle,
  onFullscreen,
  downloadUrl,
}: {
  src: string;
  title: string;
  subtitle?: string;
  onFullscreen?: () => void;
  downloadUrl?: string;
}) {
  return (
    <div className="bg-white border border-slate-200 shadow-sm rounded-2xl overflow-hidden transition-all hover:shadow-md">
      <div className="flex items-center justify-between p-4 border-b border-slate-100">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex gap-2">
          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              className="p-2 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all"
              title="Download Image"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
            </a>
          )}
          {onFullscreen && (
            <button
              onClick={onFullscreen}
              className="p-2 rounded-lg bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-all"
              title="View Fullscreen"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
      {/* Dark background kept for the image container to enhance X-ray contrast */}
      <div className="aspect-square bg-slate-900 flex items-center justify-center p-4">
        <img
          src={src}
          alt={title}
          className="max-w-full max-h-full object-contain"
        />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [images, setImages] = useState<ImageAnalysisResult[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentAnalysis, setCurrentAnalysis] = useState<{
    raw: string;
    output: string;
    noise: string;
  } | null>(null);
  const [fullscreen, setFullscreen] = useState<{
    type: "raw" | "output" | "noise";
  } | null>(null);

  const fetchUser = useCallback(async () => {
    try {
      const userData = await api.auth.getMe();
      setUser(userData);
    } catch {
      router.push("/login");
    }
  }, [router]);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.images.list(0, 50);
      setImages(response.images);
    } catch (err) {
      console.error("Failed to fetch images:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const checkAuth = () => {
      if (!authStorage.isAuthenticated()) {
        router.push("/login");
        return false;
      }
      return true;
    };

    if (checkAuth()) {
      fetchUser();
      fetchImages();
    }
  }, [fetchUser, fetchImages]);

  const handleFile = useCallback((selectedFile: File) => {
    const isImage = selectedFile.type.startsWith("image/");
    const isDicom = selectedFile.name.toLowerCase().match(/\.(dcm|dicom)$/);
    if (selectedFile && (isImage || isDicom)) {
      setFile(selectedFile);
      setCurrentAnalysis(null);
      if (isDicom) {
        setPreview(URL.createObjectURL(selectedFile));
      } else {
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(selectedFile);
      }
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile],
  );

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const uploadResponse = await api.images.upload(file);
      await api.images.analyze(uploadResponse.id);
      setPreview(null);
      setFile(null);
      await fetchImages();
    } catch (err) {
      console.error("Upload failed:", err);
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (imageId: number) => {
    setAnalyzing(imageId);
    try {
      await api.images.analyze(imageId);
      await fetchImages();
    } catch (err) {
      console.error("Analysis failed:", err);
    } finally {
      setAnalyzing(null);
    }
  };

  const completedCount = images.filter((i) => i.status === "completed").length;
  const pendingCount = images.filter((i) => i.status === "pending").length;
  const processingCount = images.filter(
    (i) => i.status === "processing",
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 relative overflow-hidden font-sans">
      {/* Medical/Tech Background Traces */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Subtle grid pattern for a clinical look */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b9810a_1px,transparent_1px),linear-gradient(to_bottom,#10b9810a_1px,transparent_1px)] bg-[size:40px_40px]"></div>

        {/* Soft, clean medical green gradients */}
        <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] bg-teal-100/40 rounded-full blur-[100px] animate-pulse" />
        <div
          className="absolute bottom-[-10%] right-[-5%] w-[800px] h-[800px] bg-emerald-100/40 rounded-full blur-[120px] animate-pulse"
          style={{ animationDelay: "3s" }}
        />
      </div>

      <main className="relative z-10 max-w-7xl mx-auto px-8 pt-24 pb-12">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-800 mb-2 tracking-tight">
            Welcome back,{" "}
            <span className="text-emerald-600">
              {user?.full_name?.split(" ")[0] || user?.username || "Doctor"}
            </span>
          </h1>
          <p className="text-lg text-slate-500">
            Ready to analyze some X-rays today?
          </p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl text-center">
            <div className="text-4xl font-bold text-emerald-600 mb-1">
              {completedCount}
            </div>
            <div className="text-slate-500 font-medium">Completed</div>
          </div>
          <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl text-center">
            <div className="text-4xl font-bold text-amber-500 mb-1">
              {processingCount}
            </div>
            <div className="text-slate-500 font-medium">Processing</div>
          </div>
          <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl text-center">
            <div className="text-4xl font-bold text-slate-400 mb-1">
              {pendingCount}
            </div>
            <div className="text-slate-500 font-medium">Pending</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Upload Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl">
              <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <svg
                  className="w-5 h-5 text-emerald-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
                Upload X-Ray
              </h2>

              {!preview ? (
                <div
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-300 min-h-[180px] flex flex-col justify-center ${
                    dragOver
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-300 hover:border-emerald-400 hover:bg-slate-50"
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("fileInput")?.click()}
                >
                  <input
                    type="file"
                    id="fileInput"
                    accept="image/*,.dcm,.dicom"
                    className="hidden"
                    onChange={(e) =>
                      e.target.files?.[0] && handleFile(e.target.files[0])
                    }
                  />
                  <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-emerald-50 flex items-center justify-center">
                    <svg
                      className="w-7 h-7 text-emerald-600"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                  </div>
                  <p className="text-slate-700 font-medium mb-1">
                    Drop X-ray here
                  </p>
                  <p className="text-xs text-slate-500">PNG, JPG, DICOM</p>
                </div>
              ) : (
                <div className="relative rounded-xl overflow-hidden bg-slate-900 border border-slate-200 min-h-[180px] flex items-center justify-center shadow-inner">
                  <img
                    src={preview}
                    alt="Preview"
                    className="max-h-44 max-w-full object-contain p-2"
                  />
                  <button
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                      setCurrentAnalysis(null);
                    }}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 flex items-center justify-center text-slate-300 hover:text-red-400 hover:bg-black/80 transition-all"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              )}

              {file && !currentAnalysis && (
                <button
                  onClick={handleUpload}
                  disabled={uploading}
                  className="w-full mt-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all shadow-sm disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  {uploading ? (
                    <span className="flex items-center gap-2">
                      <svg
                        className="animate-spin -ml-1 mr-2 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Analyzing...
                    </span>
                  ) : (
                    "Analyze X-Ray"
                  )}
                </button>
              )}

              <div className="mt-4 p-3 rounded-lg bg-teal-50 border border-teal-100 flex gap-3 items-start">
                <svg
                  className="w-5 h-5 text-teal-600 shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-xs text-teal-800 font-medium leading-relaxed">
                  Tip: Use high-res chest X-rays. PA or AP view preferred for
                  best enhancement results.
                </p>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            {currentAnalysis ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <h2 className="text-2xl font-semibold text-slate-800">
                    Analysis Results
                  </h2>
                  <button
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                      setCurrentAnalysis(null);
                    }}
                    className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium rounded-lg transition-colors text-sm shadow-sm"
                  >
                    Analyze Another X-Ray
                  </button>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  <ImageBlock
                    src={currentAnalysis.raw}
                    title="Uploaded Input"
                    subtitle="Original X-ray"
                    onFullscreen={() => setFullscreen({ type: "raw" })}
                  />
                  <ImageBlock
                    src={currentAnalysis.noise}
                    title="Noise Map"
                    subtitle="Detected noise patterns"
                    onFullscreen={() => setFullscreen({ type: "noise" })}
                  />
                  <ImageBlock
                    src={currentAnalysis.output}
                    title="Enhanced Output"
                    subtitle="AI-enhanced result"
                    downloadUrl={currentAnalysis.output}
                    onFullscreen={() => setFullscreen({ type: "output" })}
                  />
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-semibold text-slate-800 mb-4">
                  Recent Analyses
                </h2>
                {loading ? (
                  <div className="bg-white border border-slate-200 p-12 text-center rounded-2xl shadow-sm">
                    <svg
                      className="animate-spin h-8 w-8 text-emerald-600 mx-auto"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  </div>
                ) : images.length === 0 ? (
                  <div className="bg-white border border-slate-200 p-12 text-center rounded-2xl shadow-sm">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-slate-50 flex items-center justify-center">
                      <svg
                        className="w-8 h-8 text-slate-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                        />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 mb-2">
                      No analyses yet
                    </h3>
                    <p className="text-slate-500">
                      Upload your first X-ray to get started
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className="bg-white border border-slate-200 shadow-sm p-4 rounded-xl flex items-center gap-4 transition-all hover:shadow-md"
                      >
                        <div
                          className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${
                            img.status === "completed"
                              ? "bg-emerald-50"
                              : img.status === "processing"
                                ? "bg-amber-50"
                                : "bg-slate-50"
                          }`}
                        >
                          {img.status === "completed" ? (
                            <svg
                              className="w-6 h-6 text-emerald-600"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                              />
                            </svg>
                          ) : img.status === "processing" ? (
                            <svg
                              className="w-6 h-6 text-amber-500 animate-spin"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4 4v5h.582m15.582 0A11.953 11.953 0 0112 2.944 11.953 11.953 0 018.418 4.582M4 4v5a11.953 11.953 0 004.582 0M4 4h5"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="w-6 h-6 text-slate-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                              />
                            </svg>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-800 truncate">
                            {img.original_filename}
                          </p>
                          <p className="text-sm text-slate-500 flex items-center">
                            {new Date(img.created_at).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              },
                            )}
                            {img.predicted_condition && (
                              <>
                                <span className="mx-2 text-slate-300">•</span>
                                <span className="text-emerald-600 font-medium">
                                  {img.predicted_condition} ({img.confidence}%)
                                </span>
                              </>
                            )}
                          </p>
                        </div>

                        {/* Status Badge */}
                        <span
                          className={`px-3 py-1 text-xs font-semibold rounded-full capitalize ${
                            img.status === "completed"
                              ? "bg-emerald-100 text-emerald-700"
                              : img.status === "processing"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {img.status}
                        </span>

                        <div className="flex gap-2">
                          {img.status === "pending" && (
                            <button
                              onClick={() => handleAnalyze(img.id)}
                              disabled={analyzing === img.id}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-sm transition-colors disabled:opacity-70"
                            >
                              {analyzing === img.id
                                ? "Processing..."
                                : "Analyze"}
                            </button>
                          )}
                          {img.download_url && (
                            <a
                              href={api.images.getDownloadUrl(img.id, true)}
                              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium rounded-lg text-sm transition-colors shadow-sm"
                            >
                              Download
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {fullscreen && (
        <FullscreenModal
          src={
            fullscreen.type === "raw"
              ? currentAnalysis?.raw || ""
              : fullscreen.type === "noise"
                ? currentAnalysis?.noise || ""
                : currentAnalysis?.output || ""
          }
          title={
            fullscreen.type === "raw"
              ? "Uploaded Input"
              : fullscreen.type === "noise"
                ? "Noise Map"
                : "Enhanced Output"
          }
          onClose={() => setFullscreen(null)}
        />
      )}
    </div>
  );
}
