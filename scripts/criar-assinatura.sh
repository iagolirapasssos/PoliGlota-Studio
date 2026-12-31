#!/usr/bin/env bash
# Cria a assinatura dos aplicativos em nome de Francisco Iago Lira Passos e a guarda nos segredos
# do repositório. Rode uma vez, no seu computador (Linux ou Mac):
#
#   bash <(curl -fsSL https://raw.githubusercontent.com/iagolirapasssos/PoliGlota-Studio/main/scripts/criar-assinatura.sh)
#
# A senha é escolhida por você e não aparece na tela. Guarde a pasta criada e a senha:
# sem elas, o Android não aceita novas versões do app por cima da que a pessoa já instalou.
set -euo pipefail
umask 077

REPO='iagolirapasssos/PoliGlota-Studio'
PASTA="${PASTA:-$HOME/PoliGlota-assinatura}"
P12="$PASTA/poliglota.p12"

command -v openssl >/dev/null || { echo 'Instale o openssl e rode de novo.'; exit 1; }

if [ -e "$P12" ]; then
  echo "A assinatura já existe em $P12. Vou usar a mesma."
  read -rsp 'Senha da assinatura: ' SENHA; echo
  export SENHA
  openssl pkcs12 -in "$P12" -passin env:SENHA -nokeys -out /dev/null 2>/dev/null || { echo 'A senha não confere.'; exit 1; }
else
  read -rsp 'Escolha uma senha para a assinatura (8 letras ou mais): ' SENHA; echo
  read -rsp 'Repita a senha: ' DE_NOVO; echo
  [ "$SENHA" = "$DE_NOVO" ] || { echo 'As senhas não são iguais.'; exit 1; }
  [ "${#SENHA}" -ge 8 ] || { echo 'A senha precisa de 8 letras ou mais.'; exit 1; }
  export SENHA
  mkdir -p "$PASTA"
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  cat > "$TMP/cert.cnf" <<'CNF'
[req]
distinguished_name = dn
x509_extensions = ext
prompt = no
utf8 = yes
[dn]
CN = Francisco Iago Lira Passos
O = PoliGlota Studio
C = BR
emailAddress = iagolirapassos@gmail.com
[ext]
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
subjectAltName = email:iagolirapassos@gmail.com
subjectKeyIdentifier = hash
CNF
  openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -config "$TMP/cert.cnf" -keyout "$TMP/chave.pem" -out "$PASTA/certificado.pem" 2>/dev/null
  # Formato antigo de propósito: é o que Windows, Mac e Android abrem.
  openssl pkcs12 -export -name poliglota -inkey "$TMP/chave.pem" -in "$PASTA/certificado.pem" -passout env:SENHA \
    -keypbe PBE-SHA1-3DES -certpbe PBE-SHA1-3DES -macalg sha1 -out "$P12"
  echo "Assinatura criada em $PASTA"
fi
openssl x509 -in "$PASTA/certificado.pem" -noout -subject -enddate

[ "${1:-}" = '--so-criar' ] && exit 0

if command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
  openssl base64 -A -in "$P12" | gh secret set ASSINATURA_P12 --repo "$REPO"
  printf %s "$SENHA" | gh secret set ASSINATURA_SENHA --repo "$REPO"
  echo 'Segredos guardados no GitHub.'
  read -rp 'Montar e lançar os aplicativos agora? (s/n) ' SIM
  if [ "$SIM" = s ] || [ "$SIM" = S ]; then
    gh workflow run apps.yml --repo "$REPO" --ref main
    echo "Começou. Acompanhe em https://github.com/$REPO/actions"
  fi
else
  openssl base64 -A -in "$P12" > "$PASTA/poliglota.p12.txt"
  cat <<FIM

O programa gh não está instalado ou conectado. Faça assim no navegador:
1. Abra https://github.com/$REPO/settings/secrets/actions
2. Crie o segredo ASSINATURA_P12 com o texto do arquivo $PASTA/poliglota.p12.txt
3. Crie o segredo ASSINATURA_SENHA com a senha que você escolheu
4. Em https://github.com/$REPO/actions/workflows/apps.yml, toque em Run workflow
FIM
fi
