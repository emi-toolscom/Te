import React, { useEffect, useRef, useState } from "react";
import { Sliders, Eye, RefreshCw } from "lucide-react";
import { RGB, ClusteringResult, ColorInfo } from "../types";
import {
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  rgbToLab,
  runKMeans,
} from "../utils/colorAlgorithms";

interface ImagePickerCanvasProps {
  imageUrl: string;
  onColorSelected: (info: {
    selectedColor: ColorInfo;
    averageColor: ColorInfo;
    dominantColors: ClusteringResult[];
    zoomDataUrl: string; // cropped 50x50 image at actual zoom scale for premium UI box
  }) => void;
}

export default function ImagePickerCanvas({ imageUrl, onColorSelected }: ImagePickerCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Position of crosshair as percentage of canvas display size (0-100)
  const [crosshair, setCrosshair] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [naturalDimensions, setNaturalDimensions] = useState({ width: 0, height: 0 });
  const [isLoaded, setIsLoaded] = useState(false);

  // Load image once on update
  useEffect(() => {
    setIsLoaded(false);
    const img = new Image();
    img.src = imageUrl;
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageRef.current = img;
      setNaturalDimensions({ width: img.width, height: img.height });
      setIsLoaded(true);
    };
  }, [imageUrl]);

  // Redraw image onto canvas whenever natural dimensions change
  useEffect(() => {
    if (!isLoaded || !imageRef.current || !canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const img = imageRef.current;
    const container = containerRef.current;

    // We make canvas internal resolution match the image exactly
    canvas.width = img.width;
    canvas.height = img.height;

    // Draw full image
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Run initial capture at center coordinate
    triggerColorCheck(img.width / 2, img.height / 2);
    setCrosshair({ x: 50, y: 50 });
  }, [isLoaded, naturalDimensions]);

  // Performs pixel color sampling and analysis
  const triggerColorCheck = (xImg: number, yImg: number) => {
    if (!canvasRef.current || !isLoaded) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    // Clamp coordinates safely within canvas boundary
    const x = Math.max(0, Math.min(canvas.width - 1, Math.round(xImg)));
    const y = Math.max(0, Math.min(canvas.height - 1, Math.round(yImg)));

    // 1. Core single pixel capture
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const selectedRgb: RGB = { r: pixel[0], g: pixel[1], b: pixel[2] };
    const selectedHex = rgbToHex(selectedRgb);
    const selectedHsl = rgbToHsl(selectedRgb);
    const selectedLab = rgbToLab(selectedRgb);

    // 2. 50x50 neighborhood area extract
    const neighborhoodRadius = 25;
    const startX = Math.max(0, x - neighborhoodRadius);
    const startY = Math.max(0, y - neighborhoodRadius);
    const endX = Math.min(canvas.width, x + neighborhoodRadius);
    const endY = Math.min(canvas.height, y + neighborhoodRadius);
    const boxWidth = endX - startX;
    const boxHeight = endY - startY;

    if (boxWidth <= 0 || boxHeight <= 0) return;

    const areaData = ctx.getImageData(startX, startY, boxWidth, boxHeight);
    const data = areaData.data;

    // We collect all valid RGB coordinates inside the cropped frame
    const blockPixelsList: RGB[] = [];
    let sumR = 0, sumG = 0, sumB = 0;
    const totalPixelsInBox = boxWidth * boxHeight;

    for (let i = 0; i < data.length; i += 4) {
      const pr = data[i];
      const pg = data[i + 1];
      const pb = data[i + 2];

      blockPixelsList.push({ r: pr, g: pg, b: pb });
      sumR += pr;
      sumG += pg;
      sumB += pb;
    }

    // 3. Area Average Calculation
    const averageRgb: RGB = {
      r: Math.round(sumR / totalPixelsInBox),
      g: Math.round(sumG / totalPixelsInBox),
      b: Math.round(sumB / totalPixelsInBox),
    };
    const averageHex = rgbToHex(averageRgb);

    // 4. Run cluster grouping algorithms (K-Means with K=5)
    // We downsample block to 625 pixels if it is full size for seamless rendering speeds
    let samplePixels = blockPixelsList;
    if (blockPixelsList.length > 500) {
      samplePixels = [];
      const step = Math.ceil(blockPixelsList.length / 500);
      for (let sIdx = 0; sIdx < blockPixelsList.length; sIdx += step) {
        samplePixels.push(blockPixelsList[sIdx]);
      }
    }
    const dominantColors = runKMeans(samplePixels, 5);

    // 5. Generate high-resolution zoom frame URL
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = boxWidth;
    tempCanvas.height = boxHeight;
    const tCtx = tempCanvas.getContext("2d");
    if (tCtx) {
      tCtx.putImageData(areaData, 0, 0);
    }
    const zoomDataUrl = tempCanvas.toDataURL("image/png");

    onColorSelected({
      selectedColor: {
        hex: selectedHex,
        rgb: selectedRgb,
        hsl: selectedHsl,
        lab: selectedLab,
      },
      averageColor: {
        hex: averageHex,
        rgb: averageRgb,
        hsl: rgbToHsl(averageRgb),
        lab: rgbToLab(averageRgb),
      },
      dominantColors,
      zoomDataUrl,
    });
  };

  // Handles click/touch coordinates
  const handlePointerInteraction = (clientX: number, clientY: number) => {
    if (!canvasRef.current || !isLoaded) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    // Mouse coordinates relative to displayed canvas box
    const xCanvas = clientX - rect.left;
    const yCanvas = clientY - rect.top;

    // Convert display coordinate to 0-100 percentage
    const pctX = (xCanvas / rect.width) * 100;
    const pctY = (yCanvas / rect.height) * 100;

    // Clamp coordinates
    const clampedPctX = Math.max(0, Math.min(100, pctX));
    const clampedPctY = Math.max(0, Math.min(100, pctY));

    setCrosshair({ x: clampedPctX, y: clampedPctY });

    // Map display coordinate to original canvas image resolution
    const imgX = (clampedPctX / 100) * canvas.width;
    const imgY = (clampedPctY / 100) * canvas.height;

    triggerColorCheck(imgX, imgY);
  };

  const onCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    handlePointerInteraction(e.clientX, e.clientY);
  };

  const onCanvasTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 0) return;
    // Prevent document scrolling while choosing color
    e.preventDefault();
    handlePointerInteraction(e.touches[0].clientX, e.touches[0].clientY);
  };

  return (
    <div className="flex flex-col space-y-3">
      {/* Instructions header banner */}
      <div className="flex items-center justify-between text-xs text-neutral-400 font-mono px-1">
        <span className="flex items-center gap-1.5 bg-white/45 dark:bg-white/2 backdrop-blur-md px-2.5 py-1 rounded-md text-neutral-600 dark:text-neutral-400 border border-white/45 dark:border-white/5 shadow-sm">
          <Eye className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
          Tap any area to scan color
        </span>
        <span className="text-neutral-500 hidden sm:inline">
          Img: {naturalDimensions.width}x{naturalDimensions.height} px
        </span>
      </div>

      {/* Main Image Container Screen */}
      <div
        id="image-interact-container"
        ref={containerRef}
        className="relative bg-white/35 dark:bg-neutral-900/40 backdrop-blur-xl rounded-2xl md:rounded-3xl shadow-lg border border-white/40 dark:border-white/5 overflow-hidden flex items-center justify-center p-2 min-h-[300px] md:min-h-[420px] transition-all"
      >
        {!isLoaded && (
          <div id="image-picker-spinner-animate-pulse" className="flex flex-col items-center justify-center py-12 space-y-3 animate-pulse">
            <RefreshCw className="w-8 h-8 text-emerald-500 animate-spin" />
            <p className="text-sm text-neutral-400 font-mono">Mounting canvas image matrices...</p>
          </div>
        )}

        {/* Interactive Workspace Area */}
        <div
          className={`relative max-w-full cursor-crosshair select-none overflow-hidden transition-opacity duration-300 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
          onClick={onCanvasClick}
          onTouchStart={onCanvasClick}
          onTouchMove={onCanvasTouchMove}
          style={{ touchAction: "none" }}
        >
          {/* Target Canvas Element */}
          <canvas
            id="picker-canvas"
            ref={canvasRef}
            className="block max-w-full h-auto rounded-xl object-contain shadow-inner max-h-[500px]"
          />

          {/* Floating Absolute Crosshair Overlay */}
          {isLoaded && (
            <div
              id="canvas-cursor-crosshair"
              className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
              style={{
                left: `${crosshair.x}%`,
                top: `${crosshair.y}%`,
              }}
            >
              {/* Outer Focus circle selector */}
              <div className="w-9 h-9 border-2 border-white rounded-full shadow-[0_0_8px_rgba(0,0,0,0.5)] flex items-center justify-center bg-black/10">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full border border-white"></div>
              </div>

              {/* Coordinate axis guide lines */}
              <div className="absolute w-[1px] h-10 bg-white/60 shadow-[0_0_3px_black]"></div>
              <div className="absolute h-[1px] w-10 bg-white/60 shadow-[0_0_3px_black]"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
