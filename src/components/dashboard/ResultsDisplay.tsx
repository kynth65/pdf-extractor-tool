import React from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/solid';
import { ExtractionAPIResponse } from '../../types';

interface ResultsDisplayProps {
  results: ExtractionAPIResponse;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ results }) => {
  if (!results.success || !results.data) return null;

  const { aiExtraction, overallQuality } = results.data;

  return (
    <div className="space-y-6">
      {/* Quality Overview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <CheckCircleIcon className="h-6 w-6 text-green-500" />
          Extraction Results
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{aiExtraction.goals.length}</div>
            <div className="text-sm text-blue-800">Goals Extracted</div>
          </div>
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{aiExtraction.bmps.length}</div>
            <div className="text-sm text-green-800">BMPs Identified</div>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{aiExtraction.quantitativeData.length}</div>
            <div className="text-sm text-purple-800">Quantitative Data Points</div>
          </div>
        </div>

        <div className="mb-4">
          <h3 className="font-medium text-gray-900 mb-2">Overall Quality Score</h3>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full"
              style={{ width: `${overallQuality.score * 100}%` }}
            ></div>
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {Math.round(overallQuality.score * 100)}% - {overallQuality.readyForProduction ? 'Production Ready' : 'Needs Review'}
          </div>
        </div>

        {/* Document Summary */}
        {aiExtraction.documentSummary && (
          <div className="mb-4">
            <h3 className="font-medium text-gray-900 mb-2">Document Summary</h3>
            <p className="text-gray-700 text-sm leading-relaxed bg-gray-50 p-3 rounded">
              {aiExtraction.documentSummary}
            </p>
          </div>
        )}

        {/* Recommendations */}
        {overallQuality.recommendations.length > 0 && (
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Recommendations</h3>
            <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
              {overallQuality.recommendations.map((rec, index) => (
                <li key={index}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Detailed Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Goals */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Goals</h3>
          {aiExtraction.goals.length > 0 ? (
            <div className="space-y-3">
              {aiExtraction.goals.slice(0, 5).map((goal, index) => (
                <div key={index} className="border-l-4 border-blue-500 pl-3">
                  <p className="text-sm text-gray-900">{goal.text}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-gray-500 capitalize">{goal.category.replace(/_/g, ' ')}</span>
                    <span className="text-xs text-blue-600">{Math.round(goal.confidence * 100)}% confidence</span>
                  </div>
                </div>
              ))}
              {aiExtraction.goals.length > 5 && (
                <p className="text-sm text-gray-500">+ {aiExtraction.goals.length - 5} more goals</p>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No goals found</p>
          )}
        </div>

        {/* BMPs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Best Management Practices</h3>
          {aiExtraction.bmps.length > 0 ? (
            <div className="space-y-3">
              {aiExtraction.bmps.slice(0, 5).map((bmp, index) => (
                <div key={index} className="border-l-4 border-green-500 pl-3">
                  <p className="text-sm font-medium text-gray-900">{bmp.name}</p>
                  <p className="text-xs text-gray-600">{bmp.description}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-gray-500 capitalize">{bmp.category.replace(/_/g, ' ')}</span>
                    <span className="text-xs text-green-600">{Math.round(bmp.confidence * 100)}% confidence</span>
                  </div>
                </div>
              ))}
              {aiExtraction.bmps.length > 5 && (
                <p className="text-sm text-gray-500">+ {aiExtraction.bmps.length - 5} more BMPs</p>
              )}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No BMPs found</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResultsDisplay;