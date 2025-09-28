'use client';

import { MegaphoneIcon } from '@heroicons/react/24/outline';
import { OutreachActivity } from '../../types';

interface OutreachTabProps {
  activities: OutreachActivity[];
}

export default function OutreachTab({ activities }: OutreachTabProps) {
  if (activities.length === 0) {
    return (
      <div className="text-center py-8">
        <MegaphoneIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No outreach activities found in this document</p>
      </div>
    );
  }

  // Group activities by target audience
  const activitiesByAudience = activities.reduce((acc, activity) => {
    const audience = activity.targetAudience || 'General Public';
    if (!acc[audience]) {
      acc[audience] = [];
    }
    acc[audience].push(activity);
    return acc;
  }, {} as Record<string, OutreachActivity[]>);

  const getAudienceClasses = (audience: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      'Farmers': { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      'Residents': { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      'Businesses': { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      'Students': { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'text-purple-700 bg-purple-100' },
      'Government': { border: 'border-red-400', bg: 'bg-red-50', badge: 'text-red-700 bg-red-100' },
      'General Public': { border: 'border-cyan-400', bg: 'bg-cyan-50', badge: 'text-cyan-700 bg-cyan-100' },
      'Stakeholders': { border: 'border-orange-400', bg: 'bg-orange-50', badge: 'text-orange-700 bg-orange-100' }
    };
    return classes[audience] || classes['General Public'];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <MegaphoneIcon className="h-5 w-5 text-pink-500" />
          Outreach Activities
        </h3>
        <div className="text-sm text-gray-500">
          {activities.length} {activities.length === 1 ? 'activity' : 'activities'} found
        </div>
      </div>

      {Object.entries(activitiesByAudience).map(([audience, audienceActivities]) => {
        const classes = getAudienceClasses(audience);

        return (
          <div key={audience} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-pink-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {audience} Outreach
                <span className="ml-2 text-pink-200 text-sm">({audienceActivities.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-pink-50 border-b border-pink-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-pink-900 text-sm w-1/3">Activity</th>
                    <th className="text-left py-3 px-4 font-medium text-pink-900 text-sm w-1/6">Target Audience</th>
                    <th className="text-left py-3 px-4 font-medium text-pink-900 text-sm w-1/6">Timeline</th>
                    <th className="text-left py-3 px-4 font-medium text-pink-900 text-sm w-1/6">Methods</th>
                    <th className="text-left py-3 px-4 font-medium text-pink-900 text-sm w-1/12">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {audienceActivities.map((activity, index) => (
                    <tr key={activity.id} className={`border-b border-gray-200 hover:bg-pink-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <h5 className="font-semibold text-gray-900 text-sm mb-1">{activity.activity}</h5>
                        {activity.description && (
                          <p className="text-gray-700 text-sm leading-relaxed mb-2">{activity.description}</p>
                        )}
                        <div className="space-y-1">
                          {activity.responsibleParty && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Responsible:</span> {activity.responsibleParty}
                            </div>
                          )}
                          {activity.deliverables && Array.isArray(activity.deliverables) && activity.deliverables.length > 0 && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Deliverables:</span>
                              <div className="mt-1 space-y-0.5">
                                {activity.deliverables.slice(0, 2).map((deliverable, idx) => (
                                  <div key={idx} className="ml-2">• {deliverable}</div>
                                ))}
                                {activity.deliverables.length > 2 && (
                                  <div className="ml-2 text-gray-500">+{activity.deliverables.length - 2} more</div>
                                )}
                              </div>
                            </div>
                          )}
                          {activity.metrics && Array.isArray(activity.metrics) && activity.metrics.length > 0 && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Metrics:</span> {activity.metrics.slice(0, 2).join(', ')}
                              {activity.metrics.length > 2 && ` +${activity.metrics.length - 2} more`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {activity.targetAudience || 'General Public'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 text-sm">
                          {activity.timeline || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {activity.methods && Array.isArray(activity.methods) && activity.methods.length > 0 ? (
                          <div className="space-y-1">
                            {activity.methods.slice(0, 3).map((method, idx) => (
                              <div key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded inline-block mr-1 mb-1">
                                {method}
                              </div>
                            ))}
                            {activity.methods.length > 3 && (
                              <div className="text-xs text-gray-500">+{activity.methods.length - 3} more</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">Not Specified</span>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(activity.confidence * 100)}%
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