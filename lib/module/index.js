"use strict";

// Modified from upstream 1.1.0; see CHANGELOG.md (1.2.0).
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import NativeFaceLivenessCamera from './FaceLivenessCameraNativeComponent';
import NativeFaceLiveness from "./NativeFaceLiveness.js";

/** Default liveness threshold, same as the original Android sample. */
import { jsx as _jsx } from "react/jsx-runtime";
export const DEFAULT_LIVENESS_THRESHOLD = 0.915;

/** A detected face and its liveness result. */

/** What the user should do next. Order mirrors fas::Guidance in cpp/core. */
const GUIDANCE = ['ok', 'no-face', 'multiple-faces', 'move-closer', 'move-back', 'center-face', 'too-dark', 'too-bright', 'not-live'];

/** JPEG of the exact frame that completed the check. Upright and not mirrored. */

/** Result of one processed camera frame. */

function toResult(e) {
  return {
    face: e.hasFace ? {
      bounds: {
        x: e.boundsX,
        y: e.boundsY,
        width: e.boundsWidth,
        height: e.boundsHeight
      },
      frameInView: {
        x: e.frameX,
        y: e.frameY,
        width: e.frameWidth,
        height: e.frameHeight
      },
      detectionConfidence: e.detectionConfidence,
      livenessScore: e.livenessScore,
      isLive: e.isLive
    } : null,
    imageSize: {
      width: e.imageWidth,
      height: e.imageHeight
    },
    processingTimeMs: e.processingTimeMs,
    consecutiveLiveFrames: e.consecutiveLiveFrames,
    isVerified: e.isVerified,
    guidance: GUIDANCE[e.guidance] ?? 'not-live'
  };
}
function toPhoto(e) {
  if (!e.photoUri) return null;
  // The detector's square box can stick out of the frame; croppers reject that.
  const left = Math.max(0, Math.floor(e.photoFaceX));
  const top = Math.max(0, Math.floor(e.boundsY));
  const right = Math.min(e.imageWidth, Math.ceil(e.photoFaceX + e.boundsWidth));
  const bottom = Math.min(e.imageHeight, Math.ceil(e.boundsY + e.boundsHeight));
  return {
    uri: e.photoUri,
    width: e.imageWidth,
    height: e.imageHeight,
    faceBounds: {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top
    }
  };
}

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
export function FaceLivenessCamera({
  onResult,
  onVerified,
  onError,
  active = true,
  livenessThreshold = DEFAULT_LIVENESS_THRESHOLD,
  requiredLiveFrames = 8,
  cameraPosition = 'front',
  showFaceOverlay = true,
  capturePhoto = false,
  ...viewProps
}) {
  // iOS asks for camera permission natively; Android needs a runtime request.
  const [permitted, setPermitted] = useState(Platform.OS !== 'android');
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  // Asked when the camera is first needed, like on iOS.
  useEffect(() => {
    if (Platform.OS !== 'android' || !active || permitted) return;
    let cancelled = false;
    PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then(status => {
      if (cancelled) return;
      if (status === PermissionsAndroid.RESULTS.GRANTED) {
        setPermitted(true);
      } else {
        onErrorRef.current?.({
          code: 'permission-denied',
          message: 'Camera permission denied.'
        });
      }
    });
    // After a denial, start as soon as the user returns from the system settings.
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA).then(granted => {
        if (granted && !cancelled) setPermitted(true);
      });
    });
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, [active, permitted]);
  const handleResult = useCallback(e => onResult?.(toResult(e.nativeEvent)), [onResult]);
  const handleVerified = useCallback(e => onVerified?.({
    ...toResult(e.nativeEvent),
    photo: toPhoto(e.nativeEvent)
  }), [onVerified]);
  const handleError = useCallback(e => onError?.({
    code: e.nativeEvent.code,
    message: e.nativeEvent.message
  }), [onError]);
  return /*#__PURE__*/_jsx(NativeFaceLivenessCamera, {
    ...viewProps,
    active: active && permitted,
    livenessThreshold: livenessThreshold,
    requiredLiveFrames: requiredLiveFrames,
    cameraPosition: cameraPosition,
    showFaceOverlay: showFaceOverlay,
    capturePhoto: capturePhoto,
    onLivenessResult: handleResult,
    onVerified: handleVerified,
    onCameraError: handleError
  });
}

/** Still-image detection. */
export const FaceLiveness = {
  /**
   * Detects faces in an image file (path or `file://` URI, JPEG/PNG/HEIC).
   * EXIF orientation is applied. Returns the largest face first.
   */
  async detectInFile(path, options = {}) {
    const faces = await NativeFaceLiveness.detectInFile(path, options.livenessThreshold ?? DEFAULT_LIVENESS_THRESHOLD, options.allFaces ?? false);
    return faces.map(f => ({
      bounds: {
        x: f.x,
        y: f.y,
        width: f.width,
        height: f.height
      },
      detectionConfidence: f.detectionConfidence,
      livenessScore: f.livenessScore,
      isLive: f.isLive
    }));
  }
};
//# sourceMappingURL=index.js.map