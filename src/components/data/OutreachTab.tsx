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
          <div key={audience} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {audience} Outreach
              <span className="ml-2 text-sm text-gray-500">({audienceActivities.length})</span>
            </h4>

            <div className="space-y-4">
              {audienceActivities.map((activity) => (
                <div key={activity.id} className={`border-l-4 ${classes.border} pl-4 py-4 ${classes.bg} rounded-r-lg`}>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">{activity.activity}</h5>
                      <p className="text-gray-700 mt-1">{activity.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Target Audience:</span>
                        <span className={`ml-2 px-2 py-1 rounded ${classes.badge}`}>
                          {activity.targetAudience || 'General Public'}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Confidence:</span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(activity.confidence * 100)}%
                        </span>
                      </div>

                      {activity.timeline && (
                        <div>
                          <span className="font-medium text-gray-600">Timeline:</span>
                          <span className="ml-2 text-gray-800">{activity.timeline}</span>
                        </div>
                      )}
                    </div>

                    {activity.responsibleParty && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Responsible Party</h6>
                        <p className="text-sm text-gray-700">{activity.responsibleParty}</p>
                      </div>
                    )}

                    {activity.methods && Array.isArray(activity.methods) && activity.methods.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Methods</h6>
                        <div className="flex flex-wrap gap-1">
                          {activity.methods.map((method, index) => (
                            <span key={index} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                              {method}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {activity.deliverables && Array.isArray(activity.deliverables) && activity.deliverables.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Deliverables</h6>
                        <ul className="text-sm text-gray-700 space-y-1">
                          {activity.deliverables.map((deliverable, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-gray-400 mt-1">•</span>
                              <span>{deliverable}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {activity.metrics && Array.isArray(activity.metrics) && activity.metrics.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Success Metrics</h6>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                          {activity.metrics.map((metric, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                              <span className="text-gray-700">{metric}</span>
                            </div>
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