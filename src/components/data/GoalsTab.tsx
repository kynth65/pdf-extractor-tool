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

  const getCategoryClasses = (category: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      water_quality: { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      nutrient_management: { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      erosion: { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      habitat: { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'text-purple-700 bg-purple-100' },
      flood_control: { border: 'border-red-400', bg: 'bg-red-50', badge: 'text-red-700 bg-red-100' },
      recreation: { border: 'border-cyan-400', bg: 'bg-cyan-50', badge: 'text-cyan-700 bg-cyan-100' },
      other: { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' }
    };
    return classes[category] || classes.other;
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
        const classes = getCategoryClasses(category);
        return (
          <div key={category} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {categoryLabels[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
              <span className="ml-2 text-sm text-gray-500">({categoryGoals.length})</span>
            </h4>

            <div className="space-y-3">
              {categoryGoals.map((goal) => (
                <div key={goal.id} className={`border-l-4 ${classes.border} pl-4 py-3 ${classes.bg} rounded-r-lg`}>
                  <div className="flex justify-between items-start gap-4">
                    <div className="flex-1">
                      <p className="text-gray-900 font-medium mb-2">{goal.text}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="font-medium text-gray-600">Category:</span>
                          <span className={`ml-2 px-2 py-1 rounded ${classes.badge}`}>
                            {categoryLabels[category] || category.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div>
                          <span className="font-medium text-gray-600">Confidence:</span>
                          <span className="ml-2 text-gray-800">
                            {Math.round(goal.confidence * 100)}%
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