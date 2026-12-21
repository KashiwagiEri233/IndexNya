import test from "node:test";
import assert from "node:assert/strict";
import { imageUpload } from "../../lib/image-upload.ts";
import { IMAGE_TYPES, IMAGE_MAX_SIZE } from "../image.ts";

test("聊天图片选择器和本地接口接受相同的 MIME 和大小上限", () => {
  assert.deepEqual(new Set(imageUpload.accept.split(",")), IMAGE_TYPES);
  assert.equal(IMAGE_MAX_SIZE, 10485760);
  for (const type of IMAGE_TYPES) {
    assert.equal(imageUpload.check({ type, size: IMAGE_MAX_SIZE }), null);
    assert.equal(imageUpload.check({ type, size: IMAGE_MAX_SIZE + 1 }), "too_large");
  }
  assert.equal(imageUpload.check({ type: "image/jpg", size: 1 }), null);
  assert.equal(imageUpload.check({ type: "image/svg+xml", size: 1 }), "type");
});
