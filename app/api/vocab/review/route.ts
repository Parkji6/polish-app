import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/vocab/db";
import { badRequest, errorResponse } from "@/lib/vocab/http";
import { submitReview } from "@/lib/vocab/store";

const Body = z.object({
  itemId: z.number().int().positive(),
  grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  answer: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest();
  try {
    const { itemId, grade, answer } = body.data;
    const next = await submitReview(await getDb(), itemId, grade, answer ?? null, new Date());
    if (!next) return NextResponse.json({ error: "Unknown word." }, { status: 404 });
    return NextResponse.json({ stage: next.stage, due: next.card.due });
  } catch (error) {
    return errorResponse("api/vocab/review", error);
  }
}
