import type { Metadata } from 'next'
import type { Locale } from '@/lib/i18n'
import { getT } from '@/lib/translations'
import { fetchGoogleReviews } from '@/lib/google-reviews'
import { pageMetadata } from '@/lib/seo'
import { JsonLd, localBusinessSchema, faqSchema } from '@/components/JsonLd'
import { HeroSection } from '@/components/sections/HeroSection'
import { WelcomeStrip } from '@/components/sections/WelcomeStrip'
import { PillarsSection } from '@/components/sections/PillarsSection'
import { TrustBar } from '@/components/sections/TrustBar'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { CareLabelBand } from '@/components/sections/CareLabelBand'
import { HowItWorksSection } from '@/components/sections/HowItWorksSection'
import { DeliverySection } from '@/components/sections/DeliverySection'
import { ReviewsSection } from '@/components/sections/ReviewsSection'
import { InstagramSection } from '@/components/sections/InstagramSection'
import { LocationSection } from '@/components/sections/LocationSection'
import { FAQSection } from '@/components/sections/FAQSection'
import { FinalCTASection } from '@/components/sections/FinalCTASection'

interface Props {
  params: { locale: Locale }
}

export function generateMetadata({ params }: Props): Metadata {
  const t = getT(params.locale)
  return pageMetadata({
    locale: params.locale,
    path: '',
    title: t.meta.title,
    description: t.meta.description,
  })
}

export default async function HomePage({ params }: Props) {
  const t = getT(params.locale)
  const googleReviews = await fetchGoogleReviews(params.locale)

  return (
    <>
      <JsonLd schemas={[localBusinessSchema(params.locale), faqSchema(params.locale)]} />
      <HeroSection t={t} locale={params.locale} />
      <WelcomeStrip t={t} />
      <PillarsSection t={t} />
      <TrustBar t={t} locale={params.locale} full />
      <ServicesSection t={t} locale={params.locale} />
      <CareLabelBand t={t} />
      <HowItWorksSection t={t} />
      <DeliverySection t={t} locale={params.locale} />
      <ReviewsSection t={t} googleReviews={googleReviews} />
      <InstagramSection t={t} />
      <TrustBar t={t} locale={params.locale} />
      <LocationSection t={t} locale={params.locale} />
      <FAQSection t={t} />
      <FinalCTASection t={t} />
    </>
  )
}
