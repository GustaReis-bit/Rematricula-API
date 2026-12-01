import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { ErrorResponseDto } from '../common/dto/error-response.dto';

const DESCRICAO = `
API de **rematrícula acadêmica**: cursos, disciplinas, pré-requisitos, turmas, alunos e matrículas.

### Como autenticar
1. Em **Auth → POST /auth/login**, clique em *Try it out* e faça login.
2. Copie o \`access_token\` da resposta.
3. Clique em **Authorize** 🔒 (canto direito), cole o token e confirme.

### Perfis
| Perfil | Pode |
|---|---|
| **admin** | Cadastrar cursos, disciplinas, pré-requisitos, turmas e alunos; lançar resultados |
| **aluno** | Consultar a grade, matricular-se, ver o histórico e cancelar matrículas em curso |

### Fluxo sugerido
Período letivo → Curso → Disciplinas → Pré-requisitos → Turmas → Alunos → (login do aluno) → Matrícula → (admin) Aprovar
`;

/** Ordem em que as seções aparecem na tela (segue o fluxo de uso). */
const TAGS: [string, string][] = [
  ['Auth', 'Login e dados do usuário autenticado'],
  ['Admins', 'Gestão de administradores · somente admin'],
  ['Períodos letivos', 'Períodos e janela de rematrícula · leitura para todos, escrita só admin'],
  ['Cursos', 'Cursos oferecidos · leitura para todos, escrita só admin'],
  ['Disciplinas', 'Disciplinas de cada curso · leitura para todos, escrita só admin'],
  ['Pré-requisitos', 'Quais disciplinas precisam ser aprovadas antes de outras'],
  ['Turmas', 'Ofertas de disciplina por período, com horário e vagas'],
  ['Alunos', 'Cadastro de alunos (admin) e dados do aluno logado'],
  ['Matrículas', 'Rematrícula com validação de pré-requisitos, vagas e horário'],
];

const CSS = `
  .swagger-ui .topbar { display: none }
  .swagger-ui .info { margin: 30px 0 }
  .swagger-ui .info .title { color: #1f3a5f }
  .swagger-ui .opblock-tag { border-bottom: 1px solid #e3e8ee }
  .swagger-ui .opblock .opblock-summary-description { font-weight: 500; color: #3b4151 }
`;

export function setupSwagger(app: INestApplication) {
  const builder = new DocumentBuilder()
    .setTitle('API Rematrícula')
    .setDescription(DESCRICAO)
    .setVersion('2.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Cole aqui o access_token' });
  TAGS.forEach(([nome, descricao]) => builder.addTag(nome, descricao));

  const document = SwaggerModule.createDocument(app, builder.build(), {
    extraModels: [ErrorResponseDto],
    // IDs legíveis (ex.: Curso_findAll) — úteis para gerar cliente no front-end
    operationIdFactory: (controller, method) => `${controller.replace(/Controller$/, '')}_${method}`,
  });
  padronizarErros(document);

  SwaggerModule.setup('docs', app, document, {
    customSiteTitle: 'API Rematrícula · Docs',
    customCss: CSS,
    swaggerOptions: {
      persistAuthorization: true, // mantém o token ao recarregar a página
      docExpansion: 'list', // seções abertas, rotas fechadas
      filter: true, // campo de busca por tag
      displayRequestDuration: true,
      defaultModelsExpandDepth: 0, // schemas no fim da página começam recolhidos
      tryItOutEnabled: true,
    },
  });
}

/**
 * Pós-processamento do documento:
 * - toda rota que recebe dados (body, :id ou query) ganha a resposta 400 de validação;
 * - toda resposta 4xx sem corpo documentado passa a mostrar o formato ErrorResponseDto.
 */
function padronizarErros(document: OpenAPIObject) {
  const errorSchema = { $ref: '#/components/schemas/ErrorResponseDto' };

  for (const path of Object.values(document.paths)) {
    for (const op of Object.values(path) as any[]) {
      if (!op?.responses) continue;

      const recebeDados = op.requestBody || (op.parameters ?? []).length > 0;
      if (recebeDados && !op.responses['400']) {
        op.responses['400'] = { description: 'Dados inválidos (validação)' };
      }

      for (const [status, resp] of Object.entries<any>(op.responses)) {
        if (status.startsWith('4') && !resp.content) {
          resp.content = { 'application/json': { schema: errorSchema } };
        }
      }
    }
  }
}
