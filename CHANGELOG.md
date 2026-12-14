# Changelog

## 2026-12-14

- README reorganizado: GIF de demonstração no topo, com privacidade/rede
  explícita (GitHub API + PAT só em memória), como rodar na porta 4210,
  testes, estrutura, limitações e licença.
- `LICENSE` MIT completa de 1064 bytes (Copyright (c) 2026 allyxzs,
  substituindo a versão curta), `.gitattributes` (JavaScript detectável)
  e diagrama `assets/grafico.svg`.
- `vite.config.js` com porta fixa 4210 (`server` e `preview`,
  `strictPort`, apenas `127.0.0.1`).
- Testes de fumaça (`npm test`, `node --test`, incluindo `node --check`
  em `src/main.js`) e CI no GitHub Actions (`ubuntu-24.04`, `npm ci`,
  testes e build real).
- O publicador em si não mudou.
