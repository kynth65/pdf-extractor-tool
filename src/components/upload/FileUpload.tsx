import React from 'react';
import { useDropzone } from 'react-dropzone';
import { DocumentTextIcon, CloudArrowUpIcon } from '@heroicons/react/24/outline';
import { UploadState } from '../../types';

interface FileUploadProps {
  selectedFile: File | null;
  uploadState: UploadState;
  onFileSelect: (file: File) => void;
  onExtraction: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({
  selectedFile,
  uploadState,
  onFileSelect,
  onExtraction
}) => {
  const onDrop = React.useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    multiple: false,
  });

  return (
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
            onClick={onExtraction}
            disabled={uploadState.isProcessing}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2"
          >
            <DocumentTextIcon className="h-5 w-5" />
            {uploadState.isProcessing ? 'Processing...' : 'Test Extraction'}
          </button>
        </div>
      )}
    </div>
  );
};

export default FileUpload;