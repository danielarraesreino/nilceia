#!/usr/bin/env python3
import sys
import asyncio
import edge_tts

VOICE = "pt-BR-AntonioNeural"

async def generate(text: str, output_path: str):
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(output_path)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Uso: python3 tts-male.py <text_or_file> <output_mp3>")
        sys.exit(1)

    input_arg = sys.argv[1]
    out_file = sys.argv[2]

    # Verifica se input é um caminho de arquivo existente
    import os
    if os.path.exists(input_arg):
        with open(input_arg, "r", encoding="utf-8") as f:
            text = f.read().strip()
    else:
        text = input_arg.strip()

    if not text:
        print("Erro: texto vazio.")
        sys.exit(1)

    asyncio.run(generate(text, out_file))
    print(f"OK:{out_file}")
