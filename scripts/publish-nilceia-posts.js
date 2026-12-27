/**
 * Publica os 2 textos enviados pela Nilcéia em 17/12/2026 (pasta do Drive
 * "nilceia-publicacao-2026-12-20"). Mesmo padrão de scripts/publish-alessandro-posts.js.
 *
 * O texto NÃO é digitado aqui: é lido do próprio publicar-2-textos.md, parágrafo por parágrafo,
 * para não haver risco de trocar uma palavra.
 *
 * Uso: node scripts/publish-nilceia-posts.js <pasta-com-os-arquivos-do-drive>
 */
const { createClient } = require('@sanity/client');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

// Token: .env.local ou, se não houver, o chaveiro do sistema.
let token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  try {
    token = require('child_process')
      .execFileSync('secret-tool', ['lookup', 'service', 'sanity', 'account', 'api'], { encoding: 'utf8' })
      .trim();
  } catch {
    token = '';
  }
}
if (!token) {
  console.error(
    'ERRO: SANITY_WRITE_TOKEN não encontrado. Ponha em .env.local ou grave no chaveiro:\n' +
      '  secret-tool store --label="Sanity API token" service sanity account api'
  );
  process.exit(1);
}

const PASTA = process.argv[2];
if (!PASTA) {
  console.error('ERRO: informe a pasta com publicar-2-textos.md e eu-vi-ou-apenas-sonhei.jpg');
  process.exit(1);
}

const client = createClient({
  projectId: 'qf5spdw9',
  dataset: 'production',
  apiVersion: '2024-01-01',
  token,
  useCdn: false,
});

const NILCEIA_AUTHOR_ID = '0Ja2zPt0lQs9Ke2o6haCml'; // Nilceia Eulampio, já existente
const ALESSANDRO_AUTHOR_ID = 'WlQi0L45SAS7jwvJmFYmmD';

const key = () => crypto.randomBytes(6).toString('hex');

function makeBlock(text, marks = []) {
  return {
    _type: 'block',
    _key: key(),
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: key(), text, marks }],
  };
}

/** Parágrafos de uma seção do .md: tudo depois da linha de publishedAt até o fim da seção. */
function paragrafosDaSecao(md, tituloSecao) {
  const secoes = md.split(/^---$/m);
  const secao = secoes.find((s) => s.includes(`## ${tituloSecao}`));
  if (!secao) throw new Error(`seção "${tituloSecao}" não encontrada no .md`);
  const corpo = secao.split(/^- publishedAt:.*$/m)[1];
  if (!corpo) throw new Error(`corpo da seção "${tituloSecao}" não encontrado`);
  return corpo
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

async function run() {
  const md = fs.readFileSync(path.join(PASTA, 'publicar-2-textos.md'), 'utf8');
  const capaPath = path.join(PASTA, 'eu-vi-ou-apenas-sonhei.jpg');
  const publishedAt = new Date().toISOString();

  // --- Post 1: Nilcéia, com capa ---
  const p1 = paragrafosDaSecao(md, 'Post 1');
  console.log(`Post 1: ${p1.length} parágrafos.`);

  console.log('Enviando a capa para o Sanity...');
  const asset = await client.assets.upload('image', fs.createReadStream(capaPath), {
    filename: 'eu-vi-ou-apenas-sonhei.jpg',
  });
  console.log(`capa: ${asset._id}`);

  const post1 = {
    _id: 'post-nilceia-eu-vi-ou-apenas-sonhei',
    _type: 'post',
    title: 'Eu vi ou apenas sonhei?',
    slug: { _type: 'slug', current: 'eu-vi-ou-apenas-sonhei' },
    author: { _type: 'reference', _ref: NILCEIA_AUTHOR_ID },
    category: 'Reflexões',
    excerpt:
      'Um caminho escondido ao lado do asfalto, a lembrança de Drummond e o encantamento do verbo ver.',
    mainImage: {
      _type: 'image',
      asset: { _type: 'reference', _ref: asset._id },
    },
    readingTime: 2,
    publishedAt,
    body: p1.map((t) => makeBlock(t)),
  };

  // --- Post 2: Alessandro Poeta, sem capa, 1º parágrafo em itálico ---
  const p2 = paragrafosDaSecao(md, 'Post 2');
  console.log(`Post 2: ${p2.length} parágrafos.`);

  const post2 = {
    _id: 'post-alessandro-a-prefeitura-e-nossa',
    _type: 'post',
    title: 'A prefeitura é nossa',
    slug: { _type: 'slug', current: 'a-prefeitura-e-nossa' },
    author: { _type: 'reference', _ref: ALESSANDRO_AUTHOR_ID },
    category: 'Contos',
    excerpt:
      'Em Esperança, no interior de Minas, uma jovem de 18 anos é eleita prefeita e o povo se une para salvar um jatobá centenário.',
    readingTime: 5,
    publishedAt,
    body: p2.map((t, i) => makeBlock(t, i === 0 ? ['em'] : [])),
  };

  for (const doc of [post1, post2]) {
    const res = await client.createOrReplace(doc);
    console.log(`✅ [${res._id}] "${doc.title}" publicado.`);
  }
}

run().catch((e) => {
  console.error('❌', e.message);
  process.exit(1);
});
