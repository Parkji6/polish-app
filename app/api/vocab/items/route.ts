import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/vocab/db";
import { badRequest, errorResponse } from "@/lib/vocab/http";
import { approveAll, listItems, removeItem, updateItem } from "@/lib/vocab/store";

const ROUTE = "api/vocab/items";

const Patch = z.union([
  z.object({ approveAll: z.literal(true) }),
  z.object({
    id: z.number().int().positive(),
    polish: z.string().trim().min(1).max(400).optional(),
    english: z.string().trim().min(1).max(400).optional(),
    examplePl: z.string().trim().max(400).optional(),
    status: z.enum(["active", "check", "suspended"]).optional(),
  }),
]);

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const result = await listItems(await getDb(), {
      status: params.get("status") ?? undefined,
      topic: params.get("topic") ?? undefined,
      pos: params.get("pos") ?? undefined,
      search: params.get("search") ?? undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(ROUTE, error);
  }
}

export async function PATCH(request: Request) {
  const body = Patch.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest();
  try {
    const db = await getDb();
    if ("approveAll" in body.data) {
      return NextResponse.json({ approved: await approveAll(db) });
    }
    const { id, ...changes } = body.data;
    const found = await updateItem(db, id, changes);
    return found ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Unknown word." }, { status: 404 });
  } catch (error) {
    return errorResponse(ROUTE, error);
  }
}

export async function DELETE(request: Request) {
  const body = z.object({ id: z.number().int().positive() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest();
  try {
    await removeItem(await getDb(), body.data.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(ROUTE, error);
  }
}
