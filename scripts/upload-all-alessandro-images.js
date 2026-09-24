const { createClient } = require('@sanity/client');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });

const client = createClient({
  projectId: 'qf5spdw9',
  dataset: 'production',
  apiVersion: '2024-01-01',
  token: process.env.SANITY_WRITE_TOKEN,
  useCdn: false,
});

// Mapeamento temático específico para posts-chave
const SPECIFIC_THEMES = {
  'o-cristao-e-a-politica': 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=80', // diálogo cívico / assembleia
  'a-crise-do-capitalismo-neoliberal-e-o-papel-do-brasil': 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', // economia / desenvolvimento
  'a-cruz-nao-foi-so-madeira': 'https://picsum.photos/id/10/1200/800',
  'a-semente-e-os-quatro-tipos-de-terra': 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=1200&q=80', // broto / terra fértil
  'o-que-jesus-escreveu-na-areia': 'https://picsum.photos/id/184/1200/800', // areia / reflexão
  'o-ser-humano-diante-da-grandeza-do-cosmo': 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80', // cosmos / céu estrelado
  'mentira-verdade': 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80', // livro aberto / verdade
  'entre-as-montanhas': 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1200&q=80', // montanhas
  'fe-e-vida': 'https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?auto=format&fit=crop&w=1200&q=80', // união / comunidade
  'casa-comum': 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?auto=format&fit=crop&w=1200&q=80', // natureza / terra
  'a-igreja-em-saida': 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1200&q=80', // arquitetura sacra / saída
};

// Pool curado de IDs de alta qualidade fotográfica do Picsum (Unsplash photography)
const PICSUM_PHOTO_POOL = [
  11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  24, 25, 26, 28, 29, 30, 33, 36, 42, 48,
  49, 54, 57, 59, 60, 64, 65, 69, 70, 74,
  76, 82, 85, 88, 91, 93, 96, 100, 103, 106,
  110, 116, 119, 124, 129, 133, 136, 140, 145, 152,
  158, 160, 164, 167, 171, 175, 180, 190, 191, 192
];

async function downloadBuffer(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`Falha ao baixar (${res.status}): ${url}`);
  }
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

async function run() {
  console.log('--- Iniciando Atribuição de Imagens de Capa para Alessandro Poeta ---');

  // Buscar todos os posts de Alessandro que ainda não têm imagem de capa
  const posts = await client.fetch(`*[_type == "post" && author._ref == "WlQi0L45SAS7jwvJmFYmmD" && !defined(mainImage.asset)] | order(publishedAt desc) {
    _id,
    title,
    category,
    slug
  }`);

  console.log(`Encontrados ${posts.length} posts pendentes de imagem de capa.`);

  let poolIdx = 0;
  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    const slug = post.slug?.current || '';

    // Escolher URL temática
    let imageUrl = null;
    for (const [key, url] of Object.entries(SPECIFIC_THEMES)) {
      if (post._id.includes(key) || slug.includes(key)) {
        imageUrl = url;
        break;
      }
    }

    if (!imageUrl) {
      const picId = PICSUM_PHOTO_POOL[poolIdx % PICSUM_PHOTO_POOL.length];
      imageUrl = `https://picsum.photos/id/${picId}/1200/800`;
      poolIdx++;
    }

    console.log(`\n[${i + 1}/${posts.length}] Processando: "${post.title}"`);
    console.log(`   Origem: ${imageUrl}`);

    try {
      const buffer = await downloadBuffer(imageUrl);
      const filename = `capa-${slug.slice(0, 30) || 'post'}.jpg`;

      const asset = await client.assets.upload('image', buffer, {
        filename: filename,
        contentType: 'image/jpeg',
      });

      await client.patch(post._id)
        .set({
          mainImage: {
            _type: 'image',
            asset: {
              _type: 'reference',
              _ref: asset._id,
            },
          },
        })
        .commit();

      successCount++;
      console.log(`   ✅ Imagem anexada com sucesso: ${asset._id}`);
    } catch (err) {
      errorCount++;
      console.error(`   ❌ Erro ao processar post "${post.title}":`, err.message);

      // Tenta fallback com outra foto do pool se falhou
      try {
        const fallbackId = PICSUM_PHOTO_POOL[(poolIdx + 5) % PICSUM_PHOTO_POOL.length];
        const fallbackUrl = `https://picsum.photos/id/${fallbackId}/1200/800`;
        const fbBuffer = await downloadBuffer(fallbackUrl);
        const fbAsset = await client.assets.upload('image', fbBuffer, {
          filename: `capa-fb-${slug.slice(0, 20)}.jpg`,
          contentType: 'image/jpeg',
        });
        await client.patch(post._id)
          .set({
            mainImage: {
              _type: 'image',
              asset: {
                _type: 'reference',
                _ref: fbAsset._id,
              },
            },
          })
          .commit();
        console.log(`   ✅ Fallback anexado com sucesso: ${fbAsset._id}`);
        successCount++;
        errorCount--;
      } catch (fbErr) {
        console.error(`   ❌ Fallback também falhou:`, fbErr.message);
      }
    }

    // Intervalo breve para respeitar rate-limit
    await new Promise(r => setTimeout(r, 600));
  }

  console.log(`\n========================================`);
  console.log(`Concluído! ${successCount} imagens anexadas com sucesso. ${errorCount} erros.`);
  console.log(`========================================`);
}

run().catch(console.error);
