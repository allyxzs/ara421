<div align="center">
  <img src="public/assets/ara-421-logo.png" alt="ARA 421" width="260" />
  <h1>ARA 421 · Cloud Publisher</h1>
  <p><strong>Do arquivo ZIP ao repositório GitHub, com um fluxo simples e acompanhado.</strong></p>
  <p>
    <img src="https://img.shields.io/badge/status-MVP-9bcf5c?style=for-the-badge" alt="Status: MVP" />
    <img src="https://img.shields.io/badge/GitHub_REST-API-181717?style=for-the-badge&logo=github" alt="GitHub REST API" />
    <img src="https://img.shields.io/badge/JavaScript-Vite-f1d35b?style=for-the-badge&logo=vite" alt="JavaScript e Vite" />
  </p>
</div>

---

## Visão geral

O ARA 421 é um publicador web que recebe um projeto `.zip`, valida sua estrutura e publica os arquivos no GitHub. Pode usar um repositório existente ou criar um novo diretamente pela interface. A publicação é feita pela API Git Database: blobs, árvore de arquivos e um commit com os arquivos do projeto na branch escolhida. Em um repositório totalmente vazio, o primeiro arquivo o inicializa antes do commit do projeto.

<p align="center"><img src="docs/preview.svg" alt="Prévia da interface do ARA 421" width="100%" /></p>

## Fluxo de publicação

<p align="center"><img src="docs/publishing-flow.gif" alt="Demonstração do fluxo de publicação: validação, conexão, envio e commit" width="100%" /></p>

## Recursos

- **Upload simples:** arraste o ZIP ou escolha o arquivo no dispositivo.
- **Destino flexível:** informe usuário, repositório e branch; escolha a visibilidade e crie o repositório automaticamente quando ele ainda não existir.
- **Commit organizado:** os arquivos são preparados em uma árvore e publicados juntos em um commit.
- **Atualização segura:** arquivos com o mesmo caminho são substituídos; itens que não estão no ZIP permanecem no repositório.
- **Acompanhamento:** etapas e progresso do envio aparecem na tela.
- **Proteções do ZIP:** rejeita caminhos de travessia, links simbólicos, duplicados e limites acima do permitido; ignora conteúdo da pasta `.git`.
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

## Arquitetura

```text
Navegador
  ├── JSZip: valida e extrai o arquivo localmente
  ├── ARA 421: cria blobs e a árvore do commit
  └── GitHub REST API: valida conta/repositório e publica a alteração
```

A aplicação não possui API própria nem banco de dados. O token fica apenas no estado da página e desaparece ao fechar ou recarregar a sessão. Use um token com acesso somente ao repositório de destino e permissão de leitura de metadados e escrita de conteúdo. O token é enviado diretamente ao GitHub para autenticação.

### Tratamento de erros

Erros comuns de autenticação, acesso, branch ausente, conexão e limite de requisições são apresentados com mensagens específicas. Em um repositório sem commits, o publicador inicializa o GitHub pelo endpoint de conteúdo antes de montar a árvore e publicar o restante dos arquivos. Isso trata a resposta “Git Repository is empty” da API Git Database. Para criar um repositório público, um token clássico precisa do escopo `public_repo` ou `repo`; para criar um privado, precisa de `repo`. Tokens fine-grained precisam da permissão de escrita `Administration` ou `Repository creation`. Para publicar em um destino existente, o token precisa de acesso de escrita a `Contents`.

## Limites atuais

- Publica em repositórios existentes ou cria um novo repositório privado/público antes do envio. Em destinos vazios, cria o primeiro commit e a branch selecionada.
- Mantém no destino os arquivos que não aparecem no ZIP.
- Limite de 100 MB para o ZIP, 500 arquivos e 90 MB por arquivo.
- A primeira versão usa chamadas REST no navegador e pode encontrar limites de taxa do GitHub em projetos com muitos arquivos.
- Arquivos compactados são lidos na memória do navegador durante a preparação da publicação.

## Tecnologias

- JavaScript ES Modules
- Vite
- JSZip
- GitHub REST API (Git Database)
- CSS responsivo, sem framework visual

## Estrutura

```text
ara-421/
├── docs/
│   ├── preview.svg
│   └── publishing-flow.gif
├── public/assets/ara-421-logo.png
├── src/
│   ├── main.js
│   └── style.css
├── index.html
├── package.json
└── LICENSE
```

<div align="center">
  <sub>ARA 421 v1.1.0 · Publicação e criação de repositórios com clareza e controle.</sub>
</div>
