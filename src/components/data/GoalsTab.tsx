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
        <p className="text-gray-500">No agricultural goals found in this document</p>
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
          Agricultural Goals
        </h3>
        <div className="text-sm text-gray-500">
          {goals.length} {goals.length === 1 ? 'goal' : 'goals'} found
        </div>
      </div>

      {Object.entries(goalsByCategory).map(([category, categoryGoals]) => {
        const classes = getCategoryClasses(category);
        return (
          <div key={category} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-blue-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {categoryLabels[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                <span className="ml-2 text-blue-200 text-sm">({categoryGoals.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-blue-50 border-b border-blue-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-blue-900 text-sm w-2/5">Goal</th>
                    <th className="text-left py-3 px-4 font-medium text-blue-900 text-sm w-1/5">Category</th>
                    <th className="text-left py-3 px-4 font-medium text-blue-900 text-sm w-1/5">Confidence</th>
                    <th className="text-left py-3 px-4 font-medium text-blue-900 text-sm w-1/5">Related BMPs</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryGoals.map((goal, index) => (
                    <tr key={goal.id} className={`border-b border-gray-200 hover:bg-blue-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <p className="text-gray-900 font-medium text-sm leading-relaxed">{goal.text}</p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {categoryLabels[category] || category.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(goal.confidence * 100)}%
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {goal.relatedBMPs && goal.relatedBMPs.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {goal.relatedBMPs.map((bmpId) => (
                              <span key={bmpId} className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded">
                                {bmpId}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">None</span>
                        )}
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