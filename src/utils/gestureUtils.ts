import { NormalizedLandmark } from "@mediapipe/tasks-vision";

export type Gesture = "POINTER" | "OPEN_PALM" | "CLOSED_FIST" | "UNKNOWN";

export interface FingerState {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

function distance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
}

/**
 * Detects the current hand gesture based on landmarks.
 * @param landmarks Array of 21 hand landmarks.
 * @returns The detected gesture and finger states.
 */
export function detectGesture(landmarks: NormalizedLandmark[]): { gesture: Gesture; fingers: FingerState } {
  if (!landmarks || landmarks.length < 21) {
    return {
      gesture: "UNKNOWN",
      fingers: { thumb: false, index: false, middle: false, ring: false, pinky: false },
    };
  }

  const wrist = landmarks[0];

  const thumbTip = landmarks[4];
  const thumbIP = landmarks[3];
  const thumbMCP = landmarks[2];

  const indexTip = landmarks[8];
  const indexPIP = landmarks[6];
  const indexMCP = landmarks[5];

  const middleTip = landmarks[12];
  const middlePIP = landmarks[10];
  const middleMCP = landmarks[9];

  const ringTip = landmarks[16];
  const ringPIP = landmarks[14];
  const ringMCP = landmarks[13];

  const pinkyTip = landmarks[20];
  const pinkyPIP = landmarks[18];
  const pinkyMCP = landmarks[17];

  // Robust extension check:
  // 1. Tip should be further from wrist than PIP (standard check)
  // 2. Tip should be further from MCP than PIP is from MCP (ensures straightness)
  
  const isFingerExtended = (tip: NormalizedLandmark, pip: NormalizedLandmark, mcp: NormalizedLandmark, wrist: NormalizedLandmark) => {
    const distTipWrist = distance(tip, wrist);
    const distPipWrist = distance(pip, wrist);
    const distTipMcp = distance(tip, mcp);
    const distPipMcp = distance(pip, mcp);
    
    // Primary check: Tip is further from wrist than PIP
    // Secondary check: Tip is significantly further from MCP than PIP is (avoids "claw" state being seen as extended)
    return distTipWrist > distPipWrist && distTipMcp > distPipMcp;
  };

  const isIndexExtended = isFingerExtended(indexTip, indexPIP, indexMCP, wrist);
  const isMiddleExtended = isFingerExtended(middleTip, middlePIP, middleMCP, wrist);
  const isRingExtended = isFingerExtended(ringTip, ringPIP, ringMCP, wrist);
  const isPinkyExtended = isFingerExtended(pinkyTip, pinkyPIP, pinkyMCP, wrist);

  // Thumb is tricky. 
  // Check 1: Tip is far from Index MCP (standard "open" check)
  // Check 2: Tip is further from Wrist than IP (standard "straight" check)
  const isThumbExtended = distance(thumbTip, indexMCP) > distance(thumbIP, indexMCP) || 
                          distance(thumbTip, wrist) > distance(thumbIP, wrist);

  const fingers = {
    thumb: isThumbExtended,
    index: isIndexExtended,
    middle: isMiddleExtended,
    ring: isRingExtended,
    pinky: isPinkyExtended,
  };

  // Pointer: Index extended, Middle/Ring/Pinky curled. Thumb can be anything (usually curled or relaxed).
  if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return { gesture: "POINTER", fingers };
  }

  // Open Palm: Index, Middle, Ring, Pinky extended. Thumb usually extended too, but we can be lenient.
  if (isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended) {
    return { gesture: "OPEN_PALM", fingers };
  }

  // Closed Fist: All fingers curled
  if (!isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
    return { gesture: "CLOSED_FIST", fingers };
  }

  return { gesture: "UNKNOWN", fingers };
}
