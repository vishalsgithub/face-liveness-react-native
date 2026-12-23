// Host test for LivenessTracker. Needs only a C++14 compiler: bash cpp/tests/run.sh
#include <cstdio>

#include "fas/liveness_tracker.h"

using fas::Guidance;

static int failures = 0;
#define CHECK(c) do { if (!(c)) { printf("FAIL line %d: %s\n", __LINE__, #c); ++failures; } } while (0)

static fas::FrameInfo Face(float x = 140, float y = 200, float size = 200, float score = 0.99f) {
    fas::FrameInfo f;
    f.width = 480;
    f.height = 640;
    f.has_face = true;
    f.face.box.x1 = x;
    f.face.box.y1 = y;
    f.face.box.x2 = x + size - 1;
    f.face.box.y2 = y + size - 1;
    f.face.liveness = score;
    f.face_luma = 120;
    return f;
}

struct Run {
    fas::LivenessTracker t;
    int64_t now = 0;
    fas::TrackerResult Next(const fas::FrameInfo& f, int gap = 50) { return t.Update(f, 0.915f, 8, now += gap); }
    fas::TrackerResult Many(const fas::FrameInfo& f, int n) {
        fas::TrackerResult r;
        for (int i = 0; i < n; ++i) r = Next(f);
        return r;
    }
};

int main() {
    {   // Verifies on frame 8, once.
        Run r;
        CHECK(!r.Many(Face(), 7).verified);
        fas::TrackerResult v = r.Next(Face());
        CHECK(v.verified && v.newly_verified && v.consecutive == 8);
        v = r.Next(Face());
        CHECK(v.verified && !v.newly_verified);
    }
    {   // A slowly moving face is still the same face.
        Run r;
        fas::TrackerResult v;
        for (int i = 0; i < 8; ++i) v = r.Next(Face(60.f + i * 20));
        CHECK(v.newly_verified);
    }
    {   // Face swapped to another place after 7 frames: starts over.
        Run r;
        r.Many(Face(10), 7);
        fas::TrackerResult v = r.Next(Face(270));
        CHECK(!v.verified && v.consecutive == 1);
        CHECK(r.Many(Face(270), 7).newly_verified);
    }
    {   // Verified, then swapped: the new face must verify again.
        Run r;
        r.Many(Face(10), 8);
        CHECK(!r.Next(Face(270)).verified);
    }
    {   // Face leaves for one frame, or the camera stalls: starts over.
        Run r;
        r.Many(Face(), 7);
        CHECK(r.Next(fas::FrameInfo()).guidance == Guidance::kNoFace);
        CHECK(r.Next(Face()).consecutive == 1);
        r.Many(Face(), 6);
        CHECK(r.Next(Face(), 1500).consecutive == 1);
    }
    {   // A failing score restarts the count.
        Run r;
        r.Many(Face(), 7);
        fas::TrackerResult v = r.Next(Face(140, 200, 200, 0.5f));
        CHECK(v.consecutive == 0 && !v.live && v.guidance == Guidance::kNotLive);
        CHECK(r.Next(Face()).consecutive == 1);
    }
    {   // Frames that must not count, whatever the score.
        Run r;
        fas::FrameInfo two = Face();
        two.multiple_faces = true;
        CHECK(r.Many(two, 20).guidance == Guidance::kMultipleFaces && !r.Next(two).verified);
        CHECK(r.Many(Face(200, 280, 90), 20).guidance == Guidance::kMoveCloser);
        CHECK(r.Many(Face(40, 100, 400), 20).guidance == Guidance::kMoveBack);
        CHECK(r.Many(Face(-60), 20).guidance == Guidance::kCenterFace);
        CHECK(!r.Next(Face(-60)).verified);
    }
    {   // Lighting explains a failure but never blocks a face that passes.
        Run r;
        fas::FrameInfo dark = Face(140, 200, 200, 0.5f);
        dark.face_luma = 20;
        CHECK(r.Next(dark).guidance == Guidance::kTooDark);
        fas::FrameInfo bright = Face(140, 200, 200, 0.5f);
        bright.face_luma = 230;
        CHECK(r.Next(bright).guidance == Guidance::kTooBright);
        dark.face.liveness = 0.99f;
        CHECK(r.Many(dark, 8).newly_verified);
    }
    printf(failures ? "%d checks failed\n" : "tracker tests passed\n", failures);
    return failures != 0;
}
