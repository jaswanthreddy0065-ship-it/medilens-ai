import type { AnalyzedReport, SupportedLanguage } from '../types/medical';

const BASE_DEMO_PARAMETERS = [
  {
    id: 'demo-hgb',
    testName: 'Hemoglobin (Hb)',
    measuredValue: '13.8',
    numericValue: 13.8,
    unit: 'g/dL',
    referenceRangeText: '13.5 - 17.5',
    referenceMin: 13.5,
    referenceMax: 17.5,
    status: 'within_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-wbc',
    testName: 'White Blood Cell Count (WBC)',
    measuredValue: '7.4',
    numericValue: 7.4,
    unit: '×10³/µL',
    referenceRangeText: '4.5 - 11.0',
    referenceMin: 4.5,
    referenceMax: 11.0,
    status: 'within_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-glucose',
    testName: 'Fasting Plasma Glucose',
    measuredValue: '114',
    numericValue: 114,
    unit: 'mg/dL',
    referenceRangeText: '70 - 99',
    referenceMin: 70,
    referenceMax: 99,
    status: 'above_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-hba1c',
    testName: 'Hemoglobin A1c (HbA1c)',
    measuredValue: '5.9',
    numericValue: 5.9,
    unit: '%',
    referenceRangeText: '4.0 - 5.6',
    referenceMin: 4.0,
    referenceMax: 5.6,
    status: 'above_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-ldl',
    testName: 'LDL Cholesterol (Direct)',
    measuredValue: '142',
    numericValue: 142,
    unit: 'mg/dL',
    referenceRangeText: '0 - 99',
    referenceMin: 0,
    referenceMax: 99,
    status: 'above_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-hdl',
    testName: 'HDL Cholesterol',
    measuredValue: '46',
    numericValue: 46,
    unit: 'mg/dL',
    referenceRangeText: '40 - 60',
    referenceMin: 40,
    referenceMax: 60,
    status: 'within_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-trig',
    testName: 'Triglycerides',
    measuredValue: '168',
    numericValue: 168,
    unit: 'mg/dL',
    referenceRangeText: '0 - 149',
    referenceMin: 0,
    referenceMax: 149,
    status: 'above_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-ferritin',
    testName: 'Serum Ferritin',
    measuredValue: '24',
    numericValue: 24,
    unit: 'ng/mL',
    referenceRangeText: '30 - 400',
    referenceMin: 30,
    referenceMax: 400,
    status: 'below_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-vitd',
    testName: 'Vitamin D, 25-Hydroxy',
    measuredValue: '21',
    numericValue: 21,
    unit: 'ng/mL',
    referenceRangeText: '30 - 100',
    referenceMin: 30,
    referenceMax: 100,
    status: 'below_range' as const,
    confidence: 'high' as const,
  },
  {
    id: 'demo-tsh',
    testName: 'Thyroid Stimulating Hormone (TSH)',
    measuredValue: '2.15',
    numericValue: 2.15,
    unit: 'mIU/L',
    referenceRangeText: '0.40 - 4.50',
    referenceMin: 0.4,
    referenceMax: 4.5,
    status: 'within_range' as const,
    confidence: 'high' as const,
  },
];

const LOCALIZED_COPY: Record<
  SupportedLanguage,
  {
    reportTitle: string;
    patientContextNote: string;
    categories: Record<string, string>;
    explanations: Record<string, string>;
    contexts: Record<string, string>;
    summary: {
      overview: string;
      keyObservations: string[];
      questionsForDoctor: string[];
      limitationsAndCaveats: string[];
    };
    medicalDisclaimer: string;
  }
> = {
  en: {
    reportTitle: 'Fictional Sample Panel — Comprehensive Metabolic, Lipid & Wellness Screen',
    patientContextNote:
      'Fictional demonstration data for interactive preview. Adult reference ranges shown are illustrative.',
    categories: {
      'demo-hgb': 'Complete Blood Count',
      'demo-wbc': 'Complete Blood Count',
      'demo-glucose': 'Glycemic Panel',
      'demo-hba1c': 'Glycemic Panel',
      'demo-ldl': 'Lipid Panel',
      'demo-hdl': 'Lipid Panel',
      'demo-trig': 'Lipid Panel',
      'demo-ferritin': 'Iron & Vitamins',
      'demo-vitd': 'Iron & Vitamins',
      'demo-tsh': 'Thyroid Panel',
    },
    explanations: {
      'demo-hgb':
        'Hemoglobin is the oxygen-carrying protein inside red blood cells. Your value sits comfortably inside the stated reference interval.',
      'demo-wbc':
        'White blood cells help your immune system respond to infections and inflammation. This reading falls within the expected laboratory range.',
      'demo-glucose':
        'Fasting glucose measures blood sugar after not eating for 8–12 hours. This value is mildly above the laboratory reference upper limit.',
      'demo-hba1c':
        'HbA1c reflects your average blood sugar level over roughly the past 2 to 3 months. This result sits slightly above the stated reference range.',
      'demo-ldl':
        'LDL is often called "low-density lipoprotein" cholesterol, which carries cholesterol through the bloodstream. This reading is higher than the lab target range.',
      'demo-hdl':
        'HDL is high-density lipoprotein cholesterol, which helps clear excess cholesterol from blood vessels. Your value is within the stated range.',
      'demo-trig':
        'Triglycerides are a common type of blood fat linked to energy storage and recent meals. This level is mildly above the printed upper threshold.',
      'demo-ferritin':
        'Ferritin reflects how much iron is stored inside your body. This reading is slightly below the laboratory lower boundary.',
      'demo-vitd':
        '25-Hydroxy Vitamin D measures your body’s vitamin D stores, which support bone strength and immune balance. This level is below the stated optimal range.',
      'demo-tsh':
        'TSH is produced by the pituitary gland to regulate thyroid hormone output. Your reading falls squarely within the laboratory range.',
    },
    contexts: {
      'demo-hgb':
        'Normal range depends on age, sex, and altitude. Hydration levels at the time of blood draw can slightly shift readings.',
      'demo-wbc':
        'Recent exercise, stress, or mild viral colds can cause temporary fluctuations; a single value is interpreted alongside symptoms.',
      'demo-glucose':
        'Non-fasting blood draws, stress, or poor sleep before testing can raise glucose temporarily. Repeat testing is commonly used before drawing conclusions.',
      'demo-hba1c':
        'Conditions affecting red blood cell lifespan (including low iron stores) can sometimes influence HbA1c accuracy.',
      'demo-ldl':
        'Target LDL thresholds vary substantially depending on an individual’s overall cardiovascular risk profile and medical history.',
      'demo-hdl':
        'Labs use slightly different assay methods; clinicians look at HDL together with total cholesterol, LDL, and triglycerides.',
      'demo-trig':
        'Triglycerides rise noticeably if a sample was not strictly fasted or after recent carbohydrate or alcohol intake.',
      'demo-ferritin':
        'Ferritin is also an acute-phase protein that can rise during inflammation, so clinicians interpret it alongside hemoglobin and iron studies.',
      'demo-vitd':
        'Seasonal sunlight exposure, skin pigmentation, and testing season frequently affect Vitamin D levels.',
      'demo-tsh':
        'TSH naturally fluctuates across the day and can be influenced by biotin supplements or acute illness.',
    },
    summary: {
      overview:
        'In this fictional demonstration panel, 4 parameters fall within the stated reference ranges (Hemoglobin, WBC, HDL Cholesterol, TSH), 4 sit above range (Fasting Glucose, HbA1c, LDL Cholesterol, Triglycerides), and 2 sit below range (Serum Ferritin, Vitamin D). This pattern highlights areas worth discussing with a healthcare professional for personalized context.',
      keyObservations: [
        'Blood sugar markers (Fasting Glucose 114 mg/dL and HbA1c 5.9 %) are mildly above the printed laboratory upper limits.',
        'Lipid markers show elevated LDL Cholesterol (142 mg/dL) and Triglycerides (168 mg/dL), while HDL Cholesterol (46 mg/dL) remains within range.',
        'Nutrient store markers Serum Ferritin (24 ng/mL) and Vitamin D (21 ng/mL) are below the laboratory reference lower boundaries.',
      ],
      questionsForDoctor: [
        'Should I repeat Fasting Glucose and HbA1c to confirm whether these mildly elevated readings persist?',
        'Given my overall health profile, what LDL Cholesterol and Triglycerides targets make sense for me?',
        'Do my Serum Ferritin (24 ng/mL) and Vitamin D (21 ng/mL) values warrant follow-up testing or dietary adjustments?',
      ],
      limitationsAndCaveats: [
        'This is fictional demonstration data created solely to showcase MediLens AI features.',
        'Laboratory reference ranges differ between testing centers, analyzers, and demographic baselines.',
        'Out-of-range flags are mathematical comparisons against printed intervals, not medical diagnoses.',
      ],
    },
    medicalDisclaimer:
      'Fictional Demo Notice & Medical Disclaimer: This sample report contains fictional data for demonstration only. MediLens AI does not diagnose medical conditions, prescribe treatments, or replace professional medical advice. Always consult a qualified healthcare professional regarding laboratory results.',
  },
  te: {
    reportTitle: 'నమూనా కల్పిత ప్యానెల్ — సమగ్ర మెటబాలిక్, లిపిడ్ మరియు వెల్‌నెస్ పరీక్ష',
    patientContextNote:
      'ఇది కేవలం డెమో కోసం రూపొందించిన కల్పిత డేటా. ఇక్కడ చూపిన రిఫరెన్స్ పరిధులు ఉదాహరణ మాత్రమే.',
    categories: {
      'demo-hgb': 'సంపూర్ణ రక్త గణన (CBC)',
      'demo-wbc': 'సంపూర్ణ రక్త గణన (CBC)',
      'demo-glucose': 'రక్తంలో చక్కెర ప్యానెల్',
      'demo-hba1c': 'రక్తంలో చక్కెర ప్యానెల్',
      'demo-ldl': 'లిపిడ్ ప్యానెల్ (కొలెస్ట్రాల్)',
      'demo-hdl': 'లిపిడ్ ప్యానెల్ (కొలెస్ట్రాల్)',
      'demo-trig': 'లిపిడ్ ప్యానెల్ (కొలెస్ట్రాల్)',
      'demo-ferritin': 'ఇనుము & విటమిన్లు',
      'demo-vitd': 'ఇనుము & విటమిన్లు',
      'demo-tsh': 'థైరాయిడ్ ప్యానెల్',
    },
    explanations: {
      'demo-hgb':
        'Hemoglobin అనేది ఎర్ర రక్త కణాలలో ఆక్సిజన్‌ను శరీరానికి సరఫరా చేసే ప్రోటీన్. మీ విలువ ప్రయోగశాల సాధారణ పరిధిలోనే ఉంది.',
      'demo-wbc':
        'White Blood Cells (WBC) శరీర రోగనిరోధక వ్యవస్థ ఇన్‌ఫెక్షన్లతో పోరాడటానికి సహాయపడతాయి. ఈ రీడింగ్ సాధారణ పరిధిలో ఉంది.',
      'demo-glucose':
        'Fasting Plasma Glucose అంటే 8–12 గంటలు ఆహారం తీసుకోకుండా ఉన్నప్పుడు రక్తంలో చక్కెర స్థాయి. ఈ విలువ సాధారణ గరిష్ట పరిధి కంటే కొంచెం ఎక్కువగా ఉంది.',
      'demo-hba1c':
        'HbA1c గత 2 నుండి 3 నెలల సగటు రక్తపు చక్కెర స్థాయిని సూచిస్తుంది. ఈ ఫలితం ప్రయోగశాల రిఫరెన్స్ పరిధి కంటే కొద్దిగా ఎక్కువగా ఉంది.',
      'demo-ldl':
        'LDL Cholesterol రక్తనాళాల్లో కొలెస్ట్రాల్‌ను తీసుకెళ్లే లిపోప్రోటీన్. ఈ విలువ ప్రయోగశాల సూచించిన లక్ష్య పరిధి కంటే ఎక్కువగా ఉంది.',
      'demo-hdl':
        'HDL Cholesterol రక్తనాళాల నుండి అదనపు కొలెస్ట్రాల్‌ను తొలగించడంలో సహాయపడుతుంది. మీ విలువ సాధారణ పరిధిలోనే ఉంది.',
      'demo-trig':
        'Triglycerides అనేవి రక్తంలో ఉండే కొవ్వు కణాలు. ఈ స్థాయి ప్రయోగశాల గరిష్ట పరిధి కంటే కొంచెం ఎక్కువగా ఉంది.',
      'demo-ferritin':
        'Serum Ferritin శరీరంలో నిల్వ ఉన్న ఇనుము (Iron) పరిమాణాన్ని చూపుతుంది. ఈ రీడింగ్ కనిష్ట రిఫరెన్స్ పరిధి కంటే తక్కువగా ఉంది.',
      'demo-vitd':
        'Vitamin D, 25-Hydroxy ఎముకల బలం మరియు రోగనిరోధక సమతుల్యతకు అవసరమైన విటమిన్ D నిల్వలను కొలుస్తుంది. ఇది సాధారణ పరిధి కంటే తక్కువగా ఉంది.',
      'demo-tsh':
        'TSH (Thyroid Stimulating Hormone) థైరాయిడ్ గ్రంథి పనితీరును నియంత్రిస్తుంది. మీ విలువ పూర్తిగా సాధారణ పరిధిలో ఉంది.',
    },
    contexts: {
      'demo-hgb':
        'వయస్సు, లింగం మరియు శరీర నీటి స్థితిని బట్టి సాధారణ పరిధులు మారవచ్చు.',
      'demo-wbc':
        'ఇటీవలి వ్యాయామం, ఒత్తిడి లేదా చిన్న జలుబు వల్ల తాత్కాలిక మార్పులు రావచ్చు.',
      'demo-glucose':
        'పరీక్షకు ముందు ఉపవాసం సరిగ్గా లేకపోవడం లేదా నిద్రలేమి వల్ల రీడింగ్ తాత్కాలికంగా పెరగవచ్చు.',
      'demo-hba1c':
        'ఎర్ర రక్త కణాల జీవితకాలాన్ని ప్రభావితం చేసే పరిస్థితులు (తక్కువ ఇనుము నిల్వలు సహా) HbA1c పై ప్రభావం చూపవచ్చు.',
      'demo-ldl':
        'ఒక్కొక్కరి గుండె ఆరోగ్య పరిస్థితిని బట్టి డాక్టర్లు సూచించే LDL లక్ష్యాలు మారుతాయి.',
      'demo-hdl':
        'మొత్తం కొలెస్ట్రాల్, LDL మరియు Triglycerides విలువలతో కలిపి HDL ను వైద్యులు అంచనా వేస్తారు.',
      'demo-trig':
        'పరీక్షకు ముందు ఆహారం లేదా పిండిపదార్థాలు తీసుకోవడం వల్ల Triglycerides త్వరగా పెరుగుతాయి.',
      'demo-ferritin':
        'శరీరంలో వాపు ఉన్నప్పుడు Ferritin పెరగవచ్చు, కాబట్టి దీనిని Hemoglobin తో కలిపి పరిశీలిస్తారు.',
      'demo-vitd':
        'సూర్యరశ్మి లభ్యత మరియు కాలానుగుణ మార్పులు Vitamin D స్థాయిలపై ప్రభావం చూపుతాయి.',
      'demo-tsh':
        'TSH స్థాయిలు రోజులో సహజంగా మారుతుంటాయి మరియు బయోటిన్ సప్లిమెంట్ల వల్ల ప్రభావితమవుతాయి.',
    },
    summary: {
      overview:
        'ఈ కల్పిత డెమో నివేదికలో 4 పారామీటర్లు సాధారణ పరిధిలో ఉన్నాయి (Hemoglobin, WBC, HDL Cholesterol, TSH), 4 పరిధి కంటే ఎక్కువగా ఉన్నాయి (Fasting Glucose, HbA1c, LDL Cholesterol, Triglycerides), మరియు 2 పరిధి కంటే తక్కువగా ఉన్నాయి (Serum Ferritin, Vitamin D). వీటిని వ్యక్తిగత ఆరోగ్య సందర్భం కోసం డాక్టర్‌తో చర్చించడం ఉపయోగకరంగా ఉంటుంది.',
      keyObservations: [
        'చక్కెర సంబంధిత విలువలు Fasting Plasma Glucose (114 mg/dL) మరియు HbA1c (5.9 %) ప్రయోగశాల పరిధి కంటే కొంచెం ఎక్కువగా ఉన్నాయి.',
        'లిపిడ్ ప్యానెల్‌లో LDL Cholesterol (142 mg/dL) మరియు Triglycerides (168 mg/dL) ఎక్కువగా ఉండగా, HDL Cholesterol (46 mg/dL) సాధారణంగా ఉంది.',
        'పోషక నిల్వలు Serum Ferritin (24 ng/mL) మరియు Vitamin D (21 ng/mL) ప్రయోగశాల కనిష్ట పరిధి కంటే తక్కువగా ఉన్నాయి.',
      ],
      questionsForDoctor: [
        'Fasting Plasma Glucose మరియు HbA1c విలువలు కొద్దిగా ఎక్కువగా ఉన్నందున మళ్లీ పరీక్ష చేయించుకోవాలా?',
        'నా మొత్తం ఆరోగ్య చరిత్ర ప్రకారం LDL Cholesterol మరియు Triglycerides కోసం నాకు సరైన లక్ష్యం ఎంత?',
        'Serum Ferritin (24 ng/mL) మరియు Vitamin D (21 ng/mL) కోసం ఆహార మార్పులు లేదా తదుపరి పరీక్షలు అవసరమా?',
      ],
      limitationsAndCaveats: [
        'ఇది MediLens AI ఫీచర్లను చూపించడానికి రూపొందించిన కల్పిత డెమో డేటా మాత్రమే.',
        'ప్రయోగశాల నుండి ప్రయోగశాలకు రిఫరెన్స్ పరిధులు మారుతుంటాయి.',
        'పరిధి వెలుపల సూచికలు వ్యాధి నిర్ధారణ కావు; గణాంక పోలిక మాత్రమే.',
      ],
    },
    medicalDisclaimer:
      'కల్పిత డెమో గమనిక & వైద్య నిరాకరణ: ఈ నమూనా నివేదికలో ప్రదర్శన కోసం కల్పిత డేటా ఉంది. MediLens AI వ్యాధులను నిర్ధారించదు, మందులను సూచించదు లేదా వైద్యుని సలహాకు ప్రత్యామ్నాయం కాదు. దయచేసి మీ ప్రయోగశాల ఫలితాలపై అర్హత కలిగిన వైద్యుడిని సంప్రదించండి.',
  },
  hi: {
    reportTitle: 'काल्पनिक नमूना पैनल — समग्र मेटाबोलिक, लिपिड और वेलनेस जांच',
    patientContextNote:
      'यह केवल डेमो के लिए बनाया गया काल्पनिक डेटा है। दर्शाई गई संदर्भ सीमाएँ उदाहरण के लिए हैं।',
    categories: {
      'demo-hgb': 'कम्प्लीट ब्लड काउंट (CBC)',
      'demo-wbc': 'कम्प्लीट ब्लड काउंट (CBC)',
      'demo-glucose': 'ब्लड शुगर पैनल',
      'demo-hba1c': 'ब्लड शुगर पैनल',
      'demo-ldl': 'लिपिड पैनल',
      'demo-hdl': 'लिपिड पैनल',
      'demo-trig': 'लिपिड पैनल',
      'demo-ferritin': 'आयरन और विटामिन',
      'demo-vitd': 'आयरन और विटामिन',
      'demo-tsh': 'थायरॉयड पैनल',
    },
    explanations: {
      'demo-hgb':
        'Hemoglobin लाल रक्त कोशिकाओं में मौजूद वह प्रोटीन है जो पूरे शरीर में ऑक्सीजन पहुँचाता है। आपका मान प्रयोगशाला की सामान्य सीमा के भीतर है।',
      'demo-wbc':
        'White Blood Cells (WBC) संक्रमण और सूजन से लड़ने में प्रतिरक्षा प्रणाली की मदद करती हैं। यह परिणाम सामान्य सीमा के भीतर है।',
      'demo-glucose':
        'Fasting Plasma Glucose 8–12 घंटे उपवास के बाद रक्त में शर्करा (शुगर) का स्तर मापता है। यह मान प्रयोगशाला की ऊपरी सीमा से थोड़ा अधिक है।',
      'demo-hba1c':
        'HbA1c पिछले लगभग 2 से 3 महीनों के औसत ब्लड शुगर स्तर को दर्शाता है। यह मान दी गई संदर्भ सीमा से थोड़ा ऊपर है।',
      'demo-ldl':
        'LDL Cholesterol रक्त वाहिकाओं में कोलेस्ट्रॉल ले जाने वाला लिपोप्रोटीन है। यह मान प्रयोगशाला की लक्षित सीमा से अधिक है।',
      'demo-hdl':
        'HDL Cholesterol रक्त से अतिरिक्त कोलेस्ट्रॉल को साफ करने में मदद करता है। आपका स्तर सामान्य सीमा में है।',
      'demo-trig':
        'Triglycerides रक्त में पाए जाने वाले वसा (फैट) का एक प्रकार हैं। यह मान छपी हुई ऊपरी सीमा से थोड़ा अधिक है।',
      'demo-ferritin':
        'Serum Ferritin शरीर में जमा आयरन के भंडार को दर्शाता है। यह स्तर प्रयोगशाला की निचली सीमा से थोड़ा कम है।',
      'demo-vitd':
        'Vitamin D, 25-Hydroxy हड्डियों की मजबूती और प्रतिरक्षा संतुलन के लिए जरूरी विटामिन D के भंडार को मापता है। यह स्तर दी गई सीमा से कम है।',
      'demo-tsh':
        'TSH (Thyroid Stimulating Hormone) थायरॉयड ग्रंथि के कामकाज को नियंत्रित करता है। आपका परिणाम सामान्य सीमा के भीतर है।',
    },
    contexts: {
      'demo-hgb':
        'आयु, लिंग और शरीर में पानी की मात्रा के अनुसार सामान्य सीमा बदल सकती है।',
      'demo-wbc':
        'हाल के व्यायाम, तनाव या हल्के जुकाम से इसमें अस्थायी बदलाव आ सकते हैं।',
      'demo-glucose':
        'जांच से पहले सही उपवास न होना या नींद की कमी अस्थायी रूप से शुगर बढ़ा सकती है।',
      'demo-hba1c':
        'कम आयरन भंडार सहित लाल रक्त कोशिकाओं को प्रभावित करने वाली स्थितियाँ HbA1c पर असर डाल सकती हैं।',
      'demo-ldl':
        'व्यक्ति की समग्र हृदय स्वास्थ्य स्थिति के अनुसार डॉक्टर अलग-अलग LDL लक्ष्य तय करते हैं।',
      'demo-hdl':
        'डॉक्टर HDL को कुल कोलेस्ट्रॉल, LDL और Triglycerides के साथ मिलाकर देखते हैं।',
      'demo-trig':
        'जांच से पहले भोजन या कार्बोहाइड्रेट लेने से Triglycerides का स्तर बढ़ सकता है।',
      'demo-ferritin':
        'शरीर में सूजन के समय Ferritin बढ़ सकता है, इसलिए इसे Hemoglobin के साथ देखा जाता है।',
      'demo-vitd':
        'धूप के संपर्क और मौसम के बदलाव से Vitamin D का स्तर प्रभावित होता है।',
      'demo-tsh':
        'दिन के समय के साथ TSH में हल्का उतार-चढ़ाव होता है और बायोटिन सप्लीमेंट इसका असर बदल सकते हैं।',
    },
    summary: {
      overview:
        'इस काल्पनिक डेमो रिपोर्ट में 4 पैरामीटर सामान्य सीमा में हैं (Hemoglobin, WBC, HDL Cholesterol, TSH), 4 सीमा से ऊपर हैं (Fasting Glucose, HbA1c, LDL Cholesterol, Triglycerides), और 2 सीमा से नीचे हैं (Serum Ferritin, Vitamin D)। व्यक्तिगत सलाह के लिए इन बिंदुओं पर डॉक्टर से चर्चा करना उपयोगी रहेगा।',
      keyObservations: [
        'ब्लड शुगर संकेतक Fasting Plasma Glucose (114 mg/dL) और HbA1c (5.9 %) प्रयोगशाला की ऊपरी सीमा से थोड़े अधिक हैं।',
        'लिपिड पैनल में LDL Cholesterol (142 mg/dL) और Triglycerides (168 mg/dL) अधिक हैं, जबकि HDL Cholesterol (46 mg/dL) सामान्य सीमा में है।',
        'पोषक तत्व संकेतक Serum Ferritin (24 ng/mL) और Vitamin D (21 ng/mL) प्रयोगशाला की निचली सीमा से कम हैं।',
      ],
      questionsForDoctor: [
        'क्या मुझे Fasting Plasma Glucose और HbA1c की दोबारा जांच करानी चाहिए?',
        'मेरी समग्र स्वास्थ्य स्थिति के आधार पर LDL Cholesterol और Triglycerides का सही लक्ष्य क्या होना चाहिए?',
        'क्या Serum Ferritin (24 ng/mL) और Vitamin D (21 ng/mL) के लिए फॉलो-अप जांच या आहार बदलाव की जरूरत है?',
      ],
      limitationsAndCaveats: [
        'यह केवल MediLens AI की कार्यक्षमता दिखाने के लिए बनाया गया काल्पनिक डेमो डेटा है।',
        'प्रयोगशाला के उपकरण और मानकों के अनुसार संदर्भ सीमाएँ अलग-अलग हो सकती हैं।',
        'सीमा से बाहर के संकेतक केवल संख्यात्मक तुलना हैं, चिकित्सा निदान नहीं।',
      ],
    },
    medicalDisclaimer:
      'काल्पनिक डेमो सूचना और चिकित्सा अस्वीकरण: इस नमूना रिपोर्ट में केवल प्रदर्शन हेतु काल्पनिक डेटा है। MediLens AI किसी बीमारी का निदान नहीं करता, दवा नहीं लिखता और डॉक्टर की सलाह का विकल्प नहीं है। कृपया अपने परीक्षण परिणामों पर योग्य चिकित्सक से परामर्श लें।',
  },
};

export function getSampleDemoReport(language: SupportedLanguage = 'en'): AnalyzedReport {
  const copy = LOCALIZED_COPY[language];
  return {
    id: 'sample-demo-report',
    fileName: 'Sample-Metabolic-Lipid-Panel-Demo.pdf',
    fileSizeBytes: 248320,
    mimeType: 'application/pdf',
    analyzedAt: new Date().toISOString(),
    language,
    isSampleDemo: true,
    reportTitle: copy.reportTitle,
    labName: 'Horizon Diagnostics (Fictional Demo Lab)',
    reportDate: '2026-12-10',
    patientContextNote: copy.patientContextNote,
    parameters: BASE_DEMO_PARAMETERS.map((param) => ({
      ...param,
      category: copy.categories[param.id],
      simpleExplanation: copy.explanations[param.id],
      importantContext: copy.contexts[param.id],
    })),
    summary: copy.summary,
    medicalDisclaimer: copy.medicalDisclaimer,
  };
}
