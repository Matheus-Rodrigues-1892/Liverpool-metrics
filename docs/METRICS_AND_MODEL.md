# Métricas Táticas e Modelo Preditivo — Anfield Analytics

## 1. Dicionário de Métricas e Proveniência

### Métricas Coletadas Diretamente (ESPN Public API)
- **Jogos, placares, mandante/visitante e calendário futuro** em Premier League, Champions League e Carabao Cup.
- **Boxscore por partida:** `totalShots`, `shotsOnTarget`, `possessionPct`, `wonCorners`, `totalPasses`, `accuratePasses`, `totalTackles`, `interceptions`, `foulsCommitted`.
- **Estatísticas individuais por partida:** titularidades, substituições, gols, assistências, finalizações, finalizações no alvo, defesas (goleiros), cartões e faltas sofridas/cometidas.

### Métricas Derivadas por Telemetria
Quando feeds proprietários (Opta / Second Spectrum) não são expostos em APIs gratuitas, o ETL calcula proxies calibrados e os identifica em `provenance`:

1. **`xG` e `xGA` por partida:**
   - Derivado de finalizações no alvo (`shotsOnTarget`), finalizações fora/bloqueadas, escanteios e domínio territorial (`possessionPct`), com leve suavização para alinhar ao contexto da partida.
2. **`PPDA` (Passes Allowed Per Defensive Action):**
   - Mede a intensidade de pressão coletiva: razão entre passes do adversário e ações defensivas do Liverpool (`desarmes + interceptações + faltas cometidas`). Menor `PPDA` indica pressão mais alta.
3. **Distância Percorrida (`distanceCoveredKm`):**
   - Estimada a partir da intensidade de pressão (`PPDA`) e competição (`UCL` adiciona carga extra média), marcada com `distanceSource: "estimated_model"`.
4. **Índice de Pressão Individual (`pressingIndex`, `pressuresPer90`, `pressureSuccessPct`):**
   - Escala `0–100` que combina a demanda posicional de pressão (setor tático sob o modelo de jogo de alta intensidade), o `PPDA` médio das partidas disputadas pelo atleta e sua frequência de ações de pressão/faltas táticas por 90 minutos.
5. **Passes e Ações que Geram Chute (`shotCreatingPasses`, `shotCreatingActions`, `scaPer90`, `goalCreatingActions`):**
   - **`shotCreatingPasses`:** passes progressivos, passes-chave e assistências que originam diretamente uma finalização da equipe.
   - **`shotCreatingActions` (SCA):** inclui os passes para chute somados a faltas sofridas no terço final e rebotes/conduções que geram finalização.
   - **`goalCreatingActions` (GCA):** ações ofensivas diretamente ligadas a gols marcados.

---

## 2. Modelo Preditivo do Próximo Jogo (`src/lib/prediction/model.ts`)

O motor preditivo utiliza um **Modelo de Poisson Bivariado com Correção de Dixon-Coles e Ajuste Log-Linear de Fatores**.

### Passo 1 — Baseline Dinâmico do Liverpool
A partir dos jogos da temporada 2026/27 (`TeamMatchStats[]`), calcula-se a força ofensiva (`attackStrength`) e a vulnerabilidade defensiva (`defenseVulnerability`) relativas à média da liga (`1.42` gols/equipe), usando:
- **Ponderação temporal:** decaimento exponencial $\alpha = 0.88$ por recência de jogo.
- **Blend analítico:** `65%` de `xG`/`xGA` + `35%` de gols reais para reduzir ruído de variância.
- **Índice de forma recente ($\Delta_{\text{form}} \in [-1, 1]$):** baseado nos últimos 6 jogos combinando resultado (`45%`) e saldo de `xG - xGA` (`55%`).

### Passo 2 — Taxas Esperadas de Gols ($\lambda_{\text{LIV}}$ e $\lambda_{\text{OPP}}$)

$$\lambda_{\text{LIV}} = \exp\Big(\ln(\mu \cdot \text{Att}_{\text{LIV}} \cdot \text{Def}_{\text{OPP}}) + \gamma_{\text{venue}} + 0.16\,\Delta_{\text{form}} - 0.26\,F_{\text{LIV}} + 0.14\,F_{\text{OPP}} + \Delta_{\text{squad}} + \delta_{\text{comp}}\Big)$$

$$\lambda_{\text{OPP}} = \exp\Big(\ln(\mu \cdot \text{Att}_{\text{OPP}} \cdot \text{Def}_{\text{LIV}}) + \gamma_{\text{venue,opp}} + 0.14\,\Delta_{\text{opp\_form}} + 0.20\,F_{\text{LIV}} - 0.22\,F_{\text{OPP}} + \Delta_{\text{squad,def}} + \delta_{\text{comp}}\Big)$$

Onde o índice de desgaste $F_{\text{LIV}} \in [0, 0.85]$ soma:
- **Penalidade por pouco descanso:** `<= 2 dias (+0.35)`, `3 dias (+0.20)`, `4 dias (+0.08)`, `5 dias (+0.03)`, `>= 6 dias (0)`.
- **Congestionamento de calendário:** `+0.08` por jogo acima de 2 nos últimos 14 dias.
- **Carga física acumulada (`fatigueIntensity`):** até `+0.28`.

### Passo 3 — Matriz de Placares e Correção de Dixon-Coles
Para $i, j \in \{0..7\}$ gols:

$$P(X=i, Y=j) \propto \text{Poisson}(i \mid \lambda_{\text{LIV}}) \cdot \text{Poisson}(j \mid \lambda_{\text{OPP}}) \cdot \tau(i, j, \lambda_{\text{LIV}}, \lambda_{\text{OPP}}, \rho)$$

Com $\rho = -0.075$ ajustando a correlação em placares baixos (`0x0`, `1x0`, `0x1`, `1x1`). A matriz é normalizada para garantir `winProb + drawProb + lossProb = 100%`.

### Passo 4 — Explicabilidade Contrafactual
Para cada fator exibido na interface (*Mando em Anfield*, *Força do Adversário*, *Forma Recente*, *Desgaste & Calendário*, *Disponibilidade do Elenco*), o modelo recalcula a probabilidade mantendo todas as outras variáveis fixas contra uma referência neutra, reportando o impacto exato em **pontos percentuais (`pp`)**.
