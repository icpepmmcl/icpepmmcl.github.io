import assert from "node:assert/strict";
import test from "node:test";
import { GALLERY_ROW_LAYOUTS, shuffle } from "../src/gallery-utils.ts";

test("shuffle preserves every image and accepts a deterministic random source", () => {
  const images = ["a", "b", "c", "d"];
  const shuffled = shuffle(images, () => 0);

  assert.deepEqual([...shuffled].sort(), [...images].sort());
  assert.notStrictEqual(shuffled, images);
});

test("gallery row layouts contain six complete marquee rows", () => {
  assert.equal(GALLERY_ROW_LAYOUTS.length, 6);
  GALLERY_ROW_LAYOUTS.forEach((layout) => {
    assert.ok(layout.length > 0);
  });
});
