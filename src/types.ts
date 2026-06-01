export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface LAB {
  l: number;
  a: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface ColorInfo {
  hex: string;
  rgb: RGB;
  hsl: HSL;
  lab: LAB;
}

export interface BasePigment {
  name: string;
  hex: string;
  rgb: RGB;
  lab: LAB;
  textCol: string; // for rendering text in UI on this background
}

export interface MixtureRatio {
  pigmentName: string;
  ratio: number;    // between 0 and 1
  hex: string;
}

export interface ClusteringResult {
  hex: string;
  rgb: RGB;
  percentage: number;
}

export interface CaptureResult {
  imageUrl: string;
  width: number;
  height: number;
}
