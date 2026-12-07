import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { extractCards, ExtractionError } from "./extract";

// A stand-in for the Claude API, so the request and the reply handling can be
// checked without a key or any cost.
let server: Server;
let received: { headers: IncomingHttpHeaders; body: Record<string, unknown> };
let reply = { text: "", stopReason: "end_turn" };

const event = (type: string, data: object) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;

beforeAll(async () => {
  server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      received = { headers: request.headers, body: JSON.parse(body) };
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.end(
        event("message_start", {
          message: {
            id: "msg_test", type: "message", role: "assistant", model: "claude-opus-5-5",
            content: [], stop_reason: null, stop_sequence: null,
            usage: { input_tokens: 1000, output_tokens: 1 },
          },
        }) +
          event("content_block_start", { index: 0, content_block: { type: "text", text: "" } }) +
          event("content_block_delta", { index: 0, delta: { type: "text_delta", text: reply.text } }) +
          event("content_block_stop", { index: 0 }) +
          event("message_delta", {
            delta: { stop_reason: reply.stopReason, stop_sequence: null },
            usage: { output_tokens: 500 },
          }) +
          event("message_stop", {}),
      );
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
});

afterAll(() => {
  vi.unstubAllEnvs();
  server.close();
});

const line = { hash: "h", section: "Lesson", text: "poprosze herbate", context: "w kawiarni", flagged: false };

describe("extractCards", () => {
  it("asks for structured cards and reads them back with their cost", async () => {
    reply = {
      stopReason: "end_turn",
      text: JSON.stringify({
        cards: [{
          line: 1, polish: " Poproszę herbatę. ", english: "A tea, please.", pos: "phrase", topic: "errands",
          semantic_set: null, example_pl: null, example_en: null, gender: null, aspect_partner: null,
          form_ja: null, form_ty: null, confident: true, note: null,
        }],
      }),
    };
    const result = await extractCards([line]);

    expect(result.cards).toMatchObject([{ line: 1, polish: "Poproszę herbatę.", topic: "errands", examplePl: null }]);
    expect(result.costUsd).toBeCloseTo((1000 * 4 + 500 * 20) / 1_000_000);
    expect(received.headers["anthropic-beta"]).toContain("server-side-fallback-2026-07-01");
    expect(received.body).toMatchObject({
      model: "claude-opus-5-5",
      stream: true,
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema" } },
    });
    expect(JSON.stringify(received.body.messages)).toContain("1. [section: Lesson] poprosze herbate");
  });

  it("reports a refusal instead of returning cards", async () => {
    reply = { stopReason: "refusal", text: "" };
    await expect(extractCards([line])).rejects.toThrow(ExtractionError);
    await expect(extractCards([line])).rejects.toThrow("Claude declined these lines.");

    reply = { stopReason: "max_tokens", text: "{\"cards\": [" };
    await expect(extractCards([line])).rejects.toThrow("The answer was cut off.");
  });
});
