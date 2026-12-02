# Rematrícula

[![CI](https://github.com/GustaReis-bit/Rematricula-API/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/GustaReis-bit/Rematricula-API/actions/workflows/ci.yml)

Sistema de **rematrícula acadêmica**: o aluno vê as turmas abertas do seu curso e monta a grade. O sistema verifica pré-requisitos, vagas e choques de horário.

| Pasta | O que é | Stack |
|---|---|---|
| [`backend/`](backend/README.md) | API REST com Swagger | NestJS · TypeORM · PostgreSQL (Supabase) · JWT |
| [`frontend/`](frontend/README.md) | Portal web | React 19 · Vite · TypeScript · Tailwind CSS · TanStack Query |

---

## Rodando tudo

**Pré-requisitos:** Node.js 20.12+ e um banco PostgreSQL (o projeto usa o Supabase).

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
```

O GitHub Actions ([ci.yml](.github/workflows/ci.yml)) roda tipos, lint, testes e build em cada Pull Request.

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

---

## Funcionalidades

**Portal do aluno** (front-end)
- Login com redirecionamento por perfil
- Rematrícula: turmas do curso por período, com vagas em tempo real e o status de cada turma (disponível, pré-requisito pendente, sem vagas, choque de horário, já aprovado...)
- Matricular e cancelar com um clique; a grade semanal se monta ao lado
- Histórico por período com resumo (aprovações, carga horária concluída)

**Painel do administrador** (front-end)
- Períodos letivos com janela de rematrícula
- Cadastro de cursos, disciplinas, pré-requisitos, turmas, alunos e administradores
- Lançamento de resultados por turma (aprovar/reprovar, inclusive "aprovar todos")
- Painel inicial com a situação da rematrícula e as turmas mais procuradas

Detalhes da API, regras de negócio e endpoints: [backend/README.md](backend/README.md).

---

## Estrutura

```
.
├── backend/     # API NestJS (src/, scripts/seed-demo.mjs)
├── frontend/    # React + Vite (src/pages, src/lib, src/hooks)
└── package.json # atalhos para rodar os dois projetos a partir da raiz
```
