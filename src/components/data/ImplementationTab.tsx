'use client';

import { ClipboardDocumentListIcon } from '@heroicons/react/24/outline';
import { ImplementationActivity } from '../../types';

interface ImplementationTabProps {
  activities: ImplementationActivity[];
}

export default function ImplementationTab({ activities }: ImplementationTabProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-8">
        <ClipboardDocumentListIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No implementation activities found in this document</p>
      </div>
    );
  }

  // Group activities by timeline if available
  const activitiesByTimeline = activities.reduce((acc, activity) => {
    const timeline = activity.timeline || 'Not Specified';
    if (!acc[timeline]) {
      acc[timeline] = [];
    }
    acc[timeline].push(activity);
    return acc;
  }, {} as Record<string, ImplementationActivity[]>);

  const timelineOrder = ['Short-term', 'Medium-term', 'Long-term', 'Ongoing', 'Not Specified'];
  const sortedTimelines = Object.keys(activitiesByTimeline).sort((a, b) => {
    const aIndex = timelineOrder.indexOf(a);
    const bIndex = timelineOrder.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  const timelineColors: Record<string, string> = {
    'Short-term': 'green',
    'Medium-term': 'yellow',
    'Long-term': 'blue',
    'Ongoing': 'purple',
    'Not Specified': 'gray'
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <ClipboardDocumentListIcon className="h-5 w-5 text-orange-500" />
          Implementation Activities
        </h3>
        <div className="text-sm text-gray-500">
          {activities.length} {activities.length === 1 ? 'activity' : 'activities'} found
        </div>
      </div>

      {sortedTimelines.map((timeline) => {
        const timelineActivities = activitiesByTimeline[timeline];
        const color = timelineColors[timeline] || 'gray';

        return (
          <div key={timeline} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {timeline} Activities
              <span className="ml-2 text-sm text-gray-500">({timelineActivities.length})</span>
            </h4>

            <div className="space-y-4">
              {timelineActivities.map((activity) => (
                <div key={activity.id} className={`border-l-4 border-${color}-400 pl-4 py-4 bg-${color}-50 rounded-r-lg`}>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">{activity.activity}</h5>
                      <p className="text-gray-700 mt-1">{activity.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Timeline:</span>
                        <span className={`ml-2 px-2 py-1 rounded text-${color}-700 bg-${color}-100`}>
                          {activity.timeline || 'Not Specified'}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Confidence:</span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(activity.confidence * 100)}%
                        </span>
                      </div>

                      {activity.cost && (
                        <div>
                          <span className="font-medium text-gray-600">Cost:</span>
                          <span className="ml-2 text-green-600 font-semibold">
                            ${activity.cost.toLocaleString()}
                          </span>
                        </div>
                      )}

                      <div>
                        <span className="font-medium text-gray-600">Activity ID:</span>
                        <span className="ml-2 text-gray-500 font-mono text-xs">
                          {activity.id}
                        </span>
                      </div>
                    </div>

                    {activity.responsibleParty && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                          <div>
                            <span className="font-medium text-gray-600">Responsible Party:</span>
                            <span className="ml-2 text-gray-800">{activity.responsibleParty}</span>
                          </div>
                          {activity.timeline && (
                            <div>
                              <span className="font-medium text-gray-600">Timeline:</span>
                              <span className="ml-2 text-gray-800">{activity.timeline}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {activity.measurementCriteria && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Measurement Criteria</h6>
                        <p className="text-sm text-gray-700">{activity.measurementCriteria}</p>
                      </div>
                    )}

                    {activity.relatedGoals && activity.relatedGoals.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Related Goals</h6>
                        <div className="flex flex-wrap gap-1">
                          {activity.relatedGoals.map((goalId) => (
                            <span key={goalId} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                              {goalId}
                            </span>
                          ))}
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