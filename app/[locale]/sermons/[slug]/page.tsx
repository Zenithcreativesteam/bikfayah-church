import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import SectionHeader from '@/components/SectionHeader';
import SermonCard from '@/components/SermonCard';
import VerseBlock from '@/components/VerseBlock';
import RevealOnScroll from '@/components/RevealOnScroll';
import { getAllSermons, CHANNEL_URL } from '@/lib/youtube';
import { BOOK_NAMES_AR } from '@/lib/sermon-parse';

type Props = { params: { locale: string; slug: string } };

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  // Pre-render the newest sermons; older ones render on first visit.
  return (await getAllSermons()).slice(0, 24).map(s => ({ slug: s.slug }));
}

export async function generateMetadata({ params: { locale, slug } }: Props): Promise<Metadata> {
  const sermon = (await getAllSermons()).find(s => s.slug === slug);
  if (!sermon) return { title: 'Sermon Not Found' };
  const title = locale === 'ar' ? sermon.titleAr : sermon.title;
  return { title, description: locale === 'ar' ? sermon.excerptAr : sermon.excerpt };
}

export default async function SermonDetailPage({ params: { locale, slug } }: Props) {
  const t = await getTranslations({ locale, namespace: 'sermonDetail' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  const tSer = await getTranslations({ locale, namespace: 'sermons' });

  const all = await getAllSermons();
  const sermon = all.find(s => s.slug === slug);
  if (!sermon) notFound();
  const ar = locale === 'ar';
  const scripture = ar ? sermon.scriptureAr || sermon.scripture : sermon.scripture;

  const title = locale === 'ar' ? sermon.titleAr : sermon.title;
  const speaker = locale === 'ar' ? sermon.speakerAr : sermon.speaker;
  const series = locale === 'ar' ? sermon.seriesAr : sermon.series;

  // Related: same Bible book first, then same speaker.
  const sameBook = all.filter(s => s.slug !== slug && (s.books ?? []).some(b => (sermon.books ?? []).includes(b)));
  const sameSpeaker = all.filter(s => s.slug !== slug && s.speaker === sermon.speaker && !sameBook.includes(s));
  const related = [...sameBook, ...sameSpeaker].slice(0, 3);

  const formattedDate = new Date(sermon.date).toLocaleDateString(locale === 'ar' ? 'ar-LB' : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <>
      {/* Hero */}
      <section
        className="pt-36 pb-16 px-6 relative overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: `linear-gradient(135deg, rgba(15,32,68,0.94) 0%, rgba(27,58,107,0.88) 100%), url(${sermon.thumbnailUrl})` }}
      >
        <div className="container-church max-w-5xl relative z-10">
          <Link href={`/${locale}/sermons`} className="text-amber-400 text-sm hover:text-blue-200/80 transition-colors mb-6 inline-block">
            {t('backToSermons')}
          </Link>
          <p className="label-gold text-amber-400 mb-3">{series}</p>
          <h1 dir="auto" className="font-serif text-3xl md:text-5xl text-white mb-4 leading-tight">{title}</h1>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-blue-200/80 text-sm">
            <span>{speaker}</span>
            <span>·</span>
            <span>{formattedDate}</span>
            {sermon.duration > 0 && (<><span>·</span><span>{sermon.duration} {tCommon('min')}</span></>)}
            {scripture && (<><span>·</span><span dir="auto">{scripture}</span></>)}
          </div>
        </div>
      </section>

      <section className="section-warm">
        <div className="container-church max-w-5xl">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Video */}
            <div className="md:col-span-2">
              <RevealOnScroll>
                <div className="aspect-video rounded-2xl overflow-hidden shadow-warm-lg bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${sermon.slug}?rel=0`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    title={title}
                  />
                </div>
              </RevealOnScroll>
              {scripture && (
                <RevealOnScroll delay={0.1}>
                  <div className="mt-8">
                    <VerseBlock verse={scripture} reference={tSer('scripture')} />
                  </div>
                </RevealOnScroll>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-5">
              <div className="card-warm">
                <p className="label-gold text-xs mb-1">{tSer('speaker')}</p>
                <p className="text-brown-deep mb-4">{speaker}</p>
                <div className="border-t border-gold-light pt-4 space-y-3">
                  {scripture && (
                    <div>
                      <p className="label-gold text-xs mb-1">{tSer('scripture')}</p>
                      <p dir="auto" className="text-brown-deep text-sm">{scripture}</p>
                    </div>
                  )}
                  <div>
                    <p className="label-gold text-xs mb-1">{tSer('date')}</p>
                    <p className="text-brown-deep text-sm">{formattedDate}</p>
                  </div>
                  {sermon.duration > 0 && (
                    <div>
                      <p className="label-gold text-xs mb-1">{tSer('duration')}</p>
                      <p className="text-brown-deep text-sm">{sermon.duration} {tCommon('min')}</p>
                    </div>
                  )}
                </div>
              </div>

              {(sermon.books ?? []).length > 0 && (
                <div className="card-warm">
                  <p className="label-gold mb-3">{ar ? 'أسفار الكتاب المقدس' : 'Bible Books'}</p>
                  <div className="flex flex-wrap gap-2">
                    {(sermon.books ?? []).map(b => (
                      <span key={b} className="text-xs px-3 py-1 rounded-full bg-parchment-light text-brown-mid border border-gold-light">
                        {ar ? BOOK_NAMES_AR[b] ?? b : b}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <a href={sermon.youtubeUrl} target="_blank" rel="noopener noreferrer" className="btn-gold w-full justify-center text-sm">
                {tSer('watchOn')}
              </a>
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="btn-outline w-full justify-center text-sm">
                {ar ? 'اشترك في القناة' : 'Subscribe to the channel'}
              </a>
            </div>
          </div>

          {/* Related sermons */}
          {related.length > 0 && (
            <div className="mt-16">
              <RevealOnScroll>
                <SectionHeader label={t('relatedSermons')} title={ar ? 'تابع الاستماع' : 'Continue Listening'} />
              </RevealOnScroll>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {related.map((s, i) => (
                  <RevealOnScroll key={s._id} delay={i * 0.08}>
                    <SermonCard sermon={s} variant="grid" />
                  </RevealOnScroll>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
