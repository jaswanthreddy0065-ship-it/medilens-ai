import type { ParameterStatus, SupportedLanguage } from '../types/medical';

export interface AppTranslations {
  common: {
    brandName: string;
    english: string;
    telugu: string;
    hindi: string;
    languageLabel: string;
    getStarted: string;
    uploadReport: string;
    analyzeMyReport: string;
    loadSampleDemo: string;
    uploadRealReport: string;
    backToHome: string;
    clearSessionData: string;
    closeNavigation: string;
    openNavigation: string;
    viewArrow: string;
    unavailable: string;
  };
  landing: {
    navHome: string;
    navFeatures: string;
    navHowItWorks: string;
    navAbout: string;
    heroKicker: string;
    heroTitle: string;
    heroSubtitle: string;
    exploreFeatures: string;
    trustLine: string;
    demoPrompt: string;
    trySampleDemo: string;
    heroFallbackTitle: string;
    heroFallbackSubtitle: string;
    stripFormatsLabel: string;
    stripFormatsValue: string;
    stripFormatsSub: string;
    stripRangeLabel: string;
    stripRangeValue: string;
    stripRangeSub: string;
    stripLangLabel: string;
    stripLangValue: string;
    stripLangSub: string;
    stripPrivacyLabel: string;
    stripPrivacyValue: string;
    stripPrivacySub: string;
    featuresKicker: string;
    featuresTitle: string;
    featuresSubtitle: string;
    feat1Title: string;
    feat1Body: string;
    feat1Foot: string;
    feat2Title: string;
    feat2Body: string;
    feat2Foot: string;
    feat3Title: string;
    feat3Body: string;
    feat3Foot: string;
    feat4Title: string;
    feat4Body: string;
    feat4Foot: string;
    feat5Title: string;
    feat5Body: string;
    feat5Foot: string;
    howKicker: string;
    howTitle: string;
    step1Label: string;
    step1Title: string;
    step1Body: string;
    step2Label: string;
    step2Title: string;
    step2Body: string;
    step3Label: string;
    step3Title: string;
    step3Body: string;
    aboutKicker: string;
    aboutTitle: string;
    aboutSubtitle: string;
    aboutCard1Title: string;
    aboutCard1Body: string;
    aboutCard2Title: string;
    aboutCard2Body: string;
    aboutCard3Title: string;
    aboutCard3Body: string;
    aboutCard4Title: string;
    aboutCard4Body: string;
    footerNote: string;
    footerSafety: string;
  };
  workspace: {
    navOverview: string;
    navAnalyzeReport: string;
    navMyReports: string;
    navAssistant: string;
    navSettings: string;
    titleOverview: string;
    titleUpload: string;
    titleReports: string;
    titleAnalysis: string;
    titleChat: string;
    titleSettings: string;
    breadcrumbRoot: string;
    privacyTitle: string;
    privacyBody: string;
    workspaceKicker: string;
    welcomeTitle: string;
    welcomeSubtitle: string;
    openActiveAnalysis: string;
    statReportsLabel: string;
    statReportsSub: string;
    statParametersLabel: string;
    statParametersSub: string;
    statWithinLabel: string;
    statWithinSub: string;
    statOutsideLabel: string;
    statOutsideSub: string;
    recentAnalysesTitle: string;
    recentClearedNote: string;
    noRecentTitle: string;
    noRecentBody: string;
    tryDemoButton: string;
    parametersSuffix: string;
    outsideRangeSuffix: string;
    fictionalDemoTag: string;
    quickActionsTitle: string;
    quickUploadTitle: string;
    quickUploadBody: string;
    quickUploadAction: string;
    quickAnalysisTitle: string;
    quickAnalysisBody: string;
    quickAnalysisOpen: string;
    quickAnalysisEmpty: string;
    quickChatTitle: string;
    quickChatBody: string;
    quickChatAction: string;
    helpfulInfoTitle: string;
    helpfulCard1Title: string;
    helpfulCard1Body: string;
    helpfulCard2Title: string;
    helpfulCard2Body: string;
    helpfulCard3Title: string;
    helpfulCard3Body: string;
    myReportsSubtitle: string;
    openReportButton: string;
    askReportButton: string;
    backToReports: string;
  };
  upload: {
    title: string;
    subtitle: string;
    dropPromptPrefix: string;
    browseFiles: string;
    dropHint: string;
    previewLabel: string;
    pdfDocumentLabel: string;
    analyzeButton: string;
    uploadingButton: string;
    analyzingButton: string;
    progressUploading: string;
    progressAnalyzing: string;
    analyzingSkeletonNote: string;
    successHeading: string;
    successBody: string;
    errorHeading: string;
    errUnsupportedType: string;
    errEmptyFile: string;
    errFileTooLarge: string;
    errMalformedServer: string;
    errGenericUpload: string;
    privacyFootnote: string;
    removeFileAria: string;
  };
  dashboard: {
    emptyTitle: string;
    emptyBody: string;
    uploadLabReport: string;
    demoNoticeTitle: string;
    demoNoticeBody: string;
    translatingBanner: string;
    askMediLensButton: string;
    downloadPdfButton: string;
    kpiTotalTitle: string;
    kpiTotalSub: string;
    kpiWithinSub: string;
    kpiAboveSub: string;
    kpiBelowSub: string;
    chartRangeTitle: string;
    chartRangeSubtitle: string;
    legendWithin: string;
    legendAbove: string;
    legendBelow: string;
    tooltipMeasured: string;
    tooltipRefRange: string;
    chartUpperLimit: string;
    chartNoNumeric: string;
    chartStatusTitle: string;
    chartStatusSubtitle: string;
    chartStatusTooltipUnit: string;
    chartStatusCountLabel: string;
    chartStatusFootnote: string;
    summaryTitle: string;
    keyObservationsTitle: string;
    questionsTitle: string;
    caveatsTitle: string;
    paramsTitle: string;
    showingCount: (shown: number, total: number) => string;
    searchPlaceholder: string;
    filterAll: string;
    filterWithin: string;
    filterAbove: string;
    filterBelow: string;
    filterUnavailable: string;
    noFilterMatches: string;
    measuredValueLabel: string;
    refRangeLabel: string;
    contextLabel: string;
    confidenceLabel: string;
    confidenceClear: string;
    confidenceUncertain: string;
    askAboutTest: string;
    askAboutPrompt: (testName: string, measured: string, unit: string) => string;
    tableTestName: string;
    tableMeasured: string;
    tableRefRange: string;
    tableClassification: string;
    tableExplanation: string;
    disclaimerPrefix: string;
    statusLabels: Record<ParameterStatus, string>;
  };
  chat: {
    emptyTitle: string;
    emptyBody: string;
    headerTitle: string;
    contextPrefix: string;
    demoTag: string;
    clearChat: string;
    safetyNotice: string;
    starterTitle: string;
    starterSubtitle: string;
    loadingMessage: string;
    errorPrefix: string;
    inputPlaceholder: string;
    sendButton: string;
    buildSuggestions: (focusTestName: string) => string[];
  };
  settings: {
    headerTitle: string;
    headerSubtitle: string;
    languageTitle: string;
    languageBody: string;
    enDesc: string;
    teDesc: string;
    hiDesc: string;
    appPrefsTitle: string;
    appPrefsBody: string;
    defaultViewLabel: string;
    defaultViewDesc: string;
    viewCards: string;
    viewTable: string;
    showTipsLabel: string;
    showTipsDesc: string;
    privacyTitle: string;
    privacyBody: string;
    privacy1Title: string;
    privacy1Body: string;
    privacy2Title: string;
    privacy2Body: string;
    privacy3Title: string;
    privacy3Body: string;
    sessionTitle: string;
    sessionBody: string;
    sessionEmptyNote: string;
    sessionClearedNotice: string;
  };
  errors: {
    temporary_rate_limit: string;
    daily_quota_exhausted: string;
    invalid_api_key: string;
    model_unavailable: string;
    network_failure: string;
    no_lab_parameters: string;
    malformed_response: string;
    unknown_upstream: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, AppTranslations> = {
  en: {
    common: {
      brandName: 'MediLens AI',
      english: 'English',
      telugu: 'తెలుగు',
      hindi: 'हिन्दी',
      languageLabel: 'Language',
      getStarted: 'Get Started',
      uploadReport: 'Upload Report',
      analyzeMyReport: 'Analyze My Report',
      loadSampleDemo: 'Load Sample Demo Report',
      uploadRealReport: 'Upload Real Report',
      backToHome: 'Back to Home',
      clearSessionData: 'Clear Session Data',
      closeNavigation: 'Close navigation',
      openNavigation: 'Open navigation menu',
      viewArrow: 'View →',
      unavailable: 'Unavailable',
    },
    landing: {
      navHome: 'Home',
      navFeatures: 'Features',
      navHowItWorks: 'How It Works',
      navAbout: 'About',
      heroKicker: 'Clinical Report Intelligence · English, Telugu & Hindi',
      heroTitle: 'Your Health Reports, Made Understandable.',
      heroSubtitle:
        'Turn complex laboratory reports into clear, meaningful insights with AI.',
      exploreFeatures: 'Explore Features',
      trustLine:
        'Transient in-memory processing · No permanent report storage · Educational guidance only',
      demoPrompt: 'Want to preview the workspace before uploading a report?',
      trySampleDemo: 'Try Fictional Sample Report',
      heroFallbackTitle: 'Abstract AI Medical Report Clarity',
      heroFallbackSubtitle:
        'Structured parameter extraction, visual reference ranges, and multilingual guidance.',
      stripFormatsLabel: 'Accepted Formats',
      stripFormatsValue: 'PDF, JPG, PNG',
      stripFormatsSub: 'Up to 10 MB per medical report',
      stripRangeLabel: 'Range Comparison',
      stripRangeValue: 'Within · Above · Below',
      stripRangeSub: 'Benchmarked strictly to printed lab limits',
      stripLangLabel: 'Languages',
      stripLangValue: 'English · తెలుగు · हिन्दी',
      stripLangSub: 'Original units and values always preserved',
      stripPrivacyLabel: 'Privacy Architecture',
      stripPrivacyValue: 'Session-Only Memory',
      stripPrivacySub: 'Zero permanent file storage or logging',
      featuresKicker: 'Platform Capabilities',
      featuresTitle: 'Built to bring structure and calm clarity to every lab printout',
      featuresSubtitle:
        'MediLens AI pairs multimodal extraction with visual range charts, multilingual explanations, and a report-grounded assistant.',
      feat1Title: '01. Smart Report Analysis',
      feat1Body:
        'Upload digital PDFs or clear JPG/PNG photos. MediLens AI extracts test names, measured values, units, and printed reference intervals while flagging unreadable fields instead of guessing.',
      feat1Foot: 'Preserves original clinical units, dates, and reference bounds',
      feat2Title: '02. Simple Medical Explanations',
      feat2Body:
        'Read everyday explanations of what each biomarker measures, what hydration or fasting factors affect it, and which discussion questions to bring to your clinician.',
      feat2Foot: 'Non-diagnostic health literacy education',
      feat3Title: '03. Visual Health Insights',
      feat3Body:
        'Interactive Recharts visualizations show where numeric test values sit inside or outside printed laboratory intervals, alongside filterable tables and downloadable PDF summaries.',
      feat3Foot: 'Labeled with explicit icons and status text',
      feat4Title: '04. Multilingual Support',
      feat4Body:
        'Switch seamlessly between English, Telugu (తెలుగు), and Hindi (हिन्दी) across the entire interface, explanations, and exported PDF summaries.',
      feat4Foot: 'Context-aware medical translation',
      feat5Title: '05. AI Report Assistant',
      feat5Body:
        'Ask follow-up questions in Ask MediLens AI grounded directly in your uploaded report parameters, reference intervals, and preferred language.',
      feat5Foot: 'Answers strictly from your active report',
      howKicker: 'Workflow',
      howTitle: 'From laboratory printout to clear insight in three steps',
      step1Label: 'Step 01',
      step1Title: 'Upload Your Report',
      step1Body:
        'Drag and drop a PDF, JPG, or PNG laboratory document—or load the fictional sample demonstration report to inspect the interface.',
      step2Label: 'Step 02',
      step2Title: 'Explore Visual Analysis',
      step2Body:
        'Review extracted biomarker cards, normalized reference-range charts, and plain-language explanations in English, Telugu, or Hindi.',
      step3Label: 'Step 03',
      step3Title: 'Ask Questions & Export PDF',
      step3Body:
        'Chat with the AI Assistant to prepare focused questions for your doctor, and export a clean multilingual PDF summary.',
      aboutKicker: 'About & Medical Safety',
      aboutTitle: 'Designed for patient understanding, built with strict clinical boundaries',
      aboutSubtitle:
        'Laboratory documents contain sensitive health data. MediLens AI keeps processing transient in memory and clearly separates educational clarity from medical diagnosis.',
      aboutCard1Title: 'No Permanent Report Storage',
      aboutCard1Body:
        'Uploaded files are processed in memory and passed transiently for analysis without writing personal reports to disk or logging contents.',
      aboutCard2Title: 'No Medical Diagnoses',
      aboutCard2Body:
        'Within, above, and below range flags reflect numerical comparison against printed lab bounds only—never a clinical diagnosis.',
      aboutCard3Title: 'No Treatment Advice',
      aboutCard3Body:
        'MediLens AI never recommends medications, supplements, or dosage changes. Only qualified clinicians can interpret labs in full context.',
      aboutCard4Title: 'Reference Range Context',
      aboutCard4Body:
        'Intervals differ across laboratories, equipment, age, and medical history. Always confirm abnormal or concerning values with your doctor.',
      footerNote:
        'Educational health literacy platform. Not a medical device. Does not diagnose, treat, or replace qualified healthcare professionals.',
      footerSafety: 'About & Safety',
    },
    workspace: {
      navOverview: 'Overview',
      navAnalyzeReport: 'Analyze Report',
      navMyReports: 'My Reports',
      navAssistant: 'AI Assistant',
      navSettings: 'Settings',
      titleOverview: 'Overview',
      titleUpload: 'Analyze Report',
      titleReports: 'My Reports',
      titleAnalysis: 'Analysis Dashboard',
      titleChat: 'AI Assistant',
      titleSettings: 'Settings',
      breadcrumbRoot: 'MediLens AI',
      privacyTitle: 'Session-Only Privacy',
      privacyBody: 'Reports stay strictly in active session memory and are cleared when you exit.',
      workspaceKicker: 'Patient Health Workspace',
      welcomeTitle: 'Welcome back. Review and understand your lab results.',
      welcomeSubtitle:
        'Upload a PDF, JPG, or PNG report below, inspect visual reference ranges, or ask questions in English, Telugu, or Hindi.',
      openActiveAnalysis: 'Open Active Analysis',
      statReportsLabel: 'Session Reports',
      statReportsSub: 'Active in memory',
      statParametersLabel: 'Parameters Extracted',
      statParametersSub: 'Across analyzed reports',
      statWithinLabel: 'Within Reference Range',
      statWithinSub: 'Inside printed lab bounds',
      statOutsideLabel: 'Outside Reference Range',
      statOutsideSub: 'Above or below printed bounds',
      recentAnalysesTitle: 'Recent Reports',
      recentClearedNote: 'Transient session memory',
      noRecentTitle: 'No reports analyzed in this session yet',
      noRecentBody: 'Upload a PDF, JPG, or PNG report above or explore the fictional sample report.',
      tryDemoButton: 'Try Sample Demo',
      parametersSuffix: 'parameters',
      outsideRangeSuffix: 'outside range',
      fictionalDemoTag: 'Fictional Demo',
      quickActionsTitle: 'Quick Actions',
      quickUploadTitle: 'Upload & Analyze New Report',
      quickUploadBody: 'Drag and drop a PDF, JPG, or PNG laboratory printout for structured AI extraction.',
      quickUploadAction: 'Go to upload →',
      quickAnalysisTitle: 'Analysis Dashboard',
      quickAnalysisBody: 'Inspect reference-range charts, simple explanations, and export a PDF summary.',
      quickAnalysisOpen: 'Open analysis dashboard →',
      quickAnalysisEmpty: 'View sample or upload →',
      quickChatTitle: 'AI Report Assistant',
      quickChatBody: 'Ask follow-up questions in English, Telugu, or Hindi grounded in your report.',
      quickChatAction: 'Open AI assistant →',
      helpfulInfoTitle: 'Helpful Guide for Reading Lab Reports',
      helpfulCard1Title: 'Reference Ranges Vary by Lab',
      helpfulCard1Body:
        'Each laboratory calibrates its own instruments and intervals. MediLens AI compares numbers strictly against the range printed on your document.',
      helpfulCard2Title: 'Timing & Fasting Matter',
      helpfulCard2Body:
        'Glucose, triglycerides, and hormones like TSH fluctuate depending on fasting duration, hydration, time of day, and recent meals.',
      helpfulCard3Title: 'Prepare for Your Visit',
      helpfulCard3Body:
        'Use the generated Doctor Discussion Questions and PDF summary to have a focused, productive conversation with your clinician.',
      myReportsSubtitle:
        'All medical reports analyzed during this browser session appear here. Select any report to open its full visual dashboard.',
      openReportButton: 'Open Analysis',
      askReportButton: 'Ask AI',
      backToReports: 'All Reports',
    },
    upload: {
      title: 'Upload Medical Laboratory Report',
      subtitle: 'Accepted formats: PDF, JPG, PNG (max 10 MB). Processed transiently in memory.',
      dropPromptPrefix: 'Drag and drop your lab report here, or',
      browseFiles: 'browse files',
      dropHint: 'Digital lab PDFs or clear photos and scans in JPG or PNG format',
      previewLabel: 'File Preview',
      pdfDocumentLabel: 'PDF Laboratory Document',
      analyzeButton: 'Analyze Report',
      uploadingButton: 'Uploading...',
      analyzingButton: 'Analyzing with AI...',
      progressUploading: 'Uploading document securely...',
      progressAnalyzing:
        'Extracting parameters, reference ranges, and simple explanations with Gemini AI...',
      analyzingSkeletonNote: 'Preparing structured parameter cards and reference-range charts...',
      successHeading: 'Report analyzed successfully',
      successBody: 'Opening your interactive Analysis Dashboard...',
      errorHeading: 'Unable to process report',
      errUnsupportedType:
        'Unsupported file format. Please upload a PDF, JPG, or PNG medical report.',
      errEmptyFile: 'The selected file appears empty.',
      errFileTooLarge: 'File is larger than 10 MB. Please upload a smaller PDF or image.',
      errMalformedServer: 'Received an unexpected response from the analysis server.',
      errGenericUpload:
        'Could not analyze this medical report. Please verify the file and try again.',
      privacyFootnote:
        'Files are never stored permanently on disk or logged. Analysis is educational and not a medical diagnosis.',
      removeFileAria: 'Remove selected file',
    },
    dashboard: {
      emptyTitle: 'No Report Selected Yet',
      emptyBody:
        'Upload a medical laboratory report in PDF, JPG, or PNG format to view extracted parameters, reference-range charts, and plain-language explanations, or load the fictional sample demonstration report.',
      uploadLabReport: 'Upload Lab Report',
      demoNoticeTitle: 'Fictional Demonstration Data',
      demoNoticeBody:
        'You are viewing a sample demonstration report. Upload your own PDF, JPG, or PNG laboratory report at any time for real Gemini AI analysis.',
      translatingBanner:
        'Translating explanations into your selected language while preserving medical values and units...',
      askMediLensButton: 'Ask AI Assistant',
      downloadPdfButton: 'Download PDF Summary',
      kpiTotalTitle: 'Extracted Parameters',
      kpiTotalSub: 'Parsed from uploaded report',
      kpiWithinSub: 'Inside stated lab interval',
      kpiAboveSub: 'Higher than upper lab bound',
      kpiBelowSub: 'Lower than lower lab bound',
      chartRangeTitle: 'Measured Values vs. Laboratory Reference Interval',
      chartRangeSubtitle:
        '0% marks the lower lab limit and 100% marks the upper lab limit. Hover any bar for exact units.',
      legendWithin: 'Within',
      legendAbove: 'Above',
      legendBelow: 'Below',
      tooltipMeasured: 'Measured',
      tooltipRefRange: 'Ref Range',
      chartUpperLimit: 'Upper Limit',
      chartNoNumeric: 'No numeric parameters with explicit reference bounds were available to plot.',
      chartStatusTitle: 'Status Distribution',
      chartStatusSubtitle: 'Count of parameters by laboratory range comparison',
      chartStatusTooltipUnit: 'tests',
      chartStatusCountLabel: 'Count',
      chartStatusFootnote:
        'Out-of-range classifications reflect numerical comparison only, not medical diagnoses.',
      summaryTitle: 'Report Overview',
      keyObservationsTitle: 'Important Observations',
      questionsTitle: 'Doctor Discussion Questions',
      caveatsTitle: 'Important Caveats',
      paramsTitle: 'Extracted Parameters & Explanations',
      showingCount: (shown, total) => `Showing ${shown} of ${total} parameters`,
      searchPlaceholder: 'Search test name...',
      filterAll: 'All',
      filterWithin: 'Within',
      filterAbove: 'Above',
      filterBelow: 'Below',
      filterUnavailable: 'Unavailable',
      noFilterMatches: 'No parameters match your current filter or search.',
      measuredValueLabel: 'Measured Value',
      refRangeLabel: 'Lab Reference Range',
      contextLabel: 'Context & limitations',
      confidenceLabel: 'Extraction confidence',
      confidenceClear: 'Clear',
      confidenceUncertain: 'Uncertain',
      askAboutTest: 'Ask about this test →',
      askAboutPrompt: (testName, measured, unit) =>
        `What does my ${testName} result (${measured}${unit ? ' ' + unit : ''}) mean?`,
      tableTestName: 'Test Name',
      tableMeasured: 'Measured Value',
      tableRefRange: 'Reference Range',
      tableClassification: 'Classification',
      tableExplanation: 'Simple Explanation & Context',
      disclaimerPrefix: 'Medical Disclaimer',
      statusLabels: {
        within_range: 'Within Range',
        above_range: 'Above Range',
        below_range: 'Below Range',
        unavailable: 'Unavailable / Uncertain',
      },
    },
    chat: {
      emptyTitle: 'AI Report Assistant',
      emptyBody:
        'Upload a laboratory report or load the fictional sample report first so the assistant can answer questions grounded in your exact test values and reference ranges.',
      headerTitle: 'AI Report Assistant',
      contextPrefix: 'Active Report',
      demoTag: '(Fictional Demo Data)',
      clearChat: 'Clear Chat',
      safetyNotice:
        'Educational assistant only. MediLens AI does not diagnose diseases, prescribe medications, or replace professional medical advice.',
      starterTitle: 'Ask anything about your laboratory report',
      starterSubtitle:
        'Answers stay grounded in your extracted values and printed reference ranges. Try a suggested prompt:',
      loadingMessage: 'Reviewing your report parameters...',
      errorPrefix: 'Unable to respond',
      inputPlaceholder:
        'Ask about a test value, reference range, language preference, or doctor questions...',
      sendButton: 'Send',
      buildSuggestions: (focusTestName) => [
        `What does ${focusTestName} mean?`,
        `Why is ${focusTestName} outside the reference range?`,
        'Explain this report in simple English.',
        'Explain this report in Telugu.',
        'What questions should I ask my doctor?',
      ],
    },
    settings: {
      headerTitle: 'Application Settings',
      headerSubtitle:
        'Manage your preferred medical explanation language, display preferences, and session privacy.',
      languageTitle: 'Explanation & Interface Language',
      languageBody:
        'Switching languages immediately updates the entire interface and translates active report explanations while preserving medical numbers, units, and reference ranges.',
      enDesc: 'Clear, everyday clinical English',
      teDesc: 'సరళమైన, సహజమైన తెలుగు వైద్య వివరణలు',
      hiDesc: 'सरल और स्वाभाविक हिन्दी चिकित्सा व्याख्या',
      appPrefsTitle: 'Display & Reading Preferences',
      appPrefsBody: 'Customize how analyzed parameters appear in your Analysis Dashboard.',
      defaultViewLabel: 'Default Parameter Layout',
      defaultViewDesc: 'Choose between visual parameter cards or a compact comparison table.',
      viewCards: 'Cards',
      viewTable: 'Table',
      showTipsLabel: 'Show Context & Limitations on Cards',
      showTipsDesc:
        'Display fasting, hydration, and laboratory variation notes beneath each test explanation.',
      privacyTitle: 'Privacy & Data Handling Guarantees',
      privacyBody: 'Built from the ground up for transient, privacy-respecting health literacy.',
      privacy1Title: 'Zero Permanent File Storage',
      privacy1Body:
        'Uploaded PDFs and images are processed in server memory only and are never saved to disk or external databases.',
      privacy2Title: 'API Key Isolation',
      privacy2Body:
        'Gemini API credentials stay strictly on the backend server and are never exposed to the browser.',
      privacy3Title: 'No Patient Data Logging',
      privacy3Body:
        'Laboratory values and patient details are excluded from server logs and session data clears automatically on exit.',
      sessionTitle: 'Active Session Management',
      sessionBody:
        'Remove all uploaded reports, cached translations, and assistant conversations from current browser memory.',
      sessionEmptyNote: 'No active reports or chat history in memory right now.',
      sessionClearedNotice: 'Active session data has been cleared from browser memory.',
    },
    errors: {
      temporary_rate_limit: 'Temporary rate limit reached. Please wait a moment and retry.',
      daily_quota_exhausted: 'Daily API quota has been reached. Please try again later.',
      invalid_api_key: 'Invalid API key: Check API configuration in Settings > Secrets.',
      model_unavailable: 'Model unavailable: Select a supported Gemini model.',
      network_failure: 'Network failure: Check your connection and try again.',
      no_lab_parameters:
        'No readable laboratory test parameters were detected in this file. Please upload a clearer PDF, JPG, or PNG image.',
      malformed_response:
        'The AI response could not be validated into structured lab parameters. Please try again.',
      unknown_upstream: 'Unable to complete the AI request right now. Please retry in a moment.',
    },
  },
  te: {
    common: {
      brandName: 'MediLens AI',
      english: 'English',
      telugu: 'తెలుగు',
      hindi: 'हिन्दी',
      languageLabel: 'భాష',
      getStarted: 'ప్రారంభించండి',
      uploadReport: 'నివేదిక అప్‌లోడ్',
      analyzeMyReport: 'నా నివేదికను విశ్లేషించు',
      loadSampleDemo: 'నమూనా నివేదిక చూడండి',
      uploadRealReport: 'నిజమైన నివేదిక అప్‌లోడ్ చేయండి',
      backToHome: 'హోమ్ పేజీకి వెళ్ళండి',
      clearSessionData: 'సెషన్ డేటా క్లియర్ చేయండి',
      closeNavigation: 'మెనూ మూసివేయండి',
      openNavigation: 'మెనూ తెరవండి',
      viewArrow: 'చూడండి →',
      unavailable: 'అందుబాటులో లేదు',
    },
    landing: {
      navHome: 'హోమ్',
      navFeatures: 'ఫీచర్లు',
      navHowItWorks: 'ఎలా పనిచేస్తుంది',
      navAbout: 'గురించి',
      heroKicker: 'ప్రయోగశాల నివేదిక విశ్లేషణ · English, తెలుగు & हिन्दी',
      heroTitle: 'మీ ఆరోగ్య నివేదికలు, ఇప్పుడు స్పష్టంగా అర్థమయ్యేలా.',
      heroSubtitle:
        'సంక్లిష్టమైన ప్రయోగశాల నివేదికలను AI సహాయంతో స్పష్టమైన, అర్థవంతమైన సమాచారంగా మార్చుకోండి.',
      exploreFeatures: 'ఫీచర్లు చూడండి',
      trustLine:
        'తాత్కాలిక మెమరీ ప్రాసెసింగ్ · శాశ్వత ఫైల్ నిల్వ లేదు · విద్యాపరమైన అవగాహన మాత్రమే',
      demoPrompt: 'వ్యక్తిగత నివేదిక అప్‌లోడ్ చేయకముందే డ్యాష్‌బోర్డ్‌ను చూడాలనుకుంటున్నారా?',
      trySampleDemo: 'నమూనా కల్పిత నివేదిక చూడండి',
      heroFallbackTitle: 'స్పష్టమైన AI వైద్య నివేదిక విశ్లేషణ',
      heroFallbackSubtitle:
        'పరీక్ష విలువల సేకరణ, రిఫరెన్స్ పరిధి గ్రాఫ్‌లు మరియు బహుభాషా వివరణలు.',
      stripFormatsLabel: 'అనుమతించబడిన ఫార్మాట్లు',
      stripFormatsValue: 'PDF, JPG, PNG',
      stripFormatsSub: 'ప్రతి నివేదికకు గరిష్టంగా 10 MB',
      stripRangeLabel: 'పరిధి పోలిక',
      stripRangeValue: 'సాధారణం · ఎక్కువ · తక్కువ',
      stripRangeSub: 'ల్యాబ్ రిఫరెన్స్ పరిధితో ఖచ్చితమైన పోలిక',
      stripLangLabel: 'భాషలు',
      stripLangValue: 'English · తెలుగు · हिन्दी',
      stripLangSub: 'అసలు విలువలు మరియు యూనిట్లు మారవు',
      stripPrivacyLabel: 'గోప్యత నిర్మాణం',
      stripPrivacyValue: 'సెషన్-మాత్రమే మెమరీ',
      stripPrivacySub: 'సర్వర్‌లో శాశ్వత ఫైల్ సేవ్ కాదు',
      featuresKicker: 'ప్లాట్‌ఫారమ్ సామర్థ్యాలు',
      featuresTitle: 'ప్రతి ల్యాబ్ నివేదికను స్పష్టంగా అర్థం చేసుకునేలా రూపొందించబడింది',
      featuresSubtitle:
        'MediLens AI ఖచ్చితమైన డేటా సేకరణను దృశ్య చార్టులు, బహుభాషా వివరణలు మరియు AI సహాయకుడితో అందిస్తుంది.',
      feat1Title: '01. స్మార్ట్ నివేదిక విశ్లేషణ',
      feat1Body:
        'డిజిటల్ PDFలు లేదా స్పష్టమైన JPG/PNG ఫోటోలను అప్‌లోడ్ చేయండి. పరీక్ష పేర్లు, కొలిచిన విలువలు, యూనిట్లు మరియు రిఫరెన్స్ పరిధులను సేకరించి స్పష్టంగా లేని వివరాలను ఊహించకుండా చూపుతుంది.',
      feat1Foot: 'అసలు వైద్య యూనిట్లు, తేదీలు మరియు పరిధులు మారవు',
      feat2Title: '02. సరళమైన వైద్య వివరణలు',
      feat2Body:
        'ప్రతి పరీక్ష ఏమి కొలుస్తుందో, ఉపవాసం లేదా నీటి స్థాయి ఫలితాలను ఎలా ప్రభావితం చేస్తాయో మరియు డాక్టర్‌ను అడగవలసిన ప్రశ్నలను సులభమైన తెలుగులో చదవండి.',
      feat2Foot: 'వ్యాధి నిర్ధారణ కాని ఆరోగ్య అవగాహన సమాచారం',
      feat3Title: '03. దృశ్య ఆరోగ్య అంతర్దృష్టులు',
      feat3Body:
        'ఇంటరాక్టివ్ Recharts గ్రాఫ్‌లు మీ విలువలు ల్యాబ్ రిఫరెన్స్ పరిధి లోపల ఉన్నాయా లేదా వెలుపల ఉన్నాయా చూపుతాయి; ఫిల్టర్ చేయగల పట్టికలు మరియు PDF సారాంశం కూడా ఉన్నాయి.',
      feat3Foot: 'స్పష్టమైన ఐకాన్లు మరియు స్థితి లేబుళ్లతో',
      feat4Title: '04. బహుభాషా మద్దతు',
      feat4Body:
        'ఇంటర్‌ఫేస్, వివరణలు మరియు PDF సారాంశాలన్నింటిలో English, తెలుగు మరియు हिन्दी మధ్య తక్షణమే మారండి.',
      feat4Foot: 'సందర్భానుసార సహజ వైద్య అనువాదం',
      feat5Title: '05. AI నివేదిక సహాయకుడు',
      feat5Body:
        'మీ అప్‌లోడ్ చేసిన నివేదిక విలువలు మరియు రిఫరెన్స్ పరిధుల ఆధారంగా Ask MediLens AI తో మీకు నచ్చిన భాషలో సందేహాలు అడగండి.',
      feat5Foot: 'పూర్తిగా మీ యాక్టివ్ నివేదికపై ఆధారితం',
      howKicker: 'పనిచేసే విధానం',
      howTitle: 'మూడు దశల్లో ల్యాబ్ నివేదిక నుండి స్పష్టమైన అవగాహనకు',
      step1Label: 'దశ 01',
      step1Title: 'నివేదికను అప్‌లోడ్ చేయండి',
      step1Body:
        'PDF, JPG లేదా PNG నివేదికను డ్రాగ్ చేసి వదలండి లేదా ఇంటర్‌ఫేస్‌ను చూడటానికి నమూనా కల్పిత నివేదికను తెరవండి.',
      step2Label: 'దశ 02',
      step2Title: 'దృశ్య విశ్లేషణ చూడండి',
      step2Body:
        'సేకరించిన పారామీటర్ కార్డులు, రిఫరెన్స్ పరిధి చార్టులు మరియు తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో సరళమైన వివరణలను పరిశీలించండి.',
      step3Label: 'దశ 03',
      step3Title: 'ప్రశ్నలు అడగండి & PDF డౌన్‌లోడ్ చేయండి',
      step3Body:
        'డాక్టర్‌ను అడగవలసిన ప్రశ్నలను సిద్ధం చేయడానికి AI సహాయకుడితో చాట్ చేయండి మరియు బహుభాషా PDF సారాంశాన్ని డౌన్‌లోడ్ చేయండి.',
      aboutKicker: 'గురించి & వైద్య భద్రత',
      aboutTitle: 'రోగి అవగాహన కోసం రూపొందించబడింది, కఠినమైన వైద్య సరిహద్దులతో',
      aboutSubtitle:
        'ప్రయోగశాల నివేదికలు వ్యక్తిగత గోప్యమైన సమాచారం. MediLens AI డేటాను మెమరీలో మాత్రమే ప్రాసెస్ చేస్తుంది మరియు ఇది వ్యాధి నిర్ధారణ సాధనం కాదు.',
      aboutCard1Title: 'శాశ్వత నిల్వ లేదు',
      aboutCard1Body:
        'అప్‌లోడ్ చేసిన ఫైళ్లు సర్వర్ మెమరీలో మాత్రమే ప్రాసెస్ చేయబడతాయి; డిస్క్‌లో సేవ్ చేయబడవు లేదా లాగ్ చేయబడవు.',
      aboutCard2Title: 'వ్యాధి నిర్ధారణ చేయదు',
      aboutCard2Body:
        'సాధారణం, ఎక్కువ లేదా తక్కువ సూచికలు ల్యాబ్ సంఖ్యలతో పోలిక మాత్రమే; ఇవి ఎప్పుడూ వ్యాధి నిర్ధారణ కావు.',
      aboutCard3Title: 'చికిత్స సలహా ఇవ్వదు',
      aboutCard3Body:
        'MediLens AI మందులు, సప్లిమెంట్లు లేదా మోతాదులను సూచించదు. అర్హత కలిగిన వైద్యులే సరైన సలహా ఇవ్వగలరు.',
      aboutCard4Title: 'రిఫరెన్స్ పరిధి సందర్భం',
      aboutCard4Body:
        'ప్రయోగశాల, యంత్రం, వయస్సు మరియు ఆరోగ్య చరిత్రను బట్టి పరిధులు మారవచ్చు. ఆందోళన కలిగించే విలువలపై డాక్టర్‌ను సంప్రదించండి.',
      footerNote:
        'విద్యాపరమైన ఆరోగ్య అవగాహన వేదిక. ఇది వైద్య పరికరం కాదు; వ్యాధులను నిర్ధారించదు, చికిత్స చేయదు లేదా వైద్యులకు ప్రత్యామ్నాయం కాదు.',
      footerSafety: 'గురించి & భద్రత',
    },
    workspace: {
      navOverview: 'సారాంశం',
      navAnalyzeReport: 'నివేదిక విశ్లేషణ',
      navMyReports: 'నా నివేదికలు',
      navAssistant: 'AI సహాయకుడు',
      navSettings: 'సెట్టింగ్స్',
      titleOverview: 'సారాంశం',
      titleUpload: 'నివేదిక విశ్లేషణ',
      titleReports: 'నా నివేదికలు',
      titleAnalysis: 'విశ్లేషణ డ్యాష్‌బోర్డ్',
      titleChat: 'AI సహాయకుడు',
      titleSettings: 'సెట్టింగ్స్',
      breadcrumbRoot: 'MediLens AI',
      privacyTitle: 'సెషన్-మాత్రమే గోప్యత',
      privacyBody: 'నివేదికలు యాక్టివ్ సెషన్ మెమరీలో మాత్రమే ఉంటాయి; నిష్క్రమించినప్పుడు తొలగించబడతాయి.',
      workspaceKicker: 'ఆరోగ్య నివేదిక వర్క్‌స్పేస్',
      welcomeTitle: 'స్వాగతం. మీ ల్యాబ్ ఫలితాలను స్పష్టంగా సమీక్షించండి.',
      welcomeSubtitle:
        'క్రింద PDF, JPG లేదా PNG నివేదికను అప్‌లోడ్ చేయండి, రిఫరెన్స్ పరిధులను చూడండి లేదా తెలుగులో ప్రశ్నలు అడగండి.',
      openActiveAnalysis: 'ప్రస్తుత విశ్లేషణ చూడండి',
      statReportsLabel: 'సెషన్ నివేదికలు',
      statReportsSub: 'మెమరీలో యాక్టివ్‌గా ఉన్నాయి',
      statParametersLabel: 'సేకరించిన పరీక్షలు',
      statParametersSub: 'విశ్లేషించిన నివేదికల నుండి',
      statWithinLabel: 'సాధారణ పరిధిలో',
      statWithinSub: 'ల్యాబ్ పరిధి లోపల ఉన్నవి',
      statOutsideLabel: 'పరిధి వెలుపల',
      statOutsideSub: 'గరిష్ట లేదా కనిష్ట పరిధి వెలుపల',
      recentAnalysesTitle: 'ఇటీవలి నివేదికలు',
      recentClearedNote: 'తాత్కాలిక సెషన్ మెమరీ',
      noRecentTitle: 'ఈ సెషన్‌లో ఇంకా ఏ నివేదిక విశ్లేషించబడలేదు',
      noRecentBody: 'పై భాగంలో PDF, JPG లేదా PNG నివేదికను అప్‌లోడ్ చేయండి లేదా నమూనా నివేదిక చూడండి.',
      tryDemoButton: 'నమూనా డెమో చూడండి',
      parametersSuffix: 'పరీక్షలు',
      outsideRangeSuffix: 'పరిధి వెలుపల',
      fictionalDemoTag: 'కల్పిత డెమో',
      quickActionsTitle: 'త్వరిత చర్యలు',
      quickUploadTitle: 'కొత్త నివేదిక అప్‌లోడ్ & విశ్లేషణ',
      quickUploadBody: 'PDF, JPG లేదా PNG ల్యాబ్ నివేదికను డ్రాగ్ చేసి వదలండి.',
      quickUploadAction: 'అప్‌లోడ్‌కు వెళ్ళండి →',
      quickAnalysisTitle: 'విశ్లేషణ డ్యాష్‌బోర్డ్',
      quickAnalysisBody:
        'చార్టులు, రిఫరెన్స్ పరిధులు, సరళమైన వివరణలను చూడండి మరియు PDF సారాంశం డౌన్‌లోడ్ చేయండి.',
      quickAnalysisOpen: 'విశ్లేషణ డ్యాష్‌బోర్డ్ తెరవండి →',
      quickAnalysisEmpty: 'నమూనా చూడండి లేదా అప్‌లోడ్ చేయండి →',
      quickChatTitle: 'AI నివేదిక సహాయకుడు',
      quickChatBody:
        'మీ నివేదిక ఆధారంగా తెలుగు, హిందీ లేదా ఇంగ్లీష్‌లో తదుపరి ప్రశ్నలు అడగండి.',
      quickChatAction: 'AI సహాయకుడిని తెరవండి →',
      helpfulInfoTitle: 'ల్యాబ్ నివేదికలను చదవడానికి ఉపయోగకరమైన సమాచారం',
      helpfulCard1Title: 'ప్రయోగశాలను బట్టి పరిధులు మారతాయి',
      helpfulCard1Body:
        'ప్రతి ల్యాబ్ తన యంత్రాలకు అనుగుణంగా రిఫరెన్స్ పరిధులను నిర్ణయిస్తుంది. మీ నివేదికలో ముద్రించిన పరిధులతోనే విలువలు పోల్చబడతాయి.',
      helpfulCard2Title: 'సమయం & ఉపవాసం ప్రభావం',
      helpfulCard2Body:
        'గ్లూకోజ్, ట్రైగ్లిజరైడ్స్ మరియు TSH వంటి పరీక్షలు ఉపవాస సమయం, నీటి స్థాయి మరియు రోజు సమయాన్ని బట్టి మారవచ్చు.',
      helpfulCard3Title: 'డాక్టర్ సందర్శనకు సిద్ధమవ్వండి',
      helpfulCard3Body:
        'విశ్లేషణలోని డాక్టర్ ప్రశ్నలు మరియు PDF సారాంశాన్ని మీ వైద్యునితో చర్చించడానికి ఉపయోగించండి.',
      myReportsSubtitle:
        'ఈ సెషన్‌లో విశ్లేషించిన అన్ని వైద్య నివేదికలు ఇక్కడ కనిపిస్తాయి. పూర్తి డ్యాష్‌బోర్డ్ చూడటానికి ఒక నివేదికను ఎంచుకోండి.',
      openReportButton: 'విశ్లేషణ తెరవండి',
      askReportButton: 'AI ని అడగండి',
      backToReports: 'అన్ని నివేదికలు',
    },
    upload: {
      title: 'వైద్య ప్రయోగశాల నివేదిక అప్‌లోడ్ చేయండి',
      subtitle: 'అనుమతించబడిన ఫార్మాట్లు: PDF, JPG, PNG (గరిష్టంగా 10 MB). మెమరీలో మాత్రమే ప్రాసెస్ అవుతుంది.',
      dropPromptPrefix: 'మీ ల్యాబ్ నివేదికను ఇక్కడ డ్రాగ్ చేసి వదలండి, లేదా',
      browseFiles: 'ఫైల్ ఎంచుకోండి',
      dropHint: 'డిజిటల్ ల్యాబ్ PDFలు లేదా స్పష్టమైన JPG / PNG ఫోటోలు',
      previewLabel: 'ఫైల్ ప్రివ్యూ',
      pdfDocumentLabel: 'PDF ప్రయోగశాల పత్రం',
      analyzeButton: 'నివేదికను విశ్లేషించు',
      uploadingButton: 'అప్‌లోడ్ అవుతోంది...',
      analyzingButton: 'AI తో విశ్లేషిస్తోంది...',
      progressUploading: 'నివేదికను సురక్షితంగా అప్‌లోడ్ చేస్తోంది...',
      progressAnalyzing:
        'Gemini AI తో పరీక్షా విలువలు, రిఫరెన్స్ పరిధులు మరియు వివరణలను సేకరిస్తోంది...',
      analyzingSkeletonNote: 'పారామీటర్ కార్డులు మరియు రిఫరెన్స్ పరిధి గ్రాఫ్‌లు సిద్ధమవుతున్నాయి...',
      successHeading: 'నివేదిక విశ్లేషణ పూర్తయింది',
      successBody: 'మీ విశ్లేషణ డ్యాష్‌బోర్డ్ తెరవబడుతోంది...',
      errorHeading: 'నివేదికను ప్రాసెస్ చేయలేకపోయాము',
      errUnsupportedType:
        'మద్దతు లేని ఫైల్ ఫార్మాట్. దయచేసి PDF, JPG లేదా PNG వైద్య నివేదికను అప్‌లోడ్ చేయండి.',
      errEmptyFile: 'ఎంచుకున్న ఫైల్ ఖాళీగా ఉన్నట్లు ఉంది.',
      errFileTooLarge: 'ఫైల్ పరిమాణం 10 MB కంటే ఎక్కువగా ఉంది. దయచేసి చిన్న ఫైల్‌ను ఎంచుకోండి.',
      errMalformedServer: 'విశ్లేషణ సర్వర్ నుండి ఊహించని ప్రతిస్పందన వచ్చింది.',
      errGenericUpload:
        'ఈ వైద్య నివేదికను విశ్లేషించలేకపోయాము. దయచేసి ఫైల్‌ను పరిశీలించి మళ్లీ ప్రయత్నించండి.',
      privacyFootnote:
        'ఫైళ్లు డిస్క్‌లో శాశ్వతంగా సేవ్ చేయబడవు లేదా లాగ్ చేయబడవు. ఇది విద్యాపరమైన సమాచారం మాత్రమే, వైద్య నిర్ధారణ కాదు.',
      removeFileAria: 'ఎంచుకున్న ఫైల్‌ను తొలగించండి',
    },
    dashboard: {
      emptyTitle: 'ఇంకా ఏ నివేదిక ఎంచుకోబడలేదు',
      emptyBody:
        'సేకరించిన విలువలు, రిఫరెన్స్ పరిధి గ్రాఫ్‌లు మరియు సరళమైన వివరణలను చూడటానికి PDF, JPG లేదా PNG నివేదికను అప్‌లోడ్ చేయండి లేదా నమూనా నివేదికను తెరవండి.',
      uploadLabReport: 'ల్యాబ్ నివేదిక అప్‌లోడ్ చేయండి',
      demoNoticeTitle: 'కల్పిత ప్రదర్శన డేటా',
      demoNoticeBody:
        'మీరు ప్రస్తుతం నమూనా నివేదికను చూస్తున్నారు. నిజమైన Gemini AI విశ్లేషణ కోసం మీ స్వంత PDF, JPG లేదా PNG నివేదికను అప్‌లోడ్ చేయవచ్చు.',
      translatingBanner:
        'వైద్య విలువలు మరియు యూనిట్లను మార్చకుండా వివరణలను తెలుగులోకి అనువదిస్తోంది...',
      askMediLensButton: 'AI సహాయకుడిని అడగండి',
      downloadPdfButton: 'PDF సారాంశం డౌన్‌లోడ్',
      kpiTotalTitle: 'సేకరించిన పరీక్షలు',
      kpiTotalSub: 'నివేదిక నుండి చదివినవి',
      kpiWithinSub: 'ల్యాబ్ పరిధి లోపల ఉన్నవి',
      kpiAboveSub: 'ల్యాబ్ గరిష్ట పరిధి కంటే ఎక్కువ',
      kpiBelowSub: 'ల్యాబ్ కనిష్ట పరిధి కంటే తక్కువ',
      chartRangeTitle: 'కొలిచిన విలువలు vs. ప్రయోగశాల రిఫరెన్స్ పరిధి',
      chartRangeSubtitle:
        '0% కనిష్ట పరిధిని మరియు 100% గరిష్ట పరిధిని సూచిస్తుంది. ఖచ్చితమైన యూనిట్ల కోసం బార్‌పై హోవర్ చేయండి.',
      legendWithin: 'పరిధిలో',
      legendAbove: 'ఎక్కువ',
      legendBelow: 'తక్కువ',
      tooltipMeasured: 'కొలిచిన విలువ',
      tooltipRefRange: 'రిఫరెన్స్ పరిధి',
      chartUpperLimit: 'గరిష్ట పరిధి',
      chartNoNumeric: 'గ్రాఫ్ చూపించడానికి స్పష్టమైన సంఖ్యాత్మక రిఫరెన్స్ పరిధులు అందుబాటులో లేవు.',
      chartStatusTitle: 'స్థితి పంపిణీ',
      chartStatusSubtitle: 'ప్రయోగశాల పరిధి పోలిక ప్రకారం పరీక్షల సంఖ్య',
      chartStatusTooltipUnit: 'పరీక్షలు',
      chartStatusCountLabel: 'సంఖ్య',
      chartStatusFootnote:
        'పరిధి వెలుపలి సూచికలు సంఖ్యల పోలిక మాత్రమే; వైద్య నిర్ధారణలు కావు.',
      summaryTitle: 'నివేదిక సారాంశం',
      keyObservationsTitle: 'ముఖ్యమైన పరిశీలనలు',
      questionsTitle: 'డాక్టర్‌తో చర్చించవలసిన ప్రశ్నలు',
      caveatsTitle: 'ముఖ్య గమనికలు',
      paramsTitle: 'సేకరించిన పారామీటర్లు మరియు వివరణలు',
      showingCount: (shown, total) => `${total} పరీక్షలలో ${shown} చూపించబడుతున్నాయి`,
      searchPlaceholder: 'పరీక్ష పేరు వెతకండి...',
      filterAll: 'అన్నీ',
      filterWithin: 'పరిధిలో',
      filterAbove: 'ఎక్కువ',
      filterBelow: 'తక్కువ',
      filterUnavailable: 'అందుబాటులో లేదు',
      noFilterMatches: 'మీ ప్రస్తుత ఫిల్టర్ లేదా శోధనకు సరిపోయే పరీక్షలు లేవు.',
      measuredValueLabel: 'కొలిచిన విలువ',
      refRangeLabel: 'ల్యాబ్ రిఫరెన్స్ పరిధి',
      contextLabel: 'సందర్భం మరియు పరిమితులు',
      confidenceLabel: 'సేకరణ స్పష్టత',
      confidenceClear: 'స్పష్టంగా ఉంది',
      confidenceUncertain: 'అనిశ్చితం',
      askAboutTest: 'ఈ పరీక్ష గురించి అడగండి →',
      askAboutPrompt: (testName, measured, unit) =>
        `నా ${testName} ఫలితం (${measured}${unit ? ' ' + unit : ''}) అర్థం ఏమిటి?`,
      tableTestName: 'పరీక్ష పేరు',
      tableMeasured: 'కొలిచిన విలువ',
      tableRefRange: 'రిఫరెన్స్ పరిధి',
      tableClassification: 'వర్గీకరణ',
      tableExplanation: 'సరళమైన వివరణ & సందర్భం',
      disclaimerPrefix: 'వైద్య నిరాకరణ',
      statusLabels: {
        within_range: 'సాధారణ పరిధిలో',
        above_range: 'పరిధి కంటే ఎక్కువ',
        below_range: 'పరిధి కంటే తక్కువ',
        unavailable: 'అందుబాటులో లేదు',
      },
    },
    chat: {
      emptyTitle: 'AI నివేదిక సహాయకుడు',
      emptyBody:
        'మీ ఖచ్చితమైన పరీక్ష విలువలు మరియు రిఫరెన్స్ పరిధుల ఆధారంగా సమాధానాలు పొందడానికి ముందుగా ల్యాబ్ నివేదికను అప్‌లోడ్ చేయండి లేదా నమూనా నివేదికను తెరవండి.',
      headerTitle: 'AI నివేదిక సహాయకుడు',
      contextPrefix: 'యాక్టివ్ నివేదిక',
      demoTag: '(కల్పిత డెమో డేటా)',
      clearChat: 'చాట్ క్లియర్ చేయండి',
      safetyNotice:
        'విద్యాపరమైన సహాయకుడు మాత్రమే. MediLens AI వ్యాధులను నిర్ధారించదు, మందులను సూచించదు మరియు వైద్యుని సలహాకు ప్రత్యామ్నాయం కాదు.',
      starterTitle: 'మీ ప్రయోగశాల నివేదిక గురించి ఏదైనా అడగండి',
      starterSubtitle:
        'సమాధానాలు మీ నివేదిక విలువలు మరియు రిఫరెన్స్ పరిధులపై ఆధారపడి ఉంటాయి. క్రింది సూచనలలో ఒకదాన్ని ప్రయత్నించండి:',
      loadingMessage: 'మీ నివేదిక వివరాలను పరిశీలిస్తోంది...',
      errorPrefix: 'సమాధానం ఇవ్వలేకపోయాము',
      inputPlaceholder:
        'పరీక్ష విలువ, రిఫరెన్స్ పరిధి లేదా డాక్టర్‌ను అడిగే ప్రశ్నల గురించి తెలుగులో అడగండి...',
      sendButton: 'పంపండి',
      buildSuggestions: (focusTestName) => [
        `${focusTestName} అంటే ఏమిటి?`,
        `${focusTestName} విలువ రిఫరెన్స్ పరిధి వెలుపల ఎందుకు ఉంది?`,
        'ఈ నివేదికను సరళమైన తెలుగులో వివరించండి.',
        'దీనిని సరళమైన ఇంగ్లీష్‌లో వివరించండి.',
        'నా డాక్టర్‌ను నేను ఏ ప్రశ్నలు అడగాలి?',
      ],
    },
    settings: {
      headerTitle: 'అప్లికేషన్ సెట్టింగ్స్',
      headerSubtitle:
        'మీ వైద్య వివరణల భాష, ప్రదర్శన ప్రాధాన్యతలు మరియు సెషన్ గోప్యతను నిర్వహించండి.',
      languageTitle: 'వివరణ & ఇంటర్‌ఫేస్ భాష',
      languageBody:
        'భాషను మార్చిన వెంటనే మొత్తం ఇంటర్‌ఫేస్ మరియు యాక్టివ్ నివేదిక వివరణలు మారతాయి; వైద్య సంఖ్యలు, యూనిట్లు మరియు రిఫరెన్స్ పరిధులు మారవు.',
      enDesc: 'స్పష్టమైన, సులభమైన ఇంగ్లీష్ వైద్య వివరణలు',
      teDesc: 'సహజమైన, గ్రామాటికల్ తెలుగు వైద్య వివరణలు',
      hiDesc: 'సరళమైన, సహజమైన హిందీ వైద్య వివరణలు',
      appPrefsTitle: 'ప్రదర్శన ప్రాధాన్యతలు',
      appPrefsBody: 'విశ్లేషణ డ్యాష్‌బోర్డ్‌లో పారామీటర్లు ఎలా కనిపించాలో ఎంచుకోండి.',
      defaultViewLabel: 'డిఫాల్ట్ పారామీటర్ లేఅవుట్',
      defaultViewDesc: 'దృశ్య కార్డులు లేదా పట్టిక వీక్షణ మధ్య ఎంచుకోండి.',
      viewCards: 'కార్డులు',
      viewTable: 'పట్టిక',
      showTipsLabel: 'కార్డులపై సందర్భం & పరిమితులు చూపించు',
      showTipsDesc: 'ప్రతి పరీక్ష వివరణ క్రింద ఉపవాసం మరియు ల్యాబ్ వ్యత్యాస గమనికలను చూపండి.',
      privacyTitle: 'గోప్యత & డేటా భద్రత హామీలు',
      privacyBody: 'తాత్కాలిక, గోప్యతను గౌరవించే ఆరోగ్య అవగాహన కోసం రూపొందించబడింది.',
      privacy1Title: 'శాశ్వత ఫైల్ నిల్వ లేదు',
      privacy1Body:
        'అప్‌లోడ్ చేసిన PDFలు మరియు చిత్రాలు సర్వర్ మెమరీలో మాత్రమే ప్రాసెస్ అవుతాయి; డిస్క్‌లో సేవ్ చేయబడవు.',
      privacy2Title: 'API కీ భద్రత',
      privacy2Body:
        'Gemini API ఆధారాలు బ్యాకెండ్ సర్వర్‌లో మాత్రమే ఉంటాయి; బ్రౌజర్‌లో ఎప్పుడూ కనిపించవు.',
      privacy3Title: 'రోగి డేటా లాగింగ్ లేదు',
      privacy3Body:
        'పరీక్ష విలువలు మరియు వ్యక్తిగత వివరాలు సర్వర్ లాగ్‌లలో నమోదు చేయబడవు మరియు నిష్క్రమించినప్పుడు తొలగించబడతాయి.',
      sessionTitle: 'యాక్టివ్ సెషన్ నిర్వహణ',
      sessionBody:
        'ప్రస్తుత బ్రౌజర్ మెమరీ నుండి అప్‌లోడ్ చేసిన నివేదికలు, అనువాదాలు మరియు చాట్ సంభాషణలను తొలగించండి.',
      sessionEmptyNote: 'ప్రస్తుతం మెమరీలో యాక్టివ్ నివేదికలు లేదా చాట్ చరిత్ర లేదు.',
      sessionClearedNotice: 'యాక్టివ్ సెషన్ డేటా బ్రౌజర్ మెమరీ నుండి తొలగించబడింది.',
    },
    errors: {
      temporary_rate_limit: 'తాత్కాలిక రేట్ పరిమితి చేరింది. దయచేసి కొద్దిసేపు ఆగి మళ్లీ ప్రయత్నించండి.',
      daily_quota_exhausted: 'రోజువారీ API కోటా పూర్తయింది. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.',
      invalid_api_key: 'చెల్లని API కీ: Settings > Secrets లో GEMINI_API_KEY తనిఖీ చేయండి.',
      model_unavailable: 'మోడల్ అందుబాటులో లేదు: మద్దతు ఉన్న Gemini మోడల్ ఎంచుకోండి.',
      network_failure: 'నెట్‌వర్క్ లోపం: దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      no_lab_parameters:
        'ఈ ఫైల్‌లో చదవగలిగే ప్రయోగశాల పరీక్ష విలువలు కనిపించలేదు. దయచేసి స్పష్టమైన PDF, JPG లేదా PNG నివేదికను అప్‌లోడ్ చేయండి.',
      malformed_response:
        'AI ప్రతిస్పందనను పరీక్షా విలువలుగా ధృవీకరించలేకపోయాము. దయచేసి స్పష్టమైన ఫైల్‌తో మళ్లీ ప్రయత్నించండి.',
      unknown_upstream: 'ప్రస్తుతం AI విశ్లేషణ పూర్తి చేయలేకపోయాము. దయచేసి కొద్దిసేపట్లో మళ్లీ ప్రయత్నించండి.',
    },
  },
  hi: {
    common: {
      brandName: 'MediLens AI',
      english: 'English',
      telugu: 'తెలుగు',
      hindi: 'हिन्दी',
      languageLabel: 'भाषा',
      getStarted: 'शुरू करें',
      uploadReport: 'रिपोर्ट अपलोड करें',
      analyzeMyReport: 'मेरी रिपोर्ट जांचें',
      loadSampleDemo: 'नमूना रिपोर्ट देखें',
      uploadRealReport: 'असली रिपोर्ट अपलोड करें',
      backToHome: 'होम पेज पर जाएं',
      clearSessionData: 'सेशन डेटा साफ़ करें',
      closeNavigation: 'मेनू बंद करें',
      openNavigation: 'मेनू खोलें',
      viewArrow: 'देखें →',
      unavailable: 'अनुपलब्ध',
    },
    landing: {
      navHome: 'होम',
      navFeatures: 'विशेषताएँ',
      navHowItWorks: 'कार्यप्रणाली',
      navAbout: 'परिचय',
      heroKicker: 'प्रयोगशाला रिपोर्ट विश्लेषण · English, తెలుగు & हिन्दी',
      heroTitle: 'आपकी स्वास्थ्य रिपोर्ट, अब बिल्कुल आसानी से समझें।',
      heroSubtitle:
        'AI की सहायता से जटिल प्रयोगशाला रिपोर्ट को स्पष्ट और सार्थक जानकारी में बदलें।',
      exploreFeatures: 'विशेषताएँ देखें',
      trustLine:
        'अस्थायी मेमोरी प्रोसेसिंग · कोई स्थायी फ़ाइल भंडारण नहीं · केवल शैक्षिक जानकारी',
      demoPrompt: 'अपनी रिपोर्ट अपलोड करने से पहले वर्कस्पेस देखना चाहते हैं?',
      trySampleDemo: 'काल्पनिक नमूना रिपोर्ट देखें',
      heroFallbackTitle: 'स्पष्ट AI मेडिकल रिपोर्ट विश्लेषण',
      heroFallbackSubtitle:
        'व्यवस्थित डेटा निष्कर्षण, संदर्भ सीमा चार्ट और बहुभाषी व्याख्या।',
      stripFormatsLabel: 'स्वीकृत प्रारूप',
      stripFormatsValue: 'PDF, JPG, PNG',
      stripFormatsSub: 'प्रति रिपोर्ट अधिकतम 10 MB',
      stripRangeLabel: 'सीमा तुलना',
      stripRangeValue: 'सामान्य · अधिक · कम',
      stripRangeSub: 'लैब की छपी सीमाओं से सटीक तुलना',
      stripLangLabel: 'भाषाएँ',
      stripLangValue: 'English · తెలుగు · हिन्दी',
      stripLangSub: 'मूल मान और इकाइयाँ हमेशा अपरिवर्तित',
      stripPrivacyLabel: 'गोपनीयता संरचना',
      stripPrivacyValue: 'केवल सेशन मेमोरी',
      stripPrivacySub: 'सर्वर पर स्थायी भंडारण या लॉगिंग नहीं',
      featuresKicker: 'प्लेटफ़ॉर्म क्षमताएँ',
      featuresTitle: 'हर लैब रिपोर्ट को सरल, व्यवस्थित और स्पष्ट बनाने के लिए निर्मित',
      featuresSubtitle:
        'MediLens AI सटीक रिपोर्ट निष्कर्षण को विज़ुअल चार्ट, बहुभाषी व्याख्याओं और AI रिपोर्ट सहायक के साथ जोड़ता है।',
      feat1Title: '01. स्मार्ट रिपोर्ट विश्लेषण',
      feat1Body:
        'डिजिटल PDF या स्पष्ट JPG/PNG फ़ोटो अपलोड करें। MediLens AI जांच के नाम, मापे गए मान, इकाइयाँ और संदर्भ सीमाएँ निकालता है और अस्पष्ट विवरण का अनुमान लगाने के बजाय स्पष्ट संकेत देता है।',
      feat1Foot: 'मूल चिकित्सा इकाइयाँ, तिथियाँ और संदर्भ सीमाएँ अपरिवर्तित',
      feat2Title: '02. सरल चिकित्सा व्याख्याएँ',
      feat2Body:
        'सरल भाषा में समझें कि प्रत्येक जांच क्या मापती है, उपवास या पानी की मात्रा परिणाम को कैसे प्रभावित कर सकती है, और डॉक्टर से कौन से प्रश्न पूछने चाहिए।',
      feat2Foot: 'गैर-नैदानिक स्वास्थ्य शिक्षा मार्गदर्शन',
      feat3Title: '03. विज़ुअल स्वास्थ्य अंतर्दृष्टि',
      feat3Body:
        'इंटरैक्टिव Recharts विज़ुअलाइज़ेशन दिखाते हैं कि आपके मान लैब सीमा के भीतर हैं या बाहर, साथ ही फ़िल्टर करने योग्य तालिका और डाउनलोड करने योग्य PDF सारांश मिलता है।',
      feat3Foot: 'स्पष्ट आइकन और स्थिति लेबल के साथ',
      feat4Title: '04. बहुभाषी समर्थन',
      feat4Body:
        'पूरे इंटरफ़ेस, चिकित्सा व्याख्याओं और PDF सारांश में English, తెలుగు और हिन्दी के बीच सहजता से बदलें।',
      feat4Foot: 'संदर्भ-सचेत स्वाभाविक चिकित्सा अनुवाद',
      feat5Title: '05. AI रिपोर्ट सहायक',
      feat5Body:
        'अपनी अपलोड की गई रिपोर्ट के मानों और संदर्भ सीमाओं के आधार पर Ask MediLens AI से अपनी पसंदीदा भाषा में प्रश्न पूछें।',
      feat5Foot: 'पूर्णतः आपकी सक्रिय रिपोर्ट पर आधारित',
      howKicker: 'कार्यप्रणाली',
      howTitle: 'तीन आसान चरणों में लैब रिपोर्ट से स्पष्ट जानकारी तक',
      step1Label: 'चरण 01',
      step1Title: 'अपनी रिपोर्ट अपलोड करें',
      step1Body:
        'PDF, JPG या PNG लैब रिपोर्ट ड्रैग और ड्रॉप करें, या इंटरफ़ेस देखने के लिए काल्पनिक नमूना रिपोर्ट खोलें।',
      step2Label: 'चरण 02',
      step2Title: 'विज़ुअल विश्लेषण देखें',
      step2Body:
        'निकाले गए पैरामीटर कार्ड, संदर्भ सीमा चार्ट और हिन्दी, तेलुगु या अंग्रेज़ी में सरल व्याख्याएँ देखें।',
      step3Label: 'चरण 03',
      step3Title: 'प्रश्न पूछें और PDF डाउनलोड करें',
      step3Body:
        'डॉक्टर से पूछने वाले प्रश्न तैयार करने के लिए AI सहायक से चैट करें और बहुभाषी PDF सारांश डाउनलोड करें।',
      aboutKicker: 'परिचय और चिकित्सा सुरक्षा',
      aboutTitle: 'रोगी की समझ के लिए डिज़ाइन किया गया, सख्त चिकित्सा सीमाओं के साथ',
      aboutSubtitle:
        'मेडिकल लैब रिपोर्ट संवेदनशील व्यक्तिगत डेटा होती है। MediLens AI प्रोसेसिंग को केवल मेमोरी में रखता है और शैक्षिक जानकारी को चिकित्सा निदान से अलग रखता है।',
      aboutCard1Title: 'कोई स्थायी रिपोर्ट भंडारण नहीं',
      aboutCard1Body:
        'अपलोड की गई फ़ाइलें केवल सर्वर मेमोरी में प्रोसेस होती हैं; इन्हें डिस्क पर सेव या लॉग नहीं किया जाता।',
      aboutCard2Title: 'कोई बीमारी निदान नहीं',
      aboutCard2Body:
        'सामान्य, अधिक या कम संकेतक केवल लैब की सीमाओं से संख्यात्मक तुलना हैं, ये कभी भी रोग निदान नहीं हैं।',
      aboutCard3Title: 'कोई उपचार सलाह नहीं',
      aboutCard3Body:
        'MediLens AI कभी दवा, सप्लीमेंट या खुराक की सलाह नहीं देता। केवल योग्य चिकित्सक ही पूरा संदर्भ देखकर निर्णय ले सकते हैं।',
      aboutCard4Title: 'संदर्भ सीमा का संदर्भ',
      aboutCard4Body:
        'प्रयोगशाला, उपकरण, उम्र और स्वास्थ्य इतिहास के अनुसार सीमाएँ बदलती हैं। असामान्य मानों पर हमेशा डॉक्टर से परामर्श लें।',
      footerNote:
        'शैक्षिक स्वास्थ्य जागरूकता प्लेटफ़ॉर्म। यह चिकित्सा उपकरण नहीं है; निदान, उपचार या योग्य डॉक्टर का विकल्प नहीं है।',
      footerSafety: 'परिचय और सुरक्षा',
    },
    workspace: {
      navOverview: 'अवलोकन',
      navAnalyzeReport: 'रिपोर्ट विश्लेषण',
      navMyReports: 'मेरी रिपोर्ट्स',
      navAssistant: 'AI सहायक',
      navSettings: 'सेटिंग्स',
      titleOverview: 'अवलोकन',
      titleUpload: 'रिपोर्ट विश्लेषण',
      titleReports: 'मेरी रिपोर्ट्स',
      titleAnalysis: 'विश्लेषण डैशबोर्ड',
      titleChat: 'AI सहायक',
      titleSettings: 'सेटिंग्स',
      breadcrumbRoot: 'MediLens AI',
      privacyTitle: 'केवल सेशन गोपनीयता',
      privacyBody: 'रिपोर्ट केवल सक्रिय सेशन मेमोरी में रहती हैं और बंद करने पर हट जाती हैं।',
      workspaceKicker: 'स्वास्थ्य रिपोर्ट वर्कस्पेस',
      welcomeTitle: 'स्वागत है। अपनी लैब रिपोर्ट की समीक्षा करें और समझें।',
      welcomeSubtitle:
        'नीचे PDF, JPG या PNG रिपोर्ट अपलोड करें, संदर्भ सीमाएँ देखें या हिन्दी, तेलुगु या अंग्रेज़ी में प्रश्न पूछें।',
      openActiveAnalysis: 'सक्रिय विश्लेषण खोलें',
      statReportsLabel: 'सेशन रिपोर्ट्स',
      statReportsSub: 'मेमोरी में सक्रिय',
      statParametersLabel: 'कुल जांच पैरामीटर',
      statParametersSub: 'विश्लेषित रिपोर्ट से',
      statWithinLabel: 'सामान्य सीमा के भीतर',
      statWithinSub: 'लैब की निर्धारित सीमा में',
      statOutsideLabel: 'सीमा से बाहर',
      statOutsideSub: 'निर्धारित सीमा से अधिक या कम',
      recentAnalysesTitle: 'हाल की रिपोर्ट्स',
      recentClearedNote: 'अस्थायी सेशन मेमोरी',
      noRecentTitle: 'इस सेशन में अभी कोई रिपोर्ट विश्लेषित नहीं हुई है',
      noRecentBody: 'ऊपर PDF, JPG या PNG रिपोर्ट अपलोड करें या काल्पनिक नमूना डेमो देखें।',
      tryDemoButton: 'नमूना डेमो आज़माएँ',
      parametersSuffix: 'जांच मान',
      outsideRangeSuffix: 'सीमा से बाहर',
      fictionalDemoTag: 'काल्पनिक डेमो',
      quickActionsTitle: 'त्वरित कार्य',
      quickUploadTitle: 'नई रिपोर्ट अपलोड और विश्लेषण',
      quickUploadBody: 'व्यवस्थित AI निष्कर्षण के लिए PDF, JPG या PNG लैब रिपोर्ट ड्रैग और ड्रॉप करें।',
      quickUploadAction: 'अपलोड पर जाएं →',
      quickAnalysisTitle: 'विश्लेषण डैशबोर्ड',
      quickAnalysisBody:
        'चार्ट, संदर्भ सीमाएँ, सरल व्याख्याएँ देखें और PDF सारांश डाउनलोड करें।',
      quickAnalysisOpen: 'विश्लेषण डैशबोर्ड खोलें →',
      quickAnalysisEmpty: 'नमूना देखें या अपलोड करें →',
      quickChatTitle: 'AI रिपोर्ट सहायक',
      quickChatBody:
        'अपनी सक्रिय रिपोर्ट के आधार पर हिन्दी, तेलुगु या अंग्रेज़ी में प्रश्न पूछें।',
      quickChatAction: 'AI सहायक खोलें →',
      helpfulInfoTitle: 'लैब रिपोर्ट समझने के लिए उपयोगी जानकारी',
      helpfulCard1Title: 'लैब के अनुसार सीमाएँ भिन्न होती हैं',
      helpfulCard1Body:
        'प्रत्येक प्रयोगशाला अपने उपकरणों के अनुसार संदर्भ सीमा तय करती है। आपकी रिपोर्ट पर छपी सीमा से ही तुलना की जाती है।',
      helpfulCard2Title: 'समय और उपवास का महत्व',
      helpfulCard2Body:
        'ग्लूकोज, ट्राइग्लिसराइड्स और TSH जैसे परीक्षण उपवास अवधि, पानी की मात्रा और दिन के समय से प्रभावित होते हैं।',
      helpfulCard3Title: 'डॉक्टर से भेंट की तैयारी',
      helpfulCard3Body:
        'अपने चिकित्सक के साथ सार्थक चर्चा के लिए डॉक्टर प्रश्न सूची और PDF सारांश का उपयोग करें।',
      myReportsSubtitle:
        'इस ब्राउज़र सेशन में विश्लेषित सभी मेडिकल रिपोर्ट्स यहाँ दिखाई देती हैं। पूरा डैशबोर्ड खोलने के लिए किसी भी रिपोर्ट को चुनें।',
      openReportButton: 'विश्लेषण खोलें',
      askReportButton: 'AI से पूछें',
      backToReports: 'सभी रिपोर्ट्स',
    },
    upload: {
      title: 'मेडिकल प्रयोगशाला रिपोर्ट अपलोड करें',
      subtitle: 'स्वीकृत प्रारूप: PDF, JPG, PNG (अधिकतम 10 MB)। केवल मेमोरी में प्रोसेस होती है।',
      dropPromptPrefix: 'अपनी लैब रिपोर्ट यहाँ खींचकर छोड़ें, या',
      browseFiles: 'फ़ाइल चुनें',
      dropHint: 'डिजिटल लैब PDF या JPG / PNG में स्पष्ट फ़ोटो और स्कैन',
      previewLabel: 'फ़ाइल पूर्वावलोकन',
      pdfDocumentLabel: 'PDF प्रयोगशाला दस्तावेज़',
      analyzeButton: 'रिपोर्ट का विश्लेषण करें',
      uploadingButton: 'अपलोड हो रहा है...',
      analyzingButton: 'AI द्वारा विश्लेषण जारी...',
      progressUploading: 'दस्तावेज़ सुरक्षित रूप से अपलोड हो रहा है...',
      progressAnalyzing:
        'Gemini AI द्वारा जांच मान, संदर्भ सीमाएँ और सरल व्याख्याएँ निकाली जा रही हैं...',
      analyzingSkeletonNote: 'पैरामीटर कार्ड और संदर्भ-सीमा चार्ट तैयार किए जा रहे हैं...',
      successHeading: 'रिपोर्ट सफलतापूर्वक विश्लेषित हुई',
      successBody: 'आपका विश्लेषण डैशबोर्ड खुल रहा है...',
      errorHeading: 'रिपोर्ट प्रोसेस करने में असमर्थ',
      errUnsupportedType:
        'असमर्थित फ़ाइल प्रारूप। कृपया PDF, JPG या PNG मेडिकल रिपोर्ट अपलोड करें।',
      errEmptyFile: 'चयनित फ़ाइल खाली प्रतीत होती है।',
      errFileTooLarge: 'फ़ाइल 10 MB से बड़ी है। कृपया छोटी फ़ाइल अपलोड करें।',
      errMalformedServer: 'विश्लेषण सर्वर से अप्रत्याशित उत्तर प्राप्त हुआ।',
      errGenericUpload:
        'इस मेडिकल रिपोर्ट का विश्लेषण नहीं हो सका। कृपया फ़ाइल जांचें और पुनः प्रयास करें।',
      privacyFootnote:
        'फ़ाइलें कभी डिस्क पर स्थायी रूप से सहेजी या लॉग नहीं की जातीं। यह केवल शैक्षिक जानकारी है, चिकित्सा निदान नहीं।',
      removeFileAria: 'चयनित फ़ाइल हटाएँ',
    },
    dashboard: {
      emptyTitle: 'अभी कोई रिपोर्ट चयनित नहीं है',
      emptyBody:
        'निकाले गए मान, संदर्भ-सीमा चार्ट और सरल व्याख्याएँ देखने के लिए PDF, JPG या PNG मेडिकल रिपोर्ट अपलोड करें, या काल्पनिक नमूना रिपोर्ट खोलें।',
      uploadLabReport: 'लैब रिपोर्ट अपलोड करें',
      demoNoticeTitle: 'काल्पनिक प्रदर्शन डेटा',
      demoNoticeBody:
        'आप एक नमूना प्रदर्शन रिपोर्ट देख रहे हैं। वास्तविक Gemini AI विश्लेषण के लिए आप कभी भी अपनी PDF, JPG या PNG रिपोर्ट अपलोड कर सकते हैं।',
      translatingBanner:
        'चिकित्सा मान और इकाइयाँ बदले बिना व्याख्याओं का हिन्दी में अनुवाद किया जा रहा है...',
      askMediLensButton: 'AI सहायक से पूछें',
      downloadPdfButton: 'PDF सारांश डाउनलोड करें',
      kpiTotalTitle: 'कुल जांच पैरामीटर',
      kpiTotalSub: 'अपलोड रिपोर्ट से प्राप्त',
      kpiWithinSub: 'लैब सीमा के भीतर',
      kpiAboveSub: 'ऊपरी लैब सीमा से अधिक',
      kpiBelowSub: 'निचली लैब सीमा से कम',
      chartRangeTitle: 'मापे गए मान बनाम प्रयोगशाला संदर्भ सीमा',
      chartRangeSubtitle:
        '0% निचली सीमा और 100% ऊपरी सीमा दर्शाता है। सटीक इकाइयों के लिए बार पर होवर करें।',
      legendWithin: 'सामान्य',
      legendAbove: 'अधिक',
      legendBelow: 'कम',
      tooltipMeasured: 'मापा गया मान',
      tooltipRefRange: 'संदर्भ सीमा',
      chartUpperLimit: 'ऊपरी सीमा',
      chartNoNumeric: 'चार्ट बनाने के लिए स्पष्ट संख्यात्मक संदर्भ सीमाएँ उपलब्ध नहीं थीं।',
      chartStatusTitle: 'स्थिति वितरण',
      chartStatusSubtitle: 'लैब सीमा तुलना के अनुसार जांच की संख्या',
      chartStatusTooltipUnit: 'जांच',
      chartStatusCountLabel: 'संख्या',
      chartStatusFootnote:
        'सीमा से बाहर के संकेतक केवल संख्यात्मक तुलना हैं, चिकित्सा निदान नहीं।',
      summaryTitle: 'रिपोर्ट अवलोकन',
      keyObservationsTitle: 'महत्वपूर्ण अवलोकन',
      questionsTitle: 'डॉक्टर से चर्चा के लिए प्रश्न',
      caveatsTitle: 'महत्वपूर्ण सावधानियाँ',
      paramsTitle: 'निकाले गए पैरामीटर और व्याख्याएँ',
      showingCount: (shown, total) => `${total} में से ${shown} पैरामीटर दिखाए जा रहे हैं`,
      searchPlaceholder: 'जांच का नाम खोजें...',
      filterAll: 'सभी',
      filterWithin: 'सामान्य',
      filterAbove: 'अधिक',
      filterBelow: 'कम',
      filterUnavailable: 'अनुपलब्ध',
      noFilterMatches: 'आपके वर्तमान फ़िल्टर या खोज से कोई पैरामीटर मेल नहीं खाता।',
      measuredValueLabel: 'मापा गया मान',
      refRangeLabel: 'लैब संदर्भ सीमा',
      contextLabel: 'संदर्भ और सीमाएँ',
      confidenceLabel: 'निष्कर्षण स्पष्टता',
      confidenceClear: 'स्पष्ट',
      confidenceUncertain: 'अनिश्चित',
      askAboutTest: 'इस जांच के बारे में पूछें →',
      askAboutPrompt: (testName, measured, unit) =>
        `मेरे ${testName} परिणाम (${measured}${unit ? ' ' + unit : ''}) का क्या अर्थ है?`,
      tableTestName: 'जांच का नाम',
      tableMeasured: 'मापा गया मान',
      tableRefRange: 'संदर्भ सीमा',
      tableClassification: 'वर्गीकरण',
      tableExplanation: 'सरल व्याख्या और संदर्भ',
      disclaimerPrefix: 'चिकित्सा अस्वीकरण',
      statusLabels: {
        within_range: 'सामान्य सीमा में',
        above_range: 'सीमा से अधिक',
        below_range: 'सीमा से कम',
        unavailable: 'अनुपलब्ध / अनिश्चित',
      },
    },
    chat: {
      emptyTitle: 'AI रिपोर्ट सहायक',
      emptyBody:
        'आपके सटीक जांच मानों और संदर्भ सीमाओं के आधार पर उत्तर पाने के लिए पहले लैब रिपोर्ट अपलोड करें या नमूना रिपोर्ट खोलें।',
      headerTitle: 'AI रिपोर्ट सहायक',
      contextPrefix: 'सक्रिय रिपोर्ट',
      demoTag: '(काल्पनिक डेमो डेटा)',
      clearChat: 'चैट साफ़ करें',
      safetyNotice:
        'केवल शैक्षिक सहायक। MediLens AI बीमारियों का निदान नहीं करता, दवा नहीं लिखता और डॉक्टर की सलाह का विकल्प नहीं है।',
      starterTitle: 'अपनी प्रयोगशाला रिपोर्ट के बारे में कुछ भी पूछें',
      starterSubtitle:
        'उत्तर आपकी रिपोर्ट के मानों और संदर्भ सीमाओं पर आधारित रहते हैं। नीचे दिए गए प्रश्न आज़माएँ:',
      loadingMessage: 'आपकी रिपोर्ट के मानों की समीक्षा हो रही है...',
      errorPrefix: 'उत्तर देने में असमर्थ',
      inputPlaceholder:
        'जांच के मान, संदर्भ सीमा या डॉक्टर से पूछने वाले प्रश्नों के बारे में हिन्दी में पूछें...',
      sendButton: 'भेजें',
      buildSuggestions: (focusTestName) => [
        `${focusTestName} का क्या मतलब है?`,
        `${focusTestName} संदर्भ सीमा से बाहर क्यों है?`,
        'इस रिपोर्ट को सरल हिन्दी में समझाएँ।',
        'इसे सरल अंग्रेज़ी में समझाएँ।',
        'मुझे अपने डॉक्टर से कौन से प्रश्न पूछने चाहिए?',
      ],
    },
    settings: {
      headerTitle: 'एप्लिकेशन सेटिंग्स',
      headerSubtitle:
        'अपनी पसंदीदा चिकित्सा व्याख्या भाषा, डिस्प्ले प्राथमिकताएँ और सेशन गोपनीयता प्रबंधित करें।',
      languageTitle: 'व्याख्या और इंटरफ़ेस भाषा',
      languageBody:
        'भाषा बदलने पर पूरा इंटरफ़ेस और सक्रिय रिपोर्ट की व्याख्याएँ तुरंत बदल जाती हैं, जबकि चिकित्सा संख्याएँ, इकाइयाँ और संदर्भ सीमाएँ अपरिवर्तित रहती हैं।',
      enDesc: 'स्पष्ट और सरल अंग्रेज़ी चिकित्सा व्याख्या',
      teDesc: 'स्वाभाविक और व्याकरणिक तेलुगु चिकित्सा व्याख्या',
      hiDesc: 'सरल, स्पष्ट और स्वाभाविक हिन्दी चिकित्सा व्याख्या',
      appPrefsTitle: 'डिस्प्ले और पठन प्राथमिकताएँ',
      appPrefsBody: 'विश्लेषण डैशबोर्ड में पैरामीटर दिखाने का डिफ़ॉल्ट तरीका चुनें।',
      defaultViewLabel: 'डिफ़ॉल्ट पैरामीटर लेआउट',
      defaultViewDesc: 'विज़ुअल पैरामीटर कार्ड या कॉम्पैक्ट तुलना तालिका में से चुनें।',
      viewCards: 'कार्ड',
      viewTable: 'तालिका',
      showTipsLabel: 'कार्ड पर संदर्भ और सीमाएँ दिखाएँ',
      showTipsDesc: 'प्रत्येक जांच व्याख्या के नीचे उपवास और लैब अंतर से जुड़े नोट्स दिखाएँ।',
      privacyTitle: 'गोपनीयता और डेटा सुरक्षा गारंटी',
      privacyBody: 'अस्थायी और गोपनीयता-केंद्रित स्वास्थ्य शिक्षा के लिए निर्मित।',
      privacy1Title: 'कोई स्थायी फ़ाइल भंडारण नहीं',
      privacy1Body:
        'अपलोड की गई PDF और छवियाँ केवल सर्वर मेमोरी में प्रोसेस होती हैं; डिस्क या डेटाबेस में कभी सहेजी नहीं जातीं।',
      privacy2Title: 'API कुंजी सुरक्षा',
      privacy2Body:
        'Gemini API क्रेडेंशियल पूरी तरह बैकएंड सर्वर पर रहते हैं और ब्राउज़र को कभी दिखाई नहीं देते।',
      privacy3Title: 'रोगी डेटा लॉगिंग नहीं',
      privacy3Body:
        'लैब मान और व्यक्तिगत विवरण सर्वर लॉग से बाहर रखे जाते हैं और बाहर निकलने पर सेशन साफ़ हो जाता है।',
      sessionTitle: 'सक्रिय सेशन प्रबंधन',
      sessionBody:
        'वर्तमान ब्राउज़र मेमोरी से सभी अपलोड रिपोर्ट, अनुवाद और सहायक बातचीत साफ़ करें।',
      sessionEmptyNote: 'इस समय मेमोरी में कोई सक्रिय रिपोर्ट या चैट इतिहास नहीं है।',
      sessionClearedNotice: 'सक्रिय सेशन डेटा ब्राउज़र मेमोरी से साफ़ कर दिया गया है।',
    },
    errors: {
      temporary_rate_limit: 'अस्थायी दर सीमा पहुँच गई है। कृपया थोड़ी देर प्रतीक्षा करें और पुनः प्रयास करें।',
      daily_quota_exhausted: 'दैनिक API कोटा समाप्त हो गया है। कृपया बाद में पुनः प्रयास करें।',
      invalid_api_key: 'अमान्य API कुंजी: Settings > Secrets में GEMINI_API_KEY जांचें।',
      model_unavailable: 'मॉडल उपलब्ध नहीं है: समर्थित Gemini मॉडल चुनें।',
      network_failure: 'नेटवर्क त्रुटि: कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।',
      no_lab_parameters:
        'इस फ़ाइल में पढ़ने योग्य प्रयोगशाला जांच मान नहीं मिले। कृपया स्पष्ट PDF, JPG या PNG रिपोर्ट अपलोड करें।',
      malformed_response:
        'AI उत्तर को संरचित जांच मानों में सत्यापित नहीं किया जा सका। कृपया स्पष्ट फ़ाइल के साथ पुनः प्रयास करें।',
      unknown_upstream: 'अभी AI विश्लेषण पूरा नहीं हो सका। कृपया कुछ क्षणों में पुनः प्रयास करें।',
    },
  },
};
