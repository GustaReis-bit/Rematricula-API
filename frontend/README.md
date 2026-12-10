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
| `/admin` | admin | Painel: situação da rematrícula, totais, turmas mais procuradas e exportação das matrículas do período em CSV |
| `/admin/periodos` | admin | Períodos letivos, janela de rematrícula e período atual |
| `/admin/cursos` | admin | Cadastro de cursos |
| `/admin/disciplinas` | admin | Disciplinas por curso e seus pré-requisitos |
| `/admin/turmas` | admin | Turmas com ocupação, filtradas por período e curso |
| `/admin/turmas/:id` | admin | Alunos da turma, lançamento de Aprovado/Reprovado e exportação da lista em CSV |
| `/admin/alunos` | admin | Cadastro de alunos, com busca e paginação feitas pela API. Filtros e página ficam na URL |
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
│   ├── csv.ts            # exportação em CSV (formato que o Excel em português abre direto)
│   ├── tema.ts           # modo claro/escuro (segue o sistema até a pessoa escolher)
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
- **CSV gerado no navegador:** as listas já estão carregadas no painel, então o CSV é montado ali mesmo, sem rota nova na API. Usa `;` como separador e BOM UTF-8, para o Excel em português abrir com as colunas e os acentos certos. Texto que começa com `=`, `+`, `-` ou `@` ganha um apóstrofo na frente, para não virar fórmula (CSV injection).
- **Modo escuro por variáveis de cor:** em vez de repetir `dark:` em cada tela, o `index.css` redefine no tema escuro os tons neutros (`slate`) e os tons claros de destaque. Assim as telas mudam sozinhas, e uma tela nova já nasce com os dois temas. O tema escuro vale só na tela (`@media screen`), e a impressão sai sempre clara. Um script no `index.html` aplica o tema antes de a página aparecer, para não piscar em branco.
- **Páginas carregadas sob demanda:** cada tela é um arquivo separado (`lazy` no `App.tsx`). A tela de login abre sem baixar o resto, quem entra como aluno não baixa o painel do admin, e vice-versa. Depois de um deploy, os arquivos antigos deixam de existir: quem estava com o site aberto recarrega a página uma vez, sozinho, para pegar a versão nova.
- **Acessibilidade:** todas as telas passam na verificação automática do [axe](https://github.com/dequelabs/axe-core) (WCAG 2.1 AA), nos dois temas, no computador e no celular. Pelo teclado: o primeiro Tab mostra "Pular para o conteúdo"; ao trocar de página pelo menu, o foco vai para o conteúdo novo e o título da aba muda; nas janelas (modais), o Tab não sai delas, o Esc fecha, e o foco volta ao botão que as abriu. Botões só com ícone têm nome para o leitor de tela, e quem pediu ao sistema menos movimento não vê animações.
