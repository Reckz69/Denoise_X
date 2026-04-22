"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authStorage } from "@/lib/api";

interface AnalysisResult {
  condition: string;
  confidence: number;
  message: string;
  input_base64: string;
  image_base64: string;
  noise_map_base64: string;
}

type ViewMode = 'input' | 'noise' | 'output' | null;

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState("");
  const [fullscreenView, setFullscreenView] = useState<ViewMode>(null);

  useEffect(() => {
    if (authStorage.isAuthenticated()) {
      router.push("/dashboard");
    } else {
      setIsLoading(false);
    }
  }, [router]);

  const handleFile = useCallback(async (selectedFile: File) => {
    const fileType = selectedFile.type.toLowerCase();
    const fileName = selectedFile.name.toLowerCase();
    const isImage = fileType.startsWith("image/") || fileName.match(/\.(png|jpg|jpeg|webp|bmp)$/);
    const isDicom = fileName.match(/\.(dcm|dicom)$/);
    
    if (isDicom) {
      setFile(selectedFile);
      setResult(null);
      setError("");
      setPreview(null);
      
      const formData = new FormData();
      formData.append("file", selectedFile);
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/images/preview`, {
          method: "POST",
          body: formData,
        });
        if (response.ok) {
          const data = await response.json();
          if (data.preview_base64) {
            setPreview(`data:image/png;base64,${data.preview_base64}`);
          }
        }
      } catch (err) {
        console.error("Preview failed:", err);
        setError("Could not generate preview for DICOM file. Try uploading anyway.");
      }
      return;
    }
    
    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const { width, height } = img;
          
          if (width < 256 || height < 256) {
            setError("Image is too small. Please upload a valid X-ray image with at least 256x256 pixels.");
            setFile(null);
            setPreview(null);
            return;
          }
          
          setFile(selectedFile);
          setResult(null);
          setError("");
          setPreview(e.target?.result as string);
        };
        img.onerror = () => {
          setError("Could not read the image file. Please upload a valid X-ray image.");
          setFile(null);
          setPreview(null);
        };
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        setError("Could not read the file. Please upload a valid X-ray image.");
        setFile(null);
        setPreview(null);
      };
      reader.readAsDataURL(selectedFile);
      return;
    }
    
    setError("Please upload a valid X-ray image file (DICOM, PNG, or JPEG).");
    setFile(null);
    setPreview(null);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) await handleFile(droppedFile);
  }, [handleFile]);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1'}/images/enhance/public`, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Analysis failed");
      }
      const data = await response.json();
      
      if (data.detail && data.detail.includes("does not support image input")) {
        throw new Error("This appears to be a screenshot. Please upload an actual X-ray image file (DICOM, PNG, or JPEG). Screenshots are not supported.");
      }
      
      setResult({
        condition: data.condition || "Enhanced",
        confidence: data.confidence || 85,
        message: data.message || "X-ray enhanced successfully",
        input_base64: data.input_base64 || "",
        image_base64: data.image_base64 || "",
        noise_map_base64: data.noise_map_base64 || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = (base64: string, filename: string) => {
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${base64}`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getCurrentImage = () => {
    if (!result) return null;
    switch (fullscreenView) {
      case 'input':
        return { src: result.input_base64 || preview || '', title: 'Original Input' };
      case 'noise':
        return { src: result.noise_map_base64, title: 'Noise Map' };
      case 'output':
        return { src: result.image_base64, title: 'Enhanced Output' };
      default:
        return null;
    }
  };

  const currentImage = getCurrentImage();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <svg
          className="animate-spin h-8 w-8 text-teal-600"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white relative overflow-hidden">
      {/* Paint Brush Sprinkle Effect */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-10 left-[10%] w-32 h-32 bg-teal-400/20 rounded-full" />
        <div className="absolute top-40 right-[15%] w-24 h-24 bg-emerald-400/20 rounded-full" />
        <div className="absolute bottom-32 left-[20%] w-20 h-20 bg-teal-500/15 rounded-full" />
        <div className="absolute bottom-20 right-[10%] w-28 h-28 bg-cyan-400/15 rounded-full" />
        <div className="absolute top-[60%] left-[5%] w-16 h-16 bg-emerald-500/10 rounded-full" />
        <div className="absolute top-16 left-[25%] w-3 h-3 bg-teal-600/40 rounded-full" />
        <div className="absolute top-28 left-[8%] w-2 h-2 bg-emerald-500/50 rounded-full" />
        <div className="absolute top-32 left-[35%] w-2.5 h-2.5 bg-teal-500/40 rounded-full" />
        <div className="absolute top-20 right-[30%] w-2 h-2 bg-cyan-600/40 rounded-full" />
        <div className="absolute top-48 right-[25%] w-3 h-3 bg-emerald-600/30 rounded-full" />
        <div className="absolute top-[35%] right-[8%] w-2.5 h-2.5 bg-teal-500/35 rounded-full" />
        <div className="absolute top-[45%] left-[15%] w-2 h-2 bg-emerald-500/40 rounded-full" />
        <div className="absolute top-[55%] left-[30%] w-3 h-3 bg-cyan-500/30 rounded-full" />
        <div className="absolute top-[40%] left-[45%] w-2 h-2 bg-teal-600/30 rounded-full" />
        <div className="absolute bottom-40 left-[8%] w-2.5 h-2.5 bg-emerald-500/35 rounded-full" />
        <div className="absolute bottom-48 left-[35%] w-2 h-2 bg-teal-500/40 rounded-full" />
        <div className="absolute bottom-32 right-[35%] w-3 h-3 bg-cyan-600/30 rounded-full" />
        <div className="absolute bottom-24 right-[25%] w-2 h-2 bg-emerald-600/35 rounded-full" />
        <div className="absolute top-[70%] right-[20%] w-2.5 h-2.5 bg-teal-500/30 rounded-full" />
        <div className="absolute top-[80%] left-[25%] w-3 h-3 bg-emerald-500/25 rounded-full" />
        <div className="absolute bottom-[15%] left-[50%] w-2 h-2 bg-teal-600/30 rounded-full" />
        <div className="absolute top-[25%] left-[55%] w-5 h-5 bg-teal-400/20 rounded-full" />
        <div className="absolute top-[65%] right-[40%] w-4 h-4 bg-emerald-400/20 rounded-full" />
        <div className="absolute bottom-[25%] left-[60%] w-4 h-4 bg-cyan-400/15 rounded-full" />
      </div>

      <div className="relative z-10 pt-12 pb-12 md:pt-20 md:pb-20 px-4 md:px-6">
        <div className="max-w-6xl mx-auto">
          {/* Hero */}
          <div className="text-center mb-16 animate-slide-up">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-teal-50 border border-teal-100 mb-8">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
              </span>
              <span className="text-sm text-teal-700 font-medium">AI-Powered X-Ray Analysis</span>
            </div>
            
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-slate-900 mb-4 md:mb-6 leading-tight">
              Smart X-Ray
              <br />
              <span className="gradient-text">Analysis</span> Made Simple
            </h1>
            
            <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-10">
              Upload your chest X-ray and get instant AI-assisted analysis to support 
              your clinical decision-making with cutting-edge deep learning.
            </p>

            <div className="flex flex-wrap justify-center gap-4 mb-8">
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span className="text-sm text-slate-700">Instant Results</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span className="text-sm text-slate-700">AI-Powered</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 shadow-sm">
                <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <span className="text-sm text-slate-700">Secure & Private</span>
              </div>
            </div>
          </div>

          {/* Quick Analyze */}
          <div className="max-w-6xl mx-auto mb-16">
            <div className="glass-card p-8 rounded-2xl animate-slide-up stagger-1">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center shadow-lg shadow-teal-500/20">
                  <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-slate-900">Quick Analyze</h3>
                  <p className="text-sm text-slate-500">No account needed</p>
                </div>
              </div>

              {!result ? (
                <>
                  {!preview ? (
                    <div
                      className={`rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
                        dragOver 
                          ? 'border-2 border-dashed border-teal-400 bg-teal-50 scale-[1.02]' 
                          : 'border-2 border-dashed border-slate-200 hover:border-teal-300 hover:bg-slate-50'
                      }`}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById("quickFileInput")?.click()}
                    >
                      <input
                        type="file"
                        id="quickFileInput"
                        accept="image/*,.dcm,.dicom"
                        className="hidden"
                        onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
                      />
                      <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-teal-100 to-blue-100 flex items-center justify-center">
                        <svg className="w-8 h-8 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <p className="text-slate-900 font-medium mb-1">Drop X-ray here</p>
                      <p className="text-sm text-slate-500">PNG, JPG, DICOM up to 10MB</p>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                        <img src={preview} alt="Preview" className="w-full h-full object-contain" />
                      </div>
                      <button
                        onClick={() => { setFile(null); setPreview(null); }}
                        className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  )}

                  {error && (
                    <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  {file && (
                    <button onClick={handleUpload} disabled={uploading} className="btn-primary w-full mt-5">
                      {uploading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Analyzing...
                        </span>
                      ) : (
                        "Analyze Now"
                      )}
                    </button>
                  )}
                </>
              ) : (
                <div className="space-y-6">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                        <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">Analysis Complete</p>
                        <p className="text-xs text-slate-500">{result.message}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="py-2 border-b border-slate-100">
                        <span className="text-xs text-slate-500 block">Condition</span>
                        <span className="font-semibold text-slate-900">{result.condition || 'N/A'}</span>
                      </div>
                      <div className="py-2 border-b border-slate-100">
                        <span className="text-xs text-slate-500 block">Noise Level</span>
                        <span className="font-semibold text-teal-600">{Math.round(result.confidence)}%</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <div className="group relative bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 hover:border-teal-400 transition-all cursor-pointer shadow-sm" onClick={() => setFullscreenView('input')}>
                      <div className="absolute top-4 left-4 z-10 px-4 py-2 rounded-xl bg-white/90 shadow-sm">
                        <p className="text-sm font-semibold text-teal-600">Original Input</p>
                      </div>
                      <div className="h-[50vh] lg:h-[60vh] flex items-center justify-center p-2">
                        {result.input_base64 ? <img src={`data:image/png;base64,${result.input_base64}`} alt="Original" className="max-h-full max-w-full object-contain rounded-lg" /> : preview ? <img src={preview} alt="Preview" className="max-h-full max-w-full object-contain rounded-lg" /> : <div className="text-slate-400">No image</div>}
                      </div>
                    </div>

                    <div className="group relative bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-400 transition-all cursor-pointer shadow-sm" onClick={() => setFullscreenView('noise')}>
                      <div className="absolute top-4 left-4 z-10 px-4 py-2 rounded-xl bg-white/90 shadow-sm">
                        <p className="text-sm font-semibold text-blue-600">Noise Map</p>
                      </div>
                      <div className="h-[50vh] lg:h-[60vh] flex items-center justify-center p-2">
                        {result.noise_map_base64 ? <img src={`data:image/png;base64,${result.noise_map_base64}`} alt="Noise Map" className="max-h-full max-w-full object-contain rounded-lg" /> : <div className="text-slate-400">N/A</div>}
                      </div>
                    </div>

                    <div className="group relative bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 hover:border-green-400 transition-all cursor-pointer shadow-sm" onClick={() => setFullscreenView('output')}>
                      <div className="absolute top-4 left-4 z-10 px-4 py-2 rounded-xl bg-white/90 shadow-sm">
                        <p className="text-sm font-semibold text-green-600">Enhanced Output</p>
                      </div>
                      <div className="absolute top-4 right-4 z-10 flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); result.image_base64 && handleDownload(result.image_base64, 'enhanced-xray.png'); }} className="p-2 rounded-lg bg-green-100 hover:bg-green-200" title="Download">
                          <svg className="w-4 h-4 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                        </button>
                      </div>
                      <div className="h-[50vh] lg:h-[60vh] flex items-center justify-center p-2">
                        {result.image_base64 ? <img src={`data:image/png;base64,${result.image_base64}`} alt="Enhanced" className="max-h-full max-w-full object-contain rounded-lg" /> : <div className="text-slate-400">No result</div>}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button onClick={() => { setResult(null); setFile(null); setPreview(null); }} className="btn-secondary flex-1">Analyze Another</button>
                    <Link href="/login" className="btn-secondary flex-1 text-center">Sign In</Link>
                    <Link href="/register" className="btn-primary flex-1 text-center">Create Account</Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-6 mb-16">
            {[
              { icon: "M9.75 17L9 20l-1 1h8l-1-1-.75 3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z", gradient: "from-teal-500 to-blue-600", title: "Smart Detection", desc: "AI analyzes X-rays to detect patterns" },
              { icon: "M13 10V3L4 14h7v7l9-11h-7z", gradient: "from-blue-500 to-indigo-500", title: "Fast Results", desc: "Get analysis in seconds" },
              { icon: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z", gradient: "from-emerald-500 to-teal-500", title: "Accurate Analysis", desc: "High confidence scores" },
            ].map((feature, index) => (
              <div key={index} className="glass-card p-6 rounded-2xl animate-slide-up hover:scale-[1.02] transition-transform" style={{ animationDelay: `${0.3 + index * 0.1}s` }}>
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-4 shadow-lg`}>
                  <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={feature.icon} />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-slate-500">{feature.desc}</p>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="text-center animate-slide-up">
            <div className="glass-card p-10 rounded-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-teal-100 to-blue-100 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-br from-green-50 to-teal-50 rounded-full blur-3xl" />
              <div className="relative z-10">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Need More Features?</h2>
                <p className="text-slate-600 mb-6 max-w-md mx-auto">Create a free account to access your full analysis history, manage patients, and more.</p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                  <Link href="/register" className="btn-primary">Create Free Account</Link>
                  <Link href="/about" className="btn-secondary">Learn More</Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {fullscreenView && currentImage && (
        <div className="fixed inset-0 z-50 bg-slate-900/95 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center p-4 md:p-8">
            <div className="relative max-w-6xl max-h-full w-full">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-white">{currentImage.title}</h3>
                <div className="flex gap-2">
                  {fullscreenView === 'output' && result?.image_base64 && (
                    <button onClick={() => handleDownload(result.image_base64, 'enhanced-xray.png')} className="p-2 rounded-lg bg-teal-500/20 hover:bg-teal-500/30" title="Download">
                      <svg className="w-5 h-5 text-teal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </button>
                  )}
                  <button onClick={() => setFullscreenView(null)} className="p-2 rounded-lg bg-white/10 hover:bg-white/20">
                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="bg-black/50 rounded-xl overflow-hidden flex items-center justify-center">
                <img src={`data:image/png;base64,${currentImage.src}`} alt={currentImage.title} className="max-h-[80vh] w-auto object-contain" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
