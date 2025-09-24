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
          <div key={priority} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {priority} Priority Areas
              <span className="ml-2 text-sm text-gray-500">({priorityAreas.length})</span>
            </h4>

            <div className="space-y-4">
              {priorityAreas.map((area) => (
                <div key={area.id} className={`border-l-4 ${classes.border} pl-4 py-4 ${classes.bg} rounded-r-lg`}>
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">{area.name}</h5>
                      <p className="text-gray-700 mt-1">{area.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">Priority:</span>
                        <span className={`ml-2 px-2 py-1 rounded ${classes.badge}`}>
                          {area.priorityLevel || 'Not Specified'}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">Confidence:</span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(area.confidence * 100)}%
                        </span>
                      </div>

                      {area.areaSize && (
                        <div>
                          <span className="font-medium text-gray-600">Area Size:</span>
                          <span className="ml-2 text-gray-800 font-semibold">
                            {area.areaSize} {area.areaUnit || 'units'}
                          </span>
                        </div>
                      )}
                    </div>

                    {area.watershedSubunit && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Watershed Subunit</h6>
                        <p className="text-sm text-gray-700">{area.watershedSubunit}</p>
                      </div>
                    )}

                    {area.coordinates && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Coordinates</h6>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                          {area.coordinates.latitude && (
                            <div>
                              <span className="font-medium text-gray-600">Latitude:</span>
                              <span className="ml-2 text-gray-800 font-mono">
                                {area.coordinates.latitude}°
                              </span>
                            </div>
                          )}
                          {area.coordinates.longitude && (
                            <div>
                              <span className="font-medium text-gray-600">Longitude:</span>
                              <span className="ml-2 text-gray-800 font-mono">
                                {area.coordinates.longitude}°
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {area.boundaries && area.boundaries.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Boundaries</h6>
                        <div className="space-y-1">
                          {area.boundaries.map((boundary, index) => (
                            <div key={index} className="text-sm text-gray-700">
                              <span className="font-medium text-gray-600">{boundary.type}:</span>
                              <span className="ml-2">{boundary.description}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {area.landUse && area.landUse.length > 0 && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-2">Land Use</h6>
                        <div className="flex flex-wrap gap-1">
                          {area.landUse.map((use, index) => (
                            <span key={index} className="text-xs bg-cyan-100 text-cyan-700 px-2 py-1 rounded">
                              {use}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {area.ownership && (
                      <div className="bg-white rounded-lg p-3 border border-gray-200">
                        <h6 className="font-medium text-gray-800 mb-1">Ownership</h6>
                        <p className="text-sm text-gray-700">{area.ownership}</p>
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