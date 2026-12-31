#!/usr/bin/env bash
# No GitHub Actions: põe a assinatura num arquivo temporário e, no Mac, no chaveiro.
set -euo pipefail
[ -n "${ASSINATURA_P12:-}" ] || { echo '::warning::Sem assinatura nos segredos: esta montagem serve só para teste.'; exit 0; }
p12="$RUNNER_TEMP/assinatura.p12"
printf %s "$ASSINATURA_P12" | openssl base64 -d -A -out "$p12"
echo "SIGN_P12=$p12" >> "$GITHUB_ENV"
[ "$RUNNER_OS" = macOS ] || exit 0
k="$RUNNER_TEMP/assinatura.keychain-db"
kp="$(openssl rand -hex 16)"
security create-keychain -p "$kp" "$k"
security set-keychain-settings -lut 21600 "$k"
security unlock-keychain -p "$kp" "$k"
security import "$p12" -P "$SIGN_PASSWORD" -k "$k" -T /usr/bin/codesign
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$kp" "$k" >/dev/null
security list-keychains -d user -s "$k" "$HOME/Library/Keychains/login.keychain-db"
security find-certificate -c 'Francisco Iago Lira Passos' -p "$k" > "$RUNNER_TEMP/certificado.pem"
sudo security add-trusted-cert -d -r trustRoot -p codeSign -k /Library/Keychains/System.keychain "$RUNNER_TEMP/certificado.pem"
security find-identity -v -p codesigning
