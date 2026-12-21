# NURI 누리 — Coreano vivo

Aplicação web moderna para aprender coreano em missões curtas de 3 a 7 minutos,
sem ser chata: Hangul Lab, trilhas por situações reais, revisão espaçada,
frases úteis com áudio, XP, sequência de dias e progresso visível.

Interface em português, mobile-first, tema claro/escuro, romanização opcional
e progresso salvo no próprio navegador (sem conta e sem servidor).

## O que tem no app

- **Hoje** — missão do dia, frase do dia, XP, nível e sequência.
- **Hangul Lab** — 14 consoantes, 10 vogais e 16 sílabas com som, exemplos e domínio.
- **Trilhas** — 7 unidades (cumprimentos, números/horas/preços, comida,
  transporte, rotina, compras e conversa), 21 lições e 56 frases úteis.
- **Missão** — um exercício por vez: reconhecer, ouvir, montar frase, digitar
  e Hangul, com feedback imediato e conclusão com XP e precisão.
- **Revisão** — repetição espaçada com errei/difícil/bom/fácil, erros recentes
  e favoritos.
- **Frases Úteis** — busca, categorias, áudio, favoritos e treino de favoritas.
- **Progresso** — XP semanal em gráfico, precisão, domínio por trilha e Hangul.
- **Configurações** — tema, romanização, velocidade do áudio, som, backup
  JSON exportável/importável e apagar progresso com confirmação.

O áudio usa a síntese de voz do navegador (`SpeechSynthesis`) com voz coreana
`ko-KR` quando disponível. Sem voz coreana, o app mostra a frase escrita como
alternativa e nunca bloqueia a lição.

## Rodar localmente

Pré-requisito: Node.js 20 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`).

## Testar e gerar o build

```bash
npm test        # Vitest: motor de aprendizagem, store/backup e telas
npm run build   # TypeScript + Vite, gera a pasta dist/
npm run preview # serve o build para conferir
```

## Publicar de graça

O Vite está configurado com `base: './'`, então o build funciona em
subdiretório e não depende de rotas do servidor.

### StackBlitz (desenvolver no navegador)

1. Suba esta pasta para um repositório no GitHub.
2. Abra `stackblitz.com/github/<usuario>/<repositorio>` trocando pelos seus dados.
3. O StackBlitz instala as dependências e roda `npm run dev` no navegador.

### GitHub Pages (publicar)

1. Rode `npm run build`.
2. Publique o conteúdo da pasta `dist/` no GitHub Pages
   (por exemplo, com GitHub Actions usando `actions/deploy-pages`,
   ou enviando `dist/` para a branch `gh-pages`).
3. Confira os limites atuais do plano gratuito antes de depender deles.

### GitHub Codespaces (ambiente completo)

1. No repositório, abra **Code → Codespaces → Create codespace**.
2. No terminal: `npm install && npm run dev`.
3. Use a porta encaminhada para abrir o app. Útil se o StackBlitz limitar algo.

VS Code Web (`vscode.dev`) serve como editor complementar, mas não roda o
Vite nem os testes sozinho. Google Colab não se aplica a este app front-end.

## Estrutura

```text
src/
  content/catalog.ts     catálogo imutável: unidades, lições, frases, Hangul
  domain/learning.ts     motor puro: XP, nível, sequência, SRS, exercícios, backup
  stores/useAppStore.ts  Zustand + LocalStorage (chave app-coreano, schemaVersion 1)
  services/audio.ts      SpeechSynthesis ko-KR com fallback visual
  components/WeekChart   gráfico semanal (Recharts, carregado sob demanda)
  App.tsx                telas Hoje, Hangul Lab, Trilhas, Revisão, Progresso,
                         Frases Úteis, Configurações e a missão
  index.css              design system NURI (claro/escuro, mobile-first)
```

## Dados e privacidade

- Progresso, favoritos e configurações ficam no `LocalStorage` do navegador,
  na chave `app-coreano`, em envelope com `schemaVersion`.
- Nada é enviado para servidor. Não há conta, analytics nem chave secreta.
- Exporte o backup JSON em **Configurações** para trocar de aparelho.
  Importação inválida é rejeitada sem alterar o progresso atual.
- Limpar os dados do navegador apaga o progresso local: o backup é sua cópia.

## Stack

React + TypeScript + Vite, Zustand, Lucide React, Recharts, CSS próprio com
variáveis (sem Tailwind), Vitest + Testing Library.
