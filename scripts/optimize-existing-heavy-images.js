const { createClient } = require('@sanity/client');
const sharp = require('sharp');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') });

const token = process.env.SANITY_WRITE_TOKEN;
if (!token) {
  console.error('ERRO: SANITY_WRITE_TOKEN não configurado.');
  process.exit(1);
}

const client = createClient({
  projectId: 'qf5spdw9',
  dataset: 'production',
  apiVersion: '2024-01-01',
  token: token,
  useCdn: false,
});

async function downloadBuffer(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Falha ao baixar imagem: ${res.status} ${url}`);
  const arrayBuf = await res.arrayBuffer();
  return Buffer.from(arrayBuf);
}

async function optimizeImage(buffer) {
  // Redimensionar para no máximo 1200px na maior dimensão e converter para WebP comprimido (q=80)
  return await sharp(buffer)
    .resize({
      width: 1200,
      height: 1200,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 80, effort: 4 })
    .toBuffer();
}

async function run() {
  console.log('=== Varredura e Otimização de Imagens Pesadas no Sanity ===');

  // Buscar posts com imagens maiores que 150KB
  const posts = await client.fetch(`*[_type == "post" && defined(mainImage.asset)] {
    _id,
    title,
    "slug": slug.current,
    "assetId": mainImage.asset->_id,
    "url": mainImage.asset->url,
    "size": mainImage.asset->size,
    "mimeType": mainImage.asset->mimeType,
    "width": mainImage.asset->metadata.dimensions.width,
    "height": mainImage.asset->metadata.dimensions.height
  }`);

  const heavyPosts = posts.filter(p => p.size && p.size > 150 * 1024);
  console.log(`Encontrados ${heavyPosts.length} posts com imagens > 150KB.`);

  let totalBytesSaved = 0;
  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < heavyPosts.length; i++) {
    const p = heavyPosts[i];
    const initialSizeKb = (p.size / 1024).toFixed(1);
    console.log(`\n[${i + 1}/${heavyPosts.length}] Otimizando: "${p.title?.slice(0, 45)}" (Original: ${initialSizeKb} KB, ${p.width}x${p.height})`);

    try {
      const originalBuffer = await downloadBuffer(p.url);
      const optimizedBuffer = await optimizeImage(originalBuffer);
      const newSizeKb = (optimizedBuffer.length / 1024).toFixed(1);
      const diffKb = p.size / 1024 - optimizedBuffer.length / 1024;
      totalBytesSaved += p.size - optimizedBuffer.length;

      console.log(`   Comprimido: ${initialSizeKb} KB -> ${newSizeKb} KB (Economia de ${diffKb.toFixed(1)} KB / ${((diffKb / (p.size / 1024)) * 100).toFixed(0)}%)`);

      const filename = `opt-${(p.slug || 'capa').slice(0, 30)}.webp`;

      // Upload do asset otimizado
      const newAsset = await client.assets.upload('image', optimizedBuffer, {
        filename: filename,
        contentType: 'image/webp',
      });

      // Atualiza o post apontando para o asset otimizado
      await client.patch(p._id)
        .set({
          mainImage: {
            _type: 'image',
            asset: {
              _type: 'reference',
              _ref: newAsset._id,
            },
          },
        })
        .commit();

      console.log(`   ✅ Post atualizado com asset leve: ${newAsset._id}`);
      successCount++;
    } catch (err) {
      errorCount++;
      console.error(`   ❌ Falha ao otimizar imagem do post "${p.title}":`, err.message);
    }

    await new Promise(r => setTimeout(r, 300));
  }

  console.log('\n======================================================');
  console.log(`Concluído! ${successCount} imagens otimizadas.`);
  console.log(`Economia total de tráfego/armazenamento: ${(totalBytesSaved / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Erros: ${errorCount}`);
  console.log('======================================================');
}

run().catch(console.error);
