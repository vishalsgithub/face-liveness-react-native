import { type ViewProps } from 'react-native';
/** Default liveness threshold, same as the original Android sample. */
export declare const DEFAULT_LIVENESS_THRESHOLD = 0.915;
export type Rect = {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** A detected face and its liveness result. */
export type LivenessFace = {
    /** Face bounds in pixels of the upright image. */
    bounds: Rect;
    /** Face detector confidence in [0, 1]. */
    detectionConfidence: number;
    /** Probability that the face is real (not a photo, screen or mask) in [0, 1]. */
    livenessScore: number;
    /** `livenessScore >= livenessThreshold`. */
    isLive: boolean;
};
/** What the user should do next. Order mirrors fas::Guidance in cpp/core. */
declare const GUIDANCE: readonly ["ok", "no-face", "multiple-faces", "move-closer", "move-back", "center-face", "too-dark", "too-bright", "not-live"];
export type Guidance = (typeof GUIDANCE)[number];
/** JPEG of the exact frame that completed the check. Upright and not mirrored. */
export type VerifiedPhoto = {
    /** `file://` URI in the app's private cache. Delete it once you have used it. */
    uri: string;
    width: number;
    height: number;
    /** Face bounds in pixels of the photo, kept inside the photo. */
    faceBounds: Rect;
};
/** Result of one processed camera frame. */
export type LivenessResult = {
    /** Largest face in the frame, or null when no face was found. */
    face: (LivenessFace & {
        frameInView: Rect;
    }) | null;
    /** Size of the upright camera frame that `face.bounds` refers to. */
    imageSize: {
        width: number;
        height: number;
    };
    /** Inference time for this frame in milliseconds. */
    processingTimeMs: number;
    /** Number of consecutive frames (including this one) with a live face. */
    consecutiveLiveFrames: number;
    /** True once a face has been live for `requiredLiveFrames` consecutive frames. */
    isVerified: boolean;
    /** `'ok'` when this frame counts; otherwise why it does not. */
    guidance: Guidance;
};
export type VerifiedResult = LivenessResult & {
    /** Null when `capturePhoto` is off, or when saving failed (`photo-error`). */
    photo: VerifiedPhoto | null;
};
export type CameraError = {
    code: string;
    message: string;
};
export type FaceLivenessCameraProps = ViewProps & {
    /** Called for every processed frame. */
    onResult?: (result: LivenessResult) => void;
    /** Called once each time a face becomes verified. */
    onVerified?: (result: VerifiedResult) => void;
    /** Called when the camera can't be started (e.g. permission denied). */
    onError?: (error: CameraError) => void;
    /** Pause the camera without unmounting. Default true. */
    active?: boolean;
    /** Default 0.915. Higher is stricter. */
    livenessThreshold?: number;
    /** Consecutive live frames before `onVerified`. Default 8. */
    requiredLiveFrames?: number;
    /** Default 'front'. */
    cameraPosition?: 'front' | 'back';
    /** Draw a green / red box around the face. Default true. */
    showFaceOverlay?: boolean;
    /**
     * Save the frame that completed the check and return it as `result.photo` in
     * `onVerified`. Default false, because it writes a photo of the user to the cache.
     */
    capturePhoto?: boolean;
};
/**
 * Camera preview that checks every frame for a real face.
 *
 * ```tsx
 * <FaceLivenessCamera
 *   style={{ flex: 1 }}
 *   onVerified={(r) => console.log('Real face', r.face?.livenessScore)}
 * />
 * ```
 */
export declare function FaceLivenessCamera({ onResult, onVerified, onError, active, livenessThreshold, requiredLiveFrames, cameraPosition, showFaceOverlay, capturePhoto, ...viewProps }: FaceLivenessCameraProps): import("react").JSX.Element;
/** Still-image detection. */
export declare const FaceLiveness: {
    /**
     * Detects faces in an image file (path or `file://` URI, JPEG/PNG/HEIC).
     * EXIF orientation is applied. Returns the largest face first.
     */
    detectInFile(path: string, options?: {
        livenessThreshold?: number;
        allFaces?: boolean;
    }): Promise<LivenessFace[]>;
};
export {};
//# sourceMappingURL=index.d.ts.map