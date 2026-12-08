import { NextResponse } from "next/server";
import { loadLiverpoolDataset } from "@/lib/data/loader";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dataset = loadLiverpoolDataset();
    return NextResponse.json(dataset);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao carregar dados";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
