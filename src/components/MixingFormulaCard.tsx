import { useState } from "react";
import { Sliders, Scale, Calculator, Info, Sparkles } from "lucide-react";
import { MixtureRatio, RGB } from "../types";

interface MixingFormulaCardProps {
  targetHex: string;
  simulatedHex: string;
  deltaE: number;
  formula: MixtureRatio[];
}

export default function MixingFormulaCard({
  targetHex,
  simulatedHex,
  deltaE,
  formula,
}: MixingFormulaCardProps) {
  const [batchWeight, setBatchWeight] = useState<number>(5.0);
  const [weightUnit, setWeightUnit] = useState<"kg" | "g">("kg");

  // Determine standard human-readable accuracy labels based on deltaE thresholds
  const getMatchQuality = (de: number) => {
    if (de <= 1.0) {
      return {
        label: "Perfect (Indistinguishable)",
        color: "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
        description: "Perfect pigment match. Indistinguishable to standard human receptors.",
      };
    } else if (de <= 2.2) {
      return {
        label: "Excellent Match",
        color: "text-teal-700 dark:text-teal-400 bg-teal-500/10 border-teal-500/20",
        description: "Virtually identical. Only highly trained lab technicians would notice any deviation.",
      };
    } else if (de <= 5.0) {
      return {
        label: "Very Close Match",
        color: "text-emerald-800 dark:text-emerald-400/80 bg-emerald-500/8 border-emerald-500/10",
        description: "A highly satisfactory match suitable for most physical paint operations.",
      };
    } else if (de <= 10.0) {
      return {
        label: "Good Approximation",
        color: "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
        description: "Standard industrial recipe balance. Minor shade variance might be present.",
      };
    } else {
      return {
        label: "Approximated Blend",
        color: "text-amber-800 dark:text-amber-500/80 bg-amber-500/5 border-amber-500/10",
        description: "Our algorithm mapped the closest possible coordinates within the 6 boundary pigments.",
      };
    }
  };

  const matchQuality = getMatchQuality(deltaE);

  return (
    <div id="mixing-formula-card" className="bg-white/55 dark:bg-neutral-900/40 backdrop-blur-xl border border-white/40 dark:border-white/5 rounded-2xl md:rounded-3xl p-5 md:p-6 shadow-lg flex flex-col space-y-6 transition-all">
      
      {/* Cards title */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-wide uppercase text-neutral-400 dark:text-neutral-500 font-mono">
            Mixing Engine
          </h3>
          <p className="text-lg font-bold text-neutral-900 dark:text-neutral-100 tracking-tight mt-0.5">
            Suggested Pigment Formula
          </p>
        </div>
        <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-455 p-2.5 rounded-2xl border border-emerald-500/15 animate-pulse">
          <Sparkles className="w-5 h-5" />
        </div>
      </div>

      {/* Side-by-side color matching comparisons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Target vs Simulation Swatches */}
        <div className="flex flex-col space-y-2 p-4 bg-white/20 dark:bg-white/2 rounded-2xl border border-white/30 dark:border-white/5">
          <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase">
            Color Spectrum Comparison
          </span>
          <div className="flex h-16 rounded-xl overflow-hidden shadow-inner border border-white/35 dark:border-white/10">
            {/* Target paint block */}
            <div className="flex-1 flex flex-col justify-end p-2 relative" style={{ backgroundColor: targetHex }}>
              <span className="text-[9px] font-bold text-white bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm self-start font-mono">
                TARGET
              </span>
            </div>
            {/* Simulated mixing paint block */}
            <div className="flex-1 flex flex-col justify-end p-2 relative" style={{ backgroundColor: simulatedHex }}>
              <span className="text-[9px] font-bold text-white bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm self-start font-mono">
                SIMULATE
              </span>
            </div>
          </div>
          <div className="flex justify-between text-xs text-neutral-500 pt-1">
            <span className="font-mono uppercase">{targetHex}</span>
            <span className="font-mono uppercase">{simulatedHex}</span>
          </div>
        </div>

        {/* Delta E metric indicator */}
        <div className="flex flex-col justify-between p-4 bg-white/20 dark:bg-white/2 rounded-2xl border border-white/30 dark:border-white/5">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase">
                Delta E Distance (CIE76)
              </span>
              <p className="text-2xl font-bold text-neutral-900 dark:text-neutral-200 tracking-tight font-mono mt-0.5">
                {deltaE.toFixed(2)}
              </p>
            </div>
            <span className={`text-[10px] sm:text-xs font-bold px-2 py-1 rounded-lg border leading-none shrink-0 ${matchQuality.color}`}>
              {matchQuality.label}
            </span>
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-normal mt-2">
            {matchQuality.description}
          </p>
        </div>
      </div>

      {/* Recipe Proportions Progress Column */}
      <div className="space-y-3 pt-2">
        <h4 className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 font-mono uppercase">
          Pigment Ratios
        </h4>
        <div className="space-y-3.5">
          {formula.map((pigment, idx) => {
            const percentage = pigment.ratio * 100;
            return (
              <div key={`${pigment.pigmentName}-${idx}`} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    {/* Tiny visual pigment chip */}
                    <div
                      className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-sm"
                      style={{ backgroundColor: pigment.hex }}
                    ></div>
                    <span className="font-medium text-neutral-800 dark:text-neutral-200">
                      {pigment.pigmentName}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100 bg-white/55 dark:bg-neutral-950 px-2 py-0.5 rounded-lg border border-white/35 dark:border-white/5">
                    {percentage.toFixed(1)}%
                  </span>
                </div>
                {/* Ratio bar line slider representation */}
                <div className="h-2 rounded-full w-full bg-white/40 dark:bg-white/5 overflow-hidden border border-white/40 dark:border-white/5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      backgroundColor: pigment.hex,
                      width: `${percentage}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weight Production Calculator Component */}
      <div id="recipe-weight-calculator" className="bg-white/25 dark:bg-neutral-950/20 border border-white/30 dark:border-white/5 rounded-2xl p-4 md:p-5 flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-450" />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-mono">
              Batch Weight Scaler
            </span>
          </div>
          {/* Unit Toggle pills */}
          <div className="flex items-center p-0.5 bg-white/40 dark:bg-neutral-950/40 rounded-lg border border-white/35 dark:border-white/5">
            <button
              onClick={() => setWeightUnit("kg")}
              className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md transition ${
                weightUnit === "kg"
                  ? "bg-white dark:bg-neutral-800 shadow-sm text-neutral-800 dark:text-neutral-200 border border-neutral-200/45 dark:border-neutral-700"
                  : "text-neutral-450 hover:text-neutral-550 dark:text-neutral-500"
              }`}
            >
              kg
            </button>
            <button
              onClick={() => setWeightUnit("g")}
              className={`px-2.5 py-1 text-xs font-mono font-bold rounded-md transition ${
                weightUnit === "g"
                  ? "bg-white dark:bg-neutral-800 shadow-sm text-neutral-800 dark:text-neutral-200 border border-neutral-200/45 dark:border-neutral-700"
                  : "text-neutral-450 hover:text-neutral-550 dark:text-neutral-500"
              }`}
            >
              g
            </button>
          </div>
        </div>

        {/* Interactive weight fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          {/* Numeric Weight input label */}
          <div className="sm:col-span-1">
            <label htmlFor="batch-weight-input" className="block text-[11px] font-semibold text-neutral-400 font-mono uppercase mb-1">
              Target Weight ({weightUnit})
            </label>
            <div className="relative">
              <input
                id="batch-weight-input"
                type="number"
                min="0.001"
                step="0.1"
                value={batchWeight || ""}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setBatchWeight(isNaN(val) ? 0 : val);
                }}
                className="w-full bg-white/60 dark:bg-neutral-900/60 border border-white/45 dark:border-white/10 rounded-xl px-3 py-2 text-sm font-mono font-bold text-neutral-800 dark:text-neutral-100 outline-none focus:ring-1 focus:ring-emerald-500 shadow-sm"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-405 font-mono uppercase">
                {weightUnit}
              </span>
            </div>
          </div>

          {/* Quick Slider control panel */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between pointer-events-none mb-1">
              <span className="text-[10px] text-neutral-400 font-mono">0.1</span>
              <span className="text-[10px] text-neutral-400 font-mono">
                Slide to scale batch size
              </span>
              <span className="text-[10px] text-neutral-400 font-mono">
                {weightUnit === "kg" ? "50" : "1000"}
              </span>
            </div>
            <input
              id="batch-weight-range-slider"
              type="range"
              min={weightUnit === "kg" ? "0.1" : "10"}
              max={weightUnit === "kg" ? "50" : "1000"}
              step={weightUnit === "kg" ? "0.1" : "10"}
              value={batchWeight}
              onChange={(e) => setBatchWeight(parseFloat(e.target.value))}
              aria-label="Adjust target mixing batch weight scale proportion"
              className="w-full h-1.5 bg-white/35 dark:bg-white/5 rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>
        </div>

        {/* Calculated actual recipe outputs */}
        <div className="pt-2 border-t border-white/35 dark:border-white/5">
          <div className="flex justify-between items-center text-[11px] font-bold text-neutral-400 font-mono uppercase mb-3">
            <span>Pigment breakdown Recipe</span>
            <span className="text-neutral-500 dark:text-neutral-400 font-bold">For {batchWeight} {weightUnit}</span>
          </div>

          <div id="recipe-weights-output" className="space-y-2">
            {formula.map((pigment, idx) => {
              const actualWeight = pigment.ratio * batchWeight;
              return (
                <div
                  key={`weight-${pigment.pigmentName}-${idx}`}
                  className="flex items-center justify-between p-2.5 bg-white/40 dark:bg-white/2 border border-white/30 dark:border-white/5 rounded-xl"
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full border border-black/10"
                      style={{ backgroundColor: pigment.hex }}
                    ></div>
                    <span className="text-xs font-semibold text-neutral-850 dark:text-neutral-200">
                      {pigment.pigmentName}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs text-neutral-450 dark:text-neutral-400">
                      ({(pigment.ratio * 100).toFixed(1)}%) =
                    </span>
                    <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
                      {actualWeight.toFixed(weightUnit === "kg" ? 3 : 1)}
                    </span>
                    <span className="font-mono text-xs font-bold text-neutral-450 dark:text-neutral-400 uppercase">
                      {weightUnit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quality matching recommendation info note */}
        <div className="flex items-start gap-2 p-2.5 bg-white/35 dark:bg-white/2 rounded-xl border border-white/30 dark:border-white/5 text-[10px] text-neutral-500 dark:text-neutral-400">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-neutral-450" />
          <p className="leading-tight">
            Use high-grade fluid colorants or powder pigments representing Yellow (Cadmium), Blue (Cobalt/Phthalo), Green (Phthalo), Red (Cadmium), Titanium White and Carbon Black for optimal real world convergence.
          </p>
        </div>
      </div>
    </div>
  );
}
