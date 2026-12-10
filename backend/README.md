# Rematrícula — API (back-end)

> Comandos desta página rodam dentro da pasta `backend/`. Visão geral do projeto: [README da raiz](../README.md).

API REST para o processo de **rematrícula acadêmica**: cadastro de cursos, disciplinas, pré-requisitos, turmas e alunos, e matrícula de alunos em turmas, com validação das regras de negócio.

**Stack:** NestJS 11 · TypeORM 1.x · PostgreSQL (Supabase) · JWT (Passport) · Swagger · class-validator

---

## Como rodar

### 1. Pré-requisitos
- Node.js 22.12+ (o CI usa o 24)
- Um banco PostgreSQL. O projeto usa o **Supabase**, mas qualquer Postgres funciona.

### 2. Instalação
```bash
cd backend
npm install
cp .env.example .env
```

### 3. Configurar o `.env`

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | ✅ | Connection string do Postgres. No Supabase: *Project Settings → Database → Connection string → URI*. |
| `JWT_SECRET` | ✅ | Segredo para assinar os tokens (mínimo de 32 caracteres). Gere um com `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `JWT_EXPIRES_IN` | | Validade do token (padrão `1h`). |
| `DB_SSL` | | `true` para o Supabase (padrão), `false` para Postgres local. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | | Admin criado automaticamente na 1ª inicialização, se ainda não existir nenhum. |
| `CORS_ORIGIN` | em produção | Endereço do site que pode chamar a API; vários, separados por vírgula (padrão `*`, qualquer um). |
| `CLIENT_IP_HEADER` | | Cabeçalho com o IP do visitante, quando o provedor o informa (no Render: `cf-connecting-ip`). Tem prioridade sobre o `TRUST_PROXY`. |
| `RESEND_API_KEY` | | Chave do [Resend](https://resend.com) para avisar o aluno por e-mail quando sai um resultado. Vazia = não envia. |
| `EMAIL_REMETENTE` | | Remetente dos e-mails (padrão `Rematrícula <onboarding@resend.dev>`, o de teste do Resend). |
| `TRUST_PROXY` | | Quantos proxies ficam na frente da API (padrão `0`). Define de onde vem o IP usado no limite de login. |
| `PORT` | | Porta da API (padrão `3000`). |

A API **não inicia** sem `DATABASE_URL` e `JWT_SECRET`, e mostra uma mensagem clara dizendo o que falta.

Com `NODE_ENV=production`, ela também recusa `CORS_ORIGIN` vazio ou `*` e `ADMIN_PASSWORD` com menos de 12 caracteres.

### 4. Executar
```bash
npm run db:migrate  # cria ou atualiza as tabelas (na 1ª vez e quando houver migration nova)
npm run dev         # desenvolvimento, com reload automático
npm run seed:demo   # popula dados de demonstração (com a API rodando)
npm run typecheck   # checagem de tipos sem gerar build
npm run build       # compila para dist/
npm start           # roda a versão compilada (produção)
```

### 5. Testes
```bash
npm run test:db       # sobe um Postgres descartável no Docker (uma vez)
npm test              # roda os testes
npm run test:db:stop  # desliga o banco de teste
```

Os testes sobem a API de verdade sobre um banco vazio e cobrem login, permissões, regras de matrícula e cadastros. Eles **apagam o banco** que usam; por isso ignoram a `DATABASE_URL` do `.env` e só aceitam um banco local com nome terminado em `_test`.

Swagger: **http://localhost:3000/docs**

---

## Autenticação e perfis

Todas as rotas exigem token JWT, **exceto** `POST /auth/login`, `GET /status` (diz se a API está no ar) e `GET /status/banco` (também confere o banco; `503` se ele não responder, usado pelo monitoramento).

| Perfil | Como é criado | O que pode fazer |
|---|---|---|
| `admin` | Automaticamente pelo `.env`, ou por outro admin (`POST /admins`) | Cadastra cursos, disciplinas, pré-requisitos, turmas e alunos; lança o resultado das matrículas |
| `aluno` | Pelo admin (`POST /alunos`) | Consulta cursos, disciplinas e turmas; matricula-se, consulta o próprio histórico e cancela matrículas em curso |

As senhas são guardadas com **bcrypt** e nunca aparecem nas respostas.

**Senhas de exemplo não servem em produção.** `Admin@12345` e `Aluno@12345` aparecem neste repositório, então qualquer pessoa as conhece. Em produção (`NODE_ENV=production`):
- a API não inicia com `ADMIN_PASSWORD` igual a uma delas;
- quem entra com uma delas recebe um token que **só permite trocar a senha** (`GET /auth/me` e `PATCH /auth/senha`). As outras rotas respondem `403` com `"motivo": "TROCAR_SENHA"`, e o site abre direto a tela de perfil;
- a nova senha não pode ser outra senha de exemplo.

Em desenvolvimento elas continuam funcionando, para os dados de demonstração. Para testar o bloqueio localmente, use `BLOQUEAR_SENHAS_DE_EXEMPLO=true`.

**Trocar a senha encerra as sessões abertas.** Cada usuário tem uma versão de sessão (`versao_sessao`), que vai dentro do token e sobe a cada troca de senha, seja pelo próprio usuário (`PATCH /auth/senha`) ou pelo admin ao editar um aluno. Um token com a versão antiga recebe `401` com a mensagem "A senha foi alterada". Quem trocou a própria senha recebe um token novo na resposta e continua logado.

**Esqueci minha senha.** Na tela de login, a pessoa informa o e-mail e recebe um link para criar uma senha nova (`POST /auth/esqueci-senha` e `POST /auth/redefinir-senha`):
- o link vale por 1 hora e só pode ser usado uma vez. No banco fica só o hash SHA-256 dele;
- a resposta é a mesma exista ou não a conta, para não revelar quais e-mails estão cadastrados;
- no máximo 5 pedidos a cada 15 minutos por IP, e um e-mail a cada 2 minutos por conta;
- criar a senha nova encerra as sessões abertas, e trocar a senha pelo perfil invalida um link pedido antes;
- o link usa o primeiro endereço do `CORS_ORIGIN`. Sem `RESEND_API_KEY`, fora de produção, ele aparece no terminal da API.

**Importação de alunos.** O admin pode cadastrar vários alunos de uma planilha (`POST /alunos/importar`). Se alguma linha tiver erro (e-mail inválido ou já cadastrado, RA repetido, curso inexistente...), nada é gravado e a resposta diz a linha de cada erro. Os importados não recebem senha conhecida: com `enviarConvite`, cada um recebe por e-mail um link de 7 dias para criar a própria senha. Depois disso, ou sem o convite, vale o "Esqueci minha senha".

**Registro de atividades.** Toda alteração feita por alguém logado (criar, editar, excluir, matricular, lançar resultado, trocar a senha...) fica registrada na tabela `auditoria`: quem fez, quando, a rota, os dados enviados e um resumo do que mudou. Senhas e códigos de acesso nunca são guardados, e listas grandes (como a planilha da importação) viram só a quantidade. Consultas, pedidos sem login e pedidos recusados ficam de fora. O admin vê tudo em `GET /auditoria` (no site, em **Atividades**).

Depois de **5 senhas incorretas** seguidas, o login daquele e-mail fica bloqueado por 15 minutos para aquele IP (resposta `429`). Acertar a senha zera a contagem. A contagem fica em memória: reiniciar a API a limpa.

---

## Regras da matrícula (`POST /matriculas`)

Ao se matricular em uma turma, a API valida, nesta ordem:

1. **Período aberto:** a turma precisa ser do período letivo **atual**, e a data de hoje precisa estar dentro da janela de rematrícula. Os dois são cadastrados pelo admin em `/periodos`.
2. **Curso:** a disciplina precisa pertencer ao curso do aluno.
3. **Duplicidade:** o aluno não pode já ter sido aprovado na disciplina, nem estar cursando outra turma dela.
4. **Pré-requisitos:** todas as disciplinas exigidas precisam estar com situação `APROVADO`.
5. **Vagas:** a turma precisa ter vaga. A verificação usa um *lock* no banco, então dois alunos não conseguem ocupar a última vaga ao mesmo tempo.
6. **Horário:** não pode haver choque com outra turma em curso no mesmo período, dia e faixa de horário.
7. **Carga horária:** se o período tiver `cargaHorariaMaxima` (em horas), a soma das disciplinas em curso nele mais a nova não pode passar desse valor. Sem valor, não há limite. O aluno também fica travado durante a verificação, então dois pedidos dele ao mesmo tempo não furam o limite.

**Lista de espera.** Numa turma lotada, o aluno pode entrar na fila (`POST /lista-espera`), desde que cumpra as outras regras e a rematrícula esteja aberta. Quando abre uma vaga, seja por um cancelamento ou porque o admin aumentou as vagas, o primeiro da fila que ainda puder cursar a turma é matriculado automaticamente e recebe um e-mail. Quem não pode mais (ex.: agora tem choque de horário) continua na fila, e a vaga vai para o próximo. Matricular-se em outra turma da disciplina tira o aluno das filas dela. Com a rematrícula fechada, ninguém é promovido: a fila espera.

Ciclo de vida da matrícula: `MATRICULADO` → (admin lança) → `APROVADO` ou `REPROVADO`.
Só matrículas `MATRICULADO` podem ser canceladas. O aluno cancela apenas com a rematrícula aberta; o admin pode cancelar a qualquer momento.

**E-mail de resultado.** Quando o admin lança Aprovado ou Reprovado, o aluno recebe um e-mail com o resultado e o link para o histórico. Ele não é enviado ao repetir o mesmo resultado nem ao reabrir a matrícula. O envio não atrasa a resposta, e se o e-mail falhar o resultado continua lançado. Sem `RESEND_API_KEY` nada é enviado. Com o remetente de teste do Resend (`onboarding@resend.dev`), só chegam e-mails para o endereço da sua conta do Resend. Para enviar a qualquer aluno, verifique um domínio próprio no Resend e mude o `EMAIL_REMETENTE`.

---

## Endpoints

| Método | Rota | Perfil | Descrição |
|---|---|---|---|
| POST | `/auth/login` | público | Login, retorna `access_token` |
| GET | `/auth/me` | todos | Dados do token |
| PATCH | `/auth/senha` | todos | Troca a própria senha (exige a atual), encerra as outras sessões e retorna um `access_token` novo |
| POST | `/auth/esqueci-senha` | público | Envia por e-mail o link para criar uma senha nova. Responde `202` exista ou não a conta |
| POST | `/auth/redefinir-senha` | público | `{ token, novaSenha }`: cria a senha nova com o link do e-mail (`204`) |
| POST · GET | `/admins` | admin | Cadastra ou lista administradores |
| DELETE | `/admins/:id` | admin | Remove um administrador. Não remove a própria conta nem o último admin, e o acesso do removido acaba na hora |
| GET | `/alunos/me` | aluno | Dados do aluno logado |
| POST · GET · GET/:id · PATCH · DELETE | `/alunos` | admin | CRUD de alunos. A lista é paginada (`?pagina=1&porPagina=20`, máximo 100), filtra por curso (`?cursoId=`) e busca no nome, no e-mail e no RA ignorando maiúsculas e acentos (`?busca=joao`). Responde `{ itens, total, pagina, porPagina, totalPaginas }` |
| POST | `/alunos/importar` | admin | `{ alunos: [{ nome, email, ra, curso }], enviarConvite }`: importa até 1000 alunos de uma planilha, tudo ou nada. Com erro, responde `400` com `erros: [{ linha, mensagem }]` |
| GET | `/periodos/atual` | todos | Período da rematrícula e se ela está aberta agora |
| GET | `/periodos` | todos | Lista os períodos letivos |
| POST · PATCH · DELETE | `/periodos` | admin | Cadastra o período, a janela de rematrícula e qual é o atual |
| GET · GET/:id | `/cursos` | todos | Lista ou detalha cursos |
| POST · PATCH · DELETE | `/cursos` | admin | Gerencia cursos |
| GET · GET/:id | `/disciplinas` | todos | Lista (`?cursoId=`) ou detalha, com pré-requisitos |
| POST · PATCH · DELETE | `/disciplinas` | admin | Gerencia disciplinas |
| GET | `/prerequisitos` | todos | Lista (`?disciplinaId=`) |
| POST · DELETE | `/prerequisitos` | admin | Gerencia pré-requisitos; bloqueia ciclos |
| GET · GET/:id | `/turmas` | todos | Lista (`?periodoLetivo=&disciplinaId=&cursoId=`) com vagas disponíveis |
| POST · PATCH · DELETE | `/turmas` | admin | Gerencia turmas |
| POST | `/matriculas` | aluno | Matricula-se em uma turma |
| GET | `/matriculas/me` | aluno | Histórico do aluno |
| GET | `/matriculas` | admin | Lista (`?alunoId=&turmaId=&situacao=&periodoLetivo=`) |
| PATCH | `/matriculas/:id/situacao` | admin | Lança `APROVADO`, `REPROVADO` ou `MATRICULADO` |
| DELETE | `/matriculas/:id` | aluno · admin | Cancela uma matrícula em curso |
| POST | `/lista-espera` | aluno | `{ turmaId }`: entra na fila de uma turma lotada. Responde com a posição |
| GET | `/lista-espera/me` | aluno | Filas em que o aluno está, com a posição em cada uma |
| DELETE | `/lista-espera/:turmaId` | aluno | Sai da fila |
| GET | `/lista-espera/turma/:turmaId` | admin | Fila de uma turma, na ordem em que as vagas serão oferecidas |
| GET | `/auditoria` | admin | Registro de atividades, do mais recente ao mais antigo. Filtros `busca` (nome ou e-mail de quem fez), `area` (ex.: `matriculas`) e `pagina` |

Códigos de resposta: `400` dados inválidos ou regra violada · `401` sem token ou token inválido · `403` sem permissão · `404` não encontrado · `409` conflito (duplicado, sem vagas, choque de horário, limite de carga horária, registro com vínculos).

---

## Roteiro de teste no Swagger

1. `POST /auth/login` com o admin do `.env`. Copie o `access_token`, clique em **Authorize** e cole o token.
2. `POST /periodos` → `{ "codigo": "2026.1", "inicioRematricula": "2026-01-01T00:00:00-03:00", "fimRematricula": "2026-12-31T23:59:59-03:00", "atual": true }` (a janela precisa incluir a data de hoje)
3. `POST /cursos` → `{ "nome": "Engenharia de Software", "sigla": "ES" }`
4. `POST /disciplinas` → crie `MAT101` e `MAT102` com o `cursoId` do passo 3.
5. `POST /prerequisitos` → `{ "disciplinaId": <MAT102>, "requisitoId": <MAT101> }`
6. `POST /turmas` → uma turma de MAT101 e uma de MAT102, ambas em `2026.1`.
7. `POST /alunos` → `{ "nome": "Maria", "email": "maria@aluno.com", "senha": "Aluno@12345", "ra": "2023001", "cursoId": 1 }`
8. Clique em **Authorize → Logout**, faça login como a aluna e autorize com o token dela.
9. `POST /matriculas` na turma de MAT102 → **400** (pré-requisito pendente).
10. `POST /matriculas` na turma de MAT101 → **201**.
11. Volte para o token do admin → `PATCH /matriculas/{id}/situacao` → `{ "situacao": "APROVADO" }`
12. Volte para o token da aluna → `POST /matriculas` em MAT102 → **201**. 🎉

Atalho: com a API rodando, `npm run seed:demo` cria tudo isso (e mais) automaticamente.

---

## Estrutura

```
src/
├── main.ts                     # inicialização da API
├── app.module.ts               # banco, guards globais (JWT + Roles)
├── config/                     # .env, conexão com o banco, CORS, Swagger
├── database/                   # migrations
├── common/
│   ├── decorators/             # @Public(), @Roles(), @CurrentUser()
│   ├── guards/                 # JwtAuthGuard, RolesGuard
│   ├── filters/                # erros do Postgres → 409/400
│   ├── enums/ · interfaces/
└── modules/
    ├── auth/                   # login e estratégia JWT
    ├── usuario/                # credenciais (admin e aluno) + /admins
    ├── aluno/ · curso/ · disciplina/ · prerequisito/ · turma/
    ├── matricula/              # regras de rematrícula e lista de espera
    └── auditoria/              # registro de atividades (interceptor global)
```

### Modelo de dados

```
usuarios 1──1 alunos N──1 cursos 1──N disciplinas 1──N turmas
                 │                        │  ▲              │
                 │                        └──┘ pre_requisitos│
                 └──────────N matriculas N───────────────────┘
```

---

## Observação sobre o banco

As tabelas só mudam por **migrations**, arquivos em `src/database/migrations/` que registram cada alteração. A API não altera o banco ao iniciar.

Para mudar uma tabela:

1. Altere a entidade (`*.entity.ts`).
2. Com o banco do `.env` em dia, rode `npm run db:generate -- src/database/migrations/NomeDaMudanca`. O comando compara as entidades com o banco e escreve o arquivo, sem alterar nada.
3. Leia o SQL gerado. Renomear uma coluna, por exemplo, pode virar "apagar e criar", o que perde os dados.
4. Rode `npm run db:migrate` para aplicar.

Os testes falham se uma entidade mudar sem a migration correspondente.

**RLS no Supabase:** o Supabase expõe o schema `public` pela API REST dele. As migrations ativam o RLS, que bloqueia esse acesso público; a API não é afetada, porque conecta como dona das tabelas. Ao criar uma tabela, acrescente `ALTER TABLE "nome" ENABLE ROW LEVEL SECURITY` à migration (os testes também conferem isso).

As tabelas da versão 2 usam nomes no plural (`usuarios`, `alunos`, `cursos`, `disciplinas`, `pre_requisitos`, `turmas`, `matriculas`). As tabelas da versão antiga (`admin`, `aluno`, `curso`, `disciplina`, `turma`, `matricula_aluno`, `pre_requisito`) não são mais usadas e podem ser apagadas no SQL Editor do Supabase.
