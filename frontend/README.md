# Rematrícula — Front-end

Portal do aluno e painel do administrador, em React 19 + Vite + TypeScript + Tailwind CSS. Consome a API de [`../backend`](../backend/README.md).

## Rodando

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL (padrão http://localhost:3000)
npm run dev            # http://localhost:5173
```

A API precisa estar rodando. Para ter dados de teste, rode `npm run seed:demo` no back-end e entre como `maria@aluno.com` / `Aluno@12345`.

| Script | Função |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |
| `npm test` | Testes (Vitest) |
| `npm run lint` | Lint (oxlint) |
| `npm run preview` | Serve o build localmente |

## Telas

| Rota | Perfil | Conteúdo |
|---|---|---|
| `/login` | público | Login com e-mail e senha |
| `/aluno/rematricula` | aluno | Turmas do curso por período, com status, vagas e grade semanal |
| `/aluno/historico` | aluno | Matrículas por período, situação e resumo acadêmico |
| `/aluno/comprovante?periodo=2026.1` | aluno | Comprovante de matrícula do período, para imprimir ou salvar em PDF |
| `/aluno/perfil` e `/admin/perfil` | aluno · admin | Dados de acesso e troca da própria senha |
| `/admin` | admin | Painel: situação da rematrícula, totais e turmas mais procuradas |
| `/admin/periodos` | admin | Períodos letivos, janela de rematrícula e período atual |
| `/admin/cursos` | admin | Cadastro de cursos |
| `/admin/disciplinas` | admin | Disciplinas por curso e seus pré-requisitos |
| `/admin/turmas` | admin | Turmas com ocupação, filtradas por período e curso |
| `/admin/turmas/:id` | admin | Alunos da turma e lançamento de Aprovado/Reprovado |
| `/admin/alunos` | admin | Cadastro e busca de alunos |
| `/admin/alunos/:id` | admin | Dados e histórico do aluno |
| `/admin/administradores` | admin | Cadastro e exclusão de administradores (menos a própria conta) |

## Organização

```
src/
├── main.tsx              # providers: React Query, Router, Auth, toasts
├── App.tsx               # rotas
├── lib/
│   ├── api.ts            # cliente HTTP (token, erros, sessão expirada)
│   ├── acordar.ts        # espera a API publicada "acordar" (plano gratuito do Render)
│   ├── AuthProvider.tsx  # login/logout e usuário logado
│   ├── elegibilidade.ts  # status de cada turma para o aluno (espelha as regras da API)
│   ├── comprovante.ts    # disciplinas e carga horária do comprovante de matrícula
│   ├── format.ts         # dias, horários, períodos
│   └── types.ts          # tipos das respostas da API
├── hooks/
│   ├── useAluno.ts       # consultas e mutações do portal do aluno (TanStack Query)
│   └── useAdmin.ts       # consultas e ações do painel (CRUD genérico)
├── components/           # UI reutilizável: botões, badges, modal, formulário, tabela
└── pages/                # login, aluno/*, admin/*
```

### Decisões
- **Token JWT no `localStorage`:** simples para o projeto. Se a API responder 401, o front faz logout e volta ao login.
- **Regras no front só orientam:** `elegibilidade.ts` mostra ao aluno por que uma turma está bloqueada, mas quem decide é a API. Se algo mudou nesse meio-tempo (por exemplo, a última vaga foi ocupada), a mensagem da API aparece e a lista é recarregada.
- **Comprovante em PDF pelo navegador:** a tela do comprovante usa `window.print()` e estilos `print:` do Tailwind, que escondem o menu e os botões. Na janela de impressão, o destino "Salvar como PDF" gera o arquivo. Assim não é preciso biblioteca de PDF nem rota nova na API, e o nome sugerido do arquivo vem do título da página.
