import { useState } from 'react';
import {
  ArrowRight,
  FileSearch,
  Globe,
  Activity,
  MessageSquareText,
  ShieldCheck,
  Upload,
  Stethoscope,
  HeartPulse,
  Microscope,
  Menu,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';
import type { SupportedLanguage } from '../types/medical';

interface LandingPageProps {
  onStartAnalyze: () => void;
  onLoadDemo: () => void;
  onOpenDashboard: () => void;
}

const LANGUAGE_OPTIONS: Array<{ id: SupportedLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'te', label: 'తెలుగు' },
  { id: 'hi', label: 'हिन्दी' },
];

export function LandingPage({
  onStartAnalyze,
  onLoadDemo,
  onOpenDashboard,
}: LandingPageProps) {
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F4F8F7] text-[#0F2927] flex flex-col">
      {/* Top Bar: 3-zone clinical navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#DDE7E5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#home"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] rounded-md"
          >
            <BrandLogo />
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4E6764]">
            <a
              href="#home"
              className="hover:text-[#0B4F4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navHome}
            </a>
            <a
              href="#features"
              className="hover:text-[#0B4F4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navFeatures}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0B4F4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navHowItWorks}
            </a>
            <a
              href="#about"
              className="hover:text-[#0B4F4A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navAbout}
            </a>
          </nav>

          {/* Zone 3: Language Selector + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative flex items-center">
              <Globe
                className="w-4 h-4 text-[#4E6764] absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <select
                aria-label={t.common.languageLabel}
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="pl-8 pr-6 py-1.5 text-xs font-semibold text-[#0F2927] bg-[#F4F8F7] border border-[#DDE7E5] rounded-lg hover:border-[#0E8A7D] focus:outline-none focus:ring-2 focus:ring-[#0E8A7D] cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenDashboard}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] focus-visible:ring-offset-2"
            >
              <span>{t.common.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.common.closeNavigation : t.common.openNavigation}
              className="lg:hidden p-2 text-[#0F2927] rounded-lg hover:bg-[#EAF4F2] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-[#DDE7E5] px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2.5 text-sm font-medium text-[#0F2927]">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#0E8A7D]"
              >
                {t.landing.navHome}
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#0E8A7D]"
              >
                {t.landing.navFeatures}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#0E8A7D]"
              >
                {t.landing.navHowItWorks}
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#0E8A7D]"
              >
                {t.landing.navAbout}
              </a>
            </div>
            <div className="pt-2 border-t border-[#DDE7E5] flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDashboard();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-lg cursor-pointer"
              >
                {t.common.getStarted}
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="home" className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-[#DDE7E5] clinical-grid-subtle">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-[#0E8A7D] mb-4">
                  <HeartPulse className="w-4 h-4 shrink-0" />
                  <span>{t.landing.heroKicker}</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-[#0F2927] leading-[1.08] mb-5"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
                >
                  {t.landing.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-[#4E6764] leading-relaxed max-w-xl mb-8">
                  {t.landing.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 mb-6">
                  <button
                    type="button"
                    onClick={onStartAnalyze}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0B4F4A] hover:bg-[#083B37] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D] focus-visible:ring-offset-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{t.common.uploadReport}</span>
                  </button>
                  <a
                    href="#features"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F2927] bg-[#F4F8F7] hover:bg-[#EAF4F2] border border-[#DDE7E5] rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8A7D]"
                  >
                    <span>{t.landing.exploreFeatures}</span>
                  </a>
                </div>

                {/* Trust & Sample Demo Row */}
                <div className="pt-5 border-t border-[#DDE7E5] space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[#4E6764]">
                    <ShieldCheck className="w-4 h-4 text-[#0E8A7D] shrink-0 mt-0.5" />
                    <span>{t.landing.trustLine}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#4E6764]">
                    <span>{t.landing.demoPrompt}</span>
                    <button
                      type="button"
                      onClick={onLoadDemo}
                      className="font-semibold text-[#0B4F4A] hover:text-[#0E8A7D] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      {t.landing.trySampleDemo}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-2xl border border-[#DDE7E5] bg-[#EAF4F2] overflow-hidden flex flex-col shadow-xs">
                  {!heroImageFailed ? (
                    <img
                      src="/src/assets/images/hero_clinical_sanctuary_1797603957290.jpg"
                      alt={t.landing.heroFallbackTitle}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageFailed(true)}
                      className="w-full h-64 sm:h-80 lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-64 sm:h-80 lg:h-full bg-gradient-to-br from-[#F4F8F7] via-[#EAF4F2] to-teal-50 flex flex-col items-center justify-center p-8 text-center">
                      <Microscope className="w-12 h-12 text-[#0B4F4A] mb-3" />
                      <p className="font-semibold text-[#0F2927]">{t.landing.heroFallbackTitle}</p>
                      <p className="text-sm text-[#4E6764] mt-1 max-w-xs">
                        {t.landing.heroFallbackSubtitle}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Grounded Clinical Capability Strip */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-[#DDE7E5]">
              <div className="p-4 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                <p className="text-xs font-medium text-[#4E6764]">{t.landing.stripFormatsLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#0F2927] tabular-nums">
                  {t.landing.stripFormatsValue}
                </p>
                <p className="mt-1 text-xs text-[#4E6764]">{t.landing.stripFormatsSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                <p className="text-xs font-medium text-[#4E6764]">{t.landing.stripRangeLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#0F2927]">
                  {t.landing.stripRangeValue}
                </p>
                <p className="mt-1 text-xs text-[#4E6764]">{t.landing.stripRangeSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                <p className="text-xs font-medium text-[#4E6764]">{t.landing.stripLangLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#0F2927]">
                  {t.landing.stripLangValue}
                </p>
                <p className="mt-1 text-xs text-[#4E6764]">{t.landing.stripLangSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F8F7] border border-[#DDE7E5]">
                <p className="text-xs font-medium text-[#4E6764]">{t.landing.stripPrivacyLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#0F2927]">
                  {t.landing.stripPrivacyValue}
                </p>
                <p className="mt-1 text-xs text-[#4E6764]">{t.landing.stripPrivacySub}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section: Asymmetric 5-card Clinical Bento Grid */}
        <section id="features" className="py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#0E8A7D] mb-2">{t.landing.featuresKicker}</p>
              <h2
                className="text-3xl font-bold tracking-tight text-[#0F2927]"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.featuresTitle}
              </h2>
              <p className="mt-3 text-base text-[#4E6764] leading-relaxed">
                {t.landing.featuresSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 bg-white rounded-2xl border border-[#DDE7E5] p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0E8A7D]/70">
                <div>
                  <div className="flex items-center justify-between gap-4 mb-5">
                    <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A]">
                      <FileSearch className="w-5 h-5" />
                    </div>
                    {/* Subtle clinical pulse waveform motif */}
                    <svg
                      width="112"
                      height="24"
                      viewBox="0 0 112 24"
                      fill="none"
                      aria-hidden="true"
                      className="text-[#0E8A7D]/50"
                    >
                      <path
                        d="M2 14H28L34 5L40 20L46 10L51 14H110"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-[#0F2927] mb-2">{t.landing.feat1Title}</h3>
                  <p className="text-sm sm:text-base text-[#4E6764] leading-relaxed">
                    {t.landing.feat1Body}
                  </p>
                </div>
                <p className="mt-6 pt-4 border-t border-[#DDE7E5]/80 text-xs font-medium text-[#4E6764]">
                  {t.landing.feat1Foot}
                </p>
              </div>

              <div className="md:col-span-5 bg-white rounded-2xl border border-[#DDE7E5] p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0E8A7D]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0E8A7D] mb-5">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#0F2927] mb-2">{t.landing.feat2Title}</h3>
                  <p className="text-sm sm:text-base text-[#4E6764] leading-relaxed">
                    {t.landing.feat2Body}
                  </p>
                </div>
                <p className="mt-6 pt-4 border-t border-[#DDE7E5]/80 text-xs font-medium text-[#4E6764]">
                  {t.landing.feat2Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-[#DDE7E5] p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0E8A7D]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mb-5">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.feat3Title}</h3>
                  <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.feat3Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-[#DDE7E5]/80 text-xs font-medium text-[#4E6764]">
                  {t.landing.feat3Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-[#DDE7E5] p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0E8A7D]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0E8A7D] mb-5">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.feat4Title}</h3>
                  <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.feat4Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-[#DDE7E5]/80 text-xs font-medium text-[#4E6764]">
                  {t.landing.feat4Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-[#DDE7E5] p-7 flex flex-col justify-between transition-colors duration-150 hover:border-[#0E8A7D]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#EAF4F2] border border-[#DDE7E5] flex items-center justify-center text-[#0B4F4A] mb-5">
                    <MessageSquareText className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.feat5Title}</h3>
                  <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.feat5Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-[#DDE7E5]/80 text-xs font-medium text-[#4E6764]">
                  {t.landing.feat5Foot}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-[#DDE7E5] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#0E8A7D] mb-2">{t.landing.howKicker}</p>
              <h2
                className="text-3xl font-bold tracking-tight text-[#0F2927]"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.howTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-t-2 border-[#0B4F4A] pt-6">
                <div className="flex items-center gap-2 text-[#0B4F4A] font-semibold text-sm mb-3">
                  <Upload className="w-4 h-4" />
                  <span>{t.landing.step1Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.step1Title}</h3>
                <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.step1Body}</p>
              </div>

              <div className="border-t-2 border-[#0E8A7D] pt-6">
                <div className="flex items-center gap-2 text-[#0E8A7D] font-semibold text-sm mb-3">
                  <HeartPulse className="w-4 h-4" />
                  <span>{t.landing.step2Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.step2Title}</h3>
                <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.step2Body}</p>
              </div>

              <div className="border-t-2 border-[#14B8A6] pt-6">
                <div className="flex items-center gap-2 text-[#0B4F4A] font-semibold text-sm mb-3">
                  <Stethoscope className="w-4 h-4" />
                  <span>{t.landing.step3Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0F2927] mb-2">{t.landing.step3Title}</h3>
                <p className="text-sm text-[#4E6764] leading-relaxed">{t.landing.step3Body}</p>
              </div>
            </div>
          </div>
        </section>

        {/* About & Medical Safety Sanctuary */}
        <section id="about" className="bg-[#0B4F4A] text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-[#5EEAD4] text-sm font-semibold mb-3">
                  <ShieldCheck className="w-5 h-5" />
                  <span>{t.landing.aboutKicker}</span>
                </div>
                <h2
                  className="text-3xl font-bold tracking-tight text-white mb-4"
                  style={{ textWrap: 'balance', color: '#FFFFFF' }}
                >
                  {t.landing.aboutTitle}
                </h2>
                <p className="text-teal-50/90 text-sm sm:text-base leading-relaxed">
                  {t.landing.aboutSubtitle}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard1Title}
                  </h3>
                  <p className="text-sm text-teal-50/85 leading-relaxed">
                    {t.landing.aboutCard1Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard2Title}
                  </h3>
                  <p className="text-sm text-teal-50/85 leading-relaxed">
                    {t.landing.aboutCard2Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard3Title}
                  </h3>
                  <p className="text-sm text-teal-50/85 leading-relaxed">
                    {t.landing.aboutCard3Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard4Title}
                  </h3>
                  <p className="text-sm text-teal-50/85 leading-relaxed">
                    {t.landing.aboutCard4Body}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Medical Footer */}
      <footer className="bg-white border-t border-[#DDE7E5] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-[#4E6764] max-w-md">{t.landing.footerNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#4E6764]">
            <a href="#home" className="hover:text-[#0B4F4A]">
              {t.landing.navHome}
            </a>
            <a href="#features" className="hover:text-[#0B4F4A]">
              {t.landing.navFeatures}
            </a>
            <a href="#how-it-works" className="hover:text-[#0B4F4A]">
              {t.landing.navHowItWorks}
            </a>
            <a href="#about" className="hover:text-[#0B4F4A]">
              {t.landing.footerSafety}
            </a>
            <button
              type="button"
              onClick={onStartAnalyze}
              className="font-semibold text-[#0B4F4A] hover:text-[#0E8A7D] cursor-pointer"
            >
              {t.common.uploadReport}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
