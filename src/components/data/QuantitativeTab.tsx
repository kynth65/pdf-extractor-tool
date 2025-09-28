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
          <div key={type} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-purple-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {typeLabels[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                <span className="ml-2 text-purple-200 text-sm">({typeData.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-purple-50 border-b border-purple-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-purple-900 text-sm w-1/5">Value</th>
                    <th className="text-left py-3 px-4 font-medium text-purple-900 text-sm w-1/6">Unit</th>
                    <th className="text-left py-3 px-4 font-medium text-purple-900 text-sm w-2/5">Description/Context</th>
                    <th className="text-left py-3 px-4 font-medium text-purple-900 text-sm w-1/6">Type</th>
                    <th className="text-left py-3 px-4 font-medium text-purple-900 text-sm w-1/12">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {typeData.map((item, index) => (
                    <tr key={item.id} className={`border-b border-gray-200 hover:bg-purple-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <span className="font-semibold text-gray-900 text-lg">
                          {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                        </span>
                        {item.uncertaintyRange && (
                          <div className="mt-1 text-xs text-gray-600">
                            Range: {item.uncertaintyRange.min}—{item.uncertaintyRange.max}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">{item.unit}</span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="space-y-2">
                          {item.description && (
                            <p className="text-gray-700 text-sm leading-relaxed">{item.description}</p>
                          )}
                          {item.context && (
                            <p className="text-gray-600 text-sm leading-relaxed">{item.context}</p>
                          )}
                          {item.source && (
                            <div className="text-xs text-gray-500">
                              <span className="font-medium">Source:</span> {item.source}
                            </div>
                          )}
                          {item.methodology && (
                            <div className="text-xs text-gray-500">
                              <span className="font-medium">Method:</span> {item.methodology}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {typeLabels[type] || type.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(item.confidence * 100)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}