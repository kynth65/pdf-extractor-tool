import OpenAI from 'openai';
import type {
  WatershedGoal,
  BestManagementPractice,
  QuantitativeData,
  ImplementationActivity,
  MonitoringMetric,
  OutreachActivity,
  GeographicArea,
  AIExtractionResult,
  ExtractionMetadata,
  QualityFlag,
} from '../types';

interface AIProcessorConfig {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export class AIProcessor {
  private openai: OpenAI;
  private model: string;
  private temperature: number;
  private maxTokens: number;

  constructor(apiKey: string, config: AIProcessorConfig = {}) {
    this.openai = new OpenAI({ apiKey });
    this.model = config.model || 'gpt-4o';
    this.temperature = config.temperature || 0.1;
    this.maxTokens = config.maxTokens || 4000;
  }

  /**
   * Main method to extract structured data from agricultural documents
   */
  async extractAgriculturalData(
    text: string,
    sections?: { [key: string]: string },
    pageTexts?: Array<{ page: number; text: string; wordCount: number }>
  ): Promise<AIExtractionResult> {
    const startTime = Date.now();

    console.log("🤖 AI PROCESSOR - Starting extraction with text length:", text.length);

    try {
      const processedText = this.prepareText(text);
      console.log("✅ AI PROCESSOR - Text prepared, length:", processedText.length);

      const extractionResult = await this.extractStructuredData(processedText);
      console.log("✅ AI PROCESSOR - Extraction completed");
      console.log(`📊 Results: ${extractionResult.goals.length} goals, ${extractionResult.bmps.length} BMPs, ${extractionResult.quantData.length} quantitative data`);

      // Quality assessment
      const qualityFlags = this.assessExtractionQuality(extractionResult, processedText);
      const overallConfidence = this.calculateOverallConfidence(extractionResult, qualityFlags);

      const metadata: ExtractionMetadata = {
        modelUsed: this.model,
        processingTime: Date.now() - startTime,
        tokenUsage: {
          prompt: 0,
          completion: 0,
          total: 0,
        },
        confidence: overallConfidence,
        qualityFlags,
      };

      return {
        goals: extractionResult.goals,
        bmps: extractionResult.bmps,
        quantitativeData: extractionResult.quantData,
        implementation: extractionResult.implementation,
        monitoring: extractionResult.monitoring,
        outreach: extractionResult.outreach,
        geographicAreas: extractionResult.geographicAreas,
        documentSummary: extractionResult.summary,
        extractionMetadata: metadata,
      };

    } catch (error) {
      console.error("❌ AI PROCESSOR - Error:", error);
      return this.createEmptyResult("Processing failed");
    }
  }

  /**
   * Core OpenAI extraction with structured prompting
   */
  private async extractStructuredData(text: string): Promise<{
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
  }> {
    console.log("🔗 AI PROCESSOR - Making OpenAI extraction call...");

    const completion = await this.openai.chat.completions.create({
      model: this.model,
      temperature: this.temperature,
      max_tokens: this.maxTokens,
      messages: [
        {
          role: "system",
          content: `You are an agricultural management expert. Extract structured data from agricultural implementation plans and return ONLY valid JSON with no additional text or explanations.

IMPORTANT: Your response must be ONLY the JSON object, nothing else. Do not include any text before or after the JSON.

Return this exact structure:
{
  "summary": "Brief document summary",
  "goals": [{"text": "goal description", "category": "water_quality", "confidence": 0.8}],
  "bmps": [{"name": "BMP name", "category": "structural", "description": "description", "confidence": 0.8}],
  "quantData": [{"value": 123, "unit": "tons", "context": "description", "type": "cost", "confidence": 0.8}],
  "implementation": [{"activity": "description", "timeline": "timeframe", "responsible": "party", "confidence": 0.8}],
  "monitoring": [{"metric": "parameter", "frequency": "schedule", "method": "approach", "confidence": 0.8}],
  "outreach": [{"activity": "description", "audience": "target group", "timeline": "schedule", "confidence": 0.8}],
  "geographic": [{"area": "location", "size": 123, "unit": "acres", "description": "details", "confidence": 0.8}]
}

Categories: goals (water_quality|sediment|nutrient|habitat), bmps (structural|non_structural), quantData types (cost|area|reduction).
Escape all quotes in text values. Be thorough but accurate. Return ONLY JSON.`
        },
        {
          role: "user",
          content: `Please extract structured data from this agricultural document:\n\n${text.substring(0, 12000)}`
        }
      ],
    });

    const response = completion.choices[0]?.message?.content;
    console.log("✅ AI PROCESSOR - Got OpenAI response, length:", response?.length || 0);

    if (!response) {
      console.error("❌ AI PROCESSOR - No response from OpenAI");
      return this.createEmptyExtraction("No response from AI");
    }

    return this.parseAIResponse(response);
  }

  /**
   * Parse AI JSON response into structured data
   */
  private parseAIResponse(response: string): {
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
  } {
    try {
      console.log("🔍 AI PROCESSOR - Raw response preview:", response.substring(0, 500) + "...");

      // Try multiple JSON extraction strategies
      let jsonString = this.extractJSON(response);

      if (!jsonString) {
        console.error("❌ AI PROCESSOR - No valid JSON found in response");
        console.log("📝 Full response for debugging:", response);
        throw new Error("No JSON found in response");
      }

      console.log("🔍 AI PROCESSOR - Extracted JSON preview:", jsonString.substring(0, 500) + "...");
      const jsonData = JSON.parse(jsonString);
      console.log("✅ AI PROCESSOR - Successfully parsed JSON response");

      return {
        summary: jsonData.summary || "No summary available",
        goals: this.parseGoals(jsonData.goals || []),
        bmps: this.parseBMPs(jsonData.bmps || []),
        quantData: this.parseQuantData(jsonData.quantData || []),
        implementation: this.parseImplementation(jsonData.implementation || []),
        monitoring: this.parseMonitoring(jsonData.monitoring || []),
        outreach: this.parseOutreach(jsonData.outreach || []),
        geographicAreas: this.parseGeographic(jsonData.geographic || []),
      };

    } catch (error) {
      console.error("❌ AI PROCESSOR - Failed to parse AI response:", error);
      console.log("📝 Response that failed to parse:", response);
      return this.createEmptyExtraction("Failed to parse AI response");
    }
  }

  /**
   * Extract JSON from AI response using multiple strategies
   */
  private extractJSON(response: string): string | null {
    // Strategy 1: Look for JSON between ```json blocks
    const jsonBlockMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
    if (jsonBlockMatch) {
      console.log("📋 AI PROCESSOR - Found JSON in code block");
      return jsonBlockMatch[1].trim();
    }

    // Strategy 2: Look for JSON between ``` blocks
    const codeBlockMatch = response.match(/```\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch) {
      const content = codeBlockMatch[1].trim();
      if (content.startsWith('{') && content.endsWith('}')) {
        console.log("📋 AI PROCESSOR - Found JSON in generic code block");
        return content;
      }
    }

    // Strategy 3: Find complete JSON object (more careful approach)
    let braceCount = 0;
    let startIndex = -1;
    let endIndex = -1;

    for (let i = 0; i < response.length; i++) {
      if (response[i] === '{') {
        if (braceCount === 0) startIndex = i;
        braceCount++;
      } else if (response[i] === '}') {
        braceCount--;
        if (braceCount === 0 && startIndex !== -1) {
          endIndex = i;
          break;
        }
      }
    }

    if (startIndex !== -1 && endIndex !== -1) {
      const jsonString = response.substring(startIndex, endIndex + 1);
      console.log("📋 AI PROCESSOR - Found JSON with brace counting");
      return jsonString;
    }

    // Strategy 4: Fallback to original regex (last resort)
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      console.log("📋 AI PROCESSOR - Using fallback regex extraction");
      return jsonMatch[0];
    }

    return null;
  }

  // Simple parsing methods for each data type
  private parseGoals(goals: any[]): WatershedGoal[] {
    return goals.map((goal, index) => ({
      id: `goal_${index}`,
      text: goal.text || "Unknown goal",
      category: goal.category || "water_quality",
      confidence: goal.confidence || 0.7,
      sourceLocation: "document",
      priority: null,
      completionStatus: null,
      targetDate: null,
      quantitativeData: this.extractQuantitativeFromText(goal.text),
    }));
  }

  private parseBMPs(bmps: any[]): BestManagementPractice[] {
    return bmps.map((bmp, index) => ({
      id: `bmp_${index}`,
      name: bmp.name || "Unknown BMP",
      category: bmp.category || "non_structural",
      description: bmp.description || "",
      confidence: bmp.confidence || 0.7,
      sourceLocation: "document",
      costEstimate: null,
      implementationTimeline: null,
      maintenanceRequirements: null,
      expectedEffectiveness: null,
      quantitativeData: this.extractQuantitativeFromText(bmp.description || bmp.name),
    }));
  }

  private parseQuantData(quantData: any[]): QuantitativeData[] {
    return quantData.map(item => ({
      value: item.value || 0,
      unit: item.unit || "unknown",
      context: item.context || "Unknown context",
      type: item.type || "other",
      confidence: item.confidence || 0.7,
    }));
  }

  private parseImplementation(implementation: any[]): ImplementationActivity[] {
    return implementation.map((item, index) => ({
      id: `impl_${index}`,
      activity: item.activity || "Unknown activity",
      timeline: item.timeline || "Unknown timeline",
      responsibleParty: item.responsible || "Not specified",
      confidence: item.confidence || 0.7,
    }));
  }

  private parseMonitoring(monitoring: any[]): MonitoringMetric[] {
    return monitoring.map((item, index) => ({
      id: `monitor_${index}`,
      metric: item.metric || "Unknown metric",
      frequency: item.frequency || "Unknown frequency",
      method: item.method || "Not specified",
      confidence: item.confidence || 0.7,
    }));
  }

  private parseOutreach(outreach: any[]): OutreachActivity[] {
    return outreach.map((item, index) => ({
      id: `outreach_${index}`,
      activity: item.activity || "Unknown activity",
      targetAudience: item.audience || "General public",
      timeline: item.timeline || "Ongoing",
      confidence: item.confidence || 0.7,
    }));
  }

  private parseGeographic(geographic: any[]): GeographicArea[] {
    return geographic.map((item, index) => ({
      id: `geo_${index}`,
      area: item.area || "Unknown area",
      size: item.size || 0,
      unit: item.unit || "acres",
      description: item.description || "",
      confidence: item.confidence || 0.7,
    }));
  }

  // Helper methods
  private prepareText(text: string): string {
    return text.trim();
  }

  private extractQuantitativeFromText(text: string): QuantitativeData | undefined {
    const patterns = [
      { regex: /\$?([\d,]+(?:\.\d+)?)\s*(?:million|mil|M)/gi, unit: "million_dollars", type: "cost" },
      { regex: /([\d,]+(?:\.\d+)?)\s*acres/gi, unit: "acres", type: "area" },
      { regex: /([\d,]+(?:\.\d+)?)\s*%/gi, unit: "percent", type: "reduction" },
      { regex: /\$([\d,]+(?:\.\d+)?)/gi, unit: "dollars", type: "cost" },
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern.regex);
      if (match && match[1]) {
        return {
          value: parseFloat(match[1].replace(/,/g, "")),
          unit: pattern.unit,
          context: text,
          type: pattern.type as QuantitativeData["type"],
          confidence: 0.8,
        };
      }
    }
    return undefined;
  }

  private assessExtractionQuality(result: any, text: string): QualityFlag[] {
    const flags: QualityFlag[] = [];

    if (result.goals.length === 0) {
      flags.push({
        type: "missing_data",
        severity: "high",
        message: "No goals found - verify document contains agricultural objectives",
        field: "goals",
      });
    }

    if (result.bmps.length === 0) {
      flags.push({
        type: "missing_data",
        severity: "high",
        message: "No BMPs found - verify document contains management practices",
        field: "bmps",
      });
    }

    return flags;
  }

  private calculateOverallConfidence(result: any, qualityFlags: QualityFlag[]): number {
    const baseConfidence = 0.8;
    const highSeverityPenalty = qualityFlags.filter(f => f.severity === "high").length * 0.2;
    const mediumSeverityPenalty = qualityFlags.filter(f => f.severity === "medium").length * 0.1;

    return Math.max(0.1, baseConfidence - highSeverityPenalty - mediumSeverityPenalty);
  }

  private createEmptyExtraction(summary: string) {
    return {
      summary,
      goals: [],
      bmps: [],
      quantData: [],
      implementation: [],
      monitoring: [],
      outreach: [],
      geographicAreas: [],
    };
  }

  private createEmptyResult(summary: string): AIExtractionResult {
    return {
      goals: [],
      bmps: [],
      quantitativeData: [],
      implementation: [],
      monitoring: [],
      outreach: [],
      geographicAreas: [],
      documentSummary: summary,
      extractionMetadata: {
        modelUsed: this.model,
        processingTime: 0,
        tokenUsage: { prompt: 0, completion: 0, total: 0 },
        confidence: 0.1,
        qualityFlags: [],
      },
    };
  }
}