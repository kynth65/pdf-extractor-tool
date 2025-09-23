'use client';

import { useState, useCallback, useMemo } from 'react';
import { ChartBarIcon, CheckCircleIcon, ClipboardDocumentListIcon, EyeIcon, MegaphoneIcon, MapIcon, ArrowTrendingUpIcon, BoltIcon, FlagIcon } from '@heroicons/react/24/outline';
import { ExtractionAPIResponse, UploadState, ProcessingStep } from '../types';

// Import reusable components
import DashboardStats from '../components/dashboard/DashboardStats';
import DashboardCharts from '../components/dashboard/DashboardCharts';
import FileUpload from '../components/upload/FileUpload';
import ProgressIndicator from '../components/ui/ProgressIndicator';
import ErrorDisplay from '../components/ui/ErrorDisplay';
import ResultsDisplay from '../components/dashboard/ResultsDisplay';
import DataTabsContainer from '../components/data/DataTabsContainer';

export default function Home() {
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    isProcessing: false,
    progress: 0,
    currentStep: 'idle',
  });
  const [results, setResults] = useState<ExtractionAPIResponse | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [debugInfo, setDebugInfo] = useState<{
    status?: number;
    headers?: Record<string, string>;
    responseText?: string;
    errorDetails?: {
      parseError: string;
      responsePreview: string;
    };
  } | null>(null);

  // Dashboard data processing
  const dashboardData = useMemo(() => {
    if (!results?.success) return null;

    const { goals, bmps, quantitativeData, implementation, monitoring, outreach, geographicAreas } = results.data.aiExtraction;

    // Goals by category
    const goalCategories = goals.reduce((acc, goal) => {
      acc[goal.category] = (acc[goal.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const goalsChartData = Object.entries(goalCategories).map(([category, count]) => ({
      category: category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count,
      color: getCategoryColor(category)
    }));

    // BMPs by category
    const bmpCategories = bmps.reduce((acc, bmp) => {
      acc[bmp.category] = (acc[bmp.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const bmpsChartData = Object.entries(bmpCategories).map(([category, count]) => ({
      category: category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count,
      color: getCategoryColor(category, 'bmp')
    }));

    // Quantitative data by type
    const quantTypes = quantitativeData.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const quantChartData = Object.entries(quantTypes).map(([type, count]) => ({
      type: type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count,
      color: getCategoryColor(type, 'quant')
    }));

    // Confidence metrics
    const avgGoalConfidence = goals.length > 0
      ? goals.reduce((sum, goal) => sum + goal.confidence, 0) / goals.length
      : 0;

    const avgBmpConfidence = bmps.length > 0
      ? bmps.reduce((sum, bmp) => sum + bmp.confidence, 0) / bmps.length
      : 0;

    const confidenceData = [
      { name: 'Goals', confidence: Math.round(avgGoalConfidence * 100), color: '#3B82F6' },
      { name: 'BMPs', confidence: Math.round(avgBmpConfidence * 100), color: '#10B981' },
      { name: 'Overall', confidence: Math.round(results.data.overallQuality.score * 100), color: '#8B5CF6' }
    ];

    return {
      goalsChartData,
      bmpsChartData,
      quantChartData,
      confidenceData,
      totalGoals: goals.length,
      totalBmps: bmps.length,
      totalQuantData: quantitativeData.length,
      totalImplementation: implementation.length,
      totalMonitoring: monitoring.length,
      totalOutreach: outreach.length,
      totalGeographicAreas: geographicAreas.length,
      overallScore: Math.round(results.data.overallQuality.score * 100)
    };
  }, [results]);

  // Color helper functions
  function getCategoryColor(category: string, type: 'goal' | 'bmp' | 'quant' = 'goal'): string {
    const goalColors: Record<string, string> = {
      water_quality: '#3B82F6',
      nutrient_management: '#10B981',
      erosion: '#F59E0B',
      habitat: '#8B5CF6',
      flood_control: '#EF4444',
      recreation: '#06B6D4',
      other: '#6B7280'
    };

    const bmpColors: Record<string, string> = {
      agricultural: '#10B981',
      structural: '#3B82F6',
      management: '#F59E0B',
      vegetative: '#22C55E',
      urban_stormwater: '#06B6D4',
      other: '#6B7280'
    };

    const quantColors: Record<string, string> = {
      reduction_target: '#EF4444',
      cost: '#10B981',
      area: '#3B82F6',
      timeline: '#F59E0B',
      water_quality: '#8B5CF6',
      other: '#6B7280'
    };

    if (type === 'bmp') return bmpColors[category] || bmpColors.other;
    if (type === 'quant') return quantColors[category] || quantColors.other;
    return goalColors[category] || goalColors.other;
  }

  const handleFileSelect = useCallback((file: File) => {
    setSelectedFile(file);
    setResults(null);
    setUploadState({
      isUploading: false,
      isProcessing: false,
      progress: 0,
      currentStep: 'idle',
    });
  }, []);

  const handleRetry = useCallback(() => {
    setUploadState({
      isUploading: false,
      isProcessing: false,
      progress: 0,
      currentStep: 'idle',
    });
    setDebugInfo(null);
  }, []);

  const handleExtraction = async () => {
    if (!selectedFile) return;

    setUploadState({
      isUploading: true,
      isProcessing: true,
      progress: 10,
      currentStep: 'uploading',
    });

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      setUploadState(prev => ({ ...prev, progress: 30, currentStep: 'extracting_text' }));

      const response = await fetch('/api/test-extract', {
        method: 'POST',
        body: formData,
      });

      setUploadState(prev => ({ ...prev, progress: 70, currentStep: 'processing_ai' }));

      // Get response text first to handle both JSON and HTML responses
      const responseText = await response.text();
      const headers = Object.fromEntries(response.headers.entries());

      // Store debug information
      const currentDebugInfo = {
        status: response.status,
        headers,
        responseText: responseText.substring(0, 2000), // Limit size for display
        errorDetails: undefined as {
          parseError: string;
          responsePreview: string;
        } | undefined
      };

      console.log('API Response Status:', response.status);
      console.log('API Response Headers:', headers);
      console.log('API Response Text:', responseText);

      let data: ExtractionAPIResponse;

      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Failed to parse JSON response:', parseError);
        console.error('Raw response:', responseText);

        // Store error details in debug info
        currentDebugInfo.errorDetails = {
          parseError: parseError instanceof Error ? parseError.message : String(parseError),
          responsePreview: responseText.substring(0, 500)
        };
        setDebugInfo(currentDebugInfo);

        // If we get HTML instead of JSON, it's likely a Next.js error page
        if (responseText.includes('<!DOCTYPE') || responseText.includes('<html')) {
          throw new Error(`🚨 Server Error (${response.status}): The server returned an HTML error page instead of JSON. Check the browser's Network tab for details. This usually indicates a server-side crash or configuration issue.`);
        } else {
          throw new Error(`🔧 Response Parse Error: Server returned invalid JSON. Status: ${response.status}, Response: ${responseText.substring(0, 200)}...`);
        }
      }

      // Clear debug info on successful parse
      setDebugInfo(null);

      // Check if the response indicates an error
      if (!data.success) {
        const errorMessage = data.error?.message || 'Unknown error occurred';
        const errorCode = data.error?.code || 'UNKNOWN_ERROR';

        // Provide user-friendly error messages based on error codes
        let userFriendlyMessage = errorMessage;

        switch (errorCode) {
          case 'MISSING_API_KEY':
            userFriendlyMessage = '⚠️ Configuration Error: OpenAI API key is not set up. Please contact the administrator.';
            break;
          case 'INVALID_API_KEY':
            userFriendlyMessage = '🔑 API Key Error: The OpenAI API key is invalid. Please check the configuration.';
            break;
          case 'RATE_LIMIT_EXCEEDED':
            userFriendlyMessage = '⏱️ Rate Limit: Too many requests. Please wait a moment and try again.';
            break;
          case 'QUOTA_EXCEEDED':
            userFriendlyMessage = '💳 Quota Exceeded: OpenAI API usage limit reached. Please check billing settings.';
            break;
          case 'PDF_EXTRACTION_FAILED':
            userFriendlyMessage = '📄 PDF Error: Could not extract text from this PDF. It may be image-based or password-protected.';
            break;
          case 'AI_PROCESSING_FAILED':
            userFriendlyMessage = '🤖 AI Processing Error: Failed to analyze the document. Please try again.';
            break;
          case 'FILE_TOO_LARGE':
            userFriendlyMessage = '📏 File Size Error: File is too large. Please upload a file smaller than 50MB.';
            break;
          case 'INVALID_FILE_TYPE':
            userFriendlyMessage = '📎 File Type Error: Only PDF files are supported.';
            break;
          default:
            userFriendlyMessage = `❌ Error: ${errorMessage}`;
        }

        throw new Error(userFriendlyMessage);
      }

      setUploadState(prev => ({ ...prev, progress: 100, currentStep: 'complete' }));
      setResults(data);

      setTimeout(() => {
        setUploadState(prev => ({ ...prev, isUploading: false, isProcessing: false }));
      }, 1000);

    } catch (error) {
      console.error('Extraction failed:', error);

      let errorMessage = 'Unknown error occurred';
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === 'string') {
        errorMessage = error;
      }

      setUploadState({
        isUploading: false,
        isProcessing: false,
        progress: 0,
        currentStep: 'error',
        error: errorMessage,
      });
    }
  };


  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <ChartBarIcon className="h-10 w-10 text-blue-600" />
            <h1 className="text-4xl font-bold text-gray-900">
              Watershed Data Analytics Dashboard
            </h1>
          </div>
          <p className="text-gray-600 max-w-3xl mx-auto text-lg">
            AI-powered extraction and analysis of watershed management data from PDF documents.
            Upload a PDF to extract goals, BMPs, and quantitative metrics with interactive visualizations.
          </p>
        </div>

        {/* Dashboard Stats Overview */}
        {dashboardData && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4 mb-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Goals</p>
                  <p className="text-3xl font-bold text-blue-600">{dashboardData.totalGoals}</p>
                </div>
                <FlagIcon className="h-8 w-8 text-blue-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">BMPs</p>
                  <p className="text-3xl font-bold text-green-600">{dashboardData.totalBmps}</p>
                </div>
                <BoltIcon className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Implementation</p>
                  <p className="text-3xl font-bold text-orange-600">{dashboardData.totalImplementation}</p>
                </div>
                <ClipboardDocumentListIcon className="h-8 w-8 text-orange-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monitoring</p>
                  <p className="text-3xl font-bold text-teal-600">{dashboardData.totalMonitoring}</p>
                </div>
                <EyeIcon className="h-8 w-8 text-teal-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Outreach</p>
                  <p className="text-3xl font-bold text-pink-600">{dashboardData.totalOutreach}</p>
                </div>
                <MegaphoneIcon className="h-8 w-8 text-pink-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Geographic Areas</p>
                  <p className="text-3xl font-bold text-cyan-600">{dashboardData.totalGeographicAreas}</p>
                </div>
                <MapIcon className="h-8 w-8 text-cyan-500" />
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Quality</p>
                  <p className="text-3xl font-bold text-indigo-600">{dashboardData.overallScore}%</p>
                </div>
                <ChartBarIcon className="h-8 w-8 text-indigo-500" />
              </div>
            </div>
          </div>
        )}

        {/* Upload Area */}
        <FileUpload
          selectedFile={selectedFile}
          uploadState={uploadState}
          onFileSelect={handleFileSelect}
          onExtraction={handleExtraction}
        />

        {/* Progress */}
        <ProgressIndicator uploadState={uploadState} />

        {/* Error */}
        <ErrorDisplay
          uploadState={uploadState}
          debugInfo={debugInfo}
          onRetry={handleRetry}
        />

        {/* Dashboard Charts */}
        {dashboardData && (
          <DashboardCharts dashboardData={dashboardData} />
        )}

        {/* Document Summary */}
        {results && results.success && results.data && results.data.aiExtraction.documentSummary && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <CheckCircleIcon className="h-6 w-6 text-green-500" />
              Document Summary
            </h2>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-gray-700">{results.data.aiExtraction.documentSummary}</p>
            </div>
          </div>
        )}

        {/* Data Tabs */}
        {results && results.success && results.data && (
          <DataTabsContainer results={results} />
        )}

        {/* Raw Text Quality Section */}
        {results && results.success && results.data && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mt-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Raw Text Quality</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {Math.round(results.data.pdfExtraction.qualityMetrics.textQuality * 100)}%
                </div>
                <div className="text-sm text-gray-500">Text Quality</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {results.data.pdfExtraction.qualityMetrics.wordCount.toLocaleString()}
                </div>
                <div className="text-sm text-gray-500">Words Extracted</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {results.data.pdfExtraction.metadata.pageCount}
                </div>
                <div className="text-sm text-gray-500">Pages</div>
              </div>
            </div>
            <details className="mt-4">
              <summary className="cursor-pointer text-blue-600 hover:text-blue-800 font-medium">
                View Raw Text Preview (first 1000 characters)
              </summary>
              <div className="mt-2 p-4 bg-gray-50 rounded border text-sm font-mono text-gray-700 max-h-64 overflow-y-auto">
                {results.data.pdfExtraction.processedText.substring(0, 1000)}
                {results.data.pdfExtraction.processedText.length > 1000 && '...'}
              </div>
            </details>
          </div>

        )}

        {/* Instructions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-blue-900 mb-2">Testing Instructions</h2>
            <ol className="list-decimal list-inside space-y-1 text-blue-800">
              <li>Download watershed plans from MS watershed plans website</li>
              <li>Upload different PDF formats to test extraction quality</li>
              <li>Target: 75%+ accuracy on goals and BMPs extraction</li>
              <li>Processing should complete within 2 minutes</li>
              <li>Review quality scores and confidence ratings</li>
            </ol>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h2 className="text-lg font-semibold text-yellow-900 mb-2">Setup Required</h2>
            <div className="space-y-2 text-yellow-800">
              <p className="font-medium">⚠️ OpenAI API Key Required</p>
              <p className="text-sm">
                To use this tool, you need to set up an OpenAI API key:
              </p>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Get an API key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="underline">OpenAI Platform</a></li>
                <li>Update the <code className="bg-yellow-100 px-1 rounded">.env.local</code> file</li>
                <li>Replace <code className="bg-yellow-100 px-1 rounded">your_actual_openai_api_key_here</code> with your real key</li>
                <li>Restart the development server</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
