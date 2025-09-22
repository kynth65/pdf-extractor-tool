import React from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { UploadState } from '../../types';

interface ErrorDisplayProps {
  uploadState: UploadState;
  debugInfo?: {
    status?: number;
    headers?: Record<string, string>;
    responseText?: string;
    errorDetails?: {
      parseError: string;
      responsePreview: string;
    };
  } | null;
  onRetry: () => void;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({ uploadState, debugInfo, onRetry }) => {
  if (uploadState.currentStep !== 'error' || !uploadState.error) return null;

  return (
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
                <strong>Parse Error:</strong> <code>{debugInfo.errorDetails.parseError}</code>
                <div className="mt-1">
                  <strong>Response Preview:</strong>
                  <pre className="bg-red-200 p-2 rounded mt-1 text-xs overflow-x-auto">
                    {debugInfo.errorDetails.responsePreview}
                  </pre>
                </div>
              </div>
            )}
            <div>
              <strong>Full Response:</strong>
              <pre className="bg-red-200 p-2 rounded mt-1 text-xs overflow-x-auto max-h-40">
                {debugInfo.responseText}
              </pre>
            </div>
          </div>
        </details>
      )}

      <button
        onClick={onRetry}
        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium text-sm"
      >
        Try Again
      </button>
    </div>
  );
};

export default ErrorDisplay;