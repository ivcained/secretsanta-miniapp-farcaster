import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const BASE = process.env.SURPLUS_BASE || "https://api.surplusintelligence.ai";
const KEY = process.env.SURPLUS_INTELLIGENCE_API_KEY || "";
const MODEL = process.env.SURPLUS_TEXT_MODEL || "gemini-3.1-flash-lite";

const SYSTEM =
  "You write short, warm, natural copy for a Secret Santa gift exchange on Farcaster, mostly for the Network School (NS) community. Plain words only. No em dashes, no hashtags, at most one emoji. Never reveal or guess anyone's identity, never mention being an AI. Reply with JSON only.";

type Ctx = Record<string, unknown>;

async function chat(userPrompt: string, maxTokens = 400): Promise<string | null> {
  if (!KEY) return null;
  try {
    const res = await fetch(`${BASE}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.9,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) {
      console.error("[generate] upstream", res.status, (await res.text()).slice(0, 200));
      return null;
    }
    const j = await res.json();
    const content: string | undefined = j?.choices?.[0]?.message?.content;
    return content ?? null;
  } catch (e) {
    console.error("[generate] upstream error", e);
    return null;
  }
}

function parseJsonLoose(text: string | null): Ctx | null {
  if (!text) return null;
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(trimmed) as Ctx;
  } catch {
    const m = trimmed.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try {
      return JSON.parse(m[0]) as Ctx;
    } catch {
      return null;
    }
  }
}

const FALLBACK_NAMES = [
  "Holiday Spirit Chain",
  "Mystery Gift Circle",
  "Secret Santa Society",
  "Winter Wishes Chain",
  "Secret Gifting Club",
];
const FALLBACK_DESCRIPTIONS = [
  "Join the chain, get a secret giftee, and spread some holiday cheer.",
  "One gift in, one gift out, nobody knows who sent it.",
  "A small circle of festive strangers handing out surprises.",
];
const FALLBACK_GIFT_NOTES = [
  "Happy holidays! You were picked by a stranger who hopes this makes your week better.",
  "No name, just holiday spirit. Enjoy the gift and pass the cheer along.",
  "Someone in the chain thought you deserved a little surprise this season.",
];
const FALLBACK_THANKS = [
  "Thank you, mystery Santa. This made my day.",
  "No idea who you are, but thank you for the thoughtful gift.",
  "Dear secret Santa, thank you. Paying it forward next year.",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export async function POST(request: NextRequest) {
  let body: { type?: string; context?: Ctx };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid JSON" }, { status: 400 });
  }
  const type = body.type || "";
  const ctx: Ctx = body.context || {};

  let prompt = "";
  if (type === "chain") {
    const mode = ctx.isNs
      ? "NS IRL mode: for Network School members meeting in person"
      : "open mode: for anyone on Farcaster";
    prompt = `Write details for a Secret Santa gift exchange chain on Farcaster.
Theme: ${ctx.theme || "General"}.
${mode}.
${ctx.minParticipants || 2} to ${ctx.maxParticipants || 20} participants.
Return strict JSON: {"name": "...", "description": "..."}
name: 2 to 6 words, playful, no emoji. description: one or two sentences under 180 characters saying who it is for and what happens.`;
  } else if (type === "gift_message") {
    prompt = `Write a short anonymous gift note from a Secret Santa to their recipient.
${ctx.recipient ? `Recipient: @${ctx.recipient}.` : ""}
Gift type: ${ctx.giftType || "digital"}.
${ctx.chainName ? `Chain: ${ctx.chainName}.` : ""}
Under 220 characters. Warm, playful, no name, nothing identifying.
Return strict JSON: {"message": "..."}`;
  } else if (type === "thank_you") {
    prompt = `Write a short anonymous thank-you note from a gift recipient to their Secret Santa.
${ctx.chainName ? `Chain: ${ctx.chainName}.` : ""}
Under 200 characters. Warm, genuine, no name.
Return strict JSON: {"message": "..."}`;
  } else {
    return NextResponse.json({ ok: false, error: "unknown type" }, { status: 400 });
  }

  const raw = await chat(prompt);
  const parsed = parseJsonLoose(raw);

  if (type === "chain") {
    const name = typeof parsed?.name === "string" ? parsed.name.trim().slice(0, 80) : "";
    const description =
      typeof parsed?.description === "string" ? parsed.description.trim().slice(0, 300) : "";
    if (name) {
      return NextResponse.json({ ok: true, data: { name, description } });
    }
    return NextResponse.json({
      ok: true,
      data: { name: pick(FALLBACK_NAMES), description: pick(FALLBACK_DESCRIPTIONS) },
    });
  }

  const message = typeof parsed?.message === "string" ? parsed.message.trim().slice(0, 400) : "";
  if (message) return NextResponse.json({ ok: true, data: { message } });
  return NextResponse.json({
    ok: true,
    data: { message: type === "thank_you" ? pick(FALLBACK_THANKS) : pick(FALLBACK_GIFT_NOTES) },
  });
}
