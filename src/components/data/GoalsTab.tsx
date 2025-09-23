'use client';

import { FlagIcon } from '@heroicons/react/24/outline';
import { Goal } from '../../types';

interface GoalsTabProps {
  goals: Goal[];
}

export default function GoalsTab({ goals }: GoalsTabProps) {
  if (goals.length === 0) {
    return (
      <div className="text-center py-8">
        <FlagIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No watershed goals found in this document</p>
      </div>
    );
  }

  // Group goals by category
  const goalsByCategory = goals.reduce((acc, goal) => {
    const category = goal.category || 'other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(goal);
    return acc;
  }, {} as Record<string, Goal[]>);

  const categoryLabels: Record<string, string> = {
    water_quality: 'Water Quality',
    nutrient_management: 'Nutrient Management',
    erosion: 'Erosion Control',
    habitat: 'Habitat Protection',
    flood_control: 'Flood Control',
    recreation: 'Recreation',
    other: 'Other Goals'
  };

  const categoryColors: Record<string, string> = {
    water_quality: 'blue',
    nutrient_management: 'green',
    erosion: 'yellow',
    habitat: 'purple',
    flood_control: 'red',
    recreation: 'cyan',
    other: 'gray'
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <FlagIcon className="h-5 w-5 text-blue-500" />
          Watershed Goals
        </h3>
        <div className="text-sm text-gray-500">
          {goals.length} {goals.length === 1 ? 'goal' : 'goals'} found
        </div>
      </div>

      {Object.entries(goalsByCategory).map(([category, categoryGoals]) => {
        const color = categoryColors[category] || 'gray';
        return (
          <div key={category} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {categoryLabels[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              <span className="ml-2 text-sm text-gray-500">({categoryGoals.length})</span>
            </h4>

            <div className="space-y-3">
              {categoryGoals.map((goal) => (
                <div key={goal.id} className={`border-l-4 border-${color}-400 pl-4 py-3 bg-${color}-50 rounded-r-lg`}>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <p className="text-gray-900 font-medium mb-2">{goal.text}</p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-600">Category:</span>
                          <span className={`ml-2 px-2 py-1 rounded text-${color}-700 bg-${color}-100`}>
                            {categoryLabels[category] || category.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div>
                          <span className="font-medium text-gray-600">Confidence:</span>
                          <span className="ml-2 text-gray-800">
                            {Math.round(goal.confidence * 100)}%
                          </span>
                        </div>

                        <div>
                          <span className="font-medium text-gray-600">Goal ID:</span>
                          <span className="ml-2 text-gray-500 font-mono text-xs">
                            {goal.id}
                          </span>
                        </div>
                      </div>

                      {goal.relatedBMPs && goal.relatedBMPs.length > 0 && (
                        <div className="mt-3">
                          <span className="font-medium text-gray-600 text-sm">Related BMPs:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {goal.relatedBMPs.map((bmpId) => (
                              <span key={bmpId} className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                                {bmpId}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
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