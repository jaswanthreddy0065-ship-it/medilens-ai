import { jsPDF } from 'jspdf';
import type { AnalyzedReport, ParameterStatus, SupportedLanguage } from '../types/medical';

const STATUS_TEXT: Record<SupportedLanguage, Record<ParameterStatus, string>> = {
  en: {
    within_range: 'Within Range',
    above_range: 'Above Range',
    below_range: 'Below Range',
    unavailable: 'Unavailable',
  },
  te: {
    within_range: 'సాధారణ పరిధిలో',
    above_range: 'పరిధి కంటే ఎక్కువ',
    below_range: 'పరిధి కంటే తక్కువ',
    unavailable: 'అందుబాటులో లేదు',
  },
  hi: {
    within_range: 'सामान्य सीमा में',
    above_range: 'सीमा से अधिक',
    below_range: 'सीमा से कम',
    unavailable: 'अनुपलब्ध',
  },
};

const SECTION_LABELS: Record<
  SupportedLanguage,
  {
    headerSubtitle: string;
    demoBanner: string;
    overview: string;
    parameters: string;
    observations: string;
    questions: string;
    disclaimer: string;
    valueLabel: string;
    rangeLabel: string;
    explanationLabel: string;
    contextLabel: string;
    pageLabel: string;
  }
> = {
  en: {
    headerSubtitle: 'Educational Laboratory Report Summary',
    demoBanner: 'FICTIONAL SAMPLE DEMONSTRATION DATA',
    overview: 'Report Overview',
    parameters: 'Extracted Parameters & Reference Ranges',
    observations: 'Important Observations',
    questions: 'Questions to Discuss With Your Doctor',
    disclaimer: 'Medical Safety & Disclaimer',
    valueLabel: 'Measured',
    rangeLabel: 'Reference Range',
    explanationLabel: 'Simple Explanation',
    contextLabel: 'Context & Limitations',
    pageLabel: 'Page',
  },
  te: {
    headerSubtitle: 'విద్యాపరమైన ప్రయోగశాల నివేదిక సారాంశం',
    demoBanner: 'కల్పిత నమూనా డెమో డేటా',
    overview: 'నివేదిక సారాంశం',
    parameters: 'పరీక్షా విలువలు మరియు రిఫరెన్స్ పరిధులు',
    observations: 'ముఖ్యమైన పరిశీలనలు',
    questions: 'మీ డాక్టర్‌ను అడగవలసిన ప్రశ్నలు',
    disclaimer: 'వైద్య భద్రత మరియు నిరాకరణ',
    valueLabel: 'విలువ',
    rangeLabel: 'రిఫరెన్స్ పరిధి',
    explanationLabel: 'సరళమైన వివరణ',
    contextLabel: 'సందర్భం మరియు పరిమితులు',
    pageLabel: 'పేజీ',
  },
  hi: {
    headerSubtitle: 'शैक्षिक प्रयोगशाला रिपोर्ट सारांश',
    demoBanner: 'काल्पनिक नमूना डेमो डेटा',
    overview: 'रिपोर्ट सारांश',
    parameters: 'परीक्षण मान और संदर्भ सीमाएँ',
    observations: 'महत्वपूर्ण अवलोकन',
    questions: 'अपने डॉक्टर से पूछने के लिए प्रश्न',
    disclaimer: 'चिकित्सा सुरक्षा और अस्वीकरण',
    valueLabel: 'मापा गया मान',
    rangeLabel: 'संदर्भ सीमा',
    explanationLabel: 'सरल व्याख्या',
    contextLabel: 'संदर्भ और सीमाएँ',
    pageLabel: 'पृष्ठ',
  },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function downloadReportPdf(report: AnalyzedReport): Promise<void> {
  if (document.fonts) {
    await Promise.allSettled([
      document.fonts.load('400 18px "Noto Sans Telugu"'),
      document.fonts.load('700 22px "Noto Sans Telugu"'),
      document.fonts.load('400 18px "Noto Sans Devanagari"'),
      document.fonts.load('700 22px "Noto Sans Devanagari"'),
      document.fonts.ready,
    ]);
  }

  const pageWidth = 1240;
  const pageHeight = 1754;
  const margin = 80;
  const contentWidth = pageWidth - margin * 2;
  const labels = SECTION_LABELS[report.language];
  const statusLabels = STATUS_TEXT[report.language];
  const fontFamily = '"DM Sans", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
  const displayFamily = '"Plus Jakarta Sans", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
  const monoFamily = '"JetBrains Mono", "DM Sans", "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';

  const pages: HTMLCanvasElement[] = [];

  const createPage = (): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; y: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = pageWidth;
    canvas.height = pageHeight;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, pageWidth, pageHeight);

    // Top clinical navy rule
    ctx.fillStyle = '#173B67';
    ctx.fillRect(0, 0, pageWidth, 10);

    pages.push(canvas);
    return { canvas, ctx, y: 76 };
  };

  let page = createPage();

  const ensureSpace = (neededHeight: number) => {
    if (page.y + neededHeight > pageHeight - 90) {
      page = createPage();
    }
  };

  // Header
  page.ctx.fillStyle = '#173B67';
  page.ctx.font = `700 34px ${displayFamily}`;
  page.ctx.fillText('MediLens AI', margin, page.y);

  page.ctx.fillStyle = '#4DA8DA';
  page.ctx.font = `600 18px ${fontFamily}`;
  page.ctx.fillText(labels.headerSubtitle, margin + 215, page.y - 4);
  page.y += 28;

  if (report.isSampleDemo) {
    page.ctx.fillStyle = '#FEF3C7';
    page.ctx.fillRect(margin, page.y, contentWidth, 38);
    page.ctx.strokeStyle = '#F59E0B';
    page.ctx.lineWidth = 1.5;
    page.ctx.strokeRect(margin, page.y, contentWidth, 38);
    page.ctx.fillStyle = '#92400E';
    page.ctx.font = `700 16px ${fontFamily}`;
    page.ctx.fillText(labels.demoBanner, margin + 16, page.y + 25);
    page.y += 56;
  }

  page.ctx.fillStyle = '#172B4D';
  page.ctx.font = `700 26px ${displayFamily}`;
  const titleLines = wrapText(page.ctx, report.reportTitle, contentWidth);
  for (const line of titleLines) {
    page.ctx.fillText(line, margin, page.y);
    page.y += 34;
  }

  page.ctx.fillStyle = '#718096';
  page.ctx.font = `500 17px ${fontFamily}`;
  page.ctx.fillText(
    `${report.labName}  ·  ${report.reportDate}  ·  ${report.fileName}`,
    margin,
    page.y + 4,
  );
  page.y += 30;

  // Divider
  page.ctx.strokeStyle = '#E2E8F0';
  page.ctx.lineWidth = 1.5;
  page.ctx.beginPath();
  page.ctx.moveTo(margin, page.y);
  page.ctx.lineTo(pageWidth - margin, page.y);
  page.ctx.stroke();
  page.y += 34;

  // Overview
  page.ctx.fillStyle = '#173B67';
  page.ctx.font = `700 22px ${displayFamily}`;
  page.ctx.fillText(labels.overview, margin, page.y);
  page.y += 30;

  page.ctx.fillStyle = '#172B4D';
  page.ctx.font = `400 18px ${fontFamily}`;
  for (const line of wrapText(page.ctx, report.summary.overview, contentWidth)) {
    ensureSpace(30);
    page.ctx.fillText(line, margin, page.y);
    page.y += 28;
  }
  page.y += 24;

  // Parameters Header
  ensureSpace(80);
  page.ctx.fillStyle = '#173B67';
  page.ctx.font = `700 22px ${displayFamily}`;
  page.ctx.fillText(labels.parameters, margin, page.y);
  page.y += 28;

  for (const param of report.parameters) {
    page.ctx.font = `400 17px ${fontFamily}`;
    const expLines = wrapText(page.ctx, `${labels.explanationLabel}: ${param.simpleExplanation}`, contentWidth - 36);
    const ctxLines = wrapText(page.ctx, `${labels.contextLabel}: ${param.importantContext}`, contentWidth - 36);
    const cardHeight = 76 + expLines.length * 25 + ctxLines.length * 24 + 26;

    ensureSpace(cardHeight + 18);

    // Card background
    page.ctx.fillStyle = '#F6F9FC';
    page.ctx.fillRect(margin, page.y, contentWidth, cardHeight);
    page.ctx.strokeStyle = '#E2E8F0';
    page.ctx.lineWidth = 1.2;
    page.ctx.strokeRect(margin, page.y, contentWidth, cardHeight);

    let cardY = page.y + 30;

    // Test Name + Status
    page.ctx.fillStyle = '#172B4D';
    page.ctx.font = `700 19px ${displayFamily}`;
    page.ctx.fillText(param.testName, margin + 18, cardY);

    const statusColor =
      param.status === 'within_range'
        ? '#15803D'
        : param.status === 'above_range'
          ? '#B45309'
          : param.status === 'below_range'
            ? '#0369A1'
            : '#475569';
    page.ctx.fillStyle = statusColor;
    page.ctx.font = `700 16px ${fontFamily}`;
    const statusStr = statusLabels[param.status];
    const statusWidth = page.ctx.measureText(statusStr).width;
    page.ctx.fillText(statusStr, margin + contentWidth - statusWidth - 18, cardY);

    cardY += 28;
    page.ctx.fillStyle = '#172B4D';
    page.ctx.font = `600 17px ${monoFamily}`;
    const unitPart = param.unit !== 'Unavailable' ? ` ${param.unit}` : '';
    page.ctx.fillText(
      `${labels.valueLabel}: ${param.measuredValue}${unitPart}   |   ${labels.rangeLabel}: ${param.referenceRangeText}${unitPart}`,
      margin + 18,
      cardY,
    );

    cardY += 30;
    page.ctx.fillStyle = '#172B4D';
    page.ctx.font = `400 17px ${fontFamily}`;
    for (const line of expLines) {
      page.ctx.fillText(line, margin + 18, cardY);
      cardY += 25;
    }

    cardY += 6;
    page.ctx.fillStyle = '#718096';
    page.ctx.font = `400 16px ${fontFamily}`;
    for (const line of ctxLines) {
      page.ctx.fillText(line, margin + 18, cardY);
      cardY += 24;
    }

    page.y += cardHeight + 16;
  }

  // Observations
  if (report.summary.keyObservations.length > 0) {
    ensureSpace(90);
    page.y += 10;
    page.ctx.fillStyle = '#173B67';
    page.ctx.font = `700 22px ${displayFamily}`;
    page.ctx.fillText(labels.observations, margin, page.y);
    page.y += 28;

    page.ctx.fillStyle = '#172B4D';
    page.ctx.font = `400 17px ${fontFamily}`;
    for (const obs of report.summary.keyObservations) {
      const lines = wrapText(page.ctx, `• ${obs}`, contentWidth);
      ensureSpace(lines.length * 26 + 10);
      for (const line of lines) {
        page.ctx.fillText(line, margin, page.y);
        page.y += 26;
      }
      page.y += 6;
    }
  }

  // Questions for doctor
  if (report.summary.questionsForDoctor.length > 0) {
    ensureSpace(90);
    page.y += 12;
    page.ctx.fillStyle = '#173B67';
    page.ctx.font = `700 22px ${displayFamily}`;
    page.ctx.fillText(labels.questions, margin, page.y);
    page.y += 28;

    page.ctx.fillStyle = '#172B4D';
    page.ctx.font = `400 17px ${fontFamily}`;
    for (const q of report.summary.questionsForDoctor) {
      const lines = wrapText(page.ctx, `• ${q}`, contentWidth);
      ensureSpace(lines.length * 26 + 10);
      for (const line of lines) {
        page.ctx.fillText(line, margin, page.y);
        page.y += 26;
      }
      page.y += 6;
    }
  }

  // Medical Disclaimer box
  page.ctx.font = `400 16px ${fontFamily}`;
  const disclaimerLines = wrapText(page.ctx, report.medicalDisclaimer, contentWidth - 36);
  const disclaimerBoxHeight = 56 + disclaimerLines.length * 24;
  ensureSpace(disclaimerBoxHeight + 24);
  page.y += 16;

  page.ctx.fillStyle = '#F6F9FC';
  page.ctx.fillRect(margin, page.y, contentWidth, disclaimerBoxHeight);
  page.ctx.strokeStyle = '#CBD5E1';
  page.ctx.lineWidth = 1.2;
  page.ctx.strokeRect(margin, page.y, contentWidth, disclaimerBoxHeight);

  page.ctx.fillStyle = '#173B67';
  page.ctx.font = `700 17px ${displayFamily}`;
  page.ctx.fillText(labels.disclaimer, margin + 18, page.y + 30);

  let dy = page.y + 56;
  page.ctx.fillStyle = '#718096';
  page.ctx.font = `400 16px ${fontFamily}`;
  for (const line of disclaimerLines) {
    page.ctx.fillText(line, margin + 18, dy);
    dy += 24;
  }

  // Footer page numbers
  pages.forEach((canvas, index) => {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#718096';
    ctx.font = `500 14px ${fontFamily}`;
    const footerText = `MediLens AI  ·  ${labels.pageLabel} ${index + 1} / ${pages.length}`;
    ctx.fillText(footerText, margin, pageHeight - 36);
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });
  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  pages.forEach((canvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
  });

  const slug = report.isSampleDemo ? 'Sample-Demo' : 'Report';
  pdf.save(`MediLens-AI-${slug}-Summary.pdf`);
}
