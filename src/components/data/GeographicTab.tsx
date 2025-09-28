'use client';

import { MapIcon } from '@heroicons/react/24/outline';
import { GeographicArea } from '../../types';

interface GeographicTabProps {
  areas: GeographicArea[];
}

export default function GeographicTab({ areas }: GeographicTabProps) {
  if (areas.length === 0) {
    return (
      <div className="text-center py-8">
        <MapIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">No geographic areas found in this document</p>
      </div>
    );
  }

  // Group areas by priority level
  const areasByPriority = areas.reduce((acc, area) => {
    const priority = area.priorityLevel || 'Not Specified';
    if (!acc[priority]) {
      acc[priority] = [];
    }
    acc[priority].push(area);
    return acc;
  }, {} as Record<string, GeographicArea[]>);

  const priorityOrder = ['High', 'Medium', 'Low', 'Not Specified'];
  const sortedPriorities = Object.keys(areasByPriority).sort((a, b) => {
    const aIndex = priorityOrder.indexOf(a);
    const bIndex = priorityOrder.indexOf(b);
    if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
    if (aIndex === -1) return 1;
    if (bIndex === -1) return -1;
    return aIndex - bIndex;
  });

  const getPriorityClasses = (priority: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      'High': { border: 'border-red-400', bg: 'bg-red-50', badge: 'text-red-700 bg-red-100' },
      'Medium': { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      'Low': { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      'Not Specified': { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' }
    };
    return classes[priority] || classes['Not Specified'];
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <MapIcon className="h-5 w-5 text-cyan-500" />
          Geographic Areas
        </h3>
        <div className="text-sm text-gray-500">
          {areas.length} {areas.length === 1 ? 'area' : 'areas'} found
        </div>
      </div>

      {sortedPriorities.map((priority) => {
        const priorityAreas = areasByPriority[priority];
        const classes = getPriorityClasses(priority);

        return (
          <div key={priority} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-cyan-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {priority} Priority Areas
                <span className="ml-2 text-cyan-200 text-sm">({priorityAreas.length})</span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-cyan-50 border-b border-cyan-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/4">Area Name</th>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/6">Priority</th>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/6">Size</th>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/6">Coordinates</th>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/6">Land Use</th>
                    <th className="text-left py-3 px-4 font-medium text-cyan-900 text-sm w-1/12">Confidence</th>
                  </tr>
                </thead>
                <tbody>
                  {priorityAreas.map((area, index) => (
                    <tr key={area.id} className={`border-b border-gray-200 hover:bg-cyan-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <h5 className="font-semibold text-gray-900 text-sm mb-1">{area.name}</h5>
                        {area.description && (
                          <p className="text-gray-700 text-sm leading-relaxed mb-1">{area.description}</p>
                        )}
                        <div className="space-y-1">
                          {area.watershedSubunit && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Subarea:</span> {area.watershedSubunit}
                            </div>
                          )}
                          {area.ownership && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Ownership:</span> {area.ownership}
                            </div>
                          )}
                          {area.boundaries && area.boundaries.length > 0 && (
                            <div className="text-xs text-gray-600">
                              <span className="font-medium">Boundaries:</span> {area.boundaries.length} defined
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {area.priorityLevel || 'Not Specified'}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {area.areaSize ? (
                          <span className="text-gray-800 font-semibold text-sm">
                            {area.areaSize} {area.areaUnit || 'units'}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">Not Specified</span>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        {area.coordinates ? (
                          <div className="space-y-1">
                            {area.coordinates.latitude && (
                              <div className="text-xs text-gray-800 font-mono">
                                Lat: {area.coordinates.latitude}°
                              </div>
                            )}
                            {area.coordinates.longitude && (
                              <div className="text-xs text-gray-800 font-mono">
                                Lng: {area.coordinates.longitude}°
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">Not Available</span>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        {area.landUse && area.landUse.length > 0 ? (
                          <div className="space-y-1">
                            {area.landUse.slice(0, 3).map((use, idx) => (
                              <div key={idx} className="text-xs bg-cyan-100 text-cyan-700 px-2 py-1 rounded inline-block mr-1 mb-1">
                                {use}
                              </div>
                            ))}
                            {area.landUse.length > 3 && (
                              <div className="text-xs text-gray-500">+{area.landUse.length - 3} more</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">Not Specified</span>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(area.confidence * 100)}%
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