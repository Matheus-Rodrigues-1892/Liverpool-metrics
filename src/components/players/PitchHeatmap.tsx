"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { HeatmapPoint, ShotEvent } from "@/types/football";

interface PitchHeatmapProps {
  playerName: string;
  position: string;
  heatmapPoints: HeatmapPoint[];
  shotsMap: ShotEvent[];
}

type LayerMode = "heatmap" | "shots" | "both";

function thermalColor(t: number): [number, number, number, number] {
  // t em [0, 1] -> transparente -> verde/ciano -> amarelo -> laranja -> vermelho intenso
  if (t <= 0.04) return [0, 0, 0, 0];
  const stops: [number, [number, number, number, number]][] = [
    [0.04, [16, 185, 129, 10]],
    [0.25, [0, 178, 169, 115]],
    [0.5, [246, 235, 97, 175]],
    [0.75, [249, 115, 22, 210]],
    [1.0, [225, 29, 72, 240]],
  ];

  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i - 1];
    const [t2, c2] = stops[i];
    if (t <= t2) {
      const ratio = (t - t1) / (t2 - t1);
      return [
        Math.round(c1[0] + (c2[0] - c1[0]) * ratio),
        Math.round(c1[1] + (c2[1] - c1[1]) * ratio),
        Math.round(c1[2] + (c2[2] - c1[2]) * ratio),
        Math.round(c1[3] + (c2[3] - c1[3]) * ratio),
      ];
    }
  }
  return [225, 29, 72, 240];
}

export function PitchHeatmap({
  playerName,
  position,
  heatmapPoints,
  shotsMap,
}: PitchHeatmapProps) {
  const [layer, setLayer] = useState<LayerMode>("both");
  const [hoveredShot, setHoveredShot] = useState<ShotEvent | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Renderiza mapa de calor suave via Kernel Density Estimation (KDE) 2D em Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    if (layer === "shots" || heatmapPoints.length === 0) return;

    const density = new Float32Array(width * height);
    const sigmaX = width * 0.085;
    const sigmaY = height * 0.11;
    const invTwoSigmaX2 = 1 / (2 * sigmaX * sigmaX);
    const invTwoSigmaY2 = 1 / (2 * sigmaY * sigmaY);
    const cutX = Math.ceil(sigmaX * 2.6);
    const cutY = Math.ceil(sigmaY * 2.6);

    for (const pt of heatmapPoints) {
      const px = (pt.x / 100) * width;
      const py = (pt.y / 100) * height;
      const minX = Math.max(0, Math.floor(px - cutX));
      const maxX = Math.min(width - 1, Math.ceil(px + cutX));
      const minY = Math.max(0, Math.floor(py - cutY));
      const maxY = Math.min(height - 1, Math.ceil(py + cutY));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - py;
        const dyTerm = dy * dy * invTwoSigmaY2;
        const rowOffset = y * width;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - px;
          const val = pt.weight * Math.exp(-(dx * dx * invTwoSigmaX2 + dyTerm));
          density[rowOffset + x] += val;
        }
      }
    }

    let maxD = 0.001;
    for (let i = 0; i < density.length; i++) {
      if (density[i] > maxD) maxD = density[i];
    }

    const img = ctx.createImageData(width, height);
    for (let i = 0; i < density.length; i++) {
      const norm = Math.pow(density[i] / maxD, 0.85);
      const [r, g, b, a] = thermalColor(norm);
      const idx = i * 4;
      img.data[idx] = r;
      img.data[idx + 1] = g;
      img.data[idx + 2] = b;
      img.data[idx + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
  }, [heatmapPoints, layer]);

  // Distribuição por terços e corredores a partir dos pontos do heatmap
  const zoneStats = useMemo(() => {
    const totalW = heatmapPoints.reduce((s, p) => s + p.weight, 0) || 1;
    let defThird = 0;
    let midThird = 0;
    let attThird = 0;
    let leftLane = 0;
    let centerLane = 0;
    let rightLane = 0;

    for (const p of heatmapPoints) {
      if (p.x < 33.3) defThird += p.weight;
      else if (p.x < 66.6) midThird += p.weight;
      else attThird += p.weight;

      if (p.y < 33.3) leftLane += p.weight;
      else if (p.y < 66.6) centerLane += p.weight;
      else rightLane += p.weight;
    }

    const pct = (v: number) => Math.round((v / totalW) * 100);
    return {
      defThird: pct(defThird),
      midThird: pct(midThird),
      attThird: pct(attThird),
      leftLane: pct(leftLane),
      centerLane: pct(centerLane),
      rightLane: pct(rightLane),
    };
  }, [heatmapPoints]);

  const shotColor = (res: ShotEvent["result"]) => {
    if (res === "Goal") return "#10B981";
    if (res === "Saved") return "#F6EB61";
    if (res === "Blocked") return "#94A3B8";
    return "#EF4444";
  };

  const shotLabel = (res: ShotEvent["result"]) => {
    if (res === "Goal") return "⚽ Gol";
    if (res === "Saved") return "🧤 Defendido";
    if (res === "Blocked") return "🛡️ Bloqueado";
    return "↗️ Para fora";
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#12171E] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-white">
            Mapa de Calor KDE & Finalizações — {playerName} ({position})
          </h4>
          <p className="text-xs text-slate-400">
            Direção de ataque: esquerda → direita • Densidade gaussiana contínua (0–100)
          </p>
        </div>

        <div className="flex rounded-xl border border-white/10 bg-[#0B0E11] p-1 text-xs">
          {[
            { id: "both" as const, label: "Ambos" },
            { id: "heatmap" as const, label: "Mapa de Calor" },
            { id: "shots" as const, label: "Chutes (xG)" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setLayer(opt.id);
                setHoveredShot(null);
              }}
              className={`rounded-lg px-2.5 py-1 font-medium transition ${
                layer === opt.id
                  ? "bg-[#C8102E] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campo com Canvas KDE + SVG de linhas e chutes sobrepostos */}
      <div
        className="relative aspect-[105/68] w-full overflow-hidden rounded-xl border border-emerald-500/25 bg-[#0c2117]"
        onMouseLeave={() => setHoveredShot(null)}
      >
        {/* Listras do gramado */}
        <div className="absolute inset-0 grid grid-cols-10">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div
              key={idx}
              className={idx % 2 === 0 ? "bg-[#10291d]" : "bg-[#0d2218]"}
            />
          ))}
        </div>

        {/* Camada Canvas KDE */}
        <canvas
          ref={canvasRef}
          width={210}
          height={136}
          className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200 ${
            layer === "shots" ? "opacity-0" : "opacity-95"
          }`}
        />

        {/* Linhas oficiais e Marcadores de Chute em SVG */}
        <svg viewBox="0 0 105 68" className="relative z-10 h-full w-full select-none">
          <g stroke="rgba(255,255,255,0.46)" strokeWidth="0.35" fill="none">
            <rect x={2} y={2} width={101} height={64} />
            <line x1={52.5} y1={2} x2={52.5} y2={66} />
            <circle cx={52.5} cy={34} r={9.15} />
            <circle cx={52.5} cy={34} r={0.55} fill="rgba(255,255,255,0.65)" />

            {/* Área defensiva (esquerda) */}
            <rect x={2} y={13.84} width={16.5} height={40.32} />
            <rect x={2} y={24.84} width={5.5} height={18.32} />
            <path d="M 18.5 26.7 A 9.15 9.15 0 0 1 18.5 41.3" />

            {/* Área ofensiva (direita) */}
            <rect x={86.5} y={13.84} width={16.5} height={40.32} />
            <rect x={97.5} y={24.84} width={5.5} height={18.32} />
            <path d="M 86.5 26.7 A 9.15 9.15 0 0 0 86.5 41.3" />
          </g>

          {/* Seta indicando direção de ataque */}
          <g opacity={0.65}>
            <line x1={42} y1={63.5} x2={63} y2={63.5} stroke="#F6EB61" strokeWidth="0.45" />
            <polygon points="63,62.3 65.5,63.5 63,64.7" fill="#F6EB61" />
          </g>

          {/* Chutes (com transformBox: fill-box para não saltar ao dar hover!) */}
          {(layer === "shots" || layer === "both") &&
            shotsMap.map((shot) => {
              const cx = (shot.x / 100) * 105;
              const cy = (shot.y / 100) * 68;
              const r = Math.max(1.25, Math.min(3.4, 1.15 + shot.xg * 4.1));
              const isActive = hoveredShot?.id === shot.id;
              return (
                <circle
                  key={shot.id}
                  cx={cx}
                  cy={cy}
                  r={isActive ? r * 1.35 : r}
                  fill={shotColor(shot.result)}
                  fillOpacity={isActive ? 1 : 0.88}
                  stroke={isActive ? "#FFFFFF" : "#0B0E11"}
                  strokeWidth={isActive ? 0.65 : 0.4}
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  className="cursor-pointer transition-all duration-150"
                  onMouseEnter={() => setHoveredShot(shot)}
                />
              );
            })}
        </svg>

        {hoveredShot && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-xl border border-white/15 bg-[#0B0E11]/95 px-3 py-2 text-xs text-slate-200 shadow-xl">
            <div className="font-semibold text-white">
              {shotLabel(hoveredShot.result)} • {hoveredShot.minute}&apos;
            </div>
            <div className="text-slate-400">
              xG: <span className="font-mono text-emerald-300">{hoveredShot.xg.toFixed(2)}</span> •{" "}
              {hoveredShot.situation}
            </div>
          </div>
        )}
      </div>

      {/* Zonas de atuação (Terços + Corredores) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-white/5 bg-[#0B0E11]/70 p-3 text-xs">
          <div className="mb-1.5 font-medium text-slate-300">Ocupação por Terço do Campo</div>
          <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
            <div style={{ width: `${zoneStats.defThird}%` }} className="bg-cyan-500" />
            <div style={{ width: `${zoneStats.midThird}%` }} className="bg-amber-400" />
            <div style={{ width: `${zoneStats.attThird}%` }} className="bg-[#C8102E]" />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
            <span>Defesa: {zoneStats.defThird}%</span>
            <span>Meio: {zoneStats.midThird}%</span>
            <span>Ataque: {zoneStats.attThird}%</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/5 bg-[#0B0E11]/70 p-3 text-xs">
          <div className="mb-1.5 font-medium text-slate-300">Ocupação por Corredor</div>
          <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
            <div style={{ width: `${zoneStats.leftLane}%` }} className="bg-emerald-500" />
            <div style={{ width: `${zoneStats.centerLane}%` }} className="bg-yellow-400" />
            <div style={{ width: `${zoneStats.rightLane}%` }} className="bg-rose-500" />
          </div>
          <div className="mt-1.5 flex justify-between text-[11px] text-slate-400">
            <span>Esq: {zoneStats.leftLane}%</span>
            <span>Centro: {zoneStats.centerLane}%</span>
            <span>Dir: {zoneStats.rightLane}%</span>
          </div>
        </div>
      </div>

      {/* Legenda */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-8 rounded-full bg-gradient-to-r from-[#00b2a9] via-[#f6eb61] to-[#e11d48]" />
            Intensidade de presença
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            Gol
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F6EB61]" />
            Defendido
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Para fora
          </span>
        </div>
        <span>{shotsMap.length} finalizações mapeadas</span>
      </div>
    </div>
  );
}
