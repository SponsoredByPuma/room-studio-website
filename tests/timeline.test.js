import test from "node:test";
import assert from "node:assert/strict";
import {
  timelineAt,
  chapterAt,
  chapterStops,
  followProgress,
} from "../assets/js/timeline.js";

test("scroll easing reaches the same position regardless of skipped frames", () => {
  for (const [start, target] of [
    [0, 1],
    [1, 0],
  ]) {
    let highFrameRate = start;
    for (let frame = 0; frame < 30; frame++) {
      highFrameRate = followProgress(highFrameRate, target, 500 / 30);
    }
    const delayedFrame = followProgress(start, target, 500);
    assert.ok(Math.abs(delayedFrame - highFrameRate) < 1e-10);
    assert.ok(Math.abs(delayedFrame - target) < 0.001);
  }
});

test("chapters expose the requested sequence and remain directly addressable", () => {
  assert.deepEqual(chapterStops.map(chapterAt), [0, 1, 2, 3, 4]);
  assert.equal(timelineAt(0.255).chapter, 1);
  assert.equal(timelineAt(0.66).chapter, 3);
  assert.ok(timelineAt(0.97).walk > 0.9);
});
test("furniture appears, rooms separate and reconnect, finishes change, then the camera enters", () => {
  assert.equal(timelineAt(0).furniture, 0);
  assert.equal(timelineAt(0.3).furniture, 1);
  assert.ok(timelineAt(0.41).separation > 0.99);
  assert.equal(timelineAt(0.55).separation, 0);
  assert.equal(timelineAt(0.55).finish, 0);
  assert.equal(timelineAt(0.7).finish, 1);
  assert.equal(timelineAt(0.84).walk, 0);
  assert.equal(timelineAt(1).walk, 1);
});
test("the camera returns to the opening overview before the walk transition", () => {
  const first = timelineAt(0),
    beforeWalk = timelineAt(0.84);
  assert.ok(Math.abs(beforeWalk.yaw - first.yaw - 2 * Math.PI) < 1e-10);
  assert.equal(beforeWalk.distance, first.distance);
  assert.equal(beforeWalk.elevation, first.elevation);
  assert.deepEqual(beforeWalk.target, first.target);
});
test("scrubbing backwards restores the scene with no accumulated state", () => {
  const points = Array.from({ length: 101 }, (_, i) => i / 100);
  const forward = points.map(timelineAt);
  const backward = [...points].reverse().map(timelineAt).reverse();
  assert.deepEqual(forward, backward);
});
test("camera and transformation values are finite and continuous at chapter boundaries", () => {
  let prior = timelineAt(0);
  for (let i = 1; i <= 10000; i++) {
    const state = timelineAt(i / 10000);
    for (const key of [
      "yaw",
      "distance",
      "elevation",
      "furniture",
      "separation",
      "finish",
      "walk",
      "framing",
    ]) {
      assert.ok(Number.isFinite(state[key]));
      assert.ok(
        Math.abs(state[key] - prior[key]) < 0.02,
        `${key} discontinuity at ${i / 10000}`,
      );
    }
    prior = state;
  }
  assert.deepEqual(timelineAt(-3), timelineAt(0));
  assert.deepEqual(timelineAt(9), timelineAt(1));
  assert.deepEqual(timelineAt(NaN), timelineAt(0));
});

test("small inputs respond promptly in either direction without overshoot", () => {
  for (const step of [0.0001, -0.0001]) {
    const target = 0.4 + step;
    const first = followProgress(0.4, target, 1000 / 60);
    assert.ok((first - 0.4) / step > 0.35);
    const settled = followProgress(0.4, target, 100);
    assert.ok(Math.abs(settled - target) < Math.abs(step) * 0.05);
    assert.ok((settled - 0.4) / step <= 1);
  }
});

test("camera responds at the start and passes orbit keyframes without stopping", () => {
  const epsilon = 0.00001;
  assert.ok(timelineAt(epsilon).yaw - timelineAt(0).yaw > epsilon);
  for (const point of [0.115, 0.21, 0.31, 0.39, 0.5, 0.61, 0.71]) {
    const left = (timelineAt(point).yaw - timelineAt(point - epsilon).yaw) / epsilon;
    const right = (timelineAt(point + epsilon).yaw - timelineAt(point).yaw) / epsilon;
    assert.ok(left > 0.5 && right > 0.5, `camera stalls at ${point}`);
    assert.ok(Math.abs(left - right) < 0.03, `velocity jumps at ${point}`);
  }
  let prior = timelineAt(0).yaw;
  for (let i = 1; i <= 1000; i++) {
    const state = timelineAt(i / 1000);
    assert.ok(state.yaw >= prior - 1e-12);
    assert.ok(state.distance >= 10.2 - 1e-12 && state.distance <= 16.4 + 1e-12);
    prior = state.yaw;
  }
});
