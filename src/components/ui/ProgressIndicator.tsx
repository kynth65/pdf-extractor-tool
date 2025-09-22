import React from 'react';
import { UploadState, ProcessingStep } from '../../types';

interface ProgressIndicatorProps {
  uploadState: UploadState;
}

const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({ uploadState }) => {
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

  if (!uploadState.isProcessing) return null;

  return (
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
  );
};

export default ProgressIndicator;