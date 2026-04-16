import { useEffect, useState, useCallback } from "react";
import type { RefObject } from "react";

export function useWebcam(videoRef: RefObject<HTMLVideoElement | null>) {
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");

  const startCamera = useCallback(async () => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: facingMode,
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreamActive(true);
        setError(null);
      }
    } catch (err: any) {
      console.error("Error accessing webcam:", err);
      setError("Could not access webcam. Please allow camera permissions.");
      setIsStreamActive(false);
    }
  }, [videoRef, facingMode]);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
      setIsStreamActive(false);
    }
  }, [videoRef]);

  const switchCamera = useCallback(() => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  }, []);

  // Restart camera when facingMode changes if stream was active
  useEffect(() => {
    if (isStreamActive) {
      startCamera();
    }
  }, [facingMode, startCamera]); // isStreamActive is not in dependency to avoid loop, but startCamera depends on facingMode

  // Start camera on mount
  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []); // Only on mount

  return { isStreamActive, startCamera, stopCamera, switchCamera, error, facingMode };
}
