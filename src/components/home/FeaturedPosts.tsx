'use client';

import Link from 'next/link';
import PostCard from '@/components/blog/PostCard';
import type { Post } from '@/types';


interface FeaturedPostsProps {
  posts?: Post[];
}

export default function FeaturedPosts({ posts = [] }: FeaturedPostsProps) {
  if (posts.length === 0) return null;

  return (
    <section
      aria-labelledby="featured-posts-heading"
      style={{
        padding: '6rem 1.5rem',
        maxWidth: '1200px',
        margin: '0 auto',
      }}
    >
      <style>{`
        .featured-cta { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.875rem 2.5rem; border: 1.5px solid var(--accent-gold); border-radius: var(--radius-sm); color: var(--accent-gold); font-weight: 700; font-size: 0.9375rem; font-family: var(--font-body); transition: all 0.2s; }
        .featured-cta:hover { background-color: var(--accent-gold); color: #fff; }
      `}</style>
      {/* Section header */}
      <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
        <span style={{
          display: 'inline-block',
          padding: '0.3rem 1rem',
          borderRadius: '99px',
          backgroundColor: 'rgba(184,134,11,0.1)',
          color: 'var(--accent-gold)',
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          fontFamily: 'var(--font-body)',
          marginBottom: '1rem',
        }}>
          Reflexões recentes
        </span>
        <h2
          id="featured-posts-heading"
          className="font-heading"
          style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem' }}
        >
          Textos para o seu caminho
        </h2>
        <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '52ch', margin: '0 auto' }}>
          Palavras que acolhem, questionam e transformam. Escolha um tema e mergulhe.
        </p>
      </div>

      {/* Post grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
        gap: '1.75rem',
        marginBottom: '3rem',
      }}>
        {posts.map((post, i) => (
          <div
            key={post._id}
            style={{
              opacity: 0,
              animation: `fadeInUp 0.6s ease both`,
              animationDelay: `${i * 0.12}s`,
              animationFillMode: 'both',
            }}
          >
            <PostCard post={post} featured={i === 0} />
          </div>
        ))}
      </div>

      {/* CTA */}
      <div style={{ textAlign: 'center' }}>
        <Link
          href="/blog"
          id="featured-posts-see-all"
          className="featured-cta"
        >
          Ver todas as reflexões
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
