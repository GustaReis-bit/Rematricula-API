# Rematrícula

[![CI](https://github.com/GustaReis-bit/Rematricula-API/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/GustaReis-bit/Rematricula-API/actions/workflows/ci.yml)

Sistema de **rematrícula acadêmica**: o aluno vê as turmas abertas do seu curso e monta a grade. O sistema verifica pré-requisitos, vagas, choques de horário e o limite de carga horária, e coloca o aluno na lista de espera das turmas lotadas. A secretaria cuida de tudo por um painel: períodos, cursos, turmas, alunos (inclusive por planilha), resultados e o registro de tudo o que foi alterado.

**Site no ar:** https://rematricula-api-p2q9.vercel.app · **API:** https://rematricula-api.onrender.com/docs (Swagger)

<picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/rematricula-escuro.webp"><img src="docs/capturas/rematricula-claro.webp" alt="Tela de rematrícula do aluno, com as turmas do período e a grade semanal"></picture>

<sub>As imagens seguem o tema do seu GitHub: claro ou escuro, como o site. Mais telas em [Capturas de tela](#capturas-de-tela).</sub>

| Pasta | O que é | Stack |
|---|---|---|
| [`backend/`](backend/README.md) | API REST com Swagger | NestJS · TypeORM · PostgreSQL (Supabase) · JWT |
| [`frontend/`](frontend/README.md) | Portal web | React 19 · Vite · TypeScript · Tailwind CSS · TanStack Query |

---

## Rodando tudo

**Pré-requisitos:** Node.js 22.12+ (o CI usa o 24), um banco PostgreSQL (o projeto usa o Supabase) e, para os testes, o Docker.

```bash
# 1. Dependências dos dois projetos
npm run install:all

# 2. Variáveis de ambiente
cp backend/.env.example backend/.env      # preencha DATABASE_URL e JWT_SECRET
cp frontend/.env.example frontend/.env    # opcional: URL da API (padrão localhost:3000)

# 3. Tabelas do banco
npm run db:migrate

# 4. Em um terminal: a API
npm run dev:backend                       # http://localhost:3000 · Swagger em /docs

# 5. Em outro terminal: o front
npm run dev:frontend                      # http://localhost:5173

# 6. (Opcional) Dados de demonstração, com a API rodando
npm run seed:demo
```

Com os dados de demonstração, entre no front como `maria@aluno.com` / `Aluno@12345`.

## Testes

Precisa do Docker, por causa do banco de teste:

```bash
npm run test:db    # sobe o banco de teste
npm test           # testes da API e do front
npm run test:e2e   # ponta a ponta: API, banco e site de verdade, num navegador
```

São três níveis:
- **API** ([backend/test](backend/test)): cada rota com um banco Postgres real, incluindo concorrência (dois alunos disputando a última vaga) e permissões. Cobertura de ~94% (`npm run test:cov`).
- **Front** ([frontend/src](frontend/src), arquivos `*.test.ts(x)`): regras da tela (elegibilidade, CSV, comprovante) e componentes (janela, botões, cartão da turma) com Testing Library.
- **Ponta a ponta** ([e2e](e2e)): o Playwright recria um banco só para isso, sobe a API com os dados de demonstração e o site como vai para a Vercel, e usa o sistema como o aluno e o admin usariam: entrar, matricular, ver o choque de horário, entrar na lista de espera, cadastrar um curso. Também passa o [axe](https://github.com/dequelabs/axe-core) (acessibilidade, WCAG 2.1 AA) em todas as telas, nos dois temas, no computador e no celular. Na primeira vez, instale o navegador: `npx --prefix e2e playwright install chromium`.

O GitHub Actions ([ci.yml](.github/workflows/ci.yml)) roda tipos, lint, testes com cobertura (com um mínimo que não pode cair), build e os testes ponta a ponta em cada Pull Request. Se um teste ponta a ponta falhar, o relatório com a captura de tela fica nos artefatos da execução.

## Deploy

A API roda no **Render** ([render.yaml](render.yaml)) e o front na **Vercel** ([vercel.json](frontend/vercel.json)). Depois de configurados, cada merge na `main` publica os dois; a API só é publicada se o CI passar, e as migrations são aplicadas antes de ela iniciar.

1. **Render:** *New → Blueprint*, escolha este repositório e preencha:
   - `DATABASE_URL`: a mesma do `backend/.env`.
   - `CORS_ORIGIN`: o endereço do site na Vercel, como `https://meu-site.vercel.app`.
2. **Vercel:** *Add New → Project*, escolha este repositório e defina:
   - *Root Directory*: `frontend`.
   - Variável `VITE_API_URL`: o endereço da API no Render, como `https://rematricula-api.onrender.com`.
3. Se o endereço do site for diferente do que foi informado no passo 1, corrija `CORS_ORIGIN` no Render.

No plano gratuito do Render, a API dorme após 15 minutos sem uso, e o primeiro acesso leva cerca de 1 minuto. O site avisa e espera.

### Backup

Uma Action ([backup.yml](.github/workflows/backup.yml)) faz o backup do banco todo dia às 03:00 e o guarda por 30 dias em *Actions → Backup do banco → (execução) → Artifacts*. Para ligar, crie dois segredos em *Settings → Secrets and variables → Actions*:
- `BACKUP_DATABASE_URL`: a mesma `DATABASE_URL` do Render.
- `BACKUP_SENHA`: uma senha longa (16+ caracteres). O repositório é público, e os artefatos podem ser baixados por qualquer pessoa logada no GitHub; por isso o arquivo é cifrado (AES-256) com essa senha. **Guarde-a fora do GitHub**: sem ela, o backup não abre.

Para restaurar (precisa do Docker; o script pede para digitar RESTAURAR antes de apagar qualquer coisa):

```bash
BACKUP_SENHA='...' scripts/restaurar-backup.sh rematricula-AAAA-MM-DD-HHMM.dump.gpg 'postgres://destino'
```

Dica: restaure primeiro no banco local de teste (`npm run test:db`, URL `postgres://postgres:test@127.0.0.1:55433/rematricula_test`) para conferir o conteúdo. O backup também pode ser feito na sua máquina com `scripts/backup-banco.sh`.

### Monitoramento

- **Sistema no ar:** a cada 30 minutos, uma Action ([monitoramento.yml](.github/workflows/monitoramento.yml)) confere a API, o banco (`/status/banco`) e o site. Se falhar, o GitHub manda um e-mail para você.
- **Erros da API:** todo erro inesperado (500) ou banco fora do ar vai para o log do Render com os detalhes. Com `ALERTA_EMAIL` (e o `RESEND_API_KEY`) definidos no Render, também chega um e-mail, no máximo um por tipo de erro a cada 15 minutos. Erros esperados (dados inválidos, sem permissão, não encontrado) não geram aviso.

---

## Funcionalidades

**Portal do aluno**
- Login com redirecionamento por perfil, e "Esqueci minha senha" com link por e-mail
- Rematrícula: turmas do curso por período, com vagas em tempo real e o status de cada turma (disponível, pré-requisito pendente, sem vagas, choque de horário, limite de carga horária, já aprovado...), sempre com o motivo
- Matricular e cancelar com um clique; a grade semanal se monta ao lado, com as horas do período
- **Lista de espera** nas turmas lotadas: quando abre uma vaga, o primeiro da fila que ainda pode cursar é matriculado sozinho e recebe um e-mail
- Histórico por período com resumo (aprovações, carga horária concluída) e e-mail quando sai um resultado
- Comprovante de matrícula para imprimir ou salvar em PDF

**Painel do administrador**
- Períodos letivos com janela de rematrícula e limite opcional de carga horária por aluno
- Cadastro de cursos, disciplinas, pré-requisitos, turmas, alunos e administradores
- **Importar alunos de uma planilha** (CSV do Excel): confere tudo antes, aponta a linha de cada erro, e cada aluno recebe um convite por e-mail para criar a senha
- Lista de alunos paginada, com busca por nome, e-mail ou RA (sem diferenciar acentos)
- Lançamento de resultados por turma (aprovar/reprovar, inclusive "aprovar todos") e fila de espera de cada turma
- Exportação das matrículas em CSV, que o Excel abre direto
- **Atividades**: quem alterou o quê e quando (sem nunca guardar senhas), com busca por pessoa e filtro por área
- Painel inicial com a situação da rematrícula e as turmas mais procuradas

**Para todos**
- Modo escuro: segue o sistema ou a escolha feita no botão da lua
- Acessível: todas as telas passam no [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1 AA), funcionam só com o teclado e no celular
- Rápido: cada tela é carregada só quando alguém a abre

**Segurança**
- Senhas com bcrypt, que nunca aparecem nas respostas nem no registro de atividades
- Login bloqueado por 15 minutos depois de 5 senhas erradas (por e-mail e IP)
- Trocar a senha encerra as sessões abertas em outros aparelhos
- Em produção, as senhas de exemplo dos dados de demonstração precisam ser trocadas no primeiro acesso
- Cabeçalhos de segurança na API (helmet) e no site (CSP), CORS só para o endereço do site e RLS ligado em todas as tabelas
- Backup diário cifrado e aviso quando a API dá erro ou sai do ar (ver [Deploy](#deploy))

Detalhes da API, regras de negócio e endpoints: [backend/README.md](backend/README.md).

---

## Capturas de tela

Telas com os dados de demonstração (`npm run seed:demo`).

| Aluno | Administrador |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/historico-escuro.webp"><img src="docs/capturas/historico-claro.webp" alt="Histórico do aluno por período"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/painel-admin-escuro.webp"><img src="docs/capturas/painel-admin-claro.webp" alt="Painel inicial do administrador"></picture> |
| **Histórico** por período | **Painel** do administrador |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/comprovante-escuro.webp"><img src="docs/capturas/comprovante-claro.webp" alt="Comprovante de matrícula"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/alunos-admin-escuro.webp"><img src="docs/capturas/alunos-admin-claro.webp" alt="Lista de alunos com busca e paginação"></picture> |
| **Comprovante** de matrícula | **Alunos**, com busca e paginação |
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/login-escuro.webp"><img src="docs/capturas/login-claro.webp" alt="Tela de login"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/importar-alunos-escuro.webp"><img src="docs/capturas/importar-alunos-claro.webp" alt="Importação de alunos por planilha, com a prévia das linhas"></picture> |
| **Login** | **Importar alunos** de uma planilha |
| | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/capturas/atividades-admin-escuro.webp"><img src="docs/capturas/atividades-admin-claro.webp" alt="Registro de atividades: quem alterou o quê e quando"></picture> |
| | **Atividades**: quem alterou o quê e quando |

<details>
<summary>Ver as mesmas telas no tema claro e no escuro</summary>

| Claro | Escuro |
|---|---|
| ![rematricula claro](docs/capturas/rematricula-claro.webp) | ![rematricula escuro](docs/capturas/rematricula-escuro.webp) |
| ![historico claro](docs/capturas/historico-claro.webp) | ![historico escuro](docs/capturas/historico-escuro.webp) |
| ![comprovante claro](docs/capturas/comprovante-claro.webp) | ![comprovante escuro](docs/capturas/comprovante-escuro.webp) |
| ![painel-admin claro](docs/capturas/painel-admin-claro.webp) | ![painel-admin escuro](docs/capturas/painel-admin-escuro.webp) |
| ![alunos-admin claro](docs/capturas/alunos-admin-claro.webp) | ![alunos-admin escuro](docs/capturas/alunos-admin-escuro.webp) |
| ![login claro](docs/capturas/login-claro.webp) | ![login escuro](docs/capturas/login-escuro.webp) |
| ![importar-alunos claro](docs/capturas/importar-alunos-claro.webp) | ![importar-alunos escuro](docs/capturas/importar-alunos-escuro.webp) |
| ![atividades-admin claro](docs/capturas/atividades-admin-claro.webp) | ![atividades-admin escuro](docs/capturas/atividades-admin-escuro.webp) |

</details>

---

## Estrutura

```
.
├── backend/     # API NestJS (src/, scripts/seed-demo.mjs)
├── docs/        # capturas de tela usadas neste README
├── e2e/         # testes ponta a ponta (Playwright)
├── frontend/    # React + Vite (src/pages, src/lib, src/hooks)
├── scripts/     # backup e restauração do banco
└── package.json # atalhos para rodar os projetos a partir da raiz
```

## Licença

[MIT](LICENSE): pode usar, copiar e modificar, desde que mantenha o aviso de copyright.
