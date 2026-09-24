const { createClient } = require('@sanity/client');
const sharp = require('sharp');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const client = createClient({
  projectId: 'qf5spdw9',
  dataset: 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

const NILCEIA_AUTHOR_ID = '0Ja2zPt0lQs9Ke2o6haCml';

function extractSemanticKeyword(title = '', excerpt = '', category = '') {
  const text = (title + ' ' + (excerpt || '')).toLowerCase();

  if (text.includes('girassol')) return 'sunflower field golden hour';
  if (text.includes('queimada') || text.includes('apocalipse') || text.includes('fogo')) return 'forest smoke sunlight atmosphere';
  if (text.includes('primavera') || text.includes('alma')) return 'spring blossom sunlight garden';
  if (text.includes('adeus') || text.includes('despedida') || text.includes('partir')) return 'autumn leaves path solitude';
  if (text.includes('amizade') || text.includes('amig') || text.includes('empatia')) return 'friends embracing warm light kindness';
  if (text.includes('agradecer') || text.includes('graças') || text.includes('gratid')) return 'gratitude sunrise morning prayer hands';
  if (text.includes('pranayama') || text.includes('respira') || text.includes('medita') || text.includes('yoga')) return 'meditation zen stones peaceful nature';
  if (text.includes('arma') || text.includes('guerra') || text.includes('paz')) return 'peace dove olive branch serene sky';
  if (text.includes('trabalhad') || text.includes('cansa') || text.includes('operári') || text.includes('trabalho') || text.includes('gerente')) return 'working hands resting evening warm light';
  if (text.includes('medo') || text.includes('coragem') || text.includes('desistir') || text.includes('enfrentamento')) return 'mountain sunrise courage path';
  if (text.includes('política') || text.includes('voto') || text.includes('democracia') || text.includes('blindagem') || text.includes('lula')) return 'democracy citizenship voting community';
  if (text.includes('católic') || text.includes('igreja') || text.includes('deus') || text.includes('missa') || text.includes('evangelho') || text.includes('natal') || text.includes('litúrgico')) return 'sacred cathedral candle stained glass light';
  if (text.includes('migrante') || text.includes('estrada') || text.includes('caminh') || text.includes('viagem')) return 'country road journey golden sunlight';
  if (text.includes('avó') || text.includes('avô') || text.includes('idos') || text.includes('maternal')) return 'gentle mother hands vintage light portrait';
  if (text.includes('mulher') || text.includes('femin') || text.includes('lilás') || text.includes('violência')) return 'resilient serene woman portrait daylight';
  if (text.includes('criança') || text.includes('infânc') || text.includes('filh')) return 'childhood meadow grass sunny day';
  if (text.includes('mar') || text.includes('oceano') || text.includes('água') || text.includes('rio') || text.includes('praia')) return 'calm sea waves shoreline morning';
  if (text.includes('árvore') || text.includes('floresta') || text.includes('natureza') || text.includes('mata')) return 'forest canopy sunlight green trees';
  if (text.includes('livro') || text.includes('poesia') || text.includes('escrev') || text.includes('texto') || text.includes('palavra') || text.includes('carta')) return 'open vintage book fountain pen warm desk';
  if (text.includes('silêncio') || text.includes('solidão') || text.includes('umbral') || text.includes('limbo')) return 'misty lake morning serene fog reflection';
  if (text.includes('tempo') || text.includes('memória') || text.includes('saudade')) return 'antique pocket watch vintage nostalgia';
  if (text.includes('flor') || text.includes('flores') || text.includes('rosa') || text.includes('jardim')) return 'delicate wild flowers blooming morning';
  if (text.includes('café') || text.includes('chá') || text.includes('casa') || text.includes('lar')) return 'cozy warm ceramic cup book table';
  if (text.includes('noite') || text.includes('estrel') || text.includes('lua') || text.includes('cosmos')) return 'clear night sky stars landscape';
  if (text.includes('cura') || text.includes('dor') || text.includes('afeto') || text.includes('acolhimento') || text.includes('sensibilidade')) return 'tender caring hands warm golden sunlight';
  if (text.includes('balanço') || text.includes('praça') || text.includes('parque')) return 'wooden tree swing summer golden light';
  if (text.includes('chuva') || text.includes('vento') || text.includes('tempestade')) return 'rain droplets window cozy warm room';
  if (text.includes('consciência negra') || text.includes('novembro')) return 'afro cultural beauty dignity sunset';
  if (text.includes('covid') || text.includes('vírus') || text.includes('saúde')) return 'candle vigil memorial hope peace';

  if (category === 'Espiritualidade') return 'sacred candle flame warm spiritual light';
  if (category === 'Justiça Social') return 'solidarity diverse community hands sunrise';
  if (category === 'Mulheres - Lutas Sociais') return 'inspiring woman silhouette sunlight meadow';
  if (category === 'Poesia') return 'poetry notebook ink pen flowers table';
  return 'peaceful tranquil landscape morning sunrise reflection';
}

async function searchWikiImage(query) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url|size|mime&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'NilceiaBlogEnricher/1.0 (info@dialogos.art.br)' },
      signal: AbortSignal.timeout(5000), // Timeout de 5s para não travar
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = data.query?.pages || {};
    for (const k in pages) {
      const info = pages[k].imageinfo?.[0];
      if (
        info &&
        (info.mime === 'image/jpeg' || info.mime === 'image/png') &&
        info.size > 40000 &&
        info.size < 8000000 &&
        !info.url.includes('.svg')
      ) {
        return info.url;
      }
    }
  } catch (e) {
    // Ignora erro e recorre ao fallback sem parar a execução
  }
  return null;
}

async function downloadBuffer(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    redirect: 'follow',
    signal: AbortSignal.timeout(7000), // Timeout de 7s para download
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  return Buffer.from(buf);
}

async function optimizeImageBuffer(buf) {
  return await sharp(buf)
    .resize({ width: 1200, height: 800, fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();
}

const THEMATIC_FALLBACK_POOL = [
  10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  24, 25, 26, 28, 29, 30, 33, 36, 42, 48, 49,
  54, 57, 59, 60, 64, 65, 69, 70, 74, 76, 82,
  85, 88, 91, 93, 96, 100, 103, 106, 110, 116,
  119, 124, 129, 133, 136, 140, 145, 152, 158,
  160, 164, 167, 171, 175, 180, 190, 191, 192,
  200, 201, 202, 203, 204, 206, 208, 209, 210,
  211, 212, 213, 214, 215, 216, 217, 218, 219,
  220, 221, 222, 223, 225, 227, 228, 229, 230,
  235, 240, 248, 250, 255, 260, 265, 270, 275
];

async function run() {
  console.log('--- Atribuição Otimizada e Resiliente de Imagens para Posts de Nilceia ---');

  const posts = await client.fetch(`*[_type == "post" && (!defined(author._ref) || author._ref == "${NILCEIA_AUTHOR_ID}") && !defined(mainImage.asset)] | order(publishedAt desc) {
    _id,
    title,
    category,
    slug,
    excerpt
  }`);

  console.log(`Total de posts pendentes a processar: ${posts.length}`);

  let successCount = 0;
  let fallbackCount = 0;
  let errorCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const slug = post.slug?.current || `post-${i}`;
    const term = extractSemanticKeyword(post.title, post.excerpt, post.category);

    console.log(`\n[${i + 1}/${posts.length}] "${post.title?.slice(0, 45)}"`);
    console.log(`   Termo semântico: "${term}"`);

    let imageUrl = await searchWikiImage(term);
    let isFallback = false;

    if (!imageUrl) {
      const fbId = THEMATIC_FALLBACK_POOL[i % THEMATIC_FALLBACK_POOL.length];
      imageUrl = `https://picsum.photos/id/${fbId}/1200/800`;
      isFallback = true;
    }

    try {
      const rawBuffer = await downloadBuffer(imageUrl);
      const optBuffer = await optimizeImageBuffer(rawBuffer);
      const filename = `capa-opt-${slug.slice(0, 30)}.webp`;

      console.log(`   Otimizado: ${(rawBuffer.length / 1024).toFixed(1)} KB -> ${(optBuffer.length / 1024).toFixed(1)} KB WebP`);

      const asset = await client.assets.upload('image', optBuffer, {
        filename: filename,
        contentType: 'image/webp',
      });

      await client.patch(post._id)
        .set({
          author: {
            _type: 'reference',
            _ref: NILCEIA_AUTHOR_ID,
          },
          mainImage: {
            _type: 'image',
            asset: {
              _type: 'reference',
              _ref: asset._id,
            },
          },
        })
        .commit();

      if (isFallback) fallbackCount++;
      else successCount++;

      console.log(`   ✅ Capa ${isFallback ? '(Fallback)' : '(Wikimedia)'} vinculada: ${asset._id}`);
    } catch (err) {
      console.warn(`   ⚠️ Tentativa primária falhou (${err.message}). Acionando fallback garantido...`);
      try {
        const fbId = THEMATIC_FALLBACK_POOL[(i + 17) % THEMATIC_FALLBACK_POOL.length];
        const fbUrl = `https://picsum.photos/id/${fbId}/1200/800`;
        const fbRaw = await downloadBuffer(fbUrl);
        const fbOpt = await optimizeImageBuffer(fbRaw);
        const fbAsset = await client.assets.upload('image', fbOpt, {
          filename: `capa-fb-${slug.slice(0, 20)}.webp`,
          contentType: 'image/webp',
        });
        await client.patch(post._id)
          .set({
            author: { _type: 'reference', _ref: NILCEIA_AUTHOR_ID },
            mainImage: {
              _type: 'image',
              asset: { _type: 'reference', _ref: fbAsset._id },
            },
          })
          .commit();
        fallbackCount++;
        console.log(`   ✅ Capa Fallback otimizada vinculada: ${fbAsset._id}`);
      } catch (fbErr) {
        errorCount++;
        console.error(`   ❌ Falha definitiva no post "${post.title}":`, fbErr.message);
      }
    }

    // Pequeno intervalo para respeitar taxa do Sanity
    await new Promise((r) => setTimeout(r, 350));
  }

  console.log(`\n========================================`);
  console.log(`CONCLUÍDO NILCEIA!`);
  console.log(`- Imagens Semânticas: ${successCount}`);
  console.log(`- Fallback Otimizado: ${fallbackCount}`);
  console.log(`- Erros: ${errorCount}`);
  console.log(`========================================`);
}

run().catch(console.error);
