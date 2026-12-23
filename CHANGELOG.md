# Changelog

## 1.2.1 (fork)

- The built `lib` is committed and the archive leaves out the example, so an app can install a pinned commit: `https://github.com/mahdi-awadi/face-liveness-react-native/archive/<commit>.tar.gz`.
- Android: model assets are added with `srcDir`, which Android Gradle Plugin 9 supports.

## 1.2.0 (fork)

Based on upstream 1.1.0 (https://github.com/vishalsgithub/face-liveness-react-native, Apache-2.0).

- New `capturePhoto` prop: `onVerified` returns `photo`, the exact frame that completed the check.
- The live-frame count now follows one face. It restarts when the face jumps, disappears, or a second face of similar size appears.
- New `guidance` on every result, to tell the user what to do. Frames with a face that is too close, too far or cut off no longer count.
- Android `detectInFile` no longer runs out of memory on large photos; iOS uses less memory too.
- iOS: the camera no longer starts if it was paused while the permission prompt was open.
- Android: repeated analysis failures are reported as `engine-error` instead of being ignored. Quick or failed restarts no longer leak a camera session. The permission is requested only when `active`, and granting it later in the system settings starts the camera.
- Failed inference returns an error instead of reading an empty result.
- Added C++ and JavaScript tests.

## 1.1.0

- Expo config plugin: add `"@solankivishal/react-native-face-liveness"` to `plugins` in `app.json` and the camera permissions are set up for you (optional `cameraPermission` text).
- Android `detectInFile` also accepts bundled images (release-build resource names such as `assets_face`) and `android.resource://` URIs.

## 1.0.0

- First release: `FaceLivenessCamera` component and `FaceLiveness.detectInFile`.
