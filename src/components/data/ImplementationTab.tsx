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

  const getTimelineClasses = (timeline: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      'Short-term': { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      'Medium-term': { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      'Long-term': { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      'Ongoing': { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'text-purple-700 bg-purple-100' },
      'Not Specified': { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' }
    };
    return classes[timeline] || classes['Not Specified'];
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
        const classes = getTimelineClasses(timeline);

        return (
          <div key={timeline} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-orange-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {timeline} Activities
                <span className="ml-2 text-orange-200 text-sm">({timelineActivities.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-orange-50 border-b border-orange-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-orange-900 text-sm w-2/5">Activity</th>
                    <th className="text-left py-3 px-4 font-medium text-orange-900 text-sm w-1/6">Timeline</th>
                    <th className="text-left py-3 px-4 font-medium text-orange-900 text-sm w-1/6">Responsible Party</th>
                    <th className="text-left py-3 px-4 font-medium text-orange-900 text-sm w-1/12">Confidence</th>
                    <th className="text-left py-3 px-4 font-medium text-orange-900 text-sm w-1/6">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {timelineActivities.map((activity, index) => (
                    <tr key={activity.id} className={`border-b border-gray-200 hover:bg-orange-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <h5 className="font-semibold text-gray-900 text-sm mb-1">{activity.activity}</h5>
                        {activity.description && (
                          <p className="text-gray-700 text-sm leading-relaxed mb-2">{activity.description}</p>
                        )}
                        <div className="space-y-1">
                          {activity.measurementCriteria && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Criteria:</span> {activity.measurementCriteria}
                            </div>
                          )}
                          {activity.relatedGoals && activity.relatedGoals.length > 0 && (
                            <div className="text-xs">
                              <span className="font-medium text-gray-600">Related Goals:</span>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {activity.relatedGoals.map((goalId) => (
                                  <span key={goalId} className="text-xs bg-blue-100 text-blue-700 px-1 py-0.5 rounded">
                                    {goalId}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {activity.timeline || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 text-sm">
                          {activity.responsibleParty || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(activity.confidence * 100)}%
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {activity.cost ? (
                          <span className="text-green-600 font-semibold text-sm">
                            ${activity.cost.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">N/A</span>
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