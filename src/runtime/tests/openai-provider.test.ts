import assert from "node:assert/strict";
import test from "node:test";
import { chatStream, LlmError } from "../llm.ts";

async function replay() {
  const chunks = [];
  for await (const chunk of chatStream(
    { base_url: "http://localhost/v1", model: "fixture", api_key: "fixture" },
    [{ role: "user", content: "test" }],
  )) chunks.push(chunk);
  return chunks;
}

test("模型流按工具编号合并参数，DONE 之后忽略后续文本", async (t) => {
  const frames = [
    { choices: [{ delta: { content: "你好", tool_calls: [{ index: 0, id: "t", function: { name: "ask", arguments: '{"n":' } }] } }] },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { arguments: "1}" } }] }, finish_reason: "tool_calls" }] },
    { choices: [], usage: { total_tokens: 8 } },
    "[DONE]",
    { choices: [{ delta: { content: "多余" } }] },
  ];
  t.mock.method(globalThis, "fetch", async () => new Response(
    frames.map(frame => "data: " + (typeof frame === "string" ? frame : JSON.stringify(frame)) + "\n\n").join(""),
  ));
  assert.deepEqual(await replay(), [
    { type: "token", text: "你好" },
    { type: "tool_calls", calls: [{ id: "t", name: "ask", arguments: '{"n":1}' }] },
  ]);
});

test("流内错误不透传上游原文，截断时不返回工具调用", async (t) => {
  const frames = [
    { error: { message: "private" } },
    { choices: [{ delta: { tool_calls: [{ index: 0, function: { name: "ask", arguments: "{" } }] } }] },
  ];
  t.mock.method(globalThis, "fetch", async () => new Response("data: " + JSON.stringify(frames.shift()) + "\n\n"));
  await assert.rejects(replay(), e => e instanceof LlmError && !e.message.includes("private"));
  await assert.rejects(replay(), LlmError);
});

test("并行工具分片按索引排序，重复的调用 ID 和缺少结束原因的请求被拒绝", async (t) => {
  const call = (index: number, id: string) => ({ index, id, function: { name: "ask", arguments: '{"n":' } });
  const data = (id: string, finish_reason: string | null) => [
    { choices: [{ delta: { tool_calls: [call(1, id), call(0, "a")] } }] },
    { choices: [{ delta: { tool_calls: [
      { index: 0, function: { arguments: "1}" } },
      { index: 1, function: { arguments: "2}" } },
    ] }, finish_reason }] },
  ].map(frame => "data: " + JSON.stringify(frame) + "\n\n").join("") + "data: [DONE]\n\n";
  const responses = [data("b", "tool_calls"), data("b", null), data("a", "tool_calls")];
  t.mock.method(globalThis, "fetch", async () => new Response(responses.shift()));
  assert.deepEqual(await replay(), [{ type: "tool_calls", calls: [
    { id: "a", name: "ask", arguments: '{"n":1}' },
    { id: "b", name: "ask", arguments: '{"n":2}' },
  ] }]);
  await assert.rejects(replay(), LlmError);
  await assert.rejects(replay(), LlmError);
});

test("Anthropic 和 Responses 仍走各自的增量协议", async (t) => {
  const frames = [
    { type: "content_block_delta", delta: { type: "text_delta", text: "甲" } },
    { type: "response.output_text.delta", delta: "乙" },
  ];
  t.mock.method(globalThis, "fetch", async () => new Response("data: " + JSON.stringify(frames.shift()) + "\n\n"));
  for (const [protocol, text] of [["anthropic", "甲"], ["responses", "乙"]] as const) {
    const chunks = [];
    for await (const chunk of chatStream(
      { protocol, base_url: "http://localhost/v1", model: "fixture", api_key: "fixture" },
      [{ role: "user", content: "test" }],
    )) chunks.push(chunk);
    assert.deepEqual(chunks, [{ type: "token", text }]);
  }
});
