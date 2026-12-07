import { NextResponse } from "next/server";
import { MissingDatabaseError } from "./db";
import { ExtractionError } from "./extract";

export function badRequest(message = "Invalid request") {
  return NextResponse.json({ error: message }, { status: 400 });
}

/** Messages meant for the learner are passed through; anything else stays in the log. */
export function errorResponse(route: string, error: unknown) {
  console.error(`[${route}]`, error);
  if (error instanceof MissingDatabaseError) {
    return NextResponse.json({ error: "The database is not set up yet (DATABASE_URL)." }, { status: 503 });
  }
  if (error instanceof ExtractionError) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}
