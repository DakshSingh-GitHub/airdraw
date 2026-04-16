import { useEffect, useRef, useState, useCallback } from "react";
import type { RefObject } from "react";
import {
  FilesetResolver,
  HandLandmarker,
  HandLandmarkerResult,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import { detectGesture, Gesture, FingerState } from "../utils/gestureUtils";

export interface HandTrackingResult {
  landmarks: NormalizedLandmark[] | null;
  gesture: Gesture;
  isLoaded: boolean;
  error: string | null;
  fps: number;
  fingers: FingerState;
}

export function useHandTracking(videoRef: RefObject<HTMLVideoElement | null>) {
  const [result, setResult] = useState<HandTrackingResult>({
    landmarks: null,
    gesture: "UNKNOWN",
    isLoaded: false,
    error: null,
    fps: 0,
    fingers: { thumb: false, index: false, middle: false, ring: false, pinky: false },
  });
  
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);

  useEffect(() => {
    let isMounted = true;

    const createHandLandmarker = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );

      const options = {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        },
        runningMode: "VIDEO" as const,
        numHands: 1,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      };

      try {
        return await HandLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: {
            ...options.baseOptions,
            delegate: "GPU",
          },
        });
      } catch (gpuError) {
        console.warn("GPU delegate failed, retrying with CPU:", gpuError);
        return await HandLandmarker.createFromOptions(vision, {
          ...options,
          baseOptions: {
            ...options.baseOptions,
            delegate: "CPU",
          },
        });
      }
    };

    const loadModel = async () => {
      try {
        const handLandmarker = await createHandLandmarker();

        if (!isMounted) return;

        handLandmarkerRef.current = handLandmarker;
        setResult((prev) => ({ ...prev, isLoaded: true }));
      } catch (error: any) {
        console.error("Error loading HandLandmarker:", error);
        if (isMounted) {
          setResult((prev) => ({ ...prev, error: "Failed to load hand tracking model." }));
        }
      }
    };

    loadModel();

    return () => {
      isMounted = false;
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
  }, []);

  const processVideo = useCallback(() => {
    if (
      !handLandmarkerRef.current ||
      !videoRef.current ||
      videoRef.current.readyState !== 4
    ) {
      requestRef.current = requestAnimationFrame(processVideo);
      return;
    }

    const video = videoRef.current;
    const startTimeMs = performance.now();
    
    // Calculate FPS
    const now = performance.now();
    const fps = 1000 / (now - lastFrameTimeRef.current);
    lastFrameTimeRef.current = now;

    try {
      const results: HandLandmarkerResult = handLandmarkerRef.current.detectForVideo(
        video,
        startTimeMs
      );

      if (results.landmarks && results.landmarks.length > 0) {
        const landmarks = results.landmarks[0];
        const { gesture, fingers } = detectGesture(landmarks);
        setResult((prev) => ({ ...prev, landmarks, gesture, fingers, fps: Math.round(fps) }));
      } else {
        setResult((prev) => ({
          ...prev,
          landmarks: null,
          gesture: "UNKNOWN",
          fingers: { thumb: false, index: false, middle: false, ring: false, pinky: false },
          fps: Math.round(fps),
        }));
      }
    } catch (e) {
      console.error("Error detecting hands:", e);
    }

    requestRef.current = requestAnimationFrame(processVideo);
  }, [videoRef]);

  const startTracking = useCallback(() => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    processVideo();
  }, [processVideo]);

  const stopTracking = useCallback(() => {
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (result.isLoaded && videoRef.current) {
      // Start tracking automatically when loaded and video is ready
      // We rely on the parent component to ensure video is playing
      startTracking();
    }
    return () => stopTracking();
  }, [result.isLoaded, startTracking, stopTracking, videoRef]);

  return result;
}
