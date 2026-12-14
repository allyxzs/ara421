<div align="center">
  <img src="public/assets/ara-421-logo.png" alt="ARA 421" width="260" />
  <h1>ARA 421 · Cloud Publisher</h1>
  <p><strong>Do arquivo ZIP ao repositório GitHub, com um fluxo simples e acompanhado.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/status-MVP-9bcf5c?style=for-the-badge" alt="Status: MVP" />
    <img src="https://img.shields.io/badge/GitHub_REST-API-181717?style=for-the-badge&logo=github" alt="GitHub REST API" />
    <img src="https://img.shields.io/badge/JavaScript-Vite-f1d35b?style=for-the-badge&logo=vite" alt="JavaScript e Vite" />
    <img src="https://img.shields.io/badge/Licen%C3%A7a-MIT-2ea44f?style=for-the-badge" alt="Licença MIT" />
  </p>
</div>

## Fluxo de publicação em movimento

<p align="center"><img src="docs/publishing-flow.gif" alt="Demonstração do fluxo de publicação: validação, conexão, envio e commit" width="100%" /></p>

## Visão geral

O ARA 421 é um publicador web que recebe um projeto `.zip`, valida sua estrutura e publica os arquivos no GitHub. Pode usar um repositório existente ou criar um novo diretamente pela interface. A publicação é feita pela API Git Database: blobs, árvore de arquivos e um commit com os arquivos do projeto na branch escolhida. Em um repositório totalmente vazio, o primeiro arquivo o inicializa antes do commit do projeto.

<p align="center"><img src="docs/preview.svg" alt="Prévia da interface do ARA 421" width="100%" /></p>

## Recursos

- **Upload simples:** arraste o ZIP ou escolha o arquivo no dispositivo.
- **Destino flexível:** informe usuário, repositório e branch; escolha a visibilidade e crie o repositório automaticamente quando ele ainda não existir.
- **Commit organizado:** os arquivos são preparados em uma árvore e publicados juntos em um commit.
- **Atualização segura:** arquivos com o mesmo caminho são substituídos; itens que não estão no ZIP permanecem no repositório.
- **Acompanhamento:** etapas e progresso do envio aparecem na tela.
- **Proteções do ZIP:** rejeita caminhos de travessia (`..`, caminhos absolutos), links simbólicos, duplicados e limites acima do permitido; ignora conteúdo da pasta `.git`.
- **Alerta de possíveis segredos:** solicita confirmação para arquivos potencialmente sensíveis como `.env`, `.env.local`, certificados ou chaves privadas. Modelos comuns (`.env.example`, `.env.sample` e `.env.template`) não bloqueiam o fluxo.
- **Token em memória:** o token não é armazenado em `localStorage`, cookies nem enviado a um servidor do ARA 421. As chamadas autenticadas vão do navegador diretamente à API do GitHub.
- **Interface responsiva:** experiência adaptada para desktop e celular.

## Interface

| Campo | Uso |
| --- | --- |
| Usuário | Confere se o token autenticado pertence à conta informada |
| Personal Access Token | Autoriza leitura do repositório e escrita de conteúdo |
| Repositório | Identifica o destino existente ou o nome a ser criado |
| Criar se ausente | Cria o destino na conta autenticada quando ele ainda não existe |
| Visibilidade | Define se o novo repositório será privado ou público |
| Branch | Seleciona a branch que receberá o commit |
| Arquivo ZIP | Projeto a ser publicado, até 100 MB e 500 arquivos |

## Como o fluxo funciona

<p align="center"><img src="assets/grafico.svg" alt="Diagrama do fluxo do ARA 421: ZIP validado localmente, PAT em memória, API Git Database e commit na branch" width="100%" /></p>

```text
Navegador
  ├── JSZip: valida e extrai o arquivo localmente
  ├── ARA 421: cria blobs e a árvore do commit
  └── GitHub REST API: valida conta/repositório e publica a alteração
```

## Como rodar (testado)

Pré-requisito: Node.js com npm (o CI usa Node 22; o build foi verificado localmente com `npm ci`, testes e `npm run build`).

```bash
npm ci        # ou: npm install
npm run dev
```

Abra **http://127.0.0.1:4210** — a porta 4210 é fixa (`vite.config.js`, `strictPort`, só `127.0.0.1`; se estiver ocupada, o Vite avisa em vez de trocar de porta).

Versão otimizada e prévia dela (também na porta 4210):

```bash
npm run build
npm run preview
```

Para publicar de verdade você precisa de um Personal Access Token do GitHub (veja permissões em "Privacidade e rede"). Rodar a interface não exige token; ele só é usado ao clicar em publicar.

## Testes

```bash
npm test
```

Testes de fumaça com o test runner do próprio Node (`node --test tests/smoke.test.mjs`, sem dependência extra): arquivos essenciais e licença, porta/dependência, sintaxe de `src/main.js` (`node --check`), GIF no topo do README e presença dos limites, das proteções do ZIP e dos endpoints Git Database no código — incluindo a ausência de `localStorage`/`sessionStorage`/cookies. Os testes **não** chamam a API do GitHub nem usam token. O CI (`.github/workflows/ci.yml`, `ubuntu-24.04`) roda `npm ci`, `npm test` e o build real a cada push e pull request.

## Privacidade e rede

Este projeto **usa a rede de forma explícita** — é assim que ele publica:

- Não há servidor nem banco de dados do ARA 421. O ZIP é aberto e validado no seu navegador (JSZip); os arquivos só saem da máquina quando você clica em publicar.
- Ao publicar, o navegador chama diretamente **`https://api.github.com`** (GitHub REST API): conferir usuário/repositório, criar o repositório se pedido, enviar um blob por arquivo, montar a árvore, criar o commit e atualizar/criar a branch. Ou seja: o conteúdo do ZIP vai para o GitHub, no repositório e na visibilidade que você escolher — confira se não há segredos antes (o app alerta para nomes suspeitos, mas a decisão é sua).
- O **Personal Access Token fica só em memória**: ele vive no campo de senha da página, é lido no momento da publicação e enviado apenas como cabeçalho `Authorization: Bearer …` para `api.github.com`. Não é gravado em `localStorage`, `sessionStorage` ou cookies e desaparece ao fechar ou recarregar a página. Ainda assim, qualquer script rodando na página poderia lê-lo — rode apenas uma cópia em que você confia (de preferência a sua, local) e use um token com o **menor escopo possível**, restrito ao repositório de destino quando der.
- Permissões: para publicar em destino existente, escrita em `Contents` (e leitura de metadados). Para criar repositório público, token clássico com `public_repo` ou `repo`; para privado, `repo`. Tokens fine-grained precisam de escrita em `Administration` ou da permissão de criação de repositórios.
- Além do GitHub, a página carrega fontes do **Google Fonts** (`index.html`). Os selos deste README são imagens do shields.io e só aparecem aqui no GitHub.

### Tratamento de erros

Erros comuns de autenticação, acesso, branch ausente, conexão e limite de requisições são apresentados com mensagens específicas. Em um repositório sem commits, o publicador inicializa o GitHub pelo endpoint de conteúdo antes de montar a árvore e publicar o restante dos arquivos (isso gera um commit inicial extra, "Initialize repository with ARA 421"). Isso trata a resposta "Git Repository is empty" da API Git Database.

## Estrutura

```text
ara421/
├── assets/grafico.svg        Diagrama do fluxo de publicação
├── docs/                     GIF de demonstração e prévia da interface
├── public/assets/            Logo do projeto
├── src/
│   ├── main.js               Interface, validação do ZIP e cliente da API do GitHub
│   └── style.css             Layout responsivo e identidade visual
├── tests/smoke.test.mjs      Testes de fumaça (node --test)
├── index.html
├── vite.config.js            Porta fixa 4210
├── package.json
├── CHANGELOG.md
└── LICENSE                   MIT
```

## Limitações atuais

- Publica em repositórios existentes ou cria um novo repositório privado/público antes do envio. Em destinos vazios, cria o primeiro commit e a branch selecionada.
- Mantém no destino os arquivos que não aparecem no ZIP (não é um espelho: nada é apagado).
- Limite de 100 MB para o ZIP, 500 arquivos e 90 MB por arquivo; os arquivos são lidos na memória do navegador.
- Todos os arquivos são gravados com modo `100644`: o bit executável de scripts não é preservado, e links simbólicos são rejeitados.
- Nomes de branch com barra (`feature/x`) podem falhar na consulta da referência; prefira branches simples como `main`.
- As chamadas REST são feitas arquivo a arquivo no navegador e podem encontrar o limite de taxa do GitHub em projetos com muitos arquivos.
- Não há OAuth: a autenticação é só pelo Personal Access Token colado na página.

## Tecnologias

- JavaScript ES Modules
- Vite 6
- JSZip 3
- GitHub REST API (Git Database)
- CSS responsivo, sem framework visual

## Licença

[MIT](LICENSE) — Copyright (c) 2026 allyxzs.

<div align="center">
  <sub>ARA 421 v1.1.0 · Publicação e criação de repositórios com clareza e controle.</sub>
</div>
