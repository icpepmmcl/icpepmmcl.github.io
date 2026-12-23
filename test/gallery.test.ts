import assert from "node:assert/strict";
import test from "node:test";
import { GALLERY_ROW_LAYOUTS, getCollageSize, shuffle } from "../src/gallery-utils.ts";

test("shuffle preserves every image and accepts a deterministic random source", () => {
  const images = ["a", "b", "c", "d"];
  const shuffled = shuffle(images, () => 0);

  assert.deepEqual([...shuffled].sort(), [...images].sort());
  assert.notStrictEqual(shuffled, images);
});

test("gallery row layouts contain six complete collage rows", () => {
  assert.equal(GALLERY_ROW_LAYOUTS.length, 6);
  GALLERY_ROW_LAYOUTS.forEach((layout) => {
    assert.ok(layout.length > 0);
  });
});

test("the rotated collage covers wide, tall, and square sections", () => {
  for (const [width, height] of [[320, 1600], [2000, 300], [800, 800]]) {
    const size = getCollageSize(width, height);
    for (const degrees of [0, 15, 45, 90]) {
      const radians = degrees * Math.PI / 180;
      const x = width * Math.abs(Math.cos(radians)) + height * Math.abs(Math.sin(radians));
      const y = width * Math.abs(Math.sin(radians)) + height * Math.abs(Math.cos(radians));
      assert.ok(size >= x && size >= y, `${width}x${height} at ${degrees} degrees`);
    }
  }
});
