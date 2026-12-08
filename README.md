# Anfield Analytics — Liverpool FC (Temporada 2026/27)

Portal analítico completo da temporada **2026/27 do Liverpool FC** (Premier League, UEFA Champions League e Carabao Cup), combinando coleta automatizada de dados na internet, análise individual de elenco com mapas de calor KDE e um modelo estatístico preditivo para o próximo jogo.

---

## Principais Funcionalidades

1. **Aba 1 — Time (Temporada 26/27)**
   - Filtro por competição (`Todas`, `Premier League`, `Champions League`, `Carabao Cup`).
   - KPIs de **gols feitos**, **gols sofridos**, **`xG`**, **`xGA`**, **grandes chances criadas**, **distância percorrida**, **posse de bola**, **PPDA** e **clean sheets**.
   - Gráficos de evolução jogo a jogo (`xG` vs `xGA`), comparação **Anfield vs. Visitante**, volume físico por partida e tabela histórica detalhada.

2. **Aba 2 — Jogadores & Mapas de Calor**
   - **Layout Master-Detail com barra lateral rolável:** busca por nome/posição, filtros por setor (`GOL`, `DEF`, `MEI`, `ATA`), ordenação por minutos, gols, `xG`, **Índice de Pressão** ou **Ações p/ Chute (SCA)**.
   - **Métricas individuais completas** (com toggle **Totais / Por 90 min**): gols, assistências, `xG`, `xA`, `npxG`, **Índice de Pressão (0–100)**, **Pressões/90**, **% de Recuperação**, **Passes que Geram Ação de Chute (`shotCreatingPasses` / `SCA`)**, **`GCA`**, passes progressivos, ações defensivas e distância/90.
   - **Mapa de Calor KDE 2D & Shot Map:** renderização térmica contínua via Kernel Density Estimation em `<canvas>` sobre o gramado oficial, barras de ocupação por terços e corredores, e marcadores interativos de finalizações proporcionais ao `xG`.
   - **Radar Tático:** comparação por setor em 6 eixos (`xG/90`, `SCA/90`, `Passes Chave/90`, `Índice de Pressão`, `Passes Prog./90`, `Ações Def./90`).

3. **Aba 3 — Previsão do Próximo Jogo**
   - Seleção entre os próximos confrontos reais do calendário 2026/27.
   - **Modelo Poisson Bivariado / Dixon-Coles Ajustado** considerando forma recente ponderada por `xG`, desgaste físico (dias de descanso, jogos nos últimos 14 dias, carga acumulada), força do adversário, mando de campo em Anfield e disponibilidade do elenco.
   - **Explicabilidade contrafactual** em pontos percentuais para cada fator, **Simulador What-If** em tempo real e **Matriz de Placares Prováveis**.

---

## Stack Tecnológica

- **Frontend & API:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide React
- **Pipeline ETL:** Python 3.10+ (stdlib, zero dependências pip obrigatórias)
- **Testes:** Vitest

---

## Estrutura do Projeto

```text
liverpool-stats-26-27/
├── data/
│   └── liverpool_26_27.json          # Snapshot consolidado (jogos, elenco, próximos confrontos)
├── docs/
│   ├── ARCHITECTURE.md               # Arquitetura, fluxo ETL e API routes
│   └── METRICS_AND_MODEL.md          # Fórmulas de métricas e modelo preditivo Dixon-Coles
├── scripts/
│   └── sync_data.py                  # Coletor ETL (ESPN Public API + telemetria derivada)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── predict/route.ts      # POST: cálculo de probabilidades do próximo jogo
│   │   │   ├── stats/route.ts        # GET: leitura do snapshot consolidado
│   │   │   └── sync/route.ts         # POST: aciona scripts/sync_data.py
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── LiverpoolDashboard.tsx    # Shell principal, header e navegação por abas
│   │   ├── team/                     # Aba Time (KPIs, gráficos, histórico)
│   │   ├── players/                  # Aba Jogadores (barra lateral, KDE Heatmap, Radar)
│   │   └── predictor/                # Aba Previsão (What-If, explicabilidade, matriz)
│   ├── lib/
│   │   ├── data/loader.ts            # Leitura segura do snapshot local
│   │   └── prediction/
│   │       ├── model.ts              # Motor Poisson/Dixon-Coles e decomposição de fatores
│   │       └── model.test.ts         # Testes unitários do modelo
│   └── types/
│       └── football.ts               # Contratos TypeScript compartilhados
├── .env.example
├── package.json
└── vitest.config.ts
```

---

## Instalação e Execução

### Pré-requisitos
- **Node.js 20+** e **npm**
- **Python 3.10+** (para executar a coleta ao vivo em `scripts/sync_data.py`)

### Passos

```bash
# 1. Instalar dependências Node
npm install

# 2. (Opcional) Atualizar snapshot ao vivo pela internet
npm run sync-data

# 3. Rodar os testes unitários
npm test

# 4. Iniciar em modo desenvolvimento
npm run dev
```

Acesse **http://localhost:3000** no navegador.

### Build de Produção

```bash
npm run build
npm run start
```

---

## Endpoints da API

| Método | Rota | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/stats` | Retorna o dataset completo `LiverpoolDataset` carregado de `data/liverpool_26_27.json`. |
| `POST` | `/api/predict` | Recebe um objeto `PredictionInputs` em JSON e retorna `PredictionResult` (`winProb`, `drawProb`, `lossProb`, `scoreMatrix`, `factors`). |
| `POST` | `/api/sync` | Executa `python scripts/sync_data.py` com trava de concorrência e *cooldown* de 30s, retornando o dataset atualizado. |

---

## Documentação Complementar

- [Arquitetura e Fluxo de Dados](docs/ARCHITECTURE.md)
- [Métricas Táticas e Modelo Preditivo](docs/METRICS_AND_MODEL.md)
