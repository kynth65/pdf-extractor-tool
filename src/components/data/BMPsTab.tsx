"use client";

import { BoltIcon } from "@heroicons/react/24/outline";
import { BMP } from "../../types";

interface BMPsTabProps {
  bmps: BMP[];
}

export default function BMPsTab({ bmps }: BMPsTabProps) {
  if (bmps.length === 0) {
    return (
      <div className="text-center py-8">
        <BoltIcon className="h-12 w-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500">
          No Best Management Practices found in this document
        </p>
      </div>
    );
  }

  // Group BMPs by category
  const bmpsByCategory = bmps.reduce((acc, bmp) => {
    const category = bmp.category || "other";
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(bmp);
    return acc;
  }, {} as Record<string, BMP[]>);

  const categoryLabels: Record<string, string> = {
    agricultural: "Agricultural Practices",
    structural: "Structural Controls",
    management: "Management Practices",
    vegetative: "Vegetative Practices",
    urban_stormwater: "Urban Stormwater",
    other: "Other Practices",
  };

  const getCategoryClasses = (category: string) => {
    const classes: Record<string, { border: string; bg: string; badge: string }> = {
      agricultural: { border: 'border-green-400', bg: 'bg-green-50', badge: 'text-green-700 bg-green-100' },
      structural: { border: 'border-blue-400', bg: 'bg-blue-50', badge: 'text-blue-700 bg-blue-100' },
      management: { border: 'border-yellow-400', bg: 'bg-yellow-50', badge: 'text-yellow-700 bg-yellow-100' },
      vegetative: { border: 'border-emerald-400', bg: 'bg-emerald-50', badge: 'text-emerald-700 bg-emerald-100' },
      urban_stormwater: { border: 'border-cyan-400', bg: 'bg-cyan-50', badge: 'text-cyan-700 bg-cyan-100' },
      other: { border: 'border-gray-400', bg: 'bg-gray-50', badge: 'text-gray-700 bg-gray-100' },
    };
    return classes[category] || classes.other;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <BoltIcon className="h-5 w-5 text-green-500" />
          Best Management Practices
        </h3>
        <div className="text-sm text-gray-500">
          {bmps.length} {bmps.length === 1 ? "practice" : "practices"} found
        </div>
      </div>

      {Object.entries(bmpsByCategory).map(([category, categoryBMPs]) => {
        const classes = getCategoryClasses(category);
        return (
          <div key={category} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="bg-green-600 text-white px-4 py-3">
              <h4 className="font-semibold text-lg">
                {categoryLabels[category] ||
                  category
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                <span className="ml-2 text-green-200 text-sm">
                  ({categoryBMPs.length})
                </span>
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-green-50 border-b border-green-200">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-green-900 text-sm w-1/4">Name</th>
                    <th className="text-left py-3 px-4 font-medium text-green-900 text-sm w-2/5">Description</th>
                    <th className="text-left py-3 px-4 font-medium text-green-900 text-sm w-1/6">Category</th>
                    <th className="text-left py-3 px-4 font-medium text-green-900 text-sm w-1/12">Confidence</th>
                    <th className="text-left py-3 px-4 font-medium text-green-900 text-sm w-1/6">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryBMPs.map((bmp, index) => (
                    <tr key={bmp.id} className={`border-b border-gray-200 hover:bg-green-25 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="py-4 px-4 align-top">
                        <h5 className="font-semibold text-gray-900 text-sm">
                          {bmp.name}
                        </h5>
                        {bmp.effectiveness && Object.keys(bmp.effectiveness).length > 0 && (
                          <div className="mt-2 space-y-1">
                            {Object.entries(bmp.effectiveness).slice(0, 2).map(([metric, value]) => (
                              <div key={metric} className="text-xs text-gray-600">
                                <span className="font-medium">
                                  {metric.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}:
                                </span>
                                <span className="ml-1">{value}</span>
                              </div>
                            ))}
                            {Object.keys(bmp.effectiveness).length > 2 && (
                              <div className="text-xs text-gray-500">
                                +{Object.keys(bmp.effectiveness).length - 2} more metrics
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top">
                        <p className="text-gray-700 text-sm leading-relaxed">{bmp.description}</p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${classes.badge}`}>
                          {categoryLabels[category] || category.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <span className="text-gray-800 font-medium">
                          {Math.round(bmp.confidence * 100)}%
                        </span>
                      </td>
                      <td className="py-4 px-4 align-top">
                        {bmp.implementation?.cost ? (
                          <span className="text-green-600 font-semibold text-sm">
                            ${bmp.implementation.cost.toLocaleString()}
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
