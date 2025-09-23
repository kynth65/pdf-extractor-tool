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

  const categoryColors: Record<string, string> = {
    agricultural: "green",
    structural: "blue",
    management: "yellow",
    vegetative: "emerald",
    urban_stormwater: "cyan",
    other: "gray",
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
        const color = categoryColors[category] || "gray";
        return (
          <div key={category} className="space-y-3">
            <h4 className="font-medium text-gray-800 border-b border-gray-200 pb-2">
              {categoryLabels[category] ||
                category
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              <span className="ml-2 text-sm text-gray-500">
                ({categoryBMPs.length})
              </span>
            </h4>

            <div className="space-y-4">
              {categoryBMPs.map((bmp) => (
                <div
                  key={bmp.id}
                  className={`border-l-4 border-${color}-400 pl-4 py-4 bg-${color}-50 rounded-r-lg`}
                >
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-semibold text-gray-900 text-lg">
                        {bmp.name}
                      </h5>
                      <p className="text-gray-700 mt-1">{bmp.description}</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-600">
                          Category:
                        </span>
                        <span
                          className={`ml-2 px-2 py-1 rounded text-${color}-700 bg-${color}-100`}
                        >
                          {categoryLabels[category] ||
                            category.replace(/_/g, " ")}
                        </span>
                      </div>

                      <div>
                        <span className="font-medium text-gray-600">
                          Confidence:
                        </span>
                        <span className="ml-2 text-gray-800">
                          {Math.round(bmp.confidence * 100)}%
                        </span>
                      </div>

                      {bmp.implementation?.cost && (
                        <div>
                          <span className="font-medium text-gray-600">
                            Cost:
                          </span>
                          <span className="ml-2 text-green-600 font-semibold">
                            ${bmp.implementation.cost.toLocaleString()}
                          </span>
                        </div>
                      )}

                      <div>
                        <span className="font-medium text-gray-600">
                          BMP ID:
                        </span>
                        <span className="ml-2 text-gray-500 font-mono text-xs">
                          {bmp.id}
                        </span>
                      </div>
                    </div>

                    {bmp.effectiveness &&
                      Object.keys(bmp.effectiveness).length > 0 && (
                        <div className="bg-white rounded-lg p-3 border border-gray-200">
                          <h6 className="font-medium text-gray-800 mb-2">
                            Effectiveness Metrics
                          </h6>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            {Object.entries(bmp.effectiveness).map(
                              ([metric, value]) => (
                                <div key={metric}>
                                  <span className="font-medium text-gray-600">
                                    {metric
                                      .replace(/_/g, " ")
                                      .replace(/\b\w/g, (l) => l.toUpperCase())}
                                    :
                                  </span>
                                  <span className="ml-2 text-gray-800">
                                    {value}
                                  </span>
                                </div>
                              )
                            )}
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
