import { Check, Sparkles, AlertCircle } from "lucide-react";
import { ColorInfo, ClusteringResult } from "../types";

interface ColorDetailsCardProps {
  selectedColor: ColorInfo;
  averageColor: ColorInfo;
  dominantColors: ClusteringResult[];
  zoomDataUrl: string;
  onSelectColorOverride: (colorHex: string) => void;
}

export default function ColorDetailsCard({
  selectedColor,
  averageColor,
  dominantColors,
  zoomDataUrl,
  onSelectColorOverride,
}: ColorDetailsCardProps) {
  const { hex, rgb, hsl, lab } = selectedColor;

  return (
    <div id="color-details-card" className="bg-white/55 dark:bg-neutral-900/40 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-2xl md:rounded-3xl p-5 md:p-6 shadow-lg flex flex-col space-y-6 transition-all">
      
      {/* Title block */}
      <div>
        <h3 className="text-sm font-semibold tracking-wide uppercase text-neutral-450 dark:text-neutral-500 font-mono">
          Color Diagnostic
        </h3>
        <p className="text-lg font-bold text-neutral-900 dark:text-neutral-100 tracking-tight mt-0.5">
          Analyzed Sample Details
        </p>
      </div>

      {/* Grid of zoom microscope and color overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Microscope Zoom Block */}
        <div className="flex flex-col items-center justify-center p-4 bg-white/20 dark:bg-white/2 rounded-2xl border border-white/30 dark:border-white/5">
          <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase mb-2">
            50x50 Microscope Zoom
          </span>
          {/* Zoom circle viewport */}
          <div className="relative w-28 h-28 rounded-full overflow-hidden border-4 border-white/45 dark:border-white/10 shadow-md">
            {zoomDataUrl ? (
              <img
                src={zoomDataUrl}
                alt="Microscope Zoom View"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[1.1] [image-rendering:_pixelated]"
              />
            ) : (
              <div className="w-full h-full bg-white/30 dark:bg-white/5 animate-pulse"></div>
            )}
            {/* Mesh overlay screen */}
            <div className="absolute inset-0 pointer-events-none bg-[size:4px_4px] bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-repeat"></div>
            
            {/* Center target crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-2.5 h-2.5 border-2 border-white rounded-full bg-red-500 shadow-sm"></div>
              <div className="absolute w-[1px] h-full bg-white/20"></div>
              <div className="absolute h-[1px] w-full bg-white/20"></div>
            </div>
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono mt-3 text-center">
            2,500 active pixels
          </span>
        </div>

        {/* Selected target preview details */}
        <div className="flex flex-col justify-between p-4 bg-white/20 dark:bg-white/2 rounded-2xl border border-white/30 dark:border-white/5">
          <div className="flex items-center gap-3">
            {/* Target paint circle */}
            <div
              id="selected-color-bubble"
              className="w-14 h-14 rounded-2xl shadow-sm border border-black/10 transition-all duration-300 relative group"
              style={{ backgroundColor: hex }}
            >
              <div className="absolute inset-0 bg-white/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase">
                Captured Pixel
              </span>
              <p className="text-xl font-bold font-mono text-neutral-900 dark:text-neutral-100 uppercase tracking-tight">
                {hex}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 pt-3 border-t border-neutral-250/20 dark:border-white/5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400 dark:text-neutral-500 font-mono">RGB</span>
              <span className="font-mono font-medium text-neutral-700 dark:text-neutral-300">
                {rgb.r}, {rgb.g}, {rgb.b}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400 dark:text-neutral-500 font-mono">HSL</span>
              <span className="font-mono font-medium text-neutral-700 dark:text-neutral-300">
                {hsl.h}°, {hsl.s}%, {hsl.l}%
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400 dark:text-neutral-500 font-mono">CIE L*a*b*</span>
              <span className="font-mono font-medium text-neutral-700 dark:text-neutral-300">
                {lab.l}, {lab.a}, {lab.b}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Average Color Banner */}
      <div className="flex items-center justify-between p-3.5 bg-white/35 dark:bg-white/2 border border-white/25 dark:border-white/5 rounded-xl">
        <div className="flex items-center gap-2.5">
          <div
            id="average-color-bubble"
            className="w-5 h-5 rounded-full border border-black/10"
            style={{ backgroundColor: averageColor.hex }}
          ></div>
          <span className="text-xs text-neutral-600 dark:text-neutral-300 font-medium">
            Local Average Color
          </span>
        </div>
        <span className="text-xs font-mono font-bold text-neutral-500 dark:text-neutral-400 uppercase">
          {averageColor.hex}
        </span>
      </div>

      {/* Dominant Clusters */}
      <div className="flex flex-col space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase tracking-wider">
            Dominant Clusters (K-Means)
          </span>
          <span className="text-[10px] text-emerald-500 dark:text-emerald-400 flex items-center gap-1 font-semibold px-1 rounded bg-emerald-55/10">
            <Sparkles className="w-3 h-3" /> Auto Isolated
          </span>
        </div>

        {/* Horizontal bar grid breakdown */}
        <div className="flex h-3 rounded-full overflow-hidden w-full bg-white/35 dark:bg-white/5">
          {dominantColors.map((color, idx) => (
            <div
              key={`${color.hex}-${idx}`}
              className="h-full transition-all cursor-pointer hover:brightness-110"
              style={{
                width: `${color.percentage}%`,
                backgroundColor: color.hex,
              }}
              onClick={() => onSelectColorOverride(color.hex)}
              title={`Cluster ${color.hex}: ${color.percentage}%`}
            />
          ))}
        </div>

        {/* Detailed cluster chips list */}
        <div id="dominant-chips-grid" className="grid grid-cols-1 sm:grid-cols-5 gap-2 mt-2">
          {dominantColors.map((color, idx) => {
            const isSelected = hex.toLowerCase() === color.hex.toLowerCase();
            return (
              <button
                key={`chip-${color.hex}-${idx}`}
                onClick={() => onSelectColorOverride(color.hex)}
                className={`flex sm:flex-col items-center justify-between sm:justify-center p-2.5 rounded-xl border transition-all ${
                  isSelected
                    ? "bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/50 dark:border-emerald-500/30 ring-1 ring-emerald-500"
                    : "bg-white/30 dark:bg-white/2 border-white/40 dark:border-white/5 hover:bg-white/50 dark:hover:bg-white/5"
                }`}
              >
                <div className="flex sm:flex-col items-center sm:text-center gap-2">
                  {/* color block preview */}
                  <div
                    className="w-4 h-4 sm:w-6 sm:h-6 rounded-md sm:rounded-lg border border-black/10 relative flex items-center justify-center shrink-0"
                    style={{ backgroundColor: color.hex }}
                  >
                    {isSelected && (
                      <Check className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-white bg-black/40 rounded-full" />
                    )}
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-[10px] font-mono font-bold text-neutral-800 dark:text-neutral-200">
                      {color.hex}
                    </span>
                    <span className="text-[9px] text-neutral-500 font-mono text-left sm:text-center">
                      Cluster {idx + 1}
                    </span>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-neutral-900 dark:text-neutral-100 mt-0 sm:mt-1">
                  {color.percentage}%
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 mt-2 p-2.5 bg-white/35 dark:bg-white/2 rounded-xl border border-white/30 dark:border-white/5">
          <AlertCircle className="w-3.5 h-3.5 text-neutral-405 shrink-0" />
          <span className="text-[10px] text-neutral-500 dark:text-neutral-400 leading-tight">
            Pro tip: Tap any dominant cluster box above to snap your recipe mix target to that exact color vector!
          </span>
        </div>
      </div>
    </div>
  );
}
