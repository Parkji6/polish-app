import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { isRateLimited } from "@/lib/rateLimit";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const client = new Anthropic();
    const { messages, systemPrompt, levelProfile, targetWords } = await request.json() as {
      messages: { role: "user" | "assistant"; content: string }[];
      systemPrompt: string;
      levelProfile?: string;
      targetWords?: { pl: string; en: string }[];
    };

    console.log(`[api/chat] received ${messages.length} msg(s)`);

    const basePrompt = levelProfile
      ? `${levelProfile}\n\n---\n\n${systemPrompt}`
      : systemPrompt;

    // Words the learner is currently trying to memorise. Sanitised: capped in
    // count and length, since this comes from the client.
    const targets = (Array.isArray(targetWords) ? targetWords : [])
      .filter((t) => t && typeof t.pl === "string" && typeof t.en === "string")
      .slice(0, 8)
      .map((t) => `- ${t.pl.slice(0, 60)} (${t.en.slice(0, 60)})`);

    const fullSystemPrompt = targets.length
      ? `${basePrompt}\n\n---\n\nTARGET WORDS — the learner is trying to memorise these words and phrases to move from A2 to B1:\n${targets.join("\n")}\n\nWork them into the conversation naturally, a couple per turn at most, in whatever grammatical form fits. Never force one if it doesn't fit the moment, and never list them. Prefer asking questions whose natural answer uses a target word. If the learner uses one correctly, just carry on — don't comment on it.`
      : basePrompt;

    // Cap to last 20 messages to avoid token-limit failures in long conversations.
    // The *enters* trigger is always prepended, so the model never sees a bare assistant-first history.
    const capped = messages.slice(-20);
    if (capped.length < messages.length) {
      console.log(`[api/chat] capped history to last ${capped.length} msg(s)`);
    }

    const apiMessages = [
      { role: "user" as const, content: "*enters*" },
      ...capped.map((m) => ({ role: m.role, content: m.content })),
    ];

    console.log(`[api/chat] forwarding ${apiMessages.length} msg(s) to model`);

    const response = await client.messages.create(
      {
        model: "claude-haiku-4-5-20251001",
        max_tokens: 256,
        system: fullSystemPrompt,
        messages: apiMessages,
      },
      { timeout: 30_000 },
    );

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";

    console.log("[api/chat] reply generated");
    return NextResponse.json({ content: text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[api/chat] error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
