'use client';

import { EyeIcon } from '@heroicons/react/24/outline';
import { MonitoringMetric } from '../../types';

interface MonitoringTabProps {
  metrics: MonitoringMetric[];
}

export default function MonitoringTab({ metrics }: MonitoringTabProps) {
  if (metrics.length === 0) {
    return (
      <div className="text-center py-8">
        <EyeIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No monitoring metrics found in this document</p>
      </div>
    );
  }

  // Group metrics by frequency
  const metricsByFrequency = metrics.reduce((acc, metric) => {
    const frequency = metric.frequency || 'Not Specified';
    if (!acc[frequency]) {
      acc[frequency] = [];
    }
    acc[frequency].push(metric);
    return acc;
  }, {} as Record<string, MonitoringMetric[]>);

  const frequencyOrder = ['Continuous', 'Daily', 'Weekly', 'Monthly', 'Quarterly', 'Annually', 'Not Specified'];
  const sortedFrequencies = Object.keys(metricsByFrequency).sort((a, b) => {
    const aIndex = frequencyOrder.indexOf(a);
    const bIndex = frequencyOrder.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  const getFrequencyClasses = (frequency: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      'Continuous': { border: 'border-red-400', bg: 'bg-red-50', badge: 'text-red-700 bg-red-100' },
      'Daily': { border: 'border-orange-400', bg: 'bg-orange-50', badge: 'text-orange-700 bg-orange-100' },
      'Weekly': { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      'Monthly': { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      'Quarterly': { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      'Annually': { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'text-purple-700 bg-purple-100' },
      'Not Specified': { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' }
    };
    return classes[frequency] || classes['Not Specified'];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <EyeIcon className="h-5 w-5 text-teal-500" />
          Monitoring Metrics
        </h3>
        <div className="text-sm text-gray-500">
          {metrics.length} {metrics.length === 1 ? 'metric' : 'metrics'} found
        </div>
      </div>

      {sortedFrequencies.map((frequency) => {
        const frequencyMetrics = metricsByFrequency[frequency];
        const classes = getFrequencyClasses(frequency);

        return (
          <div key={frequency} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-teal-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {frequency} Monitoring
                <span className="ml-2 text-teal-200 text-sm">({frequencyMetrics.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-teal-50 border-b border-teal-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/4">Parameter</th>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/6">Frequency</th>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/6">Method</th>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/6">Location</th>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/6">Targets</th>
                    <th className="text-left py-3 px-4 font-medium text-teal-900 text-sm w-1/12">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {frequencyMetrics.map((metric, index) => (
                    <tr key={metric.id} className={`border-b border-gray-200 hover:bg-teal-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <h5 className="font-semibold text-gray-900 text-sm mb-1">{metric.parameter}</h5>
                        {metric.description && (
                          <p className="text-gray-700 text-sm leading-relaxed mb-1">{metric.description}</p>
                        )}
                        {metric.unit && (
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Unit:</span> {metric.unit}
                          </div>
                        )}
                        {metric.responsibleParty && (
                          <div className="text-xs text-gray-600 mt-1">
                            <span className="font-medium">Responsible:</span> {metric.responsibleParty}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {metric.frequency || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 text-sm">
                          {metric.method || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 text-sm">
                          {metric.location || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <div className="space-y-1">
                          {metric.targetValue && (
                            <div className="text-xs">
                              <span className="text-green-600 font-semibold">
                                Target: {metric.targetValue} {metric.unit}
                              </span>
                            </div>
                          )}
                          {metric.threshold && (
                            <div className="text-xs">
                              <span className="text-red-600 font-semibold">
                                Threshold: {metric.threshold} {metric.unit}
                              </span>
                            </div>
                          )}
                          {!metric.targetValue && !metric.threshold && (
                            <span className="text-gray-400 text-sm">N/A</span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(metric.confidence * 100)}%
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