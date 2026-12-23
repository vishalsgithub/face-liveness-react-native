#include "fas/liveness_tracker.h"

#include <algorithm>

namespace fas {

namespace {

// Face width relative to the shorter side of the frame. Below the minimum the photo has too
// few pixels to match; above the maximum the models lose the background they rely on.
const float kMinFaceRatio = 0.25f;
const float kMaxFaceRatio = 0.72f;
// How much of the face box may lie outside the frame, relative to its size.
const float kMaxCutOff = 0.08f;
// The same face overlaps itself strongly between two frames, even when moving.
const float kMinOverlap = 0.3f;
const int64_t kMaxGapMs = 1000;
// Lighting never blocks a face that passes; it only explains why one did not.
const float kDarkLuma = 35.f;
const float kBrightLuma = 200.f;
const float kClippedFraction = 0.05f;

Guidance CheckPosition(const FrameInfo& f) {
    const float size = f.face.box.x2 - f.face.box.x1 + 1;
    const float ratio = size / std::max(1, std::min(f.width, f.height));
    if (ratio > kMaxFaceRatio) return Guidance::kMoveBack;
    if (ratio < kMinFaceRatio) return Guidance::kMoveCloser;
    const float cut = std::max(std::max(-f.face.box.x1, -f.face.box.y1),
                               std::max(f.face.box.x2 - (f.width - 1), f.face.box.y2 - (f.height - 1)));
    if (cut > size * kMaxCutOff) return Guidance::kCenterFace;
    return Guidance::kOk;
}

}  // namespace

float BoxOverlap(const FaceBox& a, const FaceBox& b) {
    const float w = std::min(a.x2, b.x2) - std::max(a.x1, b.x1) + 1;
    const float h = std::min(a.y2, b.y2) - std::max(a.y1, b.y1) + 1;
    if (w <= 0 || h <= 0) return 0.f;
    const float inter = w * h;
    const float area_a = (a.x2 - a.x1 + 1) * (a.y2 - a.y1 + 1);
    const float area_b = (b.x2 - b.x1 + 1) * (b.y2 - b.y1 + 1);
    return inter / (area_a + area_b - inter);
}

void LivenessTracker::Reset() {
    has_last_ = false;
    consecutive_ = 0;
    notified_ = false;
}

TrackerResult LivenessTracker::Update(const FrameInfo& f, float threshold, int required_frames,
                                      int64_t now_ms) {
    TrackerResult r;
    if (!f.has_face) {
        Reset();
        return r;
    }

    const bool same_face = has_last_ && now_ms - last_ms_ <= kMaxGapMs &&
                           BoxOverlap(last_box_, f.face.box) >= kMinOverlap;
    if (!same_face) Reset();
    has_last_ = true;
    last_box_ = f.face.box;
    last_ms_ = now_ms;

    r.live = f.face.liveness >= threshold;
    r.guidance = f.multiple_faces ? Guidance::kMultipleFaces : CheckPosition(f);
    if (r.guidance == Guidance::kOk && !r.live) {
        if (f.face_luma < kDarkLuma) r.guidance = Guidance::kTooDark;
        else if (f.face_luma > kBrightLuma || f.clipped > kClippedFraction) r.guidance = Guidance::kTooBright;
        else r.guidance = Guidance::kNotLive;
    }

    if (r.guidance == Guidance::kOk) {
        ++consecutive_;
    } else {
        consecutive_ = 0;
        notified_ = false;
    }
    r.consecutive = consecutive_;
    r.verified = consecutive_ >= std::max(1, required_frames);
    r.newly_verified = r.verified && !notified_;
    if (r.newly_verified) notified_ = true;
    return r;
}

}  // namespace fas
