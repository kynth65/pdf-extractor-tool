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

  const frequencyColors: Record<string, string> = {
    'Continuous': 'red',
    'Daily': 'orange',
    'Weekly': 'yellow',
    'Monthly': 'green',
    'Quarterly': 'blue',
    'Annually': 'purple',
    'Not Specified': 'gray'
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
        const color = frequencyColors[frequency] || 'gray';

        return (
          <div key={frequency} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {frequency} Monitoring
              <span className="ml-2 text-sm text-gray-500">({frequencyMetrics.length})</span>
            </h4>

            <div className="space-y-4">
              {frequencyMetrics.map((metric) => (
                <div key={metric.id} className={`border-l-4 border-${color}-400 pl-4 py-4 bg-${color}-50 rounded-r-lg`}>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">{metric.parameter}</h5>
                      <p className="text-gray-700 mt-1">{metric.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Frequency:</span>
                        <span className={`ml-2 px-2 py-1 rounded text-${color}-700 bg-${color}-100`}>
                          {metric.frequency || 'Not Specified'}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Confidence:</span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(metric.confidence * 100)}%
                        </span>
                      </div>

                      {metric.unit && (
                        <div>
                          <span className="font-medium text-gray-600">Unit:</span>
                          <span className="ml-2 text-gray-800">{metric.unit}</span>
                        </div>
                      )}

                      <div>
                        <span className="font-medium text-gray-600">Metric ID:</span>
                        <span className="ml-2 text-gray-500 font-mono text-xs">
                          {metric.id}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {metric.location && (
                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                          <h6 className="font-medium text-gray-800 mb-1">Location</h6>
                          <p className="text-sm text-gray-700">{metric.location}</p>
                        </div>
                      )}

                      {metric.method && (
                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                          <h6 className="font-medium text-gray-800 mb-1">Method</h6>
                          <p className="text-sm text-gray-700">{metric.method}</p>
                        </div>
                      )}
                    </div>

                    {(metric.targetValue || metric.threshold) && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Targets & Thresholds</h6>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                          {metric.targetValue && (
                            <div>
                              <span className="font-medium text-gray-600">Target Value:</span>
                              <span className="ml-2 text-green-600 font-semibold">
                                {metric.targetValue} {metric.unit}
                              </span>
                            </div>
                          )}
                          {metric.threshold && (
                            <div>
                              <span className="font-medium text-gray-600">Threshold:</span>
                              <span className="ml-2 text-red-600 font-semibold">
                                {metric.threshold} {metric.unit}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {metric.responsibleParty && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Responsible Party</h6>
                        <p className="text-sm text-gray-700">{metric.responsibleParty}</p>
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