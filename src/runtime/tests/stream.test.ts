import assert from "node:assert/strict";
import test from "node:test";
import { api } from "../../lib/api.ts";

test("聊天和卡片探索均保留多行 token，跳过无效数据", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    new Response(
      'event: token\ndata: null\n\n: ping\n\n' +
      'event: token\r\ndata: {"text":\r\ndata: "你好"}\r\n\r\n' +
      'event: done\ndata: {}\n\n',
    ),
  );
  const seen: string[] = [];
  const handlers = {
    onToken: (text: string) => seen.push(text),
    onDone: () => seen.push("done"),
  };
  await api.chatStream({ message: "测试" }, handlers);
  await api.exploreCard({ term: "测试", mode: "child" }, handlers);
  assert.deepEqual(seen, ["你好", "done", "你好", "done"]);
});
