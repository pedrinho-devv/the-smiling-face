# the smiling face

Diário coletivo de escrita poética em português do Brasil. Escreva o verso do dia, escolha uma emoção, dite com a voz e leve o poema para os Stories.

## Como rodar

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). Não é preciso configurar variáveis de ambiente: os versos iniciais e o `localStorage` já deixam o app vivo.

## O que tem no MVP

- **Hoje** — prompt poético do dia, seletor de 6 emoções, editor e Captador de Voz (`pt-BR`)
- **Pastas** — pastas táteis coloridas por emoção
- **Mural** — feed coletivo em bolhas, liberado depois da primeira publicação
- **Buscar** — busca fuzzy com Fuse.js, pronta para trocar por Typesense
- **Stories** — prévia 9:16 e PNG real 1080×1920 em três templates

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Motion, GSAP, Lenis e Fuse.js.

A persistência atual é local. A camada de dados em `src/lib/storage.ts` e a busca em `src/lib/search.ts` estão isoladas para uma futura integração com Supabase e Typesense.
