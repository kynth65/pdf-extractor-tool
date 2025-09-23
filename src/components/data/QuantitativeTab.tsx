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

  const typeColors: Record<string, string> = {
    reduction_target: 'red',
    cost: 'green',
    area: 'blue',
    timeline: 'yellow',
    water_quality: 'purple',
    pollutant_load: 'orange',
    flow_rate: 'cyan',
    percentage: 'indigo',
    other: 'gray'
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
        const color = typeColors[type] || 'gray';
        return (
          <div key={type} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {typeLabels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              <span className="ml-2 text-sm text-gray-500">({typeData.length})</span>
            </h4>

            <div className="space-y-4">
              {typeData.map((item) => (
                <div key={item.id} className={`border-l-4 border-${color}-400 pl-4 py-4 bg-${color}-50 rounded-r-lg`}>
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
                        <span className={`ml-2 px-2 py-1 rounded text-${color}-700 bg-${color}-100`}>
                          {typeLabels[type] || type.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Value:</span>
                        <span className="ml-2 text-gray-800 font-semibold">
                          {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Unit:</span>
                        <span className="ml-2 text-gray-800">{item.unit || 'N/A'}</span>
                      </div>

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

                    <div className="bg-white rounded-lg p-3 border border-gray-200">
                      <div className="text-xs text-gray-500">
                        <span className="font-medium">Data ID:</span>
                        <span className="ml-2 font-mono">{item.id}</span>
                      </div>
                    </div>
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