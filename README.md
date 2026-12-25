# the smiling face

Rede social de versos em português do Brasil. Escreva o verso do dia, escolha uma emoção, dite com a voz, solte no **Varal** ou guarde na **Gaveta**, e leve o poema para os Stories.

## Como rodar

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

Com `DATABASE_URL` (Neon Postgres), o app usa contas, sessões e versos no banco. Sem essa variável, o `next build` e as prévias locais continuam funcionando com o `localStorage`, começando sem versos.

Para **Continuar com Google**, defina `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`. O redirect URI é `{origem}/api/auth/google/callback`. `NEXT_PUBLIC_APP_URL` pode fixar a origem em produção.

## Vocabulário

Os termos da interface ficam em `src/lib/vocabulary.ts`:

- **Sorrir** no lugar de curtir
- **Varal** no lugar de mural
- **Gavetas** no lugar de pastas
- **Soltar no Varal** / **Guardar na Gaveta**
- **Aberto no Varal** / **Só pra mim**
- **Bilhetes**: me tocou, senti igual, guardei
- **Meu Caderno** no lugar de perfil/conta

## O que tem

- **Hoje** — prompt poético, 8 emoções, editor, Captador de Voz (`pt-BR`) e visibilidade
- **Gavetas** — gavetas táteis coloridas, incluindo versos privados de quem está logado
- **Varal** — feed coletivo em bolhas, com Sorrir, Bilhetes e Story
- **Buscar** — busca fuzzy com Fuse.js
- **Meu Caderno** — criar conta, entrar, editar nome, @usuário, bio, cor e foto, filtrar e mudar visibilidade
- **Stories** — prévia 9:16 e PNG real 1080×1920
- **Mascotes** — família de mochis translúcidos em `public/mascots/`, um para cada emoção

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, Neon Postgres (`@neondatabase/serverless`), Motion, GSAP, Lenis e Fuse.js.
