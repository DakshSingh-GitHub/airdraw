import { Gesture, FingerState } from "../utils/gestureUtils";
import { clsx } from "clsx";

interface ControlsProps {
  isTracking: boolean;
  onToggleTracking: () => void;
  onClearCanvas: () => void;
  onSwitchCamera: () => void;
  onInstallApp?: () => void;
  canInstallApp?: boolean;
  isInstalled?: boolean;
  brushColor: string;
  setBrushColor: (color: string) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  currentGesture: Gesture;
  fps: number;
  fingers: FingerState;
}

const COLORS = ["#ef4444", "#22c55e", "#3b82f6", "#eab308", "#a855f7", "#ffffff", "#000000"];

export default function Controls({
  isTracking,
  onToggleTracking,
  onClearCanvas,
  onSwitchCamera,
  onInstallApp,
  canInstallApp,
  isInstalled,
  brushColor,
  setBrushColor,
  brushSize,
  setBrushSize,
  currentGesture,
  fps,
  fingers,
}: ControlsProps) {
  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm p-4 rounded-2xl shadow-xl flex flex-col gap-4 w-[90%] max-w-2xl z-20 border border-white/20">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleTracking}
            className={clsx(
              "px-4 py-2 rounded-lg font-medium transition-colors text-sm",
              isTracking
                ? "bg-red-500 text-white hover:bg-red-600"
                : "bg-emerald-500 text-white hover:bg-emerald-600"
            )}
          >
            {isTracking ? "Stop" : "Start"}
          </button>
          
          <button
            onClick={onSwitchCamera}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium transition-colors text-sm"
          >
            Switch Cam
          </button>

          {canInstallApp && !isInstalled && onInstallApp && (
            <button
              onClick={onInstallApp}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-medium transition-colors text-sm"
            >
              Install App
            </button>
          )}

          <button
            onClick={onClearCanvas}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-medium transition-colors text-sm"
          >
            Clear
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-xs font-medium text-gray-500">FPS: {fps}</span>
            <div className="flex gap-1 mt-1">
               {/* Finger Debug Indicators */}
               {Object.entries(fingers).map(([finger, isExtended]) => (
                 <div 
                   key={finger} 
                   className={clsx(
                     "w-2 h-2 rounded-full",
                     isExtended ? "bg-green-500" : "bg-gray-300"
                   )}
                   title={`${finger}: ${isExtended ? 'Extended' : 'Curled'}`}
                 />
               ))}
            </div>
          </div>
          
          <div
            className={clsx(
              "px-3 py-1 rounded-full text-sm font-bold border whitespace-nowrap",
              currentGesture === "POINTER" && "bg-blue-100 text-blue-700 border-blue-200",
              currentGesture === "OPEN_PALM" && "bg-orange-100 text-orange-700 border-orange-200",
              currentGesture === "CLOSED_FIST" && "bg-gray-100 text-gray-700 border-gray-200",
              currentGesture === "UNKNOWN" && "bg-gray-50 text-gray-400 border-gray-100",
            )}
          >
            {currentGesture === "POINTER" && "✏️ DRAW"}
            {currentGesture === "OPEN_PALM" && "🧹 ERASE"}
            {currentGesture === "CLOSED_FIST" && "✊ IDLE"}
            {currentGesture === "UNKNOWN" && "✋ NO GESTURE"}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t pt-4 border-gray-200 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 uppercase">Color</span>
          <div className="flex gap-1">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => setBrushColor(color)}
                className={clsx(
                  "w-8 h-8 rounded-full border-2 transition-transform hover:scale-110",
                  brushColor === color ? "border-gray-900 scale-110" : "border-transparent"
                )}
                style={{ backgroundColor: color }}
                aria-label={`Select color ${color}`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-1 min-w-[200px]">
          <span className="text-xs font-bold text-gray-500 uppercase">Size</span>
          <input
            type="range"
            min="2"
            max="40"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-gray-900"
          />
          <span className="text-sm font-mono w-8 text-right">{brushSize}px</span>
        </div>
      </div>
    </div>
  );
}
