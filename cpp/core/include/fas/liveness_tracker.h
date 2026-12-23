//
// Decides, frame by frame, whether one real face has been in front of the camera
// long enough. Shared by Android and iOS so both platforms behave the same.
// Added in the 1.2.0 fork. Has no dependency on ncnn, so it can be unit tested alone.
//

#ifndef FAS_LIVENESS_TRACKER_H
#define FAS_LIVENESS_TRACKER_H

#include <cstdint>

#include "fas/face_anti_spoofing.h"

namespace fas {

/** What the user should do next. Values are mirrored in src/index.tsx (GUIDANCE). */
enum class Guidance {
    kOk = 0,
    kNoFace = 1,
    kMultipleFaces = 2,
    kMoveCloser = 3,
    kMoveBack = 4,
    kCenterFace = 5,
    kTooDark = 6,
    kTooBright = 7,
    kNotLive = 8,
};

struct TrackerResult {
    Guidance guidance = Guidance::kNoFace;
    bool live = false;            // score >= threshold for this frame
    int consecutive = 0;          // usable live frames in a row, all of the same tracked face
    bool verified = false;
    bool newly_verified = false;  // true on exactly one frame per verification
};

/** Intersection over union of two boxes, in [0, 1]. */
float BoxOverlap(const FaceBox& a, const FaceBox& b);

/**
 * Not thread-safe. A frame counts only if its score passes, exactly one main face is
 * visible, and that face is fully in frame at a usable distance. The count restarts when
 * the face jumps or disappears. This follows a position, not an identity: matching the
 * verified photo against a known person is still the server's job.
 */
class LivenessTracker {
public:
    TrackerResult Update(const FrameInfo& frame, float threshold, int required_frames, int64_t now_ms);
    void Reset();

private:
    bool has_last_ = false;
    FaceBox last_box_;
    int64_t last_ms_ = 0;
    int consecutive_ = 0;
    bool notified_ = false;
};

}  // namespace fas

#endif  // FAS_LIVENESS_TRACKER_H
