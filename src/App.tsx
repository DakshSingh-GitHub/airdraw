import { useEffect, useRef, useState } from "react";
import WebcamFeed from "./components/WebcamFeed";
import DrawingCanvas from "./components/DrawingCanvas";
import Controls from "./components/Controls";
import { useHandTracking } from "./hooks/useHandTracking";
import { useWebcam } from "./hooks/useWebcam";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoSize, setVideoSize] = useState({ width: 640, height: 480 });
  const [brushColor, setBrushColor] = useState("#3b82f6"); // Default blue
  const [brushSize, setBrushSize] = useState(8);
  const [isTrackingEnabled, setIsTrackingEnabled] = useState(true);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  
  // Custom hook to manage webcam stream
  const { isStreamActive, startCamera, stopCamera, switchCamera, error: webcamError } = useWebcam(videoRef);
  
  // Custom hook to manage hand tracking
  const { landmarks, gesture, isLoaded, error: trackingError, fps, fingers } = useHandTracking(videoRef);

  // Handle video ready event to set canvas size
  const handleVideoReady = (width: number, height: number) => {
    setVideoSize({ width, height });
  };

  useEffect(() => {
    const isStandalone = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredInstallPrompt) return;

    await deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    setDeferredInstallPrompt(null);
  };

  // Toggle tracking/camera
  const handleToggleTracking = () => {
    if (isTrackingEnabled) {
      stopCamera();
      setIsTrackingEnabled(false);
    } else {
      startCamera();
      setIsTrackingEnabled(true);
    }
  };

  // Clear canvas handler (passed to Controls, but executed in DrawingCanvas via ref or state reset)
  // Wait, DrawingCanvas handles clearing via internal logic or props?
  // DrawingCanvas clears on resize, but we need a manual clear button.
  // The best way is to expose a clear method via ref or use a key to remount.
  // Remounting is easiest for now.
  const [canvasKey, setCanvasKey] = useState(0);
  const handleClearCanvas = () => {
    setCanvasKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neutral-800 via-neutral-900 to-black opacity-50 pointer-events-none" />
      
      <header className="absolute top-6 left-0 right-0 text-center z-20 pointer-events-none">
        <h1 className="text-4xl font-bold text-white tracking-tight drop-shadow-lg">
          Air<span className="text-blue-500">Draw</span>
        </h1>
        <p className="text-neutral-400 mt-2 text-sm">
          Point to draw • Open palm to erase
        </p>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 w-full flex items-center justify-center px-4">
        {webcamError && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-900/20 z-50 rounded-3xl border border-red-500/50 pointer-events-none">
            <p className="text-red-200 font-medium bg-black/50 px-4 py-2 rounded-lg">{webcamError}</p>
          </div>
        )}
        
        {trackingError && (
          <div className="absolute top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg text-sm z-50">
            {trackingError}
          </div>
        )}

        {!isLoaded && !trackingError && (
          <div className="absolute inset-0 flex items-center justify-center z-40 pointer-events-none">
            <div className="flex flex-col items-center gap-4 bg-black/80 p-6 rounded-2xl backdrop-blur-sm">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-white font-medium">Loading AI Model...</p>
            </div>
          </div>
        )}

        <div className="relative w-full max-w-4xl">
          <WebcamFeed
            ref={videoRef}
            width={videoSize.width}
            height={videoSize.height}
            isTracking={isTrackingEnabled}
            onVideoReady={handleVideoReady}
          />
          
          <div className="absolute inset-0 pointer-events-none border-4 border-transparent rounded-3xl overflow-hidden">
             <DrawingCanvas
              key={canvasKey} // Force remount to clear
              width={videoSize.width}
              height={videoSize.height}
              landmarks={landmarks}
              gesture={gesture}
              brushColor={brushColor}
              brushSize={brushSize}
              isDrawingEnabled={isTrackingEnabled && isLoaded}
            />
          </div>
        </div>
      </main>

      {/* Controls */}
      <Controls
        isTracking={isTrackingEnabled}
        onToggleTracking={handleToggleTracking}
        onClearCanvas={handleClearCanvas}
        onSwitchCamera={switchCamera}
        onInstallApp={handleInstallApp}
        canInstallApp={Boolean(deferredInstallPrompt)}
        isInstalled={isInstalled}
        brushColor={brushColor}
        setBrushColor={setBrushColor}
        brushSize={brushSize}
        setBrushSize={setBrushSize}
        currentGesture={gesture}
        fps={fps}
        fingers={fingers}
      />
    </div>
  );
}
