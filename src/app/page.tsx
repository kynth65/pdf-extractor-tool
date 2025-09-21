'use client';

import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { DocumentTextIcon, CloudArrowUpIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { ExtractionAPIResponse, UploadState, ProcessingStep } from '../types';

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

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file && file.type === 'application/pdf') {
      setSelectedFile(file);
      setResults(null);
      setUploadState({
        isUploading: false,
        isProcessing: false,
        progress: 0,
        currentStep: 'idle',
      });
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    multiple: false,
  });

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

  const getStepText = (step: ProcessingStep): string => {
    switch (step) {
      case 'uploading': return 'Uploading file...';
      case 'extracting_text': return 'Extracting text from PDF...';
      case 'processing_ai': return 'Processing with AI...';
      case 'generating_results': return 'Generating results...';
      case 'complete': return 'Complete!';
      case 'error': return 'Error occurred';
      default: return '';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            PDF Extraction Tool - Watershed Testing
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Test AI accuracy with watershed PDFs before building the full dashboard.
            Upload a PDF to extract goals, BMPs, and quantitative data.
          </p>
        </div>

        {/* Upload Area */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-blue-400 bg-blue-50'
                : 'border-gray-300 hover:border-gray-400 bg-gray-50'
            }`}
          >
            <input {...getInputProps()} />
            <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            {selectedFile ? (
              <div>
                <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            ) : (
              <div>
                <p className="text-lg font-medium text-gray-900 mb-2">
                  {isDragActive ? 'Drop the PDF here' : 'Drag & drop a PDF here'}
                </p>
                <p className="text-sm text-gray-500">
                  or click to browse • Max 50MB
                </p>
              </div>
            )}
          </div>

          {selectedFile && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={handleExtraction}
                disabled={uploadState.isProcessing}
                className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2"
              >
                <DocumentTextIcon className="h-5 w-5" />
                {uploadState.isProcessing ? 'Processing...' : 'Test Extraction'}
              </button>
            </div>
          )}
        </div>

        {/* Progress */}
        {uploadState.isProcessing && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
              <span className="font-medium text-gray-900">{getStepText(uploadState.currentStep)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${uploadState.progress}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Error */}
        {uploadState.currentStep === 'error' && uploadState.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
              <span className="font-medium text-red-900">Processing Failed</span>
            </div>
            <p className="text-red-700 mb-3">{uploadState.error}</p>

            {/* Debug Information */}
            {debugInfo && (
              <details className="mb-3 bg-red-100 border border-red-300 rounded p-3">
                <summary className="cursor-pointer text-red-800 font-medium text-sm">
                  🔍 Debug Information (Click to expand)
                </summary>
                <div className="mt-2 space-y-2 text-xs">
                  <div>
                    <strong>HTTP Status:</strong> <code>{debugInfo.status}</code>
                  </div>
                  <div>
                    <strong>Response Headers:</strong>
                    <pre className="bg-red-200 p-2 rounded mt-1 overflow-x-auto">
                      {JSON.stringify(debugInfo.headers, null, 2)}
                    </pre>
                  </div>
                  {debugInfo.errorDetails && (
                    <div>
                      <strong>Parse Error:</strong>
                      <pre className="bg-red-200 p-2 rounded mt-1 overflow-x-auto">
                        {JSON.stringify(debugInfo.errorDetails, null, 2)}
                      </pre>
                    </div>
                  )}
                  <div>
                    <strong>Raw Response (first 2000 chars):</strong>
                    <pre className="bg-red-200 p-2 rounded mt-1 max-h-40 overflow-auto text-xs">
                      {debugInfo.responseText}
                    </pre>
                  </div>
                </div>
              </details>
            )}

            <div className="flex gap-2">
              <button
                onClick={handleExtraction}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                Try Again
              </button>
              <button
                onClick={() => {
                  setUploadState({
                    isUploading: false,
                    isProcessing: false,
                    progress: 0,
                    currentStep: 'idle',
                  });
                  setSelectedFile(null);
                  setResults(null);
                  setDebugInfo(null);
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm font-medium"
              >
                Reset
              </button>
            </div>
          </div>
        )}

        {/* Results */}
        {results && results.success && results.data && (
          <div className="space-y-6">
            {/* Quality Overview */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CheckCircleIcon className="h-6 w-6 text-green-500" />
                Extraction Results
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {results.data.aiExtraction.goals.length}
                  </div>
                  <div className="text-sm text-blue-800">Goals Found</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {results.data.aiExtraction.bmps.length}
                  </div>
                  <div className="text-sm text-green-800">BMPs Found</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {results.data.aiExtraction.quantitativeData.length}
                  </div>
                  <div className="text-sm text-purple-800">Quantitative Data</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {Math.round(results.data.overallQuality.score * 100)}%
                  </div>
                  <div className="text-sm text-yellow-800">Quality Score</div>
                </div>
              </div>

              {results.data.aiExtraction.documentSummary && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 mb-2">Document Summary</h3>
                  <p className="text-gray-700">{results.data.aiExtraction.documentSummary}</p>
                </div>
              )}
            </div>

            {/* Goals */}
            {results.data.aiExtraction.goals.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Watershed Goals</h3>
                <div className="space-y-3">
                  {results.data.aiExtraction.goals.map((goal) => (
                    <div key={goal.id} className="border-l-4 border-blue-400 pl-4 py-2">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                          <p className="text-gray-900">{goal.text}</p>
                          <div className="flex gap-4 mt-1">
                            <span className="text-sm text-blue-600 bg-blue-100 px-2 py-1 rounded">
                              {goal.category}
                            </span>
                            <span className="text-sm text-gray-500">
                              Confidence: {Math.round(goal.confidence * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BMPs */}
            {results.data.aiExtraction.bmps.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Best Management Practices</h3>
                <div className="space-y-4">
                  {results.data.aiExtraction.bmps.map((bmp) => (
                    <div key={bmp.id} className="border-l-4 border-green-400 pl-4 py-2">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900">{bmp.name}</h4>
                          <p className="text-gray-700 mt-1">{bmp.description}</p>
                          <div className="flex gap-4 mt-2">
                            <span className="text-sm text-green-600 bg-green-100 px-2 py-1 rounded">
                              {bmp.category}
                            </span>
                            <span className="text-sm text-gray-500">
                              Confidence: {Math.round(bmp.confidence * 100)}%
                            </span>
                          </div>
                          {bmp.implementation.cost && (
                            <p className="text-sm text-gray-600 mt-1">
                              Cost: ${bmp.implementation.cost.toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Raw Text Preview */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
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
