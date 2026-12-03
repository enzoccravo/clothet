# Clothet — Sprint 1 + 2

Scaffold do projeto (Expo Router + NativeWind) e camada de banco de dados
(SQLite local + Drizzle ORM), conforme o ERD validado na Fase 5.

## Como rodar (no seu ambiente local, não aqui no chat)

```bash
npm install --legacy-peer-deps
npx expo install --fix
npx drizzle-kit generate   # gera as migrations a partir de src/db/schema.ts
npx expo start
```

### ⚠️ Workaround conhecido do SDK 54 (worklets)

Se o Metro reclamar de `react-native-worklets` não encontrado, é um problema
de resolução do pacote nessa versão do SDK. Correção manual (Windows/PowerShell):

```powershell
New-Item -ItemType Directory -Force -Path "node_modules/react-native-worklets"
Set-Content -Path "node_modules/react-native-worklets/plugin.js" -Value "module.exports = require('react-native-worklets-core/plugin');"
npx expo install react-native-worklets-core
Remove-Item -Recurse -Force .expo
```

Isso é um patch em `node_modules`, então **não sobrevive a um `npm install`
limpo** — se o erro voltar depois de reinstalar dependências do zero, repita
esses passos.

O comando `drizzle-kit generate` cria a pasta `drizzle/` com o SQL das
tabelas — ela precisa existir antes do app rodar, porque `app/_layout.tsx`
importa `../drizzle/migrations` e aplica automaticamente no primeiro boot.

## O que já funciona nessa entrega

- Navegação por 2 abas fixas (Guarda-roupa / Looks), Looks como tela inicial
- Banco local com as 7 tabelas do ERD (categorias, tags, peças, looks,
  junções N:N, e `look_items` guardando X/Y/escala/rotação/z-index)
- Funções de CRUD prontas em `src/db/queries.ts`
- Telas de Guarda-roupa e Looks já lendo do banco de verdade (não mockado),
  com estado vazio tratado e grid de densidade ajustável (6/9/15)

## Sprint 3 (nova)

- Fluxo completo em `app/pieces/new.tsx`: seleção de imagem da galeria →
  detecção de capability do aparelho → remoção on-device (quando suportado)
  ou fallback direto pro manual → preview → categoria/tags → salva no banco
- `src/services/backgroundRemoval.ts`: nunca deixa o app quebrar — qualquer
  falha na checagem ou na remoção cai no fluxo manual automaticamente
- `src/components/TagInput.tsx`: componente de tags criáveis, reutilizável
  (vai ser usado de novo no salvamento de looks, Sprint 6)

## Sprint 5 (nova)

- `src/components/DraggablePiece.tsx`: pan + pinch + rotate simultâneos
  (Reanimated + Gesture Handler), transformação só é "commitada" pro estado
  do React ao final de cada gesto — durante o gesto tudo roda na UI thread
- `app/canvas/new.tsx`: tela completa do canvas — drawer com o inventário,
  toolbar de camada (frente/trás/excluir) na peça selecionada, captura do
  canvas via `react-native-view-shot`, e salvamento com `saveLook()`
  gravando X/Y/escala/rotação/z-index de cada peça, exatamente como
  desenhamos no ERD da Fase 5

### ⚠️ Coisas pra testar com atenção nessa sprint

- `Gesture.Simultaneous` com pan+pinch+rotate pode precisar de ajuste fino
  dependendo da sensibilidade que ela preferir (ex: exigir 2 dedos pra
  girar/escalar, 1 dedo só pra arrastar) — teste e me diga se o gesto
  "atrapalha" o outro, ajusto os `Gesture.Race`/`.requireExternalGestureToFail`
- O `GestureHandlerRootView` precisa envolver o app inteiro (já ajustei em
  `app/_layout.tsx`) — sem isso os gestos simplesmente não respondem

## Calibrações pós-teste (Sprint 5)

- **Seleção de peça no canvas:** adicionado gesto de Tap dedicado em
  `DraggablePiece.tsx` — antes, um toque sem arrastar não ativava o Pan e
  "vazava" pro fundo, desmarcando a peça imediatamente.
- **Tags com autocomplete:** `TagInput` agora busca tags existentes por
  substring (`searchTags` em `src/db/queries.ts`) conforme digita, e só
  cria uma tag nova se o usuário tocar explicitamente em "Criar". Antes
  só existia o modo de criação.

## Calibrações + Sprint 6 (nova)

- **Categoria com o mesmo autocomplete das tags:** novo componente
  `src/components/CategoryInput.tsx`, usado em `pieces/new.tsx` e
  `pieces/[id].tsx` no lugar do `TextInput` simples.
- **Sugestões aparecem já ao focar o campo** (antes de digitar), em
  ambos `TagInput` e `CategoryInput` — `searchTags`/`searchCategories`
  agora retornam a lista completa (limitada a 8) quando a busca está
  vazia, em vez de lista vazia.
- **Sprint 6** — `app/looks/[id].tsx`: tela de detalhe do look com edição
  de tags, exclusão, e exportação real pra galeria via
  `expo-media-library` (`saveToLibraryAsync` usando o PNG já capturado
  do canvas na Sprint 5).

## Sprint 7 — Polimento (fechada)

- `accessibilityLabel` + `accessibilityRole="button"` em todos os botões
  só-com-ícone (FABs, toolbar de camada do canvas, voltar/fechar/excluir)
- Estado vazio adicionado no drawer do canvas (avisa pra cadastrar peças
  no Guarda-roupa antes de tentar montar um look)
- Ordem das tabs confirmada: Looks à esquerda (inicial), Guarda-roupa à direita

## Como gerar o build final (instalar no celular dela)

Sem loja de apps por enquanto (decisão da Fase 1), então o caminho é o
**EAS Build** da Expo gerando um `.ipa`/`.apk` instalável direto:

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --profile preview --platform ios      # gera um .ipa
eas build --profile preview --platform android  # gera um .apk
```

Pro iPhone dela (iOS 16), o `.ipa` de um build "preview" precisa ser
instalado via **TestFlight** (recomendado, mais simples) ou registrando o
UDID do aparelho dela num build de desenvolvimento. Isso é um passo seu
de conta Apple Developer — me avisa quando chegar nessa parte que eu
te guio na configuração do `eas.json`.

---

**Isso fecha o MVP técnico do Clothet.** Todas as 4 sprints essenciais da
Fase 4 estão implementadas: captura + remoção de fundo com fallback,
inventário com densidade ajustável e categorização com autocomplete,
canvas de montagem com persistência completa, e feed de looks com
exportação pra galeria.

## Estrutura de pastas

```
app/
  _layout.tsx              → roda as migrations, define o Stack raiz
  (tabs)/
    _layout.tsx             → define as 2 tabs
    looks/index.tsx
    guarda-roupa/index.tsx
src/
  db/
    schema.ts               → tabelas Drizzle (espelha o ERD da Fase 5)
    client.ts                → conexão com o SQLite
    queries.ts                → funções de CRUD
  theme/
    tokens.ts                 → cores/espaçamento em TS (fora do NativeWind)
```
