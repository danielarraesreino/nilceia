import type { Metadata } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://www.dialogos.art.br';

const TITULO = 'Alessandro Aparecido da Silva — Alessandro Poeta';

const PARAGRAFOS = [
  'Natural de Cambuí, Minas Gerais, sou uma pessoa albina com visão subnormal, teólogo, biblista, palestrante, educador popular, mobilizador social, assessor do CEBI (Centro de Estudos Bíblicos), escritor e poeta.',
  'Minha trajetória é marcada pelo compromisso com a educação popular, a leitura popular da Bíblia, a promoção dos direitos humanos, a consciência crítica e a transformação social.',
  'Acredito na educação como instrumento de emancipação, na fé como força transformadora e na construção de uma sociedade mais justa, humana e solidária.',
  'Sou casado com Talita Martins e pai do Francisco Joaquim, de três anos, minha família, meu amor e minha inspiração.',
  'Humanizar o ser humano é o propósito. Tornar o ser humano melhor, é a missão.',
];

export const metadata: Metadata = {
  title: TITULO,
  description:
    'Alessandro Aparecido da Silva, o Alessandro Poeta: teólogo, biblista, educador popular, assessor do CEBI, escritor e poeta, natural de Cambuí, Minas Gerais.',
  alternates: {
    canonical: `${BASE_URL}/autores/alessandro-poeta`,
  },
  openGraph: {
    title: TITULO,
    description:
      'Teólogo, biblista, educador popular, assessor do CEBI, escritor e poeta. Compromisso com a educação popular, os direitos humanos e a transformação social.',
    url: `${BASE_URL}/autores/alessandro-poeta`,
    type: 'profile',
  },
};

export default function AlessandroPoetaPage() {
  const personJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Alessandro Aparecido da Silva',
    alternateName: 'Alessandro Poeta',
    url: `${BASE_URL}/autores/alessandro-poeta`,
    description: PARAGRAFOS[0],
    jobTitle: 'Teólogo, biblista, educador popular e poeta',
    birthPlace: {
      '@type': 'Place',
      name: 'Cambuí, Minas Gerais, Brasil',
    },
    nationality: {
      '@type': 'Country',
      name: 'Brasil',
    },
    affiliation: {
      '@type': 'Organization',
      name: 'CEBI — Centro de Estudos Bíblicos',
    },
    knowsAbout: [
      'Teologia',
      'Leitura Popular da Bíblia',
      'Educação Popular',
      'Direitos Humanos',
      'Mobilização Social',
      'Poesia',
    ],
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${BASE_URL}/autores/alessandro-poeta`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />

      {/* Hero */}
      <div
        style={{
          paddingTop: '8rem',
          paddingBottom: '4rem',
          paddingLeft: '1.5rem',
          paddingRight: '1.5rem',
          background: 'linear-gradient(180deg, var(--bg-muted) 0%, var(--bg-main) 100%)',
        }}
      >
        <div style={{ maxWidth: '760px', margin: '0 auto' }}>
          <span
            style={{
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
            }}
          >
            Autor convidado
          </span>
          <h1
            className="font-heading"
            style={{
              fontSize: 'clamp(1.9rem, 4vw, 2.6rem)',
              fontWeight: 700,
              color: 'var(--text-primary)',
              lineHeight: 1.25,
              marginBottom: '0',
            }}
          >
            {TITULO}
          </h1>
        </div>
      </div>

      {/* Biografia */}
      <section
        style={{ padding: '0 1.5rem 5rem', maxWidth: '760px', margin: '0 auto' }}
        aria-label="Biografia"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {PARAGRAFOS.map((texto, i) => (
            <p
              key={i}
              style={{
                color: 'var(--text-secondary)',
                lineHeight: 1.85,
                fontSize: '1.0625rem',
              }}
            >
              {texto}
            </p>
          ))}
        </div>
      </section>
    </>
  );
}
