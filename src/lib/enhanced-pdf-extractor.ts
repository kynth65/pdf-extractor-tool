import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PDFExtractionResult, PDFMetadata, QualityMetrics } from '../types';

// Configure PDF.js worker for server-side rendering
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
} else {
  // Node.js environment - use the legacy worker (matches the import)
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
}

export class EnhancedPDFExtractor {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly MIN_CONFIDENCE_THRESHOLD = 0.3;
  private static readonly CHUNK_SIZE = 5; // Process PDFs in chunks of 5 pages

  /**
   * Enhanced extraction method using PDF.js for better accuracy
   */
  static async extractFromBuffer(
    buffer: Buffer,
    fileName: string,
    options?: {
      maxPages?: number;
      specificPages?: number[];
      preserveStructure?: boolean;
    }
  ): Promise<PDFExtractionResult> {
    const startTime = Date.now();

    try {
      // Validate file size
      if (buffer.length > this.MAX_FILE_SIZE) {
        throw new Error(`File size exceeds ${this.MAX_FILE_SIZE / 1024 / 1024}MB limit`);
      }

      // Load PDF document - Convert Buffer to Uint8Array for PDF.js
      const uint8Array = new Uint8Array(buffer);
      const loadingTask = pdfjsLib.getDocument({
        data: uint8Array,
        useSystemFonts: true,
        verbosity: 0, // Reduce console output
      });

      const pdfDocument = await loadingTask.promise;
      const pageCount = pdfDocument.numPages;

      // Determine which pages to process
      const pagesToProcess = this.determinePagesToProcess(
        pageCount,
        options?.specificPages,
        options?.maxPages
      );

      console.log(`Processing ${pagesToProcess.length} pages from ${fileName}`);

      // Extract text with enhanced structure preservation
      const { rawText, processedText, pageTexts } = await this.extractTextWithStructure(
        pdfDocument,
        pagesToProcess,
        options?.preserveStructure ?? true
      );

      // Generate enhanced quality metrics
      const qualityMetrics = this.assessEnhancedQuality(
        rawText,
        processedText,
        pageCount,
        pageTexts
      );

      // Create metadata
      const metadata: PDFMetadata = {
        fileName,
        fileSize: buffer.length,
        pageCount,
        extractionMethod: 'pdfjs-enhanced',
        processingTime: Date.now() - startTime,
        createdAt: new Date(),
        pagesProcessed: pagesToProcess,
      };

      // Clean up
      await pdfDocument.destroy();

      return {
        rawText,
        processedText,
        metadata,
        qualityMetrics,
        pageTexts,
      };
    } catch (error) {
      throw new Error(`Enhanced PDF extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from File object (browser environment)
   */
  static async extractFromFile(
    file: File,
    options?: {
      maxPages?: number;
      specificPages?: number[];
      preserveStructure?: boolean;
    }
  ): Promise<PDFExtractionResult> {
    const buffer = Buffer.from(await file.arrayBuffer());
    return this.extractFromBuffer(buffer, file.name, options);
  }

  /**
   * Determine which pages to process based on options - COMPREHENSIVE MODE for agricultural docs
   */
  private static determinePagesToProcess(
    totalPages: number,
    specificPages?: number[],
    maxPages?: number
  ): number[] {
    if (specificPages && specificPages.length > 0) {
      return specificPages.filter(page => page >= 1 && page <= totalPages);
    }

    // For agricultural documents, we need ALL content for accurate extraction
    // Only limit pages for extremely large documents (>100 pages)
    if (maxPages && maxPages < totalPages && totalPages > 100) {
      console.log(`⚠️ Large document (${totalPages} pages) - sampling strategy applied`);

      // More comprehensive sampling for large documents
      const pages = [];
      const firstPages = Math.min(10, Math.floor(maxPages * 0.4)); // 40% from beginning
      const middlePages = Math.min(10, Math.floor(maxPages * 0.4)); // 40% from middle
      const lastPages = Math.min(5, maxPages - firstPages - middlePages); // 20% from end

      // First pages (critical for goals and overview)
      for (let i = 1; i <= firstPages; i++) {
        pages.push(i);
      }

      // Middle pages (implementation and BMPs are often here)
      if (middlePages > 0) {
        const middleStart = Math.floor(totalPages * 0.25);
        const middleEnd = Math.floor(totalPages * 0.75);
        const increment = Math.floor((middleEnd - middleStart) / middlePages);
        for (let i = 0; i < middlePages; i++) {
          pages.push(Math.min(totalPages, middleStart + (i * increment)));
        }
      }

      // Last pages (monitoring and appendices)
      for (let i = Math.max(1, totalPages - lastPages + 1); i <= totalPages; i++) {
        if (!pages.includes(i)) {
          pages.push(i);
        }
      }

      return pages.sort((a, b) => a - b);
    }

    // Process ALL pages for comprehensive extraction (this is the key change!)
    console.log(`📄 Processing ALL ${totalPages} pages for comprehensive agricultural data extraction`);
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  /**
   * Extract text with enhanced structure preservation
   */
  private static async extractTextWithStructure(
    pdfDocument: unknown,
    pagesToProcess: number[],
    preserveStructure: boolean
  ): Promise<{
    rawText: string;
    processedText: string;
    pageTexts: Array<{ page: number; text: string; wordCount: number }>;
  }> {
    const pageTexts: Array<{ page: number; text: string; wordCount: number }> = [];
    const allRawText: string[] = [];

    // Process pages in chunks to manage memory
    for (let i = 0; i < pagesToProcess.length; i += this.CHUNK_SIZE) {
      const chunk = pagesToProcess.slice(i, i + this.CHUNK_SIZE);

      const chunkPromises = chunk.map(async (pageNum) => {
        try {
          const page = await (pdfDocument as { getPage: (n: number) => Promise<{ getTextContent: () => Promise<unknown> }> }).getPage(pageNum);
          const textContent = await page.getTextContent();

          let pageText: string;
          if (preserveStructure) {
            pageText = this.extractStructuredText(textContent);
          } else {
            pageText = (textContent as { items: Array<{ str: string }> }).items.map((item) => item.str).join(' ');
          }

          const wordCount = pageText.split(/\s+/).filter(word => word.length > 0).length;

          return {
            page: pageNum,
            text: pageText,
            wordCount
          };
        } catch (error) {
          console.warn(`Failed to process page ${pageNum}:`, error);
          return {
            page: pageNum,
            text: '',
            wordCount: 0
          };
        }
      });

      const chunkResults = await Promise.all(chunkPromises);
      pageTexts.push(...chunkResults);

      // Add to raw text
      chunkResults.forEach(result => {
        if (result.text.trim()) {
          allRawText.push(`\n--- Page ${result.page} ---\n${result.text}`);
        }
      });
    }

    const rawText = allRawText.join('\n');
    const processedText = this.enhancedPreprocessText(rawText);

    return { rawText, processedText, pageTexts };
  }

  /**
   * Extract text with better structure preservation using PDF.js text positioning
   */
  private static extractStructuredText(textContent: unknown): string {
    const items = (textContent as { items: Array<{ str: string; transform: number[] }> }).items;
    const lines: string[] = [];
    let currentLine = '';
    let lastY = -1;
    let lastX = -1;

    items.forEach((item: { str: string; transform: number[] }) => {
      const { str, transform } = item;
      const x = transform[4];
      const y = transform[5];

      // Check if we're on a new line (significant Y change)
      if (lastY !== -1 && Math.abs(y - lastY) > 2) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }
        currentLine = str;
      } else {
        // Same line - check for spacing
        if (lastX !== -1 && x - lastX > 10) {
          currentLine += ' '; // Add space for significant horizontal gaps
        }
        currentLine += str;
      }

      lastY = y;
      lastX = x + (str.length * 6); // Approximate width
    });

    // Add the last line
    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    return lines.join('\n');
  }

  /**
   * Enhanced text preprocessing with NUMERICAL DATA PRESERVATION for agricultural docs
   */
  private static enhancedPreprocessText(rawText: string): string {
    let processed = rawText;

    // CRITICAL: Preserve numerical data patterns first
    processed = this.preserveNumericalData(processed);

    // Preserve paragraph structure while cleaning
    processed = processed.replace(/[ \t]+/g, ' '); // Multiple spaces/tabs to single space
    processed = processed.replace(/\n{4,}/g, '\n\n\n'); // Limit excessive newlines

    // Clean up PDF artifacts while preserving structure
    processed = processed.replace(/\f/g, '\n\n'); // Form feeds to paragraph breaks
    processed = processed.replace(/\r\n/g, '\n'); // Normalize line endings
    processed = processed.replace(/\r/g, '\n');

    // Improve bullet point detection and formatting
    processed = processed.replace(/^[\s]*[•▪▫◦‣⁃]\s*/gm, '• ');
    processed = processed.replace(/^[\s]*[\u2022\u25E6\u25AA\u25AB\u25CF]\s*/gm, '• ');

    // Enhance numbered list detection
    processed = processed.replace(/^[\s]*(\d+)[\.\)]\s*/gm, '$1. ');

    // Preserve table-like structures (important for agricultural data)
    processed = this.preserveTableStructures(processed);

    // Preserve section headers (all caps lines that aren't too long)
    const lines = processed.split('\n');
    const enhancedLines = lines.map(line => {
      const trimmed = line.trim();
      // If it's all caps and reasonable length, likely a header
      if (trimmed.length > 5 && trimmed.length < 80 &&
          trimmed === trimmed.toUpperCase() &&
          /^[A-Z\s\d\-:]+$/.test(trimmed)) {
        return `\n${trimmed}\n`;
      }
      return line;
    });

    processed = enhancedLines.join('\n');

    // Clean up excessive spacing created by header formatting
    processed = processed.replace(/\n{4,}/g, '\n\n');
    processed = processed.trim();

    return processed;
  }

  /**
   * Preserve numerical data patterns critical for agricultural analysis
   */
  private static preserveNumericalData(text: string): string {
    let processed = text;

    // Preserve percentage values (critical for agricultural targets)
    processed = processed.replace(/(\d+(?:\.\d+)?)\s*%/g, ' $1% ');

    // Preserve dollar amounts (cost data)
    processed = processed.replace(/\$\s*(\d+(?:,\d+)*(?:\.\d+)?)/g, ' $$$1 ');

    // Preserve acreage data
    processed = processed.replace(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(acres?|ac\.?)/gi, ' $1 $2 ');

    // Preserve measurement units
    processed = processed.replace(/(\d+(?:\.\d+)?)\s*(mg\/L|ppm|cfs|tons?|lbs?|feet|ft\.?|miles?|mi\.?)/gi, ' $1 $2 ');

    // Preserve year ranges and deadlines
    processed = processed.replace(/(\d{4})\s*[-–—]\s*(\d{4})/g, ' $1-$2 ');
    processed = processed.replace(/(by\s+)(\d{4})/gi, ' $1$2 ');

    // Preserve numbered lists with values (e.g., "1. Install 45 BMPs")
    processed = processed.replace(/(\d+)\.\s+(\w+\s+)(\d+(?:,\d+)*(?:\.\d+)?)/g, '$1. $2$3');

    return processed;
  }

  /**
   * Preserve table-like structures often found in agricultural documents
   */
  private static preserveTableStructures(text: string): string {
    const lines = text.split('\n');
    const preservedLines = lines.map(line => {
      // If line has multiple numbers separated by spaces/tabs, likely a table row
      const numberMatches = line.match(/\d+(?:\.\d+)?/g);
      if (numberMatches && numberMatches.length >= 3) {
        // Add table markers to help AI identify tabular data
        return `[TABLE_ROW] ${line.trim()} [/TABLE_ROW]`;
      }

      // Preserve lines that look like headers with consistent formatting
      if (line.trim().length > 20 && /^[A-Za-z\s\-:]+$/.test(line.trim())) {
        const trimmed = line.trim();
        if (trimmed.includes('  ') || trimmed.includes('\t')) {
          return `[TABLE_HEADER] ${trimmed} [/TABLE_HEADER]`;
        }
      }

      return line;
    });

    return preservedLines.join('\n');
  }

  /**
   * Enhanced quality assessment with page-level analysis
   */
  private static assessEnhancedQuality(
    rawText: string,
    processedText: string,
    pageCount: number,
    pageTexts: Array<{ page: number; text: string; wordCount: number }>
  ): QualityMetrics {
    const issues: string[] = [];
    let textQuality = 1.0;
    let structureQuality = 1.0;

    // Enhanced text quality checks
    if (rawText.length < 100) {
      issues.push('Very short text extracted - possible OCR needed');
      textQuality *= 0.3;
    }

    // Check for consistent extraction across pages
    const emptyPages = pageTexts.filter(p => p.wordCount < 10).length;
    if (emptyPages > pageCount * 0.3) {
      issues.push('Many pages have little extractable text - document may be image-based');
      textQuality *= 0.4;
    }

    // Enhanced character encoding check
    const alphanumericRatio = (rawText.match(/[a-zA-Z0-9\s]/g) || []).length / rawText.length;
    if (alphanumericRatio < 0.7) {
      issues.push('High ratio of special characters - possible encoding issues');
      textQuality *= 0.5;
    }

    // Check text distribution across pages
    const avgWordsPerPage = pageTexts.reduce((sum, p) => sum + p.wordCount, 0) / pageTexts.length;
    if (avgWordsPerPage < 50) {
      issues.push('Low average words per page - may indicate poor text extraction');
      textQuality *= 0.6;
    }

    // Enhanced structure detection
    const hasHeaders = /^[A-Z\s]{10,80}$/m.test(processedText);
    const hasBullets = /^[\s]*•\s/m.test(processedText);
    const hasNumberedLists = /^\d+\.\s/m.test(processedText);
    const hasParagraphs = processedText.split('\n\n').length > 3;

    let structureScore = 0;
    if (hasHeaders) structureScore += 0.3;
    if (hasBullets) structureScore += 0.25;
    if (hasNumberedLists) structureScore += 0.25;
    if (hasParagraphs) structureScore += 0.2;

    structureQuality = Math.min(1.0, structureScore);

    if (structureQuality < 0.5) {
      issues.push('Limited document structure detected');
    }

    // Enhanced readability calculation
    const words = processedText.split(/\s+/).filter(word => word.length > 0);
    const wordCount = words.length;
    const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / wordCount;

    const sentences = processedText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = wordCount / (sentences.length || 1);

    // More sophisticated readability score
    const readabilityScore = Math.max(0, Math.min(1,
      1 - (Math.abs(avgWordLength - 5) * 0.05) - (Math.abs(avgSentenceLength - 20) * 0.005)
    ));

    // Calculate overall confidence with page-level metrics
    const confidence = (textQuality * 0.4 + structureQuality * 0.3 + readabilityScore * 0.3);

    return {
      textQuality,
      structureQuality,
      confidence,
      issuesDetected: issues,
      wordCount,
      readabilityScore,
      pagesProcessed: pageTexts.length,
      avgWordsPerPage: Math.round(avgWordsPerPage),
    };
  }

  /**
   * Extract text from specific pages only (useful for large documents)
   */
  static async extractFromPages(
    buffer: Buffer,
    fileName: string,
    pages: number[]
  ): Promise<PDFExtractionResult> {
    return this.extractFromBuffer(buffer, fileName, { specificPages: pages });
  }

  /**
   * Quick preview extraction (first few pages only)
   */
  static async extractPreview(
    buffer: Buffer,
    fileName: string,
    maxPages: number = 3
  ): Promise<PDFExtractionResult> {
    return this.extractFromBuffer(buffer, fileName, { maxPages });
  }
}