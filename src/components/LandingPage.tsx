import { useState } from 'react';
import {
  ArrowRight,
  FileSearch,
  Globe,
  BarChart3,
  MessageSquareText,
  ShieldCheck,
  Upload,
  BookOpenText,
  FileCheck2,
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
    <div className="min-h-screen bg-[#F6F9FC] text-[#172B4D] flex flex-col">
      {/* Top Bar: 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <a
            href="#home"
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] rounded-md"
          >
            <BrandLogo />
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#718096]">
            <a
              href="#home"
              className="hover:text-[#173B67] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navHome}
            </a>
            <a
              href="#features"
              className="hover:text-[#173B67] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navFeatures}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#173B67] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navHowItWorks}
            </a>
            <a
              href="#about"
              className="hover:text-[#173B67] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.landing.navAbout}
            </a>
          </nav>

          {/* Zone 3: Language Selector + Primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative flex items-center">
              <Globe
                className="w-4 h-4 text-[#718096] absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <select
                aria-label={t.common.languageLabel}
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="pl-8 pr-6 py-1.5 text-xs font-semibold text-[#172B4D] bg-[#F6F9FC] border border-slate-200 rounded-lg hover:border-[#4DA8DA] focus:outline-none focus:ring-2 focus:ring-[#4DA8DA] cursor-pointer"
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
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] focus-visible:ring-offset-2"
            >
              <span>{t.common.getStarted}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.common.closeNavigation : t.common.openNavigation}
              className="lg:hidden p-2 text-[#172B4D] rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-6 py-4 space-y-3">
            <div className="flex flex-col gap-2.5 text-sm font-medium text-[#172B4D]">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#4DA8DA]"
              >
                {t.landing.navHome}
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#4DA8DA]"
              >
                {t.landing.navFeatures}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#4DA8DA]"
              >
                {t.landing.navHowItWorks}
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-[#4DA8DA]"
              >
                {t.landing.navAbout}
              </a>
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenDashboard();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-lg cursor-pointer"
              >
                {t.common.getStarted}
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="home" className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-14 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-wide text-[#4DA8DA] mb-4">
                  {t.landing.heroKicker}
                </p>

                <h1
                  className="font-bold tracking-tight text-[#172B4D] leading-[1.08] mb-5"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
                >
                  {t.landing.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-[#718096] leading-relaxed max-w-xl mb-8">
                  {t.landing.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 mb-6">
                  <button
                    type="button"
                    onClick={onStartAnalyze}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#173B67] hover:bg-[#102A4B] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA] focus-visible:ring-offset-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{t.common.uploadReport}</span>
                  </button>
                  <a
                    href="#features"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#172B4D] bg-[#F6F9FC] hover:bg-slate-200/70 border border-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8DA]"
                  >
                    <span>{t.landing.exploreFeatures}</span>
                  </a>
                </div>

                {/* Trust & Sample Demo Row */}
                <div className="pt-5 border-t border-slate-200/80 space-y-2.5">
                  <div className="flex items-start gap-2 text-xs text-[#718096]">
                    <ShieldCheck className="w-4 h-4 text-[#20B8C5] shrink-0 mt-0.5" />
                    <span>{t.landing.trustLine}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#718096]">
                    <span>{t.landing.demoPrompt}</span>
                    <button
                      type="button"
                      onClick={onLoadDemo}
                      className="font-semibold text-[#173B67] hover:text-[#4DA8DA] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      {t.landing.trySampleDemo}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-2xl border border-slate-200 bg-[#F6F9FC] overflow-hidden flex flex-col">
                  {!heroImageFailed ? (
                    <img
                      src="/src/assets/images/hero_ai_medical_illustration_1797533068734.jpg"
                      alt={t.landing.heroFallbackTitle}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageFailed(true)}
                      className="w-full h-64 sm:h-80 lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-64 sm:h-80 lg:h-full bg-gradient-to-br from-[#F6F9FC] via-sky-50 to-cyan-50 flex flex-col items-center justify-center p-8 text-center">
                      <FileCheck2 className="w-12 h-12 text-[#173B67] mb-3" />
                      <p className="font-semibold text-[#172B4D]">{t.landing.heroFallbackTitle}</p>
                      <p className="text-sm text-[#718096] mt-1 max-w-xs">
                        {t.landing.heroFallbackSubtitle}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Grounded Capability Strip */}
            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-200">
              <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
                <p className="text-xs font-medium text-[#718096]">{t.landing.stripFormatsLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#172B4D] tabular-nums">
                  {t.landing.stripFormatsValue}
                </p>
                <p className="mt-1 text-xs text-[#718096]">{t.landing.stripFormatsSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
                <p className="text-xs font-medium text-[#718096]">{t.landing.stripRangeLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#172B4D]">
                  {t.landing.stripRangeValue}
                </p>
                <p className="mt-1 text-xs text-[#718096]">{t.landing.stripRangeSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
                <p className="text-xs font-medium text-[#718096]">{t.landing.stripLangLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#172B4D]">
                  {t.landing.stripLangValue}
                </p>
                <p className="mt-1 text-xs text-[#718096]">{t.landing.stripLangSub}</p>
              </div>
              <div className="p-4 rounded-xl bg-[#F6F9FC] border border-slate-200/80">
                <p className="text-xs font-medium text-[#718096]">{t.landing.stripPrivacyLabel}</p>
                <p className="mt-1 text-lg font-bold text-[#172B4D]">
                  {t.landing.stripPrivacyValue}
                </p>
                <p className="mt-1 text-xs text-[#718096]">{t.landing.stripPrivacySub}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section: Asymmetric 5-card Bento Grid */}
        <section id="features" className="py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#4DA8DA] mb-2">{t.landing.featuresKicker}</p>
              <h2
                className="text-3xl font-bold tracking-tight text-[#172B4D]"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.featuresTitle}
              </h2>
              <p className="mt-3 text-base text-[#718096] leading-relaxed">
                {t.landing.featuresSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between transition-all duration-150 hover:border-[#4DA8DA]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#173B67] mb-5">
                    <FileSearch className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#172B4D] mb-2">{t.landing.feat1Title}</h3>
                  <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
                    {t.landing.feat1Body}
                  </p>
                </div>
                <p className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-[#718096]">
                  {t.landing.feat1Foot}
                </p>
              </div>

              <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between transition-all duration-150 hover:border-[#20B8C5]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#20B8C5] mb-5">
                    <BookOpenText className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-bold text-[#172B4D] mb-2">{t.landing.feat2Title}</h3>
                  <p className="text-sm sm:text-base text-[#718096] leading-relaxed">
                    {t.landing.feat2Body}
                  </p>
                </div>
                <p className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-[#718096]">
                  {t.landing.feat2Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between transition-all duration-150 hover:border-[#4DA8DA]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#4DA8DA] mb-5">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.feat3Title}</h3>
                  <p className="text-sm text-[#718096] leading-relaxed">{t.landing.feat3Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-[#718096]">
                  {t.landing.feat3Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between transition-all duration-150 hover:border-[#4DA8DA]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#173B67] mb-5">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.feat4Title}</h3>
                  <p className="text-sm text-[#718096] leading-relaxed">{t.landing.feat4Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-[#718096]">
                  {t.landing.feat4Foot}
                </p>
              </div>

              <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between transition-all duration-150 hover:border-[#20B8C5]/70">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#F6F9FC] border border-slate-200 flex items-center justify-center text-[#20B8C5] mb-5">
                    <MessageSquareText className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.feat5Title}</h3>
                  <p className="text-sm text-[#718096] leading-relaxed">{t.landing.feat5Body}</p>
                </div>
                <p className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-[#718096]">
                  {t.landing.feat5Foot}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="bg-white border-y border-slate-200 py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-[#4DA8DA] mb-2">{t.landing.howKicker}</p>
              <h2
                className="text-3xl font-bold tracking-tight text-[#172B4D]"
                style={{ textWrap: 'balance' }}
              >
                {t.landing.howTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-t-2 border-[#173B67] pt-6">
                <div className="flex items-center gap-2 text-[#173B67] font-semibold text-sm mb-3">
                  <Upload className="w-4 h-4" />
                  <span>{t.landing.step1Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.step1Title}</h3>
                <p className="text-sm text-[#718096] leading-relaxed">{t.landing.step1Body}</p>
              </div>

              <div className="border-t-2 border-[#4DA8DA] pt-6">
                <div className="flex items-center gap-2 text-[#4DA8DA] font-semibold text-sm mb-3">
                  <BarChart3 className="w-4 h-4" />
                  <span>{t.landing.step2Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.step2Title}</h3>
                <p className="text-sm text-[#718096] leading-relaxed">{t.landing.step2Body}</p>
              </div>

              <div className="border-t-2 border-[#20B8C5] pt-6">
                <div className="flex items-center gap-2 text-[#20B8C5] font-semibold text-sm mb-3">
                  <MessageSquareText className="w-4 h-4" />
                  <span>{t.landing.step3Label}</span>
                </div>
                <h3 className="text-lg font-bold text-[#172B4D] mb-2">{t.landing.step3Title}</h3>
                <p className="text-sm text-[#718096] leading-relaxed">{t.landing.step3Body}</p>
              </div>
            </div>
          </div>
        </section>

        {/* About & Privacy / Medical Safety Section */}
        <section id="about" className="bg-[#173B67] text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-[#4DA8DA] text-sm font-semibold mb-3">
                  <ShieldCheck className="w-5 h-5" />
                  <span>{t.landing.aboutKicker}</span>
                </div>
                <h2
                  className="text-3xl font-bold tracking-tight text-white mb-4"
                  style={{ textWrap: 'balance', color: '#FFFFFF' }}
                >
                  {t.landing.aboutTitle}
                </h2>
                <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                  {t.landing.aboutSubtitle}
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard1Title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {t.landing.aboutCard1Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard2Title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {t.landing.aboutCard2Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard3Title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {t.landing.aboutCard3Body}
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-white/10 border border-white/15">
                  <h3 className="font-semibold text-white mb-1.5" style={{ color: '#FFFFFF' }}>
                    {t.landing.aboutCard4Title}
                  </h3>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {t.landing.aboutCard4Body}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-[#718096] max-w-md">{t.landing.footerNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-[#718096]">
            <a href="#home" className="hover:text-[#173B67]">
              {t.landing.navHome}
            </a>
            <a href="#features" className="hover:text-[#173B67]">
              {t.landing.navFeatures}
            </a>
            <a href="#how-it-works" className="hover:text-[#173B67]">
              {t.landing.navHowItWorks}
            </a>
            <a href="#about" className="hover:text-[#173B67]">
              {t.landing.footerSafety}
            </a>
            <button
              type="button"
              onClick={onStartAnalyze}
              className="font-semibold text-[#173B67] hover:text-[#4DA8DA] cursor-pointer"
            >
              {t.common.uploadReport}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
