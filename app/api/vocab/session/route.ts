import { NextResponse } from "next/server";
import { getDb } from "@/lib/vocab/db";
import { errorResponse } from "@/lib/vocab/http";
import { getSession } from "@/lib/vocab/store";

export async function GET() {
  try {
    const queue = await getSession(await getDb(), new Date());
    return NextResponse.json({ queue });
  } catch (error) {
    return errorResponse("api/vocab/session", error);
  }
}
