#!/usr/bin/env bash
# Escreve SHA256SUMS.txt com todos os arquivos e assina a lista. Vale para o Linux, que não tem assinatura própria.
set -euo pipefail
cd "$1"
sha256sum -- * > "$RUNNER_TEMP/soma"
mv "$RUNNER_TEMP/soma" SHA256SUMS.txt
openssl pkcs12 -in "$SIGN_P12" -passin env:SIGN_PASSWORD -nokeys -out "$RUNNER_TEMP/cert.txt"
openssl x509 -in "$RUNNER_TEMP/cert.txt" -out certificado.pem
openssl pkcs12 -in "$SIGN_P12" -passin env:SIGN_PASSWORD -nocerts -nodes \
  | openssl dgst -sha256 -sign /dev/stdin -out SHA256SUMS.txt.assinatura SHA256SUMS.txt
openssl dgst -sha256 -verify <(openssl x509 -in certificado.pem -pubkey -noout) -signature SHA256SUMS.txt.assinatura SHA256SUMS.txt
cat > LEIA-ME.txt <<FIM
Aplicativos do PoliGlota Studio, assinados por Francisco Iago Lira Passos (iagolirapassos@gmail.com).

Impressão digital do certificado (SHA-256):
$(openssl x509 -in certificado.pem -noout -fingerprint -sha256 | cut -d= -f2)

Para conferir um arquivo no Linux ou no Mac, baixe também SHA256SUMS.txt, SHA256SUMS.txt.assinatura e certificado.pem e rode:

    openssl x509 -in certificado.pem -pubkey -noout > chave.pub
    openssl dgst -sha256 -verify chave.pub -signature SHA256SUMS.txt.assinatura SHA256SUMS.txt
    sha256sum --ignore-missing -c SHA256SUMS.txt

O arquivo .ipa precisa ser assinado com uma conta de desenvolvedor da Apple para entrar em um iPhone. Sem isso, use o site pelo Safari.
FIM
