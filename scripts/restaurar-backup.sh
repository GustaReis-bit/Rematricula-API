#!/usr/bin/env bash
# Restaura um backup feito pelo backup-banco.sh.
#
#   BACKUP_SENHA=...  scripts/restaurar-backup.sh rematricula-AAAA-MM-DD-HHMM.dump.gpg postgres://destino
#
# O schema public do destino é APAGADO e recriado a partir do backup. Por isso o script mostra o
# servidor de destino e pede para digitar RESTAURAR antes de mexer em qualquer coisa.
# Dica: restaure primeiro num banco local (ex.: o do npm run test:db) para conferir o conteúdo.
set -euo pipefail

ARQUIVO="${1:?Informe o arquivo .dump.gpg}"
DESTINO="${2:?Informe a URL do banco de destino}"
: "${BACKUP_SENHA:?Defina BACKUP_SENHA (a senha usada no backup)}"

# Usa as ferramentas da mesma versão do servidor (ex.: Supabase no Postgres 17 → imagem postgres:17-alpine):
# um pg_dump/pg_restore mais novo grava ajustes que um servidor mais antigo não entende.
imagem_para() {
  if [ -n "${POSTGRES_IMAGEM:-}" ]; then echo "$POSTGRES_IMAGEM"; return; fi
  local numero
  numero=$(docker run --rm --network host -e URL="$1" postgres:18-alpine sh -c 'psql "$URL" -tAc "SHOW server_version_num"' 2>/dev/null) ||
    { echo "Não foi possível conectar ao banco. Confira a URL." >&2; exit 1; }
  echo "postgres:$((numero / 10000))-alpine"
}
IMAGEM=$(imagem_para "$DESTINO")
TEMP="$(mktemp -d)"
trap 'rm -rf "$TEMP"' EXIT

echo "→ Decifrando..."
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
  --decrypt --output "$TEMP/backup.dump" "$ARQUIVO" 3<<<"$BACKUP_SENHA"

# Mostra só servidor e banco, nunca a senha
SERVIDOR=$(sed -E 's#^[a-z]+://([^@]*@)?([^/?]+)/?([^?]*).*#\2 / banco \3#' <<<"$DESTINO")
echo "O schema public de $SERVIDOR será APAGADO e substituído pelo backup."
if [ "${CONFIRMAR:-}" != "RESTAURAR" ]; then
  read -r -p "Digite RESTAURAR para continuar: " resposta
  [ "$resposta" = "RESTAURAR" ] || { echo "Cancelado."; exit 1; }
fi

echo "→ Restaurando (pg_restore, $IMAGEM)..."
docker run --rm --network host -e URL="$DESTINO" -v "$TEMP:/saida" "$IMAGEM" sh -c '
  psql "$URL" -v ON_ERROR_STOP=1 -qc "DROP SCHEMA IF EXISTS public CASCADE;" &&
  pg_restore --dbname="$URL" --no-owner --no-privileges --exit-on-error /saida/backup.dump'

echo "✅ Backup restaurado em $SERVIDOR"
