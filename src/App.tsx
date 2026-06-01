import React, { useState, useEffect, useRef } from "react";
import {
  Camera,
  Upload,
  Sun,
  Moon,
  Sparkles,
  Droplet,
  Info,
  Layers,
  Image as ImageIcon,
  Check,
  RotateCcw,
} from "lucide-react";

import { ColorInfo, ClusteringResult, MixtureRatio, CaptureResult } from "./types";
import { estimateMixingFormula, hexToRgb, rgbToLab, rgbToHsl } from "./utils/colorAlgorithms";
import CameraFeed from "./components/CameraFeed";
import ImagePickerCanvas from "./components/ImagePickerCanvas";
import ColorDetailsCard from "./components/ColorDetailsCard";
import MixingFormulaCard from "./components/MixingFormulaCard";

// Dynamic canvas rendering for three highly artistic preset samples (instant loading)
const generatePresetDataUrl = (type: "fluid" | "classic" | "sunset"): string => {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 400;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  if (type === "fluid") {
    // Deep liquid color swirl gradient
    const grad1 = ctx.createLinearGradient(0, 0, 600, 400);
    grad1.addColorStop(0, "#E91E63"); // Deep Pink
    grad1.addColorStop(0.3, "#9C27B0"); // Violet
    grad1.addColorStop(0.6, "#3F51B5"); // Indigo
    grad1.addColorStop(1, "#00BCD4"); // Teal
    ctx.fillStyle = grad1;
    ctx.fillRect(0, 0, 600, 400);

    const grad2 = ctx.createRadialGradient(420, 120, 30, 420, 120, 280);
    grad2.addColorStop(0, "rgba(255, 235, 59, 0.95)"); // Citron Yellow
    grad2.addColorStop(0.5, "rgba(76, 175, 80, 0.5)"); // Viridian Green
    grad2.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad2;
    ctx.fillRect(0, 0, 600, 400);
  } else if (type === "classic") {
    // Artist wooden mixing board palette with heavy paint globs
    ctx.fillStyle = "#D7CCC8"; // Sand wood color
    ctx.fillRect(0, 0, 600, 400);

    // Soft rustic board textures
    ctx.fillStyle = "rgba(93, 64, 55, 0.08)";
    for (let i = 0; i < 400; i += 20) {
      ctx.fillRect(0, i + Math.random() * 6, 600, 1.5 + Math.random() * 2);
    }

    // Heavy paint spot 1: Deep Cobalt Blue
    let radial = ctx.createRadialGradient(160, 130, 12, 160, 130, 75);
    radial.addColorStop(0, "#0D47A1");
    radial.addColorStop(0.6, "#1E88E5");
    radial.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = radial;
    ctx.beginPath(); ctx.arc(160, 130, 75, 0, Math.PI * 2); ctx.fill();

    // Heavy paint spot 2: Cadmium Yellow Light
    radial = ctx.createRadialGradient(360, 140, 15, 360, 140, 80);
    radial.addColorStop(0, "#F57F17");
    radial.addColorStop(0.7, "#FBC02D");
    radial.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = radial;
    ctx.beginPath(); ctx.arc(360, 140, 80, 0, Math.PI * 2); ctx.fill();

    // Heavy paint spot 3: Alizarin Crimson Red
    radial = ctx.createRadialGradient(240, 260, 15, 240, 260, 90);
    radial.addColorStop(0, "#B71C1C");
    radial.addColorStop(0.6, "#E53935");
    radial.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = radial;
    ctx.beginPath(); ctx.arc(240, 260, 90, 0, Math.PI * 2); ctx.fill();

    // Heavy paint spot 4: Emerald Viridian
    radial = ctx.createRadialGradient(440, 250, 10, 440, 250, 70);
    radial.addColorStop(0, "#1B5E20");
    radial.addColorStop(0.6, "#43A047");
    radial.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = radial;
    ctx.beginPath(); ctx.arc(440, 250, 70, 0, Math.PI * 2); ctx.fill();
  } else {
    // Deep Sunset Silhouette Sky
    const sunsetGrad = ctx.createLinearGradient(0, 400, 0, 0);
    sunsetGrad.addColorStop(0, "#311B92"); // Ultra Violet
    sunsetGrad.addColorStop(0.25, "#880E4F"); // Deep Magenta
    sunsetGrad.addColorStop(0.55, "#E65100"); // Dark Orange
    sunsetGrad.addColorStop(0.8, "#FFEB3B"); // Bright Gold
    sunsetGrad.addColorStop(1, "#B3E5FC"); // Sky blue aura
    ctx.fillStyle = sunsetGrad;
    ctx.fillRect(0, 0, 600, 400);

    const sunGrad = ctx.createRadialGradient(300, 210, 0, 300, 210, 55);
    sunGrad.addColorStop(0, "#FFFFFF");
    sunGrad.addColorStop(0.3, "#FFF59D");
    sunGrad.addColorStop(1, "rgba(255, 235, 59, 0)");
    ctx.fillStyle = sunGrad;
    ctx.beginPath(); ctx.arc(300, 210, 55, 0, Math.PI * 2); ctx.fill();
  }

  return canvas.toDataURL("image/png");
};

export default function App() {
  const [activePreset, setActivePreset] = useState<"fluid" | "classic" | "sunset">("fluid");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<ColorInfo | null>(null);
  const [averageColor, setAverageColor] = useState<ColorInfo | null>(null);
  const [dominantColors, setDominantColors] = useState<ClusteringResult[]>([]);
  const [zoomDataUrl, setZoomDataUrl] = useState<string>("");
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load the initial preset image
  useEffect(() => {
    const defaultDataUrl = generatePresetDataUrl("fluid");
    setImageUrl(defaultDataUrl);
    setActivePreset("fluid");
  }, []);

  // Update light/dark mode root DOM bindings for nice system synergy
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  // Invoked when picker outputs color coordinates updates
  const handleColorSelected = (data: {
    selectedColor: ColorInfo;
    averageColor: ColorInfo;
    dominantColors: ClusteringResult[];
    zoomDataUrl: string;
  }) => {
    setSelectedColor(data.selectedColor);
    setAverageColor(data.averageColor);
    setDominantColors(data.dominantColors);
    setZoomDataUrl(data.zoomDataUrl);
  };

  // Safe file upload ingestion
  const handleUploadedFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === "string") {
        setImageUrl(result);
        setActivePreset("" as any); // Clear simple preset marker
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag and Drop implementation
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleUploadedFiles(e.dataTransfer.files);
  };

  const handleFileSelectChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleUploadedFiles(e.target.files);
  };

  // Camera snapped frame handler
  const handleCameraCapture = (capture: CaptureResult) => {
    setImageUrl(capture.imageUrl);
    setActivePreset("" as any);
    setShowCamera(false);
  };

  const loadPreset = (type: "fluid" | "classic" | "sunset") => {
    const dataUrl = generatePresetDataUrl(type);
    setImageUrl(dataUrl);
    setActivePreset(type);
  };

  // Triggered when clicking individual dominant K-means clusters to snap coordinates
  const triggerColorOverride = (hex: string) => {
    const rgb = hexToRgb(hex);
    setSelectedColor({
      hex,
      rgb,
      hsl: rgbToHsl(rgb),
      lab: rgbToLab(rgb),
    });
  };

  // Compute live paint mixture proportions for active target selection
  const mixingResult = selectedColor
    ? estimateMixingFormula(selectedColor.rgb)
    : null;

  return (
    <div className={`min-h-screen font-sans transition-colors duration-350 z-0 relative ${
      darkMode ? "bg-neutral-950 text-neutral-100" : "bg-[#f4f6fa] text-neutral-900"
    }`}>
      {/* Background radial soft ambient decorative flares to fit glassmorphism theme */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-[-1] opacity-60 dark:opacity-40">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/20 dark:bg-emerald-500/8 rounded-full blur-[140px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600/15 dark:bg-blue-600/7 rounded-full blur-[140px]"></div>
        <div className="absolute top-[25%] right-[10%] w-[40%] h-[40%] bg-amber-500/10 dark:bg-amber-500/5 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Container Wrapper */}
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 flex flex-col space-y-6 md:space-y-8">
        
        {/* Header Branding Navigation Row */}
        <header id="main-header" className="flex items-center justify-between border-b border-neutral-200/55 dark:border-white/5 pb-5">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500 text-neutral-950 rounded-2xl shadow-lg shadow-emerald-500/20">
              <Droplet className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight font-heading">
                  AI Color Mixing Assistant
                </h1>
                <span className="hidden sm:inline-block px-2.5 py-0.5 bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-[10px] font-mono font-bold rounded-full uppercase">
                  Lab Engine
                </span>
              </div>
              <p className="text-xs md:text-sm text-neutral-500 dark:text-neutral-400 font-medium">
                Photo paint scanner and subtractive mixing formulation explorer
              </p>
            </div>
          </div>

          {/* Theme custom Toggle toggle Pill */}
          <button
            id="theme-toggler"
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle visual theme mode"
            className="p-2.5 bg-white/60 dark:bg-neutral-900/60 backdrop-blur-md border border-white/30 dark:border-white/10 rounded-2xl shadow-md hover:scale-105 active:scale-95 transition-all focus:outline-none"
          >
            {darkMode ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-indigo-950" />
            )}
          </button>
        </header>

        {/* Workspace interactive Dashboard Board Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">
          
          {/* LEFT SECTION (Col Span 7): Input Media, Presets, and interactive Canvas */}
          <section id="media-and-analysis-workspace" className="lg:col-span-7 flex flex-col space-y-6">
            
            {/* Control triggers dashboard pane */}
            <div className="bg-white/55 dark:bg-neutral-900/40 backdrop-blur-xl border border-white/40 dark:border-white/5 p-5 rounded-2xl md:rounded-3xl shadow-lg space-y-4">
              <h2 className="text-xs font-bold font-mono tracking-wider uppercase text-neutral-400 dark:text-neutral-500">
                Image Source Selection
              </h2>

              {/* Upload & Camera Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Take Photo Mobile camera button */}
                <button
                  id="open-camera-modal-btn"
                  onClick={() => setShowCamera(true)}
                  className="flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-bold text-sm text-neutral-950 dark:text-neutral-950 bg-emerald-400 hover:bg-emerald-350 active:scale-98 transition shadow-lg shadow-emerald-400/20"
                >
                  <Camera className="w-4.5 h-4.5" />
                  Capture Photo
                </button>

                {/* Upload from Gallery hidden trigger */}
                <button
                  id="trigger-file-upload-btn"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-bold text-sm bg-white/40 hover:bg-white/60 text-neutral-800 dark:bg-white/5 dark:hover:bg-white/10 dark:text-neutral-200 border border-white/50 dark:border-white/5 active:scale-98 transition shadow-sm"
                >
                  <Upload className="w-4.5 h-4.5" />
                  Select File
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  id="hidden-file-picker"
                  accept="image/*"
                  onChange={handleFileSelectChange}
                  className="hidden"
                />
              </div>

              {/* Drag and Drop Zone Container */}
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragging
                    ? "border-emerald-500 bg-emerald-500/10"
                    : "border-neutral-300 dark:border-white/10 hover:border-emerald-500/50 dark:hover:border-emerald-500/30 bg-white/30 dark:bg-white/2"
                }`}
              >
                <Upload className={`w-8 h-8 mb-2 transition-transform ${isDragging ? "translate-y-[-4px] text-emerald-500" : "text-neutral-400"}`} />
                <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Drag & Drop target photo here
                </p>
                <p className="text-[10px] text-neutral-400 mt-1 font-mono">
                  PNG, JPG, or WEBP formats supported
                </p>
              </div>

              {/* Instant color sandbox Presets */}
              <div className="pt-2 border-t border-neutral-250/40 dark:border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 font-mono">
                    Instant Color Presets
                  </span>
                  <span className="text-[10px] text-neutral-400 font-mono">Tap to load sandbox</span>
                </div>
                <div id="desktop-presets-grid" className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => loadPreset("fluid")}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-semibold transition ${
                      activePreset === "fluid"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "bg-white/30 dark:bg-white/2 border-white/40 dark:border-white/5 hover:bg-white/50 dark:hover:bg-white/5"
                    }`}
                  >
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    Abstract Fluid
                  </button>
                  <button
                    onClick={() => loadPreset("classic")}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-semibold transition ${
                      activePreset === "classic"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "bg-white/30 dark:bg-white/2 border-white/40 dark:border-white/5 hover:bg-white/50 dark:hover:bg-white/5"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    Paint Palette
                  </button>
                  <button
                    onClick={() => loadPreset("sunset")}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-semibold transition ${
                      activePreset === "sunset"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-sm"
                        : "bg-white/30 dark:bg-white/2 border-white/40 dark:border-white/5 hover:bg-white/50 dark:hover:bg-white/5"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Sunset Sky
                  </button>
                </div>
              </div>
            </div>

            {/* Core Interactive Canvas segment */}
            {imageUrl && (
              <ImagePickerCanvas
                imageUrl={imageUrl}
                onColorSelected={handleColorSelected}
              />
            )}
          </section>

          {/* RIGHT SECTION (Col Span 5): Diagnostics and formulas output panels */}
          <section id="results-diagnostic-output" className="lg:col-span-5 flex flex-col space-y-6">
            
            {/* Show Results when Color is selected */}
            {selectedColor && averageColor && mixingResult ? (
              <>
                {/* 1. Color details card */}
                <ColorDetailsCard
                  selectedColor={selectedColor}
                  averageColor={averageColor}
                  dominantColors={dominantColors}
                  zoomDataUrl={zoomDataUrl}
                  onSelectColorOverride={triggerColorOverride}
                />

                {/* 2. Recipe mix and weight cards */}
                <MixingFormulaCard
                  targetHex={selectedColor.hex}
                  simulatedHex={mixingResult.simulatedColor}
                  deltaE={mixingResult.deltaE}
                  formula={mixingResult.formula}
                />
              </>
            ) : (
              /* Diagnostic pending guidance panel */
              <div id="diagnostic-onboarding" className="bg-white/55 dark:bg-neutral-900/40 backdrop-blur-xl border border-white/30 dark:border-white/5 p-8 rounded-3xl shadow-lg text-center flex flex-col items-center justify-center py-16 space-y-4">
                <div className="p-4 bg-white/40 dark:bg-white/5 rounded-2xl border border-white/65 dark:border-white/5 animate-bounce">
                  <Droplet className="w-8 h-8 text-neutral-400" />
                </div>
                <h3 className="text-lg font-bold">Awaiting Selection</h3>
                <p className="text-sm text-neutral-500 dark:text-neutral-405 leading-relaxed max-w-xs">
                  Tap anywhere on the loaded workspace canvas to start examining colors, isolating local dominant clusters, and formulating mixing recipes!
                </p>
                <div className="flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-500 bg-emerald-55/10 px-2.5 py-1 rounded-full border border-emerald-500/10">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '3s' }} /> Live calculations
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Mobile-First Floating camera scanner bottom quick-trigger */}
        <div className="fixed bottom-4 right-4 sm:hidden z-40">
          <button
            id="mobile-quick-camera"
            onClick={() => setShowCamera(true)}
            aria-label="Quick launch scanner camera video trigger"
            className="p-4 bg-emerald-400 text-neutral-950 rounded-full shadow-lg shadow-emerald-400/20 border border-emerald-300 flex items-center justify-center active:scale-90 transition-transform animate-bounce"
          >
            <Camera className="w-6 h-6" />
          </button>
        </div>

        {/* Full-width Modal Overlay for live getUserMedia Camera Scanner */}
        {showCamera && (
          <CameraFeed
            onCapture={handleCameraCapture}
            onClose={() => setShowCamera(false)}
          />
        )}

        {/* Global Footer info note */}
        <footer className="pt-6 border-t border-neutral-250/40 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 font-mono gap-4">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-neutral-400" />
            <span>Subtractive Geometric Mean Formulation (K-Means K=5) v1.0.4</span>
          </div>
          <div>
            <span>Local Time: {new Date().toLocaleDateString(undefined, { hour: 'numeric', minute: 'numeric' })}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
