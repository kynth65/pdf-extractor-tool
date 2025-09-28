"use client";

import { useState, useCallback, useMemo } from "react";
import {
  ChartBarIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  EyeIcon,
  MegaphoneIcon,
  MapIcon,
  ArrowTrendingUpIcon,
  BoltIcon,
  FlagIcon,
} from "@heroicons/react/24/outline";
import { ExtractionAPIResponse, UploadState, ProcessingStep } from "../types";

// Import reusable components
import DashboardStats from "../components/dashboard/DashboardStats";
import DashboardCharts from "../components/dashboard/DashboardCharts";
import FileUpload from "../components/upload/FileUpload";
import ProgressIndicator from "../components/ui/ProgressIndicator";
import ErrorDisplay from "../components/ui/ErrorDisplay";
import ResultsDisplay from "../components/dashboard/ResultsDisplay";
import DataTabsContainer from "../components/data/DataTabsContainer";

export default function Home() {
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    isProcessing: false,
    progress: 0,
    currentStep: "idle",
  });
  const [results, setResults] = useState<ExtractionAPIResponse | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [debugInfo, setDebugInfo] = useState<{
    status?: number;
    headers?: Record<string, string>;
    responseText?: string;
    errorDetails?: {
      parseError: string;
      responsePreview: string;
    };
  } | null>(null);

  // Dashboard data processing
  const dashboardData = useMemo(() => {
    if (!results?.success) return null;

    const {
      goals,
      bmps,
      quantitativeData,
      implementation,
      monitoring,
      outreach,
      geographicAreas,
    } = results.data.aiExtraction;

    // Goals by category
    const goalCategories = goals.reduce((acc, goal) => {
      acc[goal.category] = (acc[goal.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const goalsChartData = Object.entries(goalCategories).map(
      ([category, count]) => ({
        category: category
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase()),
        count,
        color: getCategoryColor(category),
      })
    );

    // BMPs by category
    const bmpCategories = bmps.reduce((acc, bmp) => {
      acc[bmp.category] = (acc[bmp.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const bmpsChartData = Object.entries(bmpCategories).map(
      ([category, count]) => ({
        category: category
          .replace(/_/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase()),
        count,
        color: getCategoryColor(category, "bmp"),
      })
    );

    // Quantitative data by type
    const quantTypes = quantitativeData.reduce((acc, item) => {
      acc[item.type] = (acc[item.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const quantChartData = Object.entries(quantTypes).map(([type, count]) => ({
      type: type.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      count,
      color: getCategoryColor(type, "quant"),
    }));

    // Confidence metrics
    const avgGoalConfidence =
      goals.length > 0
        ? goals.reduce((sum, goal) => sum + goal.confidence, 0) / goals.length
        : 0;

    const avgBmpConfidence =
      bmps.length > 0
        ? bmps.reduce((sum, bmp) => sum + bmp.confidence, 0) / bmps.length
        : 0;

    const confidenceData = [
      {
        name: "Goals",
        confidence: Math.round(avgGoalConfidence * 100),
        color: "#3B82F6",
      },
      {
        name: "BMPs",
        confidence: Math.round(avgBmpConfidence * 100),
        color: "#10B981",
      },
      {
        name: "Overall",
        confidence: Math.round(results.data.overallQuality.score * 100),
        color: "#8B5CF6",
      },
    ];

    return {
      goalsChartData,
      bmpsChartData,
      quantChartData,
      confidenceData,
      totalGoals: goals.length,
      totalBmps: bmps.length,
      totalQuantData: quantitativeData.length,
      totalImplementation: implementation.length,
      totalMonitoring: monitoring.length,
      totalOutreach: outreach.length,
      totalGeographicAreas: geographicAreas.length,
      overallScore: Math.round(results.data.overallQuality.score * 100),
    };
  }, [results]);

  // Color helper functions
  function getCategoryColor(
    category: string,
    type: "goal" | "bmp" | "quant" = "goal"
  ): string {
    const goalColors: Record<string, string> = {
      water_quality: "#3B82F6",
      nutrient_management: "#10B981",
      erosion: "#F59E0B",
      habitat: "#8B5CF6",
      flood_control: "#EF4444",
      recreation: "#06B6D4",
      other: "#6B7280",
    };

    const bmpColors: Record<string, string> = {
      agricultural: "#10B981",
      structural: "#3B82F6",
      management: "#F59E0B",
      vegetative: "#22C55E",
      urban_stormwater: "#06B6D4",
      other: "#6B7280",
    };

    const quantColors: Record<string, string> = {
      reduction_target: "#EF4444",
      cost: "#10B981",
      area: "#3B82F6",
      timeline: "#F59E0B",
      water_quality: "#8B5CF6",
      other: "#6B7280",
    };

    if (type === "bmp") return bmpColors[category] || bmpColors.other;
    if (type === "quant") return quantColors[category] || quantColors.other;
    return goalColors[category] || goalColors.other;
  }

  const handleFileSelect = useCallback((file: File) => {
    setSelectedFile(file);
    setResults(null);
    setUploadState({
      isUploading: false,
      isProcessing: false,
      progress: 0,
      currentStep: "idle",
    });
  }, []);

  const handleRetry = useCallback(() => {
    setUploadState({
      isUploading: false,
      isProcessing: false,
      progress: 0,
      currentStep: "idle",
    });
    setDebugInfo(null);
  }, []);

  const handleExtraction = async () => {
    if (!selectedFile) return;

    setUploadState({
      isUploading: true,
      isProcessing: true,
      progress: 10,
      currentStep: "uploading",
    });

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      setUploadState((prev) => ({
        ...prev,
        progress: 30,
        currentStep: "extracting_text",
      }));

      const response = await fetch("/api/test-extract", {
        method: "POST",
        body: formData,
      });

      setUploadState((prev) => ({
        ...prev,
        progress: 70,
        currentStep: "processing_ai",
      }));

      // Get response text first to handle both JSON and HTML responses
      const responseText = await response.text();
      const headers = Object.fromEntries(response.headers.entries());

      // Store debug information
      const currentDebugInfo = {
        status: response.status,
        headers,
        responseText: responseText.substring(0, 2000), // Limit size for display
        errorDetails: undefined as
          | {
              parseError: string;
              responsePreview: string;
            }
          | undefined,
      };

      console.log("API Response Status:", response.status);
      console.log("API Response Headers:", headers);
      console.log("API Response Text:", responseText);

      let data: ExtractionAPIResponse;

      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        console.error("Failed to parse JSON response:", parseError);
        console.error("Raw response:", responseText);

        // Store error details in debug info
        currentDebugInfo.errorDetails = {
          parseError:
            parseError instanceof Error
              ? parseError.message
              : String(parseError),
          responsePreview: responseText.substring(0, 500),
        };
        setDebugInfo(currentDebugInfo);

        // If we get HTML instead of JSON, it's likely a Next.js error page
        if (
          responseText.includes("<!DOCTYPE") ||
          responseText.includes("<html")
        ) {
          throw new Error(
            `🚨 Server Error (${response.status}): The server returned an HTML error page instead of JSON. Check the browser's Network tab for details. This usually indicates a server-side crash or configuration issue.`
          );
        } else {
          throw new Error(
            `🔧 Response Parse Error: Server returned invalid JSON. Status: ${
              response.status
            }, Response: ${responseText.substring(0, 200)}...`
          );
        }
      }

      // Clear debug info on successful parse
      setDebugInfo(null);

      // Check if the response indicates an error
      if (!data.success) {
        const errorMessage = data.error?.message || "Unknown error occurred";
        const errorCode = data.error?.code || "UNKNOWN_ERROR";

        // Provide user-friendly error messages based on error codes
        let userFriendlyMessage = errorMessage;

        switch (errorCode) {
          case "MISSING_API_KEY":
            userFriendlyMessage =
              "⚠️ Configuration Error: OpenAI API key is not set up. Please contact the administrator.";
            break;
          case "INVALID_API_KEY":
            userFriendlyMessage =
              "🔑 API Key Error: The OpenAI API key is invalid. Please check the configuration.";
            break;
          case "RATE_LIMIT_EXCEEDED":
            userFriendlyMessage =
              "⏱️ Rate Limit: Too many requests. Please wait a moment and try again.";
            break;
          case "QUOTA_EXCEEDED":
            userFriendlyMessage =
              "💳 Quota Exceeded: OpenAI API usage limit reached. Please check billing settings.";
            break;
          case "PDF_EXTRACTION_FAILED":
            userFriendlyMessage =
              "📄 PDF Error: Could not extract text from this PDF. It may be image-based or password-protected.";
            break;
          case "AI_PROCESSING_FAILED":
            userFriendlyMessage =
              "🤖 AI Processing Error: Failed to analyze the document. Please try again.";
            break;
          case "FILE_TOO_LARGE":
            userFriendlyMessage =
              "📏 File Size Error: File is too large. Please upload a file smaller than 50MB.";
            break;
          case "INVALID_FILE_TYPE":
            userFriendlyMessage =
              "📎 File Type Error: Only PDF files are supported.";
            break;
          default:
            userFriendlyMessage = `❌ Error: ${errorMessage}`;
        }

        throw new Error(userFriendlyMessage);
      }

      setUploadState((prev) => ({
        ...prev,
        progress: 100,
        currentStep: "complete",
      }));
      setResults(data);

      setTimeout(() => {
        setUploadState((prev) => ({
          ...prev,
          isUploading: false,
          isProcessing: false,
        }));
      }, 1000);
    } catch (error) {
      console.error("Extraction failed:", error);

      let errorMessage = "Unknown error occurred";
      if (error instanceof Error) {
        errorMessage = error.message;
      } else if (typeof error === "string") {
        errorMessage = error;
      }

      setUploadState({
        isUploading: false,
        isProcessing: false,
        progress: 0,
        currentStep: "error",
        error: errorMessage,
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4 mb-6">
            <div className="p-3 bg-blue-600 rounded-full">
              <ChartBarIcon className="h-12 w-12 text-white" />
            </div>
            <h1 className="text-5xl font-bold text-gray-900 leading-tight">
              Agricultural Data Analytics Dashboard
            </h1>
          </div>
          <p className="text-gray-700 max-w-4xl mx-auto text-xl leading-relaxed">
            AI-powered extraction and analysis of agricultural management data
            from PDF documents. Upload a PDF to extract goals, BMPs, and
            quantitative metrics with interactive visualizations.
          </p>
        </div>

        {/* Upload Area - Prominently Featured */}
        <div className="max-w-4xl mx-auto mb-16">
          <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-2xl p-8 border-2 border-dashed border-blue-300">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Get Started - Upload Your Agricultural Document
              </h2>
              <p className="text-gray-600">
                Upload a PDF to instantly extract goals, BMPs, and quantitative
                data with AI-powered analysis
              </p>
            </div>
            <FileUpload
              selectedFile={selectedFile}
              uploadState={uploadState}
              onFileSelect={handleFileSelect}
              onExtraction={handleExtraction}
            />
          </div>
        </div>

        {/* Progress */}
        <div className="max-w-4xl mx-auto mb-8">
          <ProgressIndicator uploadState={uploadState} />
        </div>

        {/* Error */}
        <div className="max-w-4xl mx-auto mb-8">
          <ErrorDisplay
            uploadState={uploadState}
            debugInfo={debugInfo}
            onRetry={handleRetry}
          />
        </div>

        {/* Concise Features Section */}
        {!results && (
          <div className="max-w-6xl mx-auto mb-16">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              {/* What We Extract */}
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6">
                <div className="text-center">
                  <div className="p-4 bg-white rounded-lg shadow-sm mb-4 mx-auto w-16 h-16 flex items-center justify-center">
                    <ChartBarIcon className="h-8 w-8 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    What We Extract
                  </h3>
                  <div className="text-sm text-gray-700 space-y-2">
                    <p>
                      • <strong>Goals & Objectives</strong>
                    </p>
                    <p>
                      • <strong>Management Practices</strong>
                    </p>
                    <p>
                      • <strong>Cost & Area Data</strong>
                    </p>
                    <p>
                      • <strong>Implementation Plans</strong>
                    </p>
                    <p>
                      • <strong>Monitoring Programs</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* How It Works */}
              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6">
                <div className="text-center">
                  <div className="p-4 bg-white rounded-lg shadow-sm mb-4 mx-auto w-16 h-16 flex items-center justify-center">
                    <BoltIcon className="h-8 w-8 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    How It Works
                  </h3>
                  <div className="text-sm text-gray-700 space-y-2">
                    <p>
                      • <strong>Smart Text Recognition</strong>
                    </p>
                    <p>
                      • <strong>AI Categorization</strong>
                    </p>
                    <p>
                      • <strong>Confidence Scoring</strong>
                    </p>
                    <p>
                      • <strong>Interactive Tables</strong>
                    </p>
                    <p>
                      • <strong>Visual Analytics</strong>
                    </p>
                  </div>
                </div>
              </div>

              {/* Perfect For */}
              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6">
                <div className="text-center">
                  <div className="p-4 bg-white rounded-lg shadow-sm mb-4 mx-auto w-16 h-16 flex items-center justify-center">
                    <ArrowTrendingUpIcon className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">
                    Perfect For
                  </h3>
                  <div className="text-sm text-gray-700 space-y-2">
                    <p>
                      • <strong>Agricultural Researchers</strong>
                    </p>
                    <p>
                      • <strong>Government Agencies</strong>
                    </p>
                    <p>
                      • <strong>Environmental Consultants</strong>
                    </p>
                    <p>
                      • <strong>Data Analysts</strong>
                    </p>
                    <p>
                      • <strong>Conservation Programs</strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Stats Overview */}
        {dashboardData && (
          <div className="max-w-6xl mx-auto mb-12">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-6">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Goals</p>
                    <p className="text-3xl font-bold text-blue-600">
                      {dashboardData.totalGoals}
                    </p>
                  </div>
                  <FlagIcon className="h-8 w-8 text-blue-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">BMPs</p>
                    <p className="text-3xl font-bold text-green-600">
                      {dashboardData.totalBmps}
                    </p>
                  </div>
                  <BoltIcon className="h-8 w-8 text-green-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Implementation
                    </p>
                    <p className="text-3xl font-bold text-orange-600">
                      {dashboardData.totalImplementation}
                    </p>
                  </div>
                  <ClipboardDocumentListIcon className="h-8 w-8 text-orange-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Monitoring
                    </p>
                    <p className="text-3xl font-bold text-teal-600">
                      {dashboardData.totalMonitoring}
                    </p>
                  </div>
                  <EyeIcon className="h-8 w-8 text-teal-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Outreach
                    </p>
                    <p className="text-3xl font-bold text-pink-600">
                      {dashboardData.totalOutreach}
                    </p>
                  </div>
                  <MegaphoneIcon className="h-8 w-8 text-pink-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">
                      Geographic Areas
                    </p>
                    <p className="text-3xl font-bold text-cyan-600">
                      {dashboardData.totalGeographicAreas}
                    </p>
                  </div>
                  <MapIcon className="h-8 w-8 text-cyan-500" />
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Quality</p>
                    <p className="text-3xl font-bold text-indigo-600">
                      {dashboardData.overallScore}%
                    </p>
                  </div>
                  <ChartBarIcon className="h-8 w-8 text-indigo-500" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dashboard Charts */}
        {dashboardData && (
          <div className="max-w-7xl mx-auto mb-12">
            <DashboardCharts dashboardData={dashboardData} />
          </div>
        )}

        {/* Document Summary */}
        {results &&
          results.success &&
          results.data &&
          results.data.aiExtraction.documentSummary && (
            <div className="max-w-6xl mx-auto mb-8">
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
                <h2 className="text-2xl font-semibold text-gray-900 mb-6 flex items-center gap-3">
                  <CheckCircleIcon className="h-7 w-7 text-green-500" />
                  Document Summary
                </h2>
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-gray-700 text-lg leading-relaxed">
                    {results.data.aiExtraction.documentSummary}
                  </p>
                </div>
              </div>
            </div>
          )}

        {/* Data Tabs */}
        {results && results.success && results.data && (
          <div className="max-w-7xl mx-auto mb-12">
            <DataTabsContainer results={results} />
          </div>
        )}

        {/* Raw Text Quality Section */}
        {results && results.success && results.data && (
          <div className="max-w-6xl mx-auto mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">
                Raw Text Quality
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900">
                    {Math.round(
                      results.data.pdfExtraction.qualityMetrics.textQuality *
                        100
                    )}
                    %
                  </div>
                  <div className="text-sm text-gray-500">Text Quality</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900">
                    {results.data.pdfExtraction.qualityMetrics.wordCount.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-500">Words Extracted</div>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-gray-900">
                    {results.data.pdfExtraction.metadata.pageCount}
                  </div>
                  <div className="text-sm text-gray-500">Pages</div>
                </div>
              </div>
              <details className="mt-4">
                <summary className="cursor-pointer text-blue-600 hover:text-blue-800 font-medium">
                  View Raw Text Preview (first 1000 characters)
                </summary>
                <div className="mt-2 p-4 bg-gray-50 rounded border text-sm font-mono text-gray-700 max-h-64 overflow-y-auto">
                  {results.data.pdfExtraction.processedText.substring(0, 1000)}
                  {results.data.pdfExtraction.processedText.length > 1000 &&
                    "..."}
                </div>
              </details>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
