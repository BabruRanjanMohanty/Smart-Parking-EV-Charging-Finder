import { NextRequest, NextResponse } from "next/server";
import { readDatabase } from "@/lib/store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = readDatabase();
  const station = db.stations.find((s) => s.id === id);

  if (!station) {
    return NextResponse.json({ error: "Station not found" }, { status: 404 });
  }

  return NextResponse.json({ station });
}
