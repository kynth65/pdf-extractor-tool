import pdfParse from 'pdf-parse';
import { PDFExtractionResult, PDFMetadata, QualityMetrics } from '../types';

export class PDFExtractor {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  private static readonly MIN_CONFIDENCE_THRESHOLD = 0.3;

  /**
   * Main extraction method that handles different PDF types
   */
  static async extractFromBuffer(
    buffer: Buffer,
    fileName: string
  ): Promise<PDFExtractionResult> {
    const startTime = Date.now();

    try {
      // Validate file size
      if (buffer.length > this.MAX_FILE_SIZE) {
        throw new Error(`File size exceeds ${this.MAX_FILE_SIZE / 1024 / 1024}MB limit`);
      }

      // Primary extraction using pdf-parse
      const pdfData = await pdfParse(buffer);

      const rawText = pdfData.text;
      const pageCount = pdfData.numpages;

      // Preprocess the extracted text
      const processedText = this.preprocessText(rawText);

      // Generate quality metrics
      const qualityMetrics = this.assessQuality(rawText, processedText, pageCount);

      // Create metadata
      const metadata: PDFMetadata = {
        fileName,
        fileSize: buffer.length,
        pageCount,
        extractionMethod: 'text',
        processingTime: Date.now() - startTime,
        createdAt: new Date(),
      };

      return {
        rawText,
        processedText,
        metadata,
        qualityMetrics,
      };
    } catch (error) {
      throw new Error(`PDF extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract text from a File object (for browser uploads)
   */
  static async extractFromFile(file: File): Promise<PDFExtractionResult> {
    const buffer = Buffer.from(await file.arrayBuffer());
    return this.extractFromBuffer(buffer, file.name);
  }

  /**
   * Preprocess raw text to improve quality for AI processing
   */
  private static preprocessText(rawText: string): string {
    let processed = rawText;

    // Remove excessive whitespace while preserving structure
    processed = processed.replace(/[ \t]+/g, ' '); // Multiple spaces/tabs to single space
    processed = processed.replace(/\n{3,}/g, '\n\n'); // Multiple newlines to double newline

    // Clean up common PDF artifacts
    processed = processed.replace(/\f/g, '\n'); // Form feeds to newlines
    processed = processed.replace(/\r\n/g, '\n'); // Windows line endings
    processed = processed.replace(/\r/g, '\n'); // Mac line endings

    // Remove page numbers and headers/footers (basic patterns)
    const lines = processed.split('\n');
    const cleanedLines = lines.filter((line, index) => {
      const trimmed = line.trim();

      // Skip likely page numbers (standalone numbers)
      if (/^\d{1,3}$/.test(trimmed)) {
        return false;
      }

      // Skip very short lines at beginning/end that are likely headers/footers
      if (trimmed.length < 3 && (index < 3 || index > lines.length - 3)) {
        return false;
      }

      return true;
    });

    processed = cleanedLines.join('\n');

    // Remove leading/trailing whitespace
    processed = processed.trim();

    return processed;
  }

  /**
   * Assess the quality of extracted text
   */
  private static assessQuality(
    rawText: string,
    processedText: string,
    pageCount: number
  ): QualityMetrics {
    const issues: string[] = [];
    let textQuality = 1.0;
    let structureQuality = 1.0;

    // Check for basic text extraction issues
    if (rawText.length < 100) {
      issues.push('Very short text extracted - possible OCR needed');
      textQuality *= 0.3;
    }

    // Check for garbled text (high ratio of non-alphanumeric characters)
    const alphanumericRatio = (rawText.match(/[a-zA-Z0-9\s]/g) || []).length / rawText.length;
    if (alphanumericRatio < 0.7) {
      issues.push('High ratio of special characters - possible encoding issues');
      textQuality *= 0.5;
    }

    // Check for reasonable text per page ratio
    const textPerPage = rawText.length / pageCount;
    if (textPerPage < 200) {
      issues.push('Low text density - document may be image-based');
      textQuality *= 0.4;
    }

    // Check for structure indicators
    const hasHeaders = /^[A-Z\s]{5,}$/m.test(processedText);
    const hasBullets = /^[\s]*[\u2022\u25E6\u25AA\u25AB\u25CF\-\*]\s/m.test(processedText);

    if (!hasHeaders && !hasBullets) {
      issues.push('Limited document structure detected');
      structureQuality *= 0.7;
    }

    // Word count and readability
    const words = processedText.split(/\s+/).filter(word => word.length > 0);
    const wordCount = words.length;
    const avgWordLength = words.reduce((sum, word) => sum + word.length, 0) / wordCount;

    // Simple readability score (based on word length and sentence structure)
    const sentences = processedText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const avgSentenceLength = wordCount / sentences.length;
    const readabilityScore = Math.max(0, Math.min(1,
      1 - (Math.abs(avgWordLength - 5) * 0.1) - (Math.abs(avgSentenceLength - 15) * 0.01)
    ));

    // Calculate overall confidence
    const confidence = (textQuality + structureQuality + readabilityScore) / 3;

    return {
      textQuality,
      structureQuality,
      confidence,
      issuesDetected: issues,
      wordCount,
      readabilityScore,
    };
  }

  /**
   * Detect document sections for better AI processing
   */
  static detectSections(text: string): { [key: string]: string } {
    const sections: { [key: string]: string } = {};
    const lines = text.split('\n');

    let currentSection = 'introduction';
    let currentContent: string[] = [];

    // Common section headers in agricultural plans
    const sectionPatterns = [
      { key: 'executive_summary', patterns: /executive\s+summary|summary/i },
      { key: 'introduction', patterns: /introduction|background/i },
      { key: 'goals', patterns: /goals?|objectives?|targets?/i },
      { key: 'problems', patterns: /problems?|issues?|concerns?/i },
      { key: 'bmps', patterns: /best\s+management\s+practices?|bmps?|management\s+measures?|recommendations?/i },
      { key: 'implementation', patterns: /implementation|action\s+plan|timeline/i },
      { key: 'monitoring', patterns: /monitoring|evaluation|assessment/i },
      { key: 'funding', patterns: /funding|cost|budget|financing/i },
    ];

    for (const line of lines) {
      const trimmed = line.trim();

      // Check if this line is a section header
      let newSection = null;
      for (const pattern of sectionPatterns) {
        if (pattern.patterns.test(trimmed) && trimmed.length < 100) {
          newSection = pattern.key;
          break;
        }
      }

      if (newSection) {
        // Save previous section
        if (currentContent.length > 0) {
          sections[currentSection] = currentContent.join('\n').trim();
        }

        currentSection = newSection;
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }

    // Save final section
    if (currentContent.length > 0) {
      sections[currentSection] = currentContent.join('\n').trim();
    }

    return sections;
  }

  /**
   * Extract specific patterns commonly found in agricultural documents
   */
  static extractPatterns(text: string): {
    goals: string[];
    bmps: string[];
    quantitativeData: Array<{ value: string; context: string }>;
  } {
    const goals: string[] = [];
    const bmps: string[] = [];
    const quantitativeData: Array<{ value: string; context: string }> = [];

    // Goal patterns - often start with action words
    const goalPatterns = [
      /(?:reduce|decrease|improve|increase|restore|protect|maintain|achieve|establish)\s+[^.!?]*[.!?]/gi,
      /(?:goal|objective|target):\s*[^.!?]*[.!?]/gi,
    ];

    // BMP patterns - often include implementation language
    const bmpPatterns = [
      /(?:implement|install|construct|establish|create|develop)\s+[^.!?]*(?:practice|system|structure|program)[^.!?]*[.!?]/gi,
      /(?:best\s+management\s+practice|BMP):\s*[^.!?]*[.!?]/gi,
    ];

    // Quantitative data patterns
    const quantPatterns = [
      /(?:\$)?[\d,]+(?:\.\d+)?\s*(?:million|thousand|%|percent|acres?|miles?|tons?|pounds?|years?|dollars?)/gi,
      /(?:reduce|reduction|decrease)\s+(?:by\s+)?(?:\$)?[\d,]+(?:\.\d+)?\s*(?:%|percent)/gi,
    ];

    for (const pattern of goalPatterns) {
      const matches = text.match(pattern) || [];
      goals.push(...matches.map(match => match.trim()));
    }

    for (const pattern of bmpPatterns) {
      const matches = text.match(pattern) || [];
      bmps.push(...matches.map(match => match.trim()));
    }

    for (const pattern of quantPatterns) {
      const matches = text.match(pattern) || [];
      for (const match of matches) {
        // Get surrounding context (50 characters before and after)
        const index = text.indexOf(match);
        const start = Math.max(0, index - 50);
        const end = Math.min(text.length, index + match.length + 50);
        const context = text.substring(start, end).trim();

        quantitativeData.push({
          value: match.trim(),
          context,
        });
      }
    }

    return { goals, bmps, quantitativeData };
  }

  /**
   * Validate extraction results against common requirements
   */
  static validateExtraction(result: PDFExtractionResult): {
    isValid: boolean;
    warnings: string[];
    suggestions: string[];
  } {
    const warnings: string[] = [];
    const suggestions: string[] = [];
    let isValid = true;

    if (result.qualityMetrics.confidence < this.MIN_CONFIDENCE_THRESHOLD) {
      isValid = false;
      warnings.push(`Low extraction confidence: ${(result.qualityMetrics.confidence * 100).toFixed(1)}%`);
      suggestions.push('Consider trying OCR or manual text extraction');
    }

    if (result.qualityMetrics.wordCount < 500) {
      warnings.push('Document appears very short for an agricultural plan');
      suggestions.push('Verify this is the complete document');
    }

    if (result.qualityMetrics.issuesDetected.length > 0) {
      warnings.push(`Quality issues detected: ${result.qualityMetrics.issuesDetected.join(', ')}`);
    }

    if (result.qualityMetrics.structureQuality < 0.5) {
      suggestions.push('Document structure is unclear - AI extraction may be less accurate');
    }

    return { isValid, warnings, suggestions };
  }
}