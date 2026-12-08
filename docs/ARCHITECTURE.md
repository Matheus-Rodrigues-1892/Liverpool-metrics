# Arquitetura do Sistema — Anfield Analytics

## 1. Visão Geral do Fluxo de Dados

O sistema adota uma arquitetura **ETL Offline/Sob Demanda + Cache Local em JSON + Aplicação Full-Stack Next.js** para garantir velocidade de renderização, resiliência contra *rate-limiting* de fontes externas e reprodutibilidade do modelo preditivo.

```text
+---------------------------------------------------------------+
| Fontes Externas (ESPN Public API: eng.1, uefa.champions, efl) |
+-------------------------------+-------------------------------+
                                |
                                v  (scripts/sync_data.py)
+---------------------------------------------------------------+
| Pipeline ETL Python                                           |
|  - Coleta paralela de boxscores e escalações por partida      |
|  - Resolução de posição tática real (ignora rótulo "SUB")     |
|  - Derivação de xG/xGA, PPDA, Pressing Index, SCA e Heatmaps  |
+-------------------------------+-------------------------------+
                                |
                                v
+---------------------------------------------------------------+
| Snapshot Local: data/liverpool_26_27.json                     |
+-------------------------------+-------------------------------+
                                |
          +---------------------+---------------------+
          |                                           |
          v                                           v
+-------------------+                       +-------------------+
| Next.js Server    |                       | API Routes        |
| (page.tsx)        |                       | /api/stats        |
| Carregamento SSR  |                       | /api/predict      |
+---------+---------+                       | /api/sync         |
          |                                 +---------+---------+
          +---------------------+---------------------+
                                |
                                v
+---------------------------------------------------------------+
| Frontend Interativo (LiverpoolDashboard.tsx)                  |
|  - Aba Time: TeamOverviewTab + TeamCharts + MatchHistoryTable |
|  - Aba Jogadores: PlayersTab (Sidebar + KDE Canvas + Radar)   |
|  - Aba Previsão: MatchPredictorTab + ScoreMatrix              |
+---------------------------------------------------------------+
```

---

## 2. Pipeline ETL (`scripts/sync_data.py`)

### Coleta Multi-Competição
O script consulta três competições do Liverpool FC (`ESPN_TEAM_ID = "364"`):
- `eng.1` — Premier League
- `uefa.champions` — UEFA Champions League
- `eng.league_cup` — Carabao Cup (EFL Cup)

Para cada partida finalizada, um `ThreadPoolExecutor` busca o `summary?event={id}` contendo `boxscore.teams` e `rosters`.

### Resolução da Posição Tática Real dos Jogadores
Quando um atleta entra como reserva em uma partida, a ESPN registra `position.abbreviation = "SUB"`. Para evitar classificação incorreta de setor:
1. O ETL contabiliza a frequência de posições táticas reais (`CD-L`, `CD-R`, `LB`, `RB`, `DM`, `AM`, `RM`, `LM`, `F`, etc.) nas partidas em que o atleta foi titular (`!= "SUB"`).
2. Caso o atleta só tenha entrado do banco, utiliza a posição oficial do cadastro `/roster` (`Goalkeeper`, `Defender`, `Midfielder`, `Forward`).

### Persistência e Fallback
- O comando `python scripts/sync_data.py --dry-run` valida a coleta sem alterar o disco.
- Caso uma fonte externa falhe durante uma ressincronização, os dados existentes em `data/liverpool_26_27.json` são preservados como fallback.

---

## 3. Visualização de Mapas de Calor (`PitchHeatmap.tsx`)

A visualização espacial combina **duas camadas sincronizadas**:
1. **Camada Inferior (`<canvas width={210} height={136}>`):** calcula uma grade contínua de densidade por **Kernel Density Estimation (KDE) Gaussiana 2D** a partir de `heatmapPoints` (`x, y ∈ [0, 100]`) e mapeia a intensidade normalizada para uma paleta térmica (`transparente -> verde/ciano -> amarelo -> laranja -> vermelho`).
2. **Camada Superior (`<svg viewBox="0 0 105 68">`):** desenha as marcações oficiais do gramado (`105m x 68m`), seta de direção de ataque e os círculos interativos de finalizações (`shotsMap`) com raio proporcional ao `xG` e `transformBox: "fill-box"` para evitar deslocamentos no hover.

---

## 4. Segurança e Operação de Sincronização (`/api/sync`)

A rota `POST /api/sync` executa `scripts/sync_data.py` via `execFile` (sem shell interpolation) com:
- **Lock de execução:** bloqueia execuções simultâneas (`HTTP 429`).
- **Cooldown:** intervalo mínimo de 30 segundos entre sincronizações.
- **Timeout:** limite de 45 segundos para o processo Python.
