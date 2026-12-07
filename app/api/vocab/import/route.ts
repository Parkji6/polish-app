import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/vocab/db";
import { badRequest, errorResponse } from "@/lib/vocab/http";
import { importLines } from "@/lib/vocab/store";

const Body = z.object({
  sourceName: z.string().min(1).max(200),
  lines: z
    .array(
      z.object({
        section: z.string().max(400).nullable(),
        text: z.string().min(1).max(400),
        flagged: z.boolean(),
      }),
    )
    .max(2000),
});

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest("The file could not be read.");
  try {
    const added = await importLines(await getDb(), body.data.sourceName, body.data.lines);
    return NextResponse.json({ added });
  } catch (error) {
    return errorResponse("api/vocab/import", error);
  }
}
