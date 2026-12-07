import { NextResponse } from "next/server";
import { getDb } from "@/lib/vocab/db";
import { errorResponse } from "@/lib/vocab/http";
import { getStats } from "@/lib/vocab/store";

export async function GET() {
  try {
    return NextResponse.json(await getStats(await getDb(), new Date()));
  } catch (error) {
    return errorResponse("api/vocab/stats", error);
  }
}
