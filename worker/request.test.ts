import { describe, expect, it } from "vitest";
import { isApprovalPayload, readBoundedJson } from "./request";

describe("readBoundedJson", () => {
  it("accepts valid JSON with an application/json content type", async () => {
    const request = new Request("https://example.com/event", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ approved: true })
    });
    const result = await readBoundedJson<{ approved: boolean }>(request, 1024);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toEqual({ approved: true });
  });

  it("rejects a missing or incorrect content type", async () => {
    const request = new Request("https://example.com/event", {
      method: "POST",
      body: JSON.stringify({ approved: true })
    });
    const result = await readBoundedJson(request, 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(415);
  });

  it("rejects malformed Content-Length", async () => {
    const request = new Request("https://example.com/event", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": "not-a-number"
      },
      body: "{}"
    });
    const result = await readBoundedJson(request, 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });

  it("rejects an oversized declared Content-Length before reading the body", async () => {
    const request = new Request("https://example.com/event", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "content-length": "2048"
      },
      body: "{}"
    });
    const result = await readBoundedJson(request, 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
  });

  it("rejects an oversized streamed body even without Content-Length", async () => {
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"approved":true,"extra":"too large"}'));
        controller.close();
      }
    });
    const request = new Request("https://example.com/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      duplex: "half"
    } as RequestInit & { duplex: "half" });
    const result = await readBoundedJson(request, 12);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
  });

  it("rejects malformed JSON", async () => {
    const request = new Request("https://example.com/event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{"
    });
    const result = await readBoundedJson(request, 1024);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });
});

describe("isApprovalPayload", () => {
  it("accepts a boolean decision and a bounded optional comment", () => {
    expect(isApprovalPayload({ approved: true })).toBe(true);
    expect(isApprovalPayload({ approved: false, comment: "Needs revision." })).toBe(true);
  });

  it("rejects missing or invalid approval decisions and oversized comments", () => {
    expect(isApprovalPayload({})).toBe(false);
    expect(isApprovalPayload({ approved: "yes" })).toBe(false);
    expect(isApprovalPayload({ approved: true, comment: 42 })).toBe(false);
    expect(isApprovalPayload({ approved: true, comment: "x".repeat(2001) })).toBe(false);
    expect(isApprovalPayload(null)).toBe(false);
  });
});
