import { NextRequest, NextResponse } from "next/server";
import { loadLiverpoolDataset } from "@/lib/data/loader";
import { predictNextMatch } from "@/lib/prediction/model";
import type { PredictionInputs } from "@/types/football";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as PredictionInputs;
    const dataset = loadLiverpoolDataset();
    const prediction = predictNextMatch(body, dataset.matches);
    return NextResponse.json(prediction);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao calcular previsão";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
