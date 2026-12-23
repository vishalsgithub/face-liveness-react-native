import { type CodegenTypes, type ViewProps } from 'react-native';
export type NativeLivenessResultEvent = Readonly<{
    hasFace: boolean;
    isLive: boolean;
    livenessScore: CodegenTypes.Float;
    detectionConfidence: CodegenTypes.Float;
    /** Face rectangle in view coordinates (points / dp). */
    frameX: CodegenTypes.Float;
    frameY: CodegenTypes.Float;
    frameWidth: CodegenTypes.Float;
    frameHeight: CodegenTypes.Float;
    /** Face rectangle in pixels of the upright camera frame. */
    boundsX: CodegenTypes.Float;
    boundsY: CodegenTypes.Float;
    boundsWidth: CodegenTypes.Float;
    boundsHeight: CodegenTypes.Float;
    imageWidth: CodegenTypes.Int32;
    imageHeight: CodegenTypes.Int32;
    processingTimeMs: CodegenTypes.Float;
    consecutiveLiveFrames: CodegenTypes.Int32;
    isVerified: boolean;
    /** Index into GUIDANCE in index.tsx. */
    guidance: CodegenTypes.Int32;
    /** Only set by onVerified with capturePhoto. Empty otherwise. */
    photoUri: string;
    /** Left edge of the face in the photo; the rest of the box is boundsY/Width/Height. */
    photoFaceX: CodegenTypes.Float;
}>;
export type NativeCameraErrorEvent = Readonly<{
    code: string;
    message: string;
}>;
interface NativeProps extends ViewProps {
    active?: CodegenTypes.WithDefault<boolean, true>;
    livenessThreshold?: CodegenTypes.WithDefault<CodegenTypes.Float, 0.915>;
    requiredLiveFrames?: CodegenTypes.WithDefault<CodegenTypes.Int32, 8>;
    cameraPosition?: CodegenTypes.WithDefault<'front' | 'back', 'front'>;
    showFaceOverlay?: CodegenTypes.WithDefault<boolean, true>;
    capturePhoto?: CodegenTypes.WithDefault<boolean, false>;
    onLivenessResult?: CodegenTypes.DirectEventHandler<NativeLivenessResultEvent>;
    onVerified?: CodegenTypes.DirectEventHandler<NativeLivenessResultEvent>;
    onCameraError?: CodegenTypes.DirectEventHandler<NativeCameraErrorEvent>;
}
declare const _default: import("react-native/types_generated/Libraries/Utilities/codegenNativeComponent").NativeComponentType<NativeProps>;
export default _default;
//# sourceMappingURL=FaceLivenessCameraNativeComponent.d.ts.map