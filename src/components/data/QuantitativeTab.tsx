'use client';

import { ChartBarIcon } from '@heroicons/react/24/outline';
import { QuantitativeData } from '../../types';

interface QuantitativeTabProps {
  data: QuantitativeData[];
}

export default function QuantitativeTab({ data }: QuantitativeTabProps) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8">
        <ChartBarIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No quantitative data found in this document</p>
      </div>
    );
  }

  // Group data by type
  const dataByType = data.reduce((acc, item) => {
    const type = item.type || 'other';
    if (!acc[type]) {
      acc[type] = [];
    }
    acc[type].push(item);
    return acc;
  }, {} as Record<string, QuantitativeData[]>);

  const typeLabels: Record<string, string> = {
    reduction_target: 'Reduction Targets',
    cost: 'Cost Analysis',
    area: 'Area Measurements',
    timeline: 'Timeline Data',
    water_quality: 'Water Quality Metrics',
    pollutant_load: 'Pollutant Load',
    flow_rate: 'Flow Rates',
    percentage: 'Percentage Data',
    other: 'Other Metrics'
  };

  const getTypeClasses = (type: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      reduction_target: { border: 'border-red-400', bg: 'bg-red-50', badge: 'text-red-700 bg-red-100' },
      cost: { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      area: { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      timeline: { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      water_quality: { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'text-purple-700 bg-purple-100' },
      pollutant_load: { border: 'border-orange-400', bg: 'bg-orange-50', badge: 'text-orange-700 bg-orange-100' },
      flow_rate: { border: 'border-cyan-400', bg: 'bg-cyan-50', badge: 'text-cyan-700 bg-cyan-100' },
      percentage: { border: 'border-indigo-400', bg: 'bg-indigo-50', badge: 'text-indigo-700 bg-indigo-100' },
      other: { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' }
    };
    return classes[type] || classes.other;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <ChartBarIcon className="h-5 w-5 text-purple-500" />
          Quantitative Data
        </h3>
        <div className="text-sm text-gray-500">
          {data.length} {data.length === 1 ? 'data point' : 'data points'} found
        </div>
      </div>

      {Object.entries(dataByType).map(([type, typeData]) => {
        const classes = getTypeClasses(type);
        return (
          <div key={type} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {typeLabels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              <span className="ml-2 text-sm text-gray-500">({typeData.length})</span>
            </h4>

            <div className="space-y-4">
              {typeData.map((item) => (
                <div key={item.id} className={`border-l-4 ${classes.border} pl-4 py-4 ${classes.bg} rounded-r-lg`}>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">
                        {item.value} {item.unit}
                      </h5>
                      <p className="text-gray-700 mt-1">{item.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Type:</span>
                        <span className={`ml-2 px-2 py-1 rounded ${classes.badge}`}>
                          {typeLabels[type] || type.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Value:</span>
                        <span className="ml-2 text-gray-800 font-semibold">
                          {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                        </span>
                      </div>

                      {item.unit && (
                        <div>
                          <span className="font-medium text-gray-600">Unit:</span>
                          <span className="ml-2 text-gray-800">{item.unit}</span>
                        </div>
                      )}

                      <div>
                        <span className="font-medium text-gray-600">Confidence:</span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(item.confidence * 100)}%
                        </span>
                      </div>
                    </div>

                    {item.source && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Source</h6>
                        <p className="text-sm text-gray-700">{item.source}</p>
                      </div>
                    )}

                    {item.context && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Context</h6>
                        <p className="text-sm text-gray-700">{item.context}</p>
                      </div>
                    )}

                    {item.methodology && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Methodology</h6>
                        <p className="text-sm text-gray-700">{item.methodology}</p>
                      </div>
                    )}

                    {item.uncertaintyRange && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Uncertainty Range</h6>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                          {item.uncertaintyRange.min !== undefined && (
                            <div>
                              <span className="font-medium text-gray-600">Minimum:</span>
                              <span className="ml-2 text-gray-800">
                                {item.uncertaintyRange.min} {item.unit}
                              </span>
                            </div>
                          )}
                          {item.uncertaintyRange.max !== undefined && (
                            <div>
                              <span className="font-medium text-gray-600">Maximum:</span>
                              <span className="ml-2 text-gray-800">
                                {item.uncertaintyRange.max} {item.unit}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}