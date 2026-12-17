import { useState } from 'react';
import {
  ArrowRight,
  FileSearch,
  Globe,
  BarChart3,
  MessageSquareText,
  ShieldCheck,
  Upload,
  Sparkles,
  FileCheck2,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface LandingPageProps {
  onStartAnalyze: () => void;
  onLoadDemo: () => void;
  onOpenDashboard: () => void;
}

export function LandingPage({
  onStartAnalyze,
  onLoadDemo,
  onOpenDashboard,
}: LandingPageProps) {
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-md">
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#safety"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Safety
            </a>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStartAnalyze}
              className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              Analyze My Report
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-sky-700 mb-4">
                Laboratory Report Intelligence · English, Telugu & Hindi
              </p>
              <h1
                className="font-bold tracking-tight text-slate-900 leading-[1.08] mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Your Medical Reports, Finally Made Simple.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
                Upload laboratory reports in PDF, JPG, or PNG format. MediLens AI extracts test
                parameters, compares each value against your lab’s printed reference range, builds an
                interactive visual dashboard, and explains every result in everyday language.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 mb-6">
                <button
                  type="button"
                  onClick={onStartAnalyze}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
                >
                  <span>Analyze My Report</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                >
                  Explore Features
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600 pt-2 border-t border-slate-100">
                <span>Want to preview without uploading personal records?</span>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="font-semibold text-sky-700 hover:text-sky-800 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  Try Fictional Sample Report
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex flex-col">
                {!heroImageFailed ? (
                  <img
                    src="/src/assets/images/hero_medical_clarity_1797516842101.jpg"
                    alt="Bright modern clinical consultation desk with medical diagnostics and clean laboratory review workspace"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-64 sm:h-80 lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-64 sm:h-80 lg:h-full bg-gradient-to-br from-slate-100 via-sky-50 to-cyan-50 flex flex-col items-center justify-center p-8 text-center">
                    <FileCheck2 className="w-12 h-12 text-sky-700 mb-3" />
                    <p className="font-semibold text-slate-900">Clear Laboratory Insights</p>
                    <p className="text-sm text-slate-600 mt-1 max-w-xs">
                      Structured extraction, visual range indicators, and multilingual explanations.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grounded capability strip below hero split */}
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-slate-200">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500">Supported Formats</p>
              <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">PDF, JPG, PNG</p>
              <p className="mt-1 text-xs text-slate-600">Up to 10 MB per report upload</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500">Range Indicators</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">Within · Above · Below</p>
              <p className="mt-1 text-xs text-slate-600">Compared strictly to printed lab bounds</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500">Multilingual Access</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">English · తెలుగు · हिन्दी</p>
              <p className="mt-1 text-xs text-slate-600">Preserves medical units and numbers</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <p className="text-xs font-medium text-slate-500">Data Handling</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">Transient Processing</p>
              <p className="mt-1 text-xs text-slate-600">No permanent server file storage</p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="bg-slate-50 border-y border-slate-200 py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-xs font-semibold text-sky-700 mb-2">Core Capabilities</p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
                Built to translate complex laboratory printouts into clarity
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Every number is preserved verbatim alongside plain-language education, visual range
                context, and doctor preparation questions.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mb-5">
                    <FileSearch className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    01. Accurate AI Parameter Extraction
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Upload scanned photos or digital PDFs. Gemini reads test names, measured values,
                    units, and laboratory reference intervals while explicitly flagging any unclear
                    or missing lines as unavailable instead of guessing.
                  </p>
                </div>
                <p className="mt-6 text-xs font-medium text-slate-500">
                  Color-coded & labeled: Within Range (Green) · Above Range (Amber) · Below Range (Blue)
                </p>
              </div>

              <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-700 mb-5">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    02. Easy Explanations & Context
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Understand what each biomarker actually measures, why hydration, fasting, or lab
                    methods matter, and what limitations apply to a single test result.
                  </p>
                </div>
                <p className="mt-6 text-xs font-medium text-slate-500">
                  Non-diagnostic educational guidance
                </p>
              </div>

              <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 mb-5">
                    <BarChart3 className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    03. Visual Insights Dashboard
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Interactive charts show exactly where numeric values sit relative to laboratory
                    reference bounds, grouped cleanly with filterable tables and downloadable PDF
                    summaries.
                  </p>
                </div>
                <p className="mt-6 text-xs font-medium text-slate-500">
                  Dynamically generated from your uploaded report
                </p>
              </div>

              <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-7 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mb-5">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 mb-2">
                    04. Multilingual Explanations & Ask MediLens AI
                  </h3>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Switch explanations seamlessly between English, Telugu (తెలుగు), and Hindi
                    (हिन्दी) while preserving clinical test names and units. Ask follow-up questions
                    directly against your analyzed report in the conversational assistant.
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-2 text-xs font-medium text-slate-500">
                  <MessageSquareText className="w-4 h-4 text-sky-700" />
                  <span>Grounded strictly in your report parameters</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-sky-700 mb-2">Workflow</p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
              How MediLens AI works in three steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t-2 border-slate-900 pt-6">
              <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm mb-3">
                <Upload className="w-4 h-4" />
                <span>Step 01</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">Upload Your Lab Report</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Drag and drop a PDF, JPG, or PNG laboratory report—or load the fictional sample
                report to explore the workspace first.
              </p>
            </div>

            <div className="border-t-2 border-sky-600 pt-6">
              <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm mb-3">
                <BarChart3 className="w-4 h-4" />
                <span>Step 02</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Review Visual Insights & Explanations
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Inspect every extracted test beside its reference range, filter out-of-range values,
                and read simple explanations in English, Telugu, or Hindi.
              </p>
            </div>

            <div className="border-t-2 border-cyan-600 pt-6">
              <div className="flex items-center gap-2 text-sky-700 font-semibold text-sm mb-3">
                <MessageSquareText className="w-4 h-4" />
                <span>Step 03</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">
                Ask Questions & Download Summary
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Chat with Ask MediLens AI to prepare questions for your doctor, then export a
                clean PDF summary to bring to your appointment.
              </p>
            </div>
          </div>
        </section>

        {/* Privacy & Medical Safety Section */}
        <section id="safety" className="bg-slate-900 text-white py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5">
                <div className="inline-flex items-center gap-2 text-sky-300 text-sm font-semibold mb-3">
                  <ShieldCheck className="w-5 h-5" />
                  <span>Privacy & Medical Safety</span>
                </div>
                <h2 className="text-3xl font-bold tracking-tight text-white mb-4" style={{ textWrap: 'balance' }}>
                  Built for clarity, never as a substitute for clinical care
                </h2>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                  Medical laboratory documents are sensitive personal records. MediLens AI is
                  engineered with strict transient processing and conservative clinical boundaries.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <h3 className="font-semibold text-white mb-1.5">No Permanent Report Storage</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Uploaded files are processed in memory and passed transiently for analysis
                    without writing personal reports to disk or logging contents.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <h3 className="font-semibold text-white mb-1.5">No Medical Diagnoses</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Within, above, or below range indicators compare numbers strictly against
                    printed lab thresholds—they do not diagnose conditions.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <h3 className="font-semibold text-white mb-1.5">No Treatment Advice</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    MediLens AI never recommends medications, supplements, or dosage changes. Only
                    your clinician can interpret labs in full context.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-slate-800/80 border border-slate-700">
                  <h3 className="font-semibold text-white mb-1.5">Lab Range Variations</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Reference intervals vary across laboratories, testing instruments, age, and
                    health history. Always review concerning values with a doctor.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-slate-500 max-w-md">
              Educational health literacy tool. Not a medical device. Does not diagnose, treat, or
              replace qualified healthcare professionals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <a href="#features" className="hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900">
              How It Works
            </a>
            <a href="#safety" className="hover:text-slate-900">
              Privacy & Safety
            </a>
            <button
              type="button"
              onClick={onStartAnalyze}
              className="font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
            >
              Analyze My Report
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
