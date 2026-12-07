import { NextResponse } from "next/server";
import { getDb } from "@/lib/vocab/db";
import { extractCards } from "@/lib/vocab/extract";
import { errorResponse } from "@/lib/vocab/http";
import { processBatch } from "@/lib/vocab/store";

// Turning one batch of lines into cards can take a few minutes.
export const maxDuration = 300;

/** Handles one batch; the page calls it again until nothing is pending. */
export async function POST() {
  try {
    return NextResponse.json(await processBatch(await getDb(), extractCards));
  } catch (error) {
    return errorResponse("api/vocab/process", error);
  }
}
