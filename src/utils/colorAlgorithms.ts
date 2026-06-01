import { RGB, LAB, HSL, BasePigment, MixtureRatio, ClusteringResult, ColorInfo } from "../types";

export function hexToRgb(hex: string): RGB {
  const stripped = hex.replace(/^#/, "");
  const bigint = parseInt(stripped, 16);
  if (stripped.length === 3) {
    const r = ((bigint >> 8) & 0xf) * 17;
    const g = ((bigint >> 4) & 0xf) * 17;
    const b = (bigint & 0xf) * 17;
    return { r, g, b };
  }
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return { r, g, b };
}

export function rgbToHex(rgb: RGB): string {
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  const r = clamp(rgb.r).toString(16).padStart(2, "0");
  const g = clamp(rgb.g).toString(16).padStart(2, "0");
  const b = clamp(rgb.b).toString(16).padStart(2, "0");
  return `#${r}${g}${b}`.toUpperCase();
}

export function rgbToHsl(rgb: RGB): HSL {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function rgbToLab(rgb: RGB): LAB {
  // 1. Transform sRGB to linear RGB
  let r = rgb.r / 255;
  let g = rgb.g / 255;
  let b = rgb.b / 255;

  r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
  g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
  b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;

  // 2. Coordinate mapping to XYZ space (D65 primary illuminant)
  const x = r * 0.4124 + g * 0.3576 + b * 0.1805;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = r * 0.0193 + g * 0.1192 + b * 0.9505;

  // 3. XYZ map to standard LAB space (using standard illuminant white point normalization D65)
  const xn = 0.95047;
  const yn = 1.00000;
  const zn = 1.08883;

  const fx = f(x / xn);
  const fy = f(y / yn);
  const fz = f(z / zn);

  const lValue = 116 * fy - 16;
  const aValue = 500 * (fx - fy);
  const bValue = 200 * (fy - fz);

  return {
    l: Math.round(lValue * 100) / 100,
    a: Math.round(aValue * 100) / 100,
    b: Math.round(bValue * 100) / 100,
  };
}

function f(t: number): number {
  return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116;
}

export function getDeltaE(lab1: LAB, lab2: LAB): number {
  const dl = lab1.l - lab2.l;
  const da = lab1.a - lab2.a;
  const db = lab1.b - lab2.b;
  return Math.sqrt(dl * dl + da * da + db * db);
}

// Define realistic, premium pigment bases (with text and background mappings)
export const BASE_PIGMENTS: BasePigment[] = [
  { name: "Green", hex: "#2E7D32", rgb: { r: 46, g: 125, b: 50 }, lab: { l: 45.41, a: -41.25, b: 31.81 }, textCol: "#FFFFFF" },
  { name: "Blue", hex: "#1565C0", rgb: { r: 21, g: 101, b: 192 }, lab: { l: 42.12, a: 5.61, b: -55.61 }, textCol: "#FFFFFF" },
  { name: "Yellow", hex: "#FBC02D", rgb: { r: 251, g: 192, b: 45 }, lab: { l: 80.24, a: 7.21, b: 76.51 }, textCol: "#1A1A1A" },
  { name: "Red", hex: "#C62828", rgb: { r: 198, g: 40, b: 40 }, lab: { l: 37.89, a: 59.81, b: 38.25 }, textCol: "#FFFFFF" },
  { name: "Black", hex: "#1E1E1E", rgb: { r: 30, g: 30, b: 30 }, lab: { l: 11.51, a: 0.0, b: 0.0 }, textCol: "#FFFFFF" },
  { name: "White", hex: "#F5F5F5", rgb: { r: 245, g: 245, b: 245 }, lab: { l: 96.42, a: 0.0, b: 0.0 }, textCol: "#1A1A1A" },
];

/**
 * Subtractive Color Mixing Simulation
 * Uses weighted geometric mean of reflectances.
 * This is an excellent closed-form approximation of the physical pigment mixing process:
 * e.g., Yellow * Blue produces Green, Red * Yellow produces fine Orange.
 */
export function simulateMix(weights: number[]): RGB {
  let logR = 0;
  let logG = 0;
  let logB = 0;

  for (let i = 0; i < BASE_PIGMENTS.length; i++) {
    const w = weights[i];
    const p = BASE_PIGMENTS[i].rgb;
    // Normalized to 0.01 - 1.0, protecting from zero logarithms
    const pr = Math.max(0.01, p.r / 255.0);
    const pg = Math.max(0.01, p.g / 255.0);
    const pb = Math.max(0.01, p.b / 255.0);

    logR += w * Math.log(pr);
    logG += w * Math.log(pg);
    logB += w * Math.log(pb);
  }

  return {
    r: Math.round(Math.exp(logR) * 255),
    g: Math.round(Math.exp(logG) * 255),
    b: Math.round(Math.exp(logB) * 255),
  };
}

/**
 * Solves the optimal mix of pigments to match a target color.
 * Uses a Monte Carlo guided Simulated Annealing optimizer.
 * Runs 10 starts with 800 cooling iterations each to guarantee high precision of color approximation.
 */
export function estimateMixingFormula(target: RGB): {
  formula: MixtureRatio[];
  simulatedColor: string;
  deltaE: number;
} {
  const targetLab = rgbToLab(target);
  let bestWeights = [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6];
  let bestDeltaE = Infinity;

  const evaluate = (w: number[]) => {
    const mixedRgb = simulateMix(w);
    const mixedLab = rgbToLab(mixedRgb);
    return getDeltaE(targetLab, mixedLab);
  };

  const starts = 10;
  const iterations = 800;

  for (let s = 0; s < starts; s++) {
    let currentWeights: number[];

    if (s === 0) {
      currentWeights = [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6];
    } else if (s === 1) {
      // Create starting seed based on direct pigment RGB similarities
      const raw = BASE_PIGMENTS.map((p) => {
        const diffR = Math.abs(p.rgb.r - target.r);
        const diffG = Math.abs(p.rgb.g - target.g);
        const diffB = Math.abs(p.rgb.b - target.b);
        return Math.max(0.001, 765 - (diffR + diffG + diffB)); // inverse difference
      });
      const sum = raw.reduce((a, b) => a + b, 0);
      currentWeights = raw.map((v) => v / sum);
    } else {
      // Uniform random vectors normalized to 1.0 sum
      const rands = Array.from({ length: 6 }, () => Math.random());
      const sum = rands.reduce((a, b) => a + b, 0);
      currentWeights = rands.map((v) => v / sum);
    }

    let currentDeltaE = evaluate(currentWeights);
    if (currentDeltaE < bestDeltaE) {
      bestDeltaE = currentDeltaE;
      bestWeights = [...currentWeights];
    }

    // Cooling cycle
    let temp = 0.6;
    for (let iter = 0; iter < iterations; iter++) {
      const idx1 = Math.floor(Math.random() * 6);
      const idx2 = Math.floor(Math.random() * 6);
      if (idx1 === idx2) continue;

      const mutated = [...currentWeights];
      const step = Math.random() * temp * 0.12;

      if (mutated[idx1] >= step) {
        mutated[idx1] -= step;
        mutated[idx2] += step;

        const mutatedDeltaE = evaluate(mutated);
        if (mutatedDeltaE < currentDeltaE) {
          currentDeltaE = mutatedDeltaE;
          currentWeights = mutated;

          if (mutatedDeltaE < bestDeltaE) {
            bestDeltaE = mutatedDeltaE;
            bestWeights = [...mutated];
          }
        }
      }
      temp *= 0.994; // cool down
    }
  }

  // Filter out microscopic traces (< 1%) and clean the recipe for real work
  const rawRatio = bestWeights.map((w, idx) => ({
    pigmentName: BASE_PIGMENTS[idx].name,
    hex: BASE_PIGMENTS[idx].hex,
    ratio: Math.max(0, w),
  }));

  const scaleSum = rawRatio.reduce((acc, c) => acc + c.ratio, 0);
  let calibrated = rawRatio.map((p) => ({
    ...p,
    ratio: scaleSum > 0 ? p.ratio / scaleSum : 0,
  }));

  // Disregard trace items under 1% for cleaner user outcomes
  const minPercentCutoff = 0.01;
  let filters = calibrated.filter((p) => p.ratio >= minPercentCutoff);
  if (filters.length === 0) {
    filters = calibrated;
  }

  const cleanSum = filters.reduce((acc, c) => acc + c.ratio, 0);
  const finalFormula = filters.map((p) => ({
    pigmentName: p.pigmentName,
    hex: p.hex,
    ratio: cleanSum > 0 ? p.ratio / cleanSum : 0,
  }));

  finalFormula.sort((a, b) => b.ratio - a.ratio);

  // Compute final representation color
  const optWeights = BASE_PIGMENTS.map((p) => {
    const matched = finalFormula.find((f) => f.pigmentName === p.name);
    return matched ? matched.ratio : 0;
  });

  const finalSimulatedColor = rgbToHex(simulateMix(optWeights));

  return {
    formula: finalFormula,
    simulatedColor: finalSimulatedColor,
    deltaE: bestDeltaE,
  };
}

/**
 * Runs K-Means Clustering for detecting local dominant colors and their percentages
 */
export function runKMeans(pixels: RGB[], k: number = 5): ClusteringResult[] {
  if (pixels.length === 0) return [];

  // Initialize centroids by choosing distinct distributed pixel samples
  const centroids: RGB[] = [];
  const step = Math.max(1, Math.floor(pixels.length / k));
  for (let i = 0; i < k; i++) {
    centroids.push({ ...pixels[Math.min(pixels.length - 1, i * step)] });
  }

  const pixelLabels = new Int32Array(pixels.length);
  let isChanged = true;
  let iterations = 0;
  const maxLoops = 15;

  while (isChanged && iterations < maxLoops) {
    isChanged = false;
    iterations++;

    // Assignment Phase
    for (let pIdx = 0; pIdx < pixels.length; pIdx++) {
      const p = pixels[pIdx];
      let shortestDist = Infinity;
      let clusterIdx = 0;

      for (let cIdx = 0; cIdx < k; cIdx++) {
        const c = centroids[cIdx];
        const dr = p.r - c.r;
        const dg = p.g - c.g;
        const db = p.b - c.b;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq < shortestDist) {
          shortestDist = distSq;
          clusterIdx = cIdx;
        }
      }

      if (pixelLabels[pIdx] !== clusterIdx) {
        pixelLabels[pIdx] = clusterIdx;
        isChanged = true;
      }
    }

    if (!isChanged) break;

    // Update Phase
    const sumRed = new Float64Array(k);
    const sumGreen = new Float64Array(k);
    const sumBlue = new Float64Array(k);
    const clusterPixelCount = new Int32Array(k);

    for (let pIdx = 0; pIdx < pixels.length; pIdx++) {
      const p = pixels[pIdx];
      const lbl = pixelLabels[pIdx];
      sumRed[lbl] += p.r;
      sumGreen[lbl] += p.g;
      sumBlue[lbl] += p.b;
      clusterPixelCount[lbl]++;
    }

    for (let cIdx = 0; cIdx < k; cIdx++) {
      if (clusterPixelCount[cIdx] > 0) {
        centroids[cIdx] = {
          r: Math.round(sumRed[cIdx] / clusterPixelCount[cIdx]),
          g: Math.round(sumGreen[cIdx] / clusterPixelCount[cIdx]),
          b: Math.round(sumBlue[cIdx] / clusterPixelCount[cIdx]),
        };
      }
    }
  }

  // Calculate cluster strengths
  const clusterCounts = new Int32Array(k);
  for (let pIdx = 0; pIdx < pixels.length; pIdx++) {
    clusterCounts[pixelLabels[pIdx]]++;
  }

  const results: ClusteringResult[] = [];
  const totalPixelsCount = pixels.length;

  for (let cIdx = 0; cIdx < k; cIdx++) {
    if (clusterCounts[cIdx] > 0) {
      const rgb = centroids[cIdx];
      const hex = rgbToHex(rgb);
      const percentage = Math.round((clusterCounts[cIdx] / totalPixelsCount) * 100);
      results.push({
        hex,
        rgb,
        percentage,
      });
    }
  }

  // Order descending by coverage percentage
  results.sort((a, b) => b.percentage - a.percentage);

  return results;
}
