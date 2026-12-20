import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { PortableText } from '@portabletext/react';
import AudioPlayer from '@/components/blog/AudioPlayer';
import ReadingProgress from '@/components/blog/ReadingProgress';
import CommentsSection from '@/components/blog/CommentsSection';
import { getPostBySlug, getAllPostSlugs, urlFor, getCommentsForPost } from '@/lib/sanity';
import { formatDate } from '@/lib/utils';
import { paginaDoAutor } from '@/lib/autores';
import { getFallbackBlogImage } from '@/lib/blog-visuals';
import type { PortableTextBlock } from '@/types';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Gera as rotas estáticas para todos os posts no build
export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

// Metadata dinâmica com Open Graph e Twitter Card
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: 'Post não encontrado' };
  }

  const ogImage = post.imageUrl
    ? post.imageUrl
    : '/og-default.png';

  const canonicalUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.dialogos.art.br'}/blog/${slug}`;

  return {
    title: post.title,
    description: post.excerpt,
    /* Canonical — evita conteúdo duplicado no Google (regra do Guardão do SEO) */
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      url: canonicalUrl,
      publishedTime: post.publishedAt,
      authors: [post.author?.name ?? 'Nilceia Eulampio'],
      tags: [post.category],
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [ogImage],
    },
  };
}

// Componentes customizados para o Portable Text (estilo literário/poético)
const portableTextComponents = {
  block: {
    normal: ({ children }: { children?: React.ReactNode }) => (
      <p style={{ marginBottom: '1.5rem', lineHeight: 1.85 }}>{children}</p>
    ),
    h2: ({ children }: { children?: React.ReactNode }) => (
      <h2 className="font-heading" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)', margin: '2.5rem 0 1rem' }}>{children}</h2>
    ),
    h3: ({ children }: { children?: React.ReactNode }) => (
      <h3 className="font-heading" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', margin: '2rem 0 0.75rem' }}>{children}</h3>
    ),
    blockquote: ({ children }: { children?: React.ReactNode }) => (
      <blockquote style={{
        borderLeft: '4px solid var(--accent-gold)',
        paddingLeft: '1.5rem',
        margin: '2rem 0',
        color: 'var(--text-secondary)',
        fontStyle: 'italic',
        fontSize: '1.1rem',
        lineHeight: 1.8,
      }}>{children}</blockquote>
    ),
  },
  marks: {
    strong: ({ children }: { children?: React.ReactNode }) => (
      <strong style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{children}</strong>
    ),
    em: ({ children }: { children?: React.ReactNode }) => (
      <em style={{ fontStyle: 'italic', color: 'var(--accent-gold)' }}>{children}</em>
    ),
    link: ({ value, children }: { value?: { href: string }; children?: React.ReactNode }) => (
      <a href={value?.href} target="_blank" rel="noopener noreferrer"
        style={{ color: 'var(--accent-gold)', textDecoration: 'underline', textUnderlineOffset: '3px' }}>
        {children}
      </a>
    ),
  },
  list: {
    bullet: ({ children }: { children?: React.ReactNode }) => (
      <ul style={{ paddingLeft: '1.5rem', marginBottom: '1.5rem', listStyleType: 'disc' }}>{children}</ul>
    ),
    number: ({ children }: { children?: React.ReactNode }) => (
      <ol style={{ paddingLeft: '1.5rem', marginBottom: '1.5rem', listStyleType: 'decimal' }}>{children}</ol>
    ),
  },
  listItem: {
    bullet: ({ children }: { children?: React.ReactNode }) => (
      <li style={{ marginBottom: '0.5rem', lineHeight: 1.75 }}>{children}</li>
    ),
    number: ({ children }: { children?: React.ReactNode }) => (
      <li style={{ marginBottom: '0.5rem', lineHeight: 1.75 }}>{children}</li>
    ),
  },
  types: {
    youtube: ({ value }: { value?: { url?: string } }) => {
      if (!value?.url) return null;
      const match = value.url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      const videoId = match ? match[1] : null;
      if (!videoId) return null;
      return (
        <div
          style={{
            margin: '2.5rem 0',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            aspectRatio: '16/9',
            width: '100%',
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
            border: '1px solid rgba(184,134,11,0.15)',
          }}
        >
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title="Vídeo do YouTube"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: '100%', height: '100%', border: 0 }}
          />
        </div>
      );
    },
  },
};

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const initialComments = await getCommentsForPost(post._id);
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.dialogos.art.br';
  const postUrl = `${baseUrl}/blog/${slug}`;
  const shareUrl = postUrl;
  const heroImage = post.imageUrl || getFallbackBlogImage(post.category, post.title);

  /* JSON-LD Structured Data — Sprint 3 SEO (O Guardão do SEO)
   * Tipo: Article (rich result no Google) + BreadcrumbList (navegabilidade)
   * Ref: https://developers.google.com/search/docs/appearance/structured-data/article
   */
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    url: postUrl,
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      '@type': 'Person',
      name: post.author?.name ?? 'Nilceia Eulampio',
      url: `${baseUrl}/sobre`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Nilceia Eulampio',
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/og-default.png`,
      },
    },
    ...(post.imageUrl && {
      image: {
        '@type': 'ImageObject',
        url: post.imageUrl,
        width: 1200,
        height: 630,
      },
    }),
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    articleSection: post.category,
    inLanguage: 'pt-BR',
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: baseUrl },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${baseUrl}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  };

  return (
    <>
      {/* JSON-LD Structured Data — injetado no <head> pelo Next.js App Router */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <ReadingProgress />

      {/* Article header */}
      <header
        style={{
          paddingTop: '7rem',
          paddingBottom: '3rem',
          paddingLeft: '1.5rem',
          paddingRight: '1.5rem',
          background: 'linear-gradient(180deg, var(--bg-muted) 0%, var(--bg-main) 100%)',
        }}
      >
        <div style={{ maxWidth: '720px', margin: '0 auto' }}>
          <Link
            href="/blog"
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.375rem',
              color: 'var(--accent-gold)', fontSize: '0.875rem', fontWeight: 600,
              fontFamily: 'var(--font-body)', marginBottom: '2rem',
            }}
          >
            ← Todas as reflexões
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <span style={{
              padding: '0.25rem 0.875rem', borderRadius: '99px',
              backgroundColor: 'rgba(184,134,11,0.1)', color: 'var(--accent-gold)',
              fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase',
              fontFamily: 'var(--font-body)',
            }}>
              {post.category}
            </span>
            <time dateTime={post.publishedAt} style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
              {formatDate(post.publishedAt)}
            </time>
            {post.readingTime && (
              <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>
                · {post.readingTime} min de leitura
              </span>
            )}
          </div>

          <h1 className="font-heading" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.625rem)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25, marginBottom: '1.25rem' }}>
            {post.title}
          </h1>
          <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {post.excerpt}
          </p>

          {/* Imagem de capa otimizada com fallback editorial */}
          <div style={{ marginTop: '2.5rem', borderRadius: 'var(--radius-md)', overflow: 'hidden', position: 'relative', width: '100%', height: '420px' }}>
            <Image
              src={heroImage}
              alt={`Imagem de capa: ${post.title}`}
              fill
              priority
              style={{ objectFit: 'cover' }}
              sizes="(max-width: 768px) 100vw, 720px"
            />
          </div>
        </div>
      </header>

      {/* Article body com Portable Text */}
      <article style={{ maxWidth: '720px', margin: '0 auto', padding: '3rem 1.5rem 6rem' }}>
        {post.audioUrl && (
          <AudioPlayer src={post.audioUrl} />
        )}

        <div className="prose-nilceia">
          {post.body && post.body.length > 0 ? (
            <PortableText
              value={post.body as PortableTextBlock[]}
              components={portableTextComponents}
            />
          ) : (
            <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
              Conteúdo em breve...
            </p>
          )}
        </div>

        {/* Autor */}
        {post.author && (
          <div style={{
            marginTop: '3rem', padding: '1.5rem 2rem',
            backgroundColor: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid rgba(184,134,11,0.12)',
            display: 'flex', alignItems: 'center', gap: '1.25rem',
          }}>
            {post.author.imageUrl && (
              <img
                src={post.author.imageUrl}
                alt={post.author.name}
                style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
              />
            )}
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-body)', marginBottom: '0.25rem' }}>Escrito por</p>
              <p className="font-heading" style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '1rem' }}>
                {paginaDoAutor(post.author.name) ? (
                  <Link href={paginaDoAutor(post.author.name)!} style={{ color: 'inherit', textDecoration: 'underline' }}>
                    {post.author.name}
                  </Link>
                ) : (
                  post.author.name
                )}
              </p>
              {post.author.bio && (
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem', lineHeight: 1.6 }}>{post.author.bio}</p>
              )}
            </div>
          </div>
        )}

        {/* Bloco de Conversão: Diálogos & E-books (nilceia-monetization) */}
        <div style={{
          marginTop: '3.5rem',
          padding: '2rem 1.75rem',
          borderRadius: 'var(--radius-md)',
          background: 'linear-gradient(135deg, rgba(184,134,11,0.08) 0%, rgba(107,142,111,0.06) 100%)',
          border: '1.5px solid rgba(184,134,11,0.22)',
          textAlign: 'center',
        }}>
          <span style={{ fontSize: '1.75rem', display: 'inline-block', marginBottom: '0.5rem' }} aria-hidden="true">🌱</span>
          <h3 className="font-heading" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
            Aprofunde sua jornada no Portal Diálogos
          </h3>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.7, maxWidth: '52ch', margin: '0 auto 1.5rem' }}>
            Reflexões contínuas, intenções de oração e e-books exclusivos de Nilceia Eulampio e Alessandro Poeta para nutrir a alma.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              href="/loja"
              style={{
                padding: '0.625rem 1.5rem',
                backgroundColor: 'var(--accent-gold)',
                color: '#fff',
                borderRadius: 'var(--radius-sm)',
                fontWeight: 700,
                fontSize: '0.9rem',
                fontFamily: 'var(--font-body)',
                textDecoration: 'none',
                boxShadow: '0 2px 10px rgba(184,134,11,0.25)',
              }}
            >
              Conhecer E-books 📕
            </Link>
            <Link
              href="/intencoes"
              style={{
                padding: '0.625rem 1.5rem',
                backgroundColor: 'transparent',
                color: 'var(--accent-green)',
                borderRadius: 'var(--radius-sm)',
                fontWeight: 700,
                fontSize: '0.9rem',
                fontFamily: 'var(--font-body)',
                border: '1.5px solid var(--accent-green)',
                textDecoration: 'none',
              }}
            >
              Pedir Oração 🙏
            </Link>
          </div>
        </div>

        {/* Share section */}
        <div style={{ marginTop: '3.5rem', paddingTop: '2rem', borderTop: '1px solid rgba(184,134,11,0.15)', textAlign: 'center' }}>
          <p className="font-heading" style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', marginBottom: '1.25rem', fontStyle: 'italic' }}>
            Este texto tocou seu coração? Compartilhe com alguém. 💛
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            {[
              { label: 'Compartilhar no WhatsApp', icon: '📱', color: '#075E54', href: `https://wa.me/?text=${encodeURIComponent(post.title + ' ' + shareUrl)}` },
              { label: 'Compartilhar no Twitter', icon: '🐦', color: '#0C7ABF', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shareUrl)}` },
            ].map((btn) => (
              <a
                key={btn.label}
                href={btn.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={btn.label}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.625rem 1.25rem',
                  borderRadius: 'var(--radius-sm)',
                  border: `1.5px solid ${btn.color}`,
                  color: btn.color,
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  fontFamily: 'var(--font-body)',
                  transition: 'all 0.2s',
                }}
              >
                <span aria-hidden="true">{btn.icon}</span>
                Compartilhar
              </a>
            ))}
          </div>
        </div>

        {/* Back link */}
        <div style={{ marginTop: '3rem', textAlign: 'center', marginBottom: '4rem' }}>
          <Link href="/blog" style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontFamily: 'var(--font-body)' }}>
            ← Ler mais reflexões
          </Link>
        </div>

        {/* Seção de Comentários */}
        <CommentsSection postId={post._id} initialComments={initialComments} />
      </article>
    </>
  );
}
