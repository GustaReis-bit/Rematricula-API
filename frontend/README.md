# Rematrícula — Front-end

Portal do aluno, em React 19 + Vite + TypeScript + Tailwind CSS. Consome a API de [`../backend`](../backend/README.md).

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
| `npm run lint` | Lint (oxlint) |
| `npm run preview` | Serve o build localmente |

## Telas

| Rota | Perfil | Conteúdo |
|---|---|---|
| `/login` | público | Login com e-mail e senha |
| `/aluno/rematricula` | aluno | Turmas do curso por período, com status, vagas e grade semanal |
| `/aluno/historico` | aluno | Matrículas por período, situação e resumo acadêmico |
| `/admin` | admin | Provisório: link para o Swagger (o painel é a próxima etapa) |

## Organização

```
src/
├── main.tsx              # providers: React Query, Router, Auth, toasts
├── App.tsx               # rotas
├── lib/
│   ├── api.ts            # cliente HTTP (token, erros, sessão expirada)
│   ├── AuthProvider.tsx  # login/logout e usuário logado
│   ├── elegibilidade.ts  # status de cada turma para o aluno (espelha as regras da API)
│   ├── format.ts         # dias, horários, períodos
│   └── types.ts          # tipos das respostas da API
├── hooks/useAluno.ts     # consultas e mutações (TanStack Query)
├── components/           # UI reutilizável, rota protegida, logo
└── pages/                # login, aluno/*, admin/*
```

### Decisões
- **Token JWT no `localStorage`:** simples para o projeto. Se a API responder 401, o front faz logout e volta ao login.
- **Regras no front só orientam:** `elegibilidade.ts` mostra ao aluno por que uma turma está bloqueada, mas quem decide é a API. Se algo mudou nesse meio-tempo (por exemplo, a última vaga foi ocupada), a mensagem da API aparece e a lista é recarregada.
