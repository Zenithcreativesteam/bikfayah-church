import { getTranslations } from 'next-intl/server';
import type { Metadata } from 'next';
import HeroSection from '@/components/HeroSection';
import SermonsClient from '@/components/SermonsClient';
import { getAllSermons, CHANNEL_URL } from '@/lib/youtube';
import { fallbackSermons } from '@/lib/fallback-data';
import { churchImages } from '@/lib/church-images';

export const revalidate = 3600; // re-render page at most once per hour

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'sermons' });
  return { title: t('heroTitle') };
}

export default async function SermonsPage({ params: { locale } }: { params: { locale: string } }) {
  const t = await getTranslations({ locale, namespace: 'sermons' });

  // Full channel archive + live RSS feed (see lib/youtube.ts)
  const all = await getAllSermons();
  const sermons = all.length > 0 ? all : fallbackSermons;

  return (
    <>
      <HeroSection
        label={t('heroLabel')}
        title={t('heroTitle')}
        subtitle={t('heroSubtitle')}
        minHeight="min-h-[55vh]"
        backgroundImageUrl={churchImages.sermonsHero}
      />
      <SermonsClient sermons={sermons} channelUrl={CHANNEL_URL} />
    </>
  );
}
