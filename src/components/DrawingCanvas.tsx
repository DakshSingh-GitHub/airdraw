import { useEffect, useRef, useState } from "react";
import type { FC } from "react";
import { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { Gesture } from "../utils/gestureUtils";

interface DrawingCanvasProps {
  width: number;
  height: number;
  landmarks: NormalizedLandmark[] | null;
  gesture: Gesture;
  brushColor: string;
  brushSize: number;
  isDrawingEnabled: boolean;
}

const DrawingCanvas: FC<DrawingCanvasProps> = ({
  width,
  height,
  landmarks,
  gesture,
  brushColor,
  brushSize,
  isDrawingEnabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [prevPoint, setPrevPoint] = useState<{ x: number; y: number } | null>(null);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = width;
    canvas.height = height;
    
    // Clear canvas on init (optional, maybe we want to persist?)
    // const ctx = canvas.getContext("2d");
    // if (ctx) ctx.clearRect(0, 0, width, height);
  }, [width, height]);

  // Handle drawing/erasing
  useEffect(() => {
    if (!isDrawingEnabled || !landmarks || landmarks.length === 0) {
      setPrevPoint(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Flip x coordinate because webcam is mirrored
    const indexTip = landmarks[8];
    const x = (1 - indexTip.x) * width; 
    const y = indexTip.y * height;

    if (gesture === "POINTER") {
      // Draw
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (prevPoint) {
        ctx.beginPath();
        ctx.moveTo(prevPoint.x, prevPoint.y);
        // Quadratic curve for smoother lines
        // ctx.quadraticCurveTo(prevPoint.x, prevPoint.y, (prevPoint.x + x) / 2, (prevPoint.y + y) / 2);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      setPrevPoint({ x, y });
    } else if (gesture === "OPEN_PALM") {
      // Erase
      // Use the palm center (approximate) or index tip? Prompt says "area swiped by the palm"
      // Let's use the wrist or average of palm landmarks for eraser center
      // But index tip is more precise for control. Let's stick to index tip or palm center.
      // Palm center is roughly landmark 0 (wrist) + 5 (index MCP) + 17 (pinky MCP) average
      // Let's use landmark 9 (middle finger MCP) as roughly center of palm
      const palmCenter = landmarks[9];
      const eraserX = (1 - palmCenter.x) * width;
      const eraserY = palmCenter.y * height;

      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,1)";
      ctx.beginPath();
      // Eraser size should be larger
      ctx.arc(eraserX, eraserY, brushSize * 5, 0, Math.PI * 2);
      ctx.fill();
      
      setPrevPoint(null); // Reset drawing path
    } else {
      setPrevPoint(null);
    }
  }, [landmarks, gesture, width, height, brushColor, brushSize, isDrawingEnabled, prevPoint]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full z-10 pointer-events-none"
      style={{ width: '100%', height: '100%' }}
      width={width}
      height={height}
    />
  );
};

export default DrawingCanvas;
