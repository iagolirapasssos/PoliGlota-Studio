#!/usr/bin/env python3
"""Baixa os arquivos ONNX do modelo Whisper Tiny EN (~40 MB) para hospedar localmente em ./models/ no GitHub Pages."""
import os
import urllib.request

MODEL_ID = "Xenova/whisper-tiny.en"
BASE_URL = f"https://huggingface.co/{MODEL_ID}/resolve/main"
DEST = os.path.join("models", MODEL_ID)

FILES = [
    "config.json",
    "generation_config.json",
    "preprocessor_config.json",
    "tokenizer.json",
    "tokenizer_config.json",
    "vocab.json",
    "merges.txt",
    "onnx/encoder_model_quantized.onnx",
    "onnx/decoder_model_merged_quantized.onnx",
]

for rel in FILES:
    out_path = os.path.join(DEST, rel)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    url = f"{BASE_URL}/{rel}"
    print(f"Baixando {rel} ...")
    urllib.request.urlretrieve(url, out_path)
    print(f"  OK ({os.path.getsize(out_path):,} bytes)")

print(f"\nConcluido! Arquivos salvos em {DEST}/")
print("Agora faca commit e push da pasta models/ para o GitHub.")
