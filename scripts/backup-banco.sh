#!/usr/bin/env bash
# Faz o backup do banco (só o schema public, onde ficam os dados do sistema) num arquivo cifrado.
#
#   BACKUP_DATABASE_URL=postgres://...  BACKUP_SENHA=...  scripts/backup-banco.sh [pasta]
#
# Gera <pasta>/rematricula-AAAA-MM-DD-HHMM.dump.gpg: formato custom do pg_dump, cifrado com AES-256.
# O repositório é público e os artefatos do GitHub Actions podem ser baixados por qualquer pessoa logada:
# sem a BACKUP_SENHA, o arquivo não serve para nada. Usa o pg_dump da imagem oficial do Postgres (Docker),
# então não importa a versão instalada na máquina.
set -euo pipefail

: "${BACKUP_DATABASE_URL:?Defina BACKUP_DATABASE_URL (a mesma DATABASE_URL usada pela API)}"
: "${BACKUP_SENHA:?Defina BACKUP_SENHA (senha que cifra o arquivo; guarde num lugar seguro)}"
if [ "${#BACKUP_SENHA}" -lt 16 ]; then
  echo "BACKUP_SENHA deve ter pelo menos 16 caracteres." >&2
  exit 1
fi

PASTA="${1:-.}"

# Usa as ferramentas da mesma versão do servidor (ex.: Supabase no Postgres 17 → imagem postgres:17-alpine):
# um pg_dump/pg_restore mais novo grava ajustes que um servidor mais antigo não entende.
imagem_para() {
  if [ -n "${POSTGRES_IMAGEM:-}" ]; then echo "$POSTGRES_IMAGEM"; return; fi
  local numero
  numero=$(docker run --rm --network host -e URL="$1" postgres:18-alpine sh -c 'psql "$URL" -tAc "SHOW server_version_num"' 2>/dev/null) ||
    { echo "Não foi possível conectar ao banco. Confira a URL." >&2; exit 1; }
  echo "postgres:$((numero / 10000))-alpine"
}
IMAGEM=$(imagem_para "$BACKUP_DATABASE_URL")
NOME="rematricula-$(date -u +%Y-%m-%d-%H%M).dump"
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT
mkdir -p "$PASTA"

echo "→ Copiando o banco (pg_dump, $IMAGEM)..."
# A URL vai por variável de ambiente, e não na linha de comando, para não aparecer na lista de processos
docker run --rm --network host -e URL="$BACKUP_DATABASE_URL" -v "$TEMP:/saida" "$IMAGEM" \
  sh -c 'pg_dump "$URL" --schema=public --format=custom --no-owner --no-privileges --file=/saida/backup.dump'

echo "→ Conferindo se o arquivo abre (pg_restore --list)..."
TABELAS=$(docker run --rm -v "$TEMP:/saida" "$IMAGEM" pg_restore --list /saida/backup.dump | grep -c ' TABLE DATA ' || true)
if [ "$TABELAS" -lt 1 ]; then
  echo "O backup não tem nenhuma tabela com dados: algo deu errado." >&2
  exit 1
fi

echo "→ Cifrando (AES-256)..."
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
  --symmetric --cipher-algo AES256 --output "$PASTA/$NOME.gpg" "$TEMP/backup.dump" 3<<<"$BACKUP_SENHA"

echo "✅ $PASTA/$NOME.gpg ($(du -h "$PASTA/$NOME.gpg" | cut -f1), $TABELAS tabelas)"
