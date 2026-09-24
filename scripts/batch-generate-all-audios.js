const { createClient } = require('@sanity/client');
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const util = require('util');
const execFilePromise = util.promisify(execFile);

require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const client = createClient({
  projectId: 'qf5spdw9',
  dataset: 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

const ALESSANDRO_AUTHOR_ID = 'WlQi0L45SAS7jwvJmFYmmD';
const NILCEIA_AUTHOR_ID = '0Ja2zPt0lQs9Ke2o6haCml';

const EDGE_TTS_BIN = '/home/dan/.local/bin/edge-tts';

function decodeHtml(html) {
  return html
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]*>?/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTextFromBlocks(blocks) {
  if (!blocks || !Array.isArray(blocks)) return '';
  const rawText = blocks
    .map((block) => {
      if (block._type !== 'block' || !block.children) return '';
      return block.children.map((child) => child.text || '').join('');
    })
    .join('\n\n');

  return decodeHtml(rawText);
}

async function synthesizeSpeech(text, voice, outPath) {
  const tmpTextFile = `${outPath}.txt`;
  fs.writeFileSync(tmpTextFile, text, 'utf8');

  try {
    // Usando --file para evitar estouro de linha de comando no bash
    await execFilePromise(EDGE_TTS_BIN, [
      '--file', tmpTextFile,
      '--write-media', outPath,
      '--voice', voice,
    ]);
  } finally {
    if (fs.existsSync(tmpTextFile)) {
      try { fs.unlinkSync(tmpTextFile); } catch (_) {}
    }
  }
}

async function run() {
  console.log('=== Pipeline de Geração e Publicação de Áudio TTS Neural (edge-tts) ===');

  // Buscar posts sem áudio
  const posts = await client.fetch(`*[_type == "post" && !defined(audioUrl)] | order(publishedAt desc) {
    _id,
    title,
    category,
    "slug": slug.current,
    "authorId": author._ref,
    "authorName": author->name,
    body
  }`);

  console.log(`Total de posts pendentes de áudio: ${posts.length}`);

  let successCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const isAlessandro = post.authorId === ALESSANDRO_AUTHOR_ID || post.authorName === 'Alessandro Poeta';
    const voice = isAlessandro ? 'pt-BR-AntonioNeural' : 'pt-BR-FranciscaNeural';
    const authorLabel = isAlessandro ? 'Alessandro (Antonio)' : 'Nilceia (Francisca)';

    console.log(`\n[${i + 1}/${posts.length}] "${post.title?.slice(0, 50)}" | ${authorLabel}`);

    const plainText = extractTextFromBlocks(post.body);
    if (!plainText || plainText.length < 15) {
      console.log('   ⚠️ Post sem texto substancial no body, pulando.');
      skippedCount++;
      continue;
    }

    // Limita a 5000 caracteres para evitar áudios excessivamente longos se necessário
    const textToSynthesize = plainText.length > 5500 ? plainText.substring(0, 5500) + '...' : plainText;

    const tmpAudioPath = `/tmp/post_audio_${post._id}.mp3`;

    try {
      console.log(`   🎙️ Sintetizando áudio (${textToSynthesize.length} caracteres)...`);
      await synthesizeSpeech(textToSynthesize, voice, tmpAudioPath);

      if (!fs.existsSync(tmpAudioPath)) {
        throw new Error('Arquivo de áudio não foi gerado.');
      }

      const audioBuffer = fs.readFileSync(tmpAudioPath);
      const audioSizeKb = (audioBuffer.length / 1024).toFixed(1);
      console.log(`   📦 Upload para o Sanity Assets (${audioSizeKb} KB)...`);

      const filename = `audio-${(post.slug || post._id).slice(0, 35)}.mp3`;
      const asset = await client.assets.upload('file', audioBuffer, {
        filename: filename,
        contentType: 'audio/mpeg',
      });

      console.log(`   🔗 Vinculando áudio ao post: ${asset.url}`);
      await client.patch(post._id)
        .set({ audioUrl: asset.url })
        .commit();

      console.log(`   ✅ Sucesso! Post "${post.title?.slice(0, 30)}" atualizado.`);
      successCount++;
    } catch (err) {
      errorCount++;
      console.error(`   ❌ Falha ao processar áudio do post "${post.title}":`, err.message);
    } finally {
      if (fs.existsSync(tmpAudioPath)) {
        try { fs.unlinkSync(tmpAudioPath); } catch (_) {}
      }
    }

    // Pequeno intervalo para respeitar o rate limit do Sanity API
    await new Promise((r) => setTimeout(r, 400));
  }

  console.log('\n======================================================');
  console.log(`CONCLUÍDO PIPELINE DE ÁUDIO!`);
  console.log(`- Sucesso: ${successCount}`);
  console.log(`- Ignorados (sem texto): ${skippedCount}`);
  console.log(`- Erros: ${errorCount}`);
  console.log('======================================================');
}

run().catch(console.error);
