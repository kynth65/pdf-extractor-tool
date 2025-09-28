import { NextRequest, NextResponse } from 'next/server';
import { PDFExtractor } from '../../../lib/pdf-extractor';
import { EnhancedPDFExtractor } from '../../../lib/enhanced-pdf-extractor';
import { AIProcessor } from '../../../lib/ai-processor';
import { ExtractionAPIResponse, OverallQuality, PDFExtractionResult, AIExtractionResult } from '../../../types';

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // Parse the uploaded file
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NO_FILE',
            message: 'No file provided',
          },
        } as ExtractionAPIResponse,
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_FILE_TYPE',
            message: 'Only PDF files are supported',
          },
        } as ExtractionAPIResponse,
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'FILE_TOO_LARGE',
            message: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`,
          },
        } as ExtractionAPIResponse,
        { status: 400 }
      );
    }

    // Check for OpenAI API key
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey || openaiApiKey === 'your_actual_openai_api_key_here') {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'MISSING_API_KEY',
            message: 'OpenAI API key not configured. Please set a valid OPENAI_API_KEY in your .env.local file.',
            details: process.env.NODE_ENV === 'development' ?
              'Get your API key from https://platform.openai.com/api-keys and update .env.local' :
              undefined,
          },
        } as ExtractionAPIResponse,
        { status: 500 }
      );
    }

    // Extract PDF content with enhanced extractor and error handling
    let pdfExtraction: PDFExtractionResult;
    try {
      // Use enhanced extractor with comprehensive extraction for agricultural documents
      pdfExtraction = await EnhancedPDFExtractor.extractFromFile(file, {
        maxPages: file.size > 30 * 1024 * 1024 ? 50 : undefined, // Only limit for extremely large files (30MB+)
        preserveStructure: true
      });
    } catch (error) {
      console.error('PDF extraction failed:', error);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'PDF_EXTRACTION_FAILED',
            message: 'Failed to extract text from PDF. The file may be corrupted, password-protected, or image-based.',
            details: process.env.NODE_ENV === 'development' ? {
              originalError: error instanceof Error ? error.message : String(error),
            } : undefined,
          },
        } as ExtractionAPIResponse,
        { status: 422 }
      );
    }

    // Validate extraction quality
    const validation = PDFExtractor.validateExtraction(pdfExtraction);
    if (!validation.isValid) {
      console.warn('PDF extraction quality issues:', validation.warnings);
    }

    // Detect document sections for better AI processing
    const sections = PDFExtractor.detectSections(pdfExtraction.processedText);

    // Initialize AI processor with error handling
    let aiProcessor: AIProcessor;
    try {
      aiProcessor = new AIProcessor(openaiApiKey, {
        model: 'gpt-4o',
        temperature: 0.1,
        maxTokens: 4000,
      });
    } catch (error) {
      console.error('AI processor initialization failed:', error);
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_API_KEY',
            message: 'Invalid OpenAI API key. Please check your configuration.',
            details: process.env.NODE_ENV === 'development' ? {
              originalError: error instanceof Error ? error.message : String(error),
            } : undefined,
          },
        } as ExtractionAPIResponse,
        { status: 401 }
      );
    }

    // Extract structured data using AI with error handling
    let aiExtraction: AIExtractionResult;
    try {
      console.log("🚀 API ROUTE - Starting AI extraction...");
      console.log("📝 API ROUTE - PDF text length:", pdfExtraction.processedText.length);
      console.log("📄 API ROUTE - Number of pages:", pdfExtraction.pageTexts?.length || 0);

      aiExtraction = await aiProcessor.extractAgriculturalData(
        pdfExtraction.processedText,
        sections,
        pdfExtraction.pageTexts
      );

      console.log("✅ API ROUTE - AI extraction completed successfully");
      console.log("📊 API ROUTE - AI Results:", {
        goals: aiExtraction.goals.length,
        bmps: aiExtraction.bmps.length,
        quantData: aiExtraction.quantitativeData.length
      });
    } catch (error) {
      console.error('❌ API ROUTE - AI processing failed:', error);

      // Handle specific OpenAI errors
      let errorCode = 'AI_PROCESSING_FAILED';
      let errorMessage = 'AI processing failed. This may be due to API rate limits or service unavailability.';
      let statusCode = 500;

      if (error instanceof Error) {
        if (error.message.includes('rate limit')) {
          errorCode = 'RATE_LIMIT_EXCEEDED';
          errorMessage = 'OpenAI API rate limit exceeded. Please try again later.';
          statusCode = 429;
        } else if (error.message.includes('quota')) {
          errorCode = 'QUOTA_EXCEEDED';
          errorMessage = 'OpenAI API quota exceeded. Please check your billing settings.';
          statusCode = 402;
        } else if (error.message.includes('API key')) {
          errorCode = 'INVALID_API_KEY';
          errorMessage = 'Invalid OpenAI API key. Please check your configuration.';
          statusCode = 401;
        }
      }

      return NextResponse.json(
        {
          success: false,
          error: {
            code: errorCode,
            message: errorMessage,
            details: process.env.NODE_ENV === 'development' ? {
              originalError: error instanceof Error ? error.message : String(error),
            } : undefined,
          },
        } as ExtractionAPIResponse,
        { status: statusCode }
      );
    }

    // Calculate overall quality assessment with error handling
    let overallQuality: OverallQuality;
    try {
      overallQuality = calculateOverallQuality(
        pdfExtraction,
        aiExtraction,
        validation
      );
    } catch (error) {
      console.error('Quality calculation failed:', error);
      // Provide a fallback quality assessment
      overallQuality = {
        score: 0.5,
        breakdown: {
          textExtraction: 0.5,
          dataStructuring: 0.5,
          completeness: 0.5,
          accuracy: 0.5,
        },
        recommendations: ['Quality assessment failed - manual review recommended'],
        readyForProduction: false,
      };
    }

    const response: ExtractionAPIResponse = {
      success: true,
      data: {
        pdfExtraction,
        aiExtraction,
        overallQuality,
      },
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Extraction API error:', error);

    let errorCode = 'EXTRACTION_FAILED';
    let errorMessage = 'Unknown error occurred';
    let statusCode = 500;

    if (error instanceof Error) {
      errorMessage = error.message;

      // Categorize common errors
      if (error.message.includes('PDF extraction failed')) {
        errorCode = 'PDF_EXTRACTION_FAILED';
        errorMessage = 'Failed to extract text from PDF. The file may be corrupted, password-protected, or image-based.';
      } else if (error.message.includes('AI processing failed')) {
        errorCode = 'AI_PROCESSING_FAILED';
        errorMessage = 'AI processing failed. This may be due to API rate limits or service unavailability.';
      } else if (error.message.includes('API key')) {
        errorCode = 'INVALID_API_KEY';
        errorMessage = 'Invalid OpenAI API key. Please check your API key configuration.';
        statusCode = 401;
      } else if (error.message.includes('rate limit')) {
        errorCode = 'RATE_LIMIT_EXCEEDED';
        errorMessage = 'OpenAI API rate limit exceeded. Please try again later.';
        statusCode = 429;
      } else if (error.message.includes('insufficient quota')) {
        errorCode = 'QUOTA_EXCEEDED';
        errorMessage = 'OpenAI API quota exceeded. Please check your billing settings.';
        statusCode = 402;
      }
    }

    const errorResponse: ExtractionAPIResponse = {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage,
        details: process.env.NODE_ENV === 'development' ? {
          originalError: error instanceof Error ? error.message : String(error),
          stack: error instanceof Error ? error.stack : undefined,
        } : undefined,
      },
    };

    return NextResponse.json(errorResponse, { status: statusCode });
  }
}

/**
 * Calculate overall quality metrics for the extraction
 */
function calculateOverallQuality(
  pdfExtraction: PDFExtractionResult,
  aiExtraction: AIExtractionResult,
  validation: unknown
): OverallQuality {
  const pdfQuality = pdfExtraction.qualityMetrics.confidence;
  const aiQuality = aiExtraction.extractionMetadata.confidence;

  // Text extraction quality (30% weight)
  const textExtraction = pdfQuality;

  // Data structuring quality (25% weight) - based on AI confidence and number of items found
  const expectedGoals = Math.max(1, Math.floor(pdfExtraction.qualityMetrics.wordCount / 1000)); // Rough estimate
  const expectedBMPs = Math.max(1, Math.floor(pdfExtraction.qualityMetrics.wordCount / 1500)); // Rough estimate

  const goalsRatio = Math.min(1, aiExtraction.goals.length / expectedGoals);
  const bmpsRatio = Math.min(1, aiExtraction.bmps.length / expectedBMPs);
  const dataStructuring = (aiQuality + goalsRatio + bmpsRatio) / 3;

  // Completeness (25% weight) - did we find what we expected?
  const hasGoals = aiExtraction.goals.length > 0 ? 1 : 0;
  const hasBMPs = aiExtraction.bmps.length > 0 ? 1 : 0;
  const hasQuantData = aiExtraction.quantitativeData.length > 0 ? 0.5 : 0;
  const completeness = (hasGoals + hasBMPs + hasQuantData) / 2.5;

  // Accuracy (20% weight) - based on confidence scores
  const avgGoalConfidence = aiExtraction.goals.length > 0
    ? aiExtraction.goals.reduce((sum: number, goal) => sum + goal.confidence, 0) / aiExtraction.goals.length
    : 0;
  const avgBMPConfidence = aiExtraction.bmps.length > 0
    ? aiExtraction.bmps.reduce((sum: number, bmp) => sum + bmp.confidence, 0) / aiExtraction.bmps.length
    : 0;
  const accuracy = (avgGoalConfidence + avgBMPConfidence) / 2;

  // Calculate weighted overall score
  const score = (
    textExtraction * 0.3 +
    dataStructuring * 0.25 +
    completeness * 0.25 +
    accuracy * 0.2
  );

  // Generate recommendations
  const recommendations: string[] = [];

  if (textExtraction < 0.7) {
    recommendations.push('Consider using OCR-based extraction for better text quality');
  }

  if (aiExtraction.goals.length === 0) {
    recommendations.push('No goals found - verify document contains agricultural objectives');
  }

  if (aiExtraction.bmps.length === 0) {
    recommendations.push('No BMPs found - check if document includes management practices');
  }

  if (avgGoalConfidence < 0.6 || avgBMPConfidence < 0.6) {
    recommendations.push('Low confidence scores - manual review recommended');
  }

  if (aiExtraction.extractionMetadata.qualityFlags.some((flag) => flag.severity === 'high')) {
    recommendations.push('High-severity quality issues detected - review flagged items');
  }

  if (score < 0.6) {
    recommendations.push('Overall quality below threshold - consider manual extraction');
  }

  // Determine if ready for production use
  const readyForProduction = score >= 0.75 &&
    textExtraction >= 0.6 &&
    completeness >= 0.5 &&
    !aiExtraction.extractionMetadata.qualityFlags.some((flag) => flag.severity === 'high');

  return {
    score: Math.max(0, Math.min(1, score)),
    breakdown: {
      textExtraction,
      dataStructuring,
      completeness,
      accuracy,
    },
    recommendations,
    readyForProduction,
  };
}

// Handle preflight requests for CORS
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}