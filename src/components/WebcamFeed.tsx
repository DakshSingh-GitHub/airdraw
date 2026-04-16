import { forwardRef } from "react";

interface WebcamFeedProps {
  width: number;
  height: number;
  isTracking: boolean;
  onVideoReady?: (width: number, height: number) => void;
}

const WebcamFeed = forwardRef<HTMLVideoElement, WebcamFeedProps>(
  ({ width, height, isTracking, onVideoReady }, ref) => {
    return (
      <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white/10 bg-black w-full max-w-4xl mx-auto">
        <video
          ref={ref}
          className="w-full h-auto block transform -scale-x-100" // Mirror the video, let height be auto
          autoPlay
          playsInline
          muted
          onLoadedMetadata={(e) => {
            const video = e.currentTarget;
            video.play();
            if (onVideoReady) {
              onVideoReady(video.videoWidth, video.videoHeight);
            }
          }}
        />
        {!isTracking && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-10">
            <p className="text-white text-xl font-medium">Camera Paused</p>
          </div>
        )}
      </div>
    );
  }
);

WebcamFeed.displayName = "WebcamFeed";

export default WebcamFeed;
