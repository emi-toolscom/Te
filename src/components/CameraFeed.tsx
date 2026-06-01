import { useState, useRef, useEffect } from "react";
import { Camera, RotateCw, X, AlertTriangle } from "lucide-react";
import { CaptureResult } from "../types";

interface CameraFeedProps {
  onCapture: (res: CaptureResult) => void;
  onClose: () => void;
}

export default function CameraFeed({ onCapture, onClose }: CameraFeedProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [isLoading, setIsLoading] = useState(true);

  // Starts the camera preview with current facing mode
  const startCamera = async () => {
    setIsLoading(true);
    setError(null);

    // Stop existing stream if any
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        videoRef.current.play().catch((err) => {
          console.error("Video play failed:", err);
        });
      }
      setIsLoading(false);
    } catch (err: any) {
      console.error("Camera capture error:", err);
      // Fallback if environment back-camera is unavailable or invalid
      if (facingMode === "environment") {
        setFacingMode("user");
      } else {
        setError(
          "Could not access camera. Please allow camera permissions or try uploading an image from your gallery instead."
        );
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      // Clean up camera stream on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  // Captures the current frame of the video
  const captureFrame = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    const videoWidth = video.videoWidth || 640;
    const videoHeight = video.videoHeight || 480;

    canvas.width = videoWidth;
    canvas.height = videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Direct reflection for user facing camera so photo isn't mirrored confusingly
    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }

    ctx.drawImage(video, 0, 0, videoWidth, videoHeight);
    const imageUrl = canvas.toDataURL("image/jpeg", 0.92);

    onCapture({
      imageUrl,
      width: videoWidth,
      height: videoHeight,
    });
  };

  const toggleCameraFacing = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  return (
    <div id="camera-modal-overlay" className="fixed inset-0 z-50 flex flex-col justify-between bg-black text-white p-4">
      {/* Top Header */}
      <div className="flex items-center justify-between z-10">
        <h3 className="text-lg font-medium tracking-tight">Scanner Camera</h3>
        <button
          id="close-camera-btn"
          aria-label="Close camera modal"
          onClick={onClose}
          className="p-2 bg-neutral-900/80 hover:bg-neutral-800 text-white rounded-full transition-colors border border-neutral-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Preview Screen */}
      <div className="relative flex-1 my-4 rounded-3xl overflow-hidden bg-neutral-950 flex items-center justify-center border border-neutral-800">
        {isLoading && (
          <div id="camera-loading-indicator" className="absolute inset-0 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-neutral-400 font-medium">Powering camera lens...</p>
          </div>
        )}

        {error ? (
          <div id="camera-error-view" className="p-6 max-w-sm flex flex-col items-center text-center space-y-4">
            <div className="p-4 bg-rose-500/15 text-rose-500 rounded-full">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <p className="text-neutral-300 font-medium">{error}</p>
            <button
              id="camera-error-close-btn"
              onClick={onClose}
              className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-xl text-sm font-semibold transition"
            >
              Back to Dashboard
            </button>
          </div>
        ) : (
          <video
            id="camera-live-video"
            ref={videoRef}
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              facingMode === "user" ? "-scale-x-100" : ""
            } ${isLoading ? "opacity-0" : "opacity-100"}`}
            playsInline
            muted
          />
        )}

        {/* Framing Guide Grid Overlay */}
        {!isLoading && !error && (
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
            <div className="w-full flex justify-between">
              <div className="w-6 h-6 border-t-2 border-l-2 border-emerald-500/70"></div>
              <div className="w-6 h-6 border-t-2 border-r-2 border-emerald-500/70"></div>
            </div>
            <div className="text-center">
              <p className="inline-block px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-xs text-neutral-300 border border-white/5">
                Center paint target object for capturing color accuracy
              </p>
            </div>
            <div className="w-full flex justify-between">
              <div className="w-6 h-6 border-b-2 border-l-2 border-emerald-500/70"></div>
              <div className="w-6 h-6 border-b-2 border-r-2 border-emerald-500/70"></div>
            </div>
          </div>
        )}
      </div>

      {/* Control Actions Frame */}
      {!error && (
        <div className="flex items-center justify-around pb-6 pt-2">
          {/* Toggle Camera Side */}
          <button
            id="toggle-camera-facing-btn"
            disabled={isLoading}
            onClick={toggleCameraFacing}
            className="p-4 bg-neutral-900 hover:bg-neutral-800 disabled:opacity-40 text-neutral-300 rounded-full transition-all border border-neutral-800 active:scale-95"
            title="Switch front/back lens"
          >
            <RotateCw className="w-6 h-6" />
          </button>

          {/* Core Trigger Center Snap */}
          <button
            id="camera-snap-btn"
            disabled={isLoading}
            onClick={captureFrame}
            className="p-5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold disabled:opacity-40 rounded-full shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/35 transition-all active:scale-90"
            title="Capture current frame"
          >
            <Camera className="w-8 h-8" />
          </button>

          {/* Placeholding spacer to balance the symmetry */}
          <div className="w-14 h-14"></div>
        </div>
      )}
    </div>
  );
}
