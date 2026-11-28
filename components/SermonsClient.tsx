'use client';
import { useState, useMemo } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import SermonCard from './SermonCard';
import RevealOnScroll from './RevealOnScroll';
import { Sermon } from '@/lib/fallback-data';
import { BOOK_NAMES_AR, BOOK_ORDER } from '@/lib/sermon-parse';

const PAGE_SIZE = 12;
const MAX_SPEAKER_CHIPS = 6;

interface SermonsClientProps {
  sermons: Sermon[];
  channelUrl?: string;
}

function initials(name: string): string {
  const words = name.replace(/^(Rev\.|Dr\.)\s*/g, '').replace(/^(Rev\.|Dr\.)\s*/g, '').split(/\s+/);
  return words.slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

export default function SermonsClient({ sermons, channelUrl }: SermonsClientProps) {
  const t = useTranslations('sermons');
  const locale = useLocale();
  const ar = locale === 'ar';
  const [query, setQuery] = useState('');
  const [activeSpeaker, setActiveSpeaker] = useState('');
  const [activeBook, setActiveBook] = useState('');
  const [visible, setVisible] = useState(PAGE_SIZE);

  const featured = sermons.find(s => s.featured) ?? sermons[0];
  const rest = useMemo(() => sermons.filter(s => s !== featured), [sermons, featured]);

  // Speakers ranked by number of sermons; the rest go in an "Other speakers" dropdown.
  const speakers = useMemo(() => {
    const counts = new Map<string, { en: string; ar: string; n: number }>();
    for (const s of sermons) {
      const c = counts.get(s.speaker) ?? { en: s.speaker, ar: s.speakerAr, n: 0 };
      c.n++;
      counts.set(s.speaker, c);
    }
    return Array.from(counts.values()).sort((a, b) => b.n - a.n);
  }, [sermons]);
  const topSpeakers = speakers.slice(0, MAX_SPEAKER_CHIPS);
  const otherSpeakers = speakers.slice(MAX_SPEAKER_CHIPS);

  const books = useMemo(() => {
    const set = new Set<string>();
    sermons.forEach(s => (s.books ?? []).forEach(b => set.add(b)));
    return BOOK_ORDER.filter(b => set.has(b));
  }, [sermons]);

  const filtering = Boolean(query || activeSpeaker || activeBook);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    // When filtering, search everything (including the featured sermon).
    const pool = filtering ? sermons : rest;
    return pool.filter(s => {
      const haystack = [s.title, s.titleAr, s.speaker, s.speakerAr, s.scripture, s.scriptureAr ?? '']
        .join(' ').toLowerCase();
      const matchesQuery = !q || haystack.includes(q);
      const matchesSpeaker = !activeSpeaker || s.speaker === activeSpeaker;
      const matchesBook = !activeBook || (s.books ?? []).includes(activeBook);
      return matchesQuery && matchesSpeaker && matchesBook;
    });
  }, [sermons, rest, filtering, query, activeSpeaker, activeBook]);

  const shown = filtered.slice(0, visible);

  const toggle = (val: string, current: string, set: (v: string) => void) => {
    set(current === val ? '' : val);
    setVisible(PAGE_SIZE);
  };
  const clearAll = () => { setActiveSpeaker(''); setActiveBook(''); setQuery(''); setVisible(PAGE_SIZE); };

  const speakerLabel = (en: string) => {
    const s = speakers.find(x => x.en === en);
    return ar ? s?.ar ?? en : en;
  };
  const bookLabel = (b: string) => (ar ? BOOK_NAMES_AR[b] ?? b : b);

  const chip = (active: boolean, tone: 'navy' | 'gold' = 'navy') =>
    `px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
      active
        ? tone === 'navy' ? 'bg-navy text-white border-navy shadow-sm' : 'bg-gold text-white border-gold shadow-sm'
        : 'border-gold-light text-brown-mid hover:border-navy hover:text-navy bg-white'
    }`;

  return (
    <section className="section-warm">
      <div className="container-church">

        {/* ── Search ── */}
        <RevealOnScroll>
          <div className="relative max-w-xl mx-auto mb-10">
            <svg className="absolute left-4 rtl:left-auto rtl:right-4 top-1/2 -translate-y-1/2 text-brown-muted" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="search"
              value={query}
              onChange={e => { setQuery(e.target.value); setVisible(PAGE_SIZE); }}
              placeholder={t('searchPlaceholder')}
              className="input-warm pl-11 rtl:pl-4 rtl:pr-11"
            />
          </div>
        </RevealOnScroll>

        {/* ── Filters ── */}
        <RevealOnScroll delay={0.05}>
          <div className="bg-white rounded-2xl border border-gold-light shadow-warm p-6 mb-12 space-y-6">
            {/* Speakers */}
            <div>
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-gold mb-3">
                {ar ? 'المتحدثون' : 'The Speakers'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {topSpeakers.map(s => (
                  <button
                    key={s.en}
                    onClick={() => toggle(s.en, activeSpeaker, setActiveSpeaker)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                      activeSpeaker === s.en
                        ? 'bg-navy text-white border-navy shadow-sm'
                        : 'border-gold-light text-brown-mid hover:border-navy hover:text-navy bg-white'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 text-white"
                      style={{ background: activeSpeaker === s.en ? 'rgba(255,255,255,0.2)' : 'linear-gradient(135deg, #B8860B, #D4A853)' }}
                    >
                      {initials(s.en)}
                    </span>
                    {ar ? s.ar : s.en}
                    <span className={activeSpeaker === s.en ? 'text-white/70' : 'text-brown-muted'}>{s.n}</span>
                  </button>
                ))}
                {otherSpeakers.length > 0 && (
                  <select
                    value={otherSpeakers.some(s => s.en === activeSpeaker) ? activeSpeaker : ''}
                    onChange={e => { setActiveSpeaker(e.target.value); setVisible(PAGE_SIZE); }}
                    className="rounded-full border border-gold-light bg-white px-4 py-2 text-sm text-brown-mid hover:border-navy focus:outline-none focus:ring-2 focus:ring-gold"
                    aria-label={ar ? 'متحدثون آخرون' : 'Other speakers'}
                  >
                    <option value="">{ar ? `متحدثون آخرون (${otherSpeakers.length})` : `Other speakers (${otherSpeakers.length})`}</option>
                    {otherSpeakers.map(s => (
                      <option key={s.en} value={s.en}>{(ar ? s.ar : s.en) + ` (${s.n})`}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="border-t border-gold-light" />

            {/* Bible book */}
            <div>
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-gold mb-3">
                {ar ? 'سفر الكتاب المقدس' : 'Bible Book'}
              </p>
              <div className="flex flex-wrap gap-2">
                {books.map(book => (
                  <button key={book} onClick={() => toggle(book, activeBook, setActiveBook)} className={chip(activeBook === book)}>
                    {bookLabel(book)}
                  </button>
                ))}
              </div>
            </div>

            {filtering && (
              <div className="flex items-center justify-between pt-3 border-t border-gold-light">
                <p className="text-xs text-brown-muted flex flex-wrap items-center gap-2">
                  <span>{filtered.length} {ar ? 'عظة' : filtered.length === 1 ? 'sermon' : 'sermons'}</span>
                  {activeSpeaker && <span className="px-2 py-0.5 bg-navy/10 text-navy rounded-full">{speakerLabel(activeSpeaker)}</span>}
                  {activeBook && <span className="px-2 py-0.5 bg-navy/10 text-navy rounded-full">{bookLabel(activeBook)}</span>}
                </p>
                <button onClick={clearAll} className="text-xs text-brown-muted hover:text-brown-deep underline">
                  {ar ? 'مسح الكل' : 'Clear all'}
                </button>
              </div>
            )}
          </div>
        </RevealOnScroll>

        {/* ── Featured (latest) ── */}
        {featured && !filtering && (
          <div className="mb-16">
            <RevealOnScroll>
              <div className="text-center mb-8">
                <p className="label-gold mb-2">{t('featuredLabel')}</p>
                <h2 className="font-serif text-3xl text-brown-deep">{t('featuredTitle')}</h2>
                <div className="gold-divider mt-4" />
              </div>
            </RevealOnScroll>
            <RevealOnScroll delay={0.1}>
              <SermonCard sermon={featured} variant="featured" />
            </RevealOnScroll>
          </div>
        )}

        {/* ── Grid ── */}
        {!filtering && (
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="font-serif text-2xl text-brown-deep">{ar ? 'كل العظات' : 'All Sermons'}</h2>
            <p className="text-sm text-brown-muted">{ar ? `${sermons.length} عظة` : `${sermons.length} sermons`}</p>
          </div>
        )}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-brown-muted">{t('noResults')}</div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {shown.map((sermon, i) => (
                <RevealOnScroll key={sermon._id} delay={(i % PAGE_SIZE) * 0.04}>
                  <SermonCard sermon={sermon} variant="grid" />
                </RevealOnScroll>
              ))}
            </div>
            <div className="mt-10 flex flex-col items-center gap-3">
              {visible < filtered.length && (
                <button onClick={() => setVisible(v => v + PAGE_SIZE)} className="btn-outline">
                  {ar
                    ? `عرض المزيد (${filtered.length - visible} متبقية)`
                    : `Load more (${filtered.length - visible} more)`}
                </button>
              )}
              {channelUrl && (
                <a href={channelUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-gold underline decoration-gold/40 underline-offset-4 hover:decoration-gold">
                  {ar ? 'تابع القناة على يوتيوب ↗' : 'Subscribe on YouTube ↗'}
                </a>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
