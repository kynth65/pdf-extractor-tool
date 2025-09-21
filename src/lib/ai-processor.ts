import OpenAI from "openai";
import {
  AIExtractionResult,
  WatershedGoal,
  BestManagementPractice,
  QuantitativeData,
  ExtractionMetadata,
  QualityFlag,
  BMPCategory,
} from "../types";

export class AIProcessor {
  private openai: OpenAI;
  private readonly model: string;
  private readonly temperature: number;
  private readonly maxTokens: number;

  constructor(
    apiKey: string,
    options?: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
    }
  ) {
    if (!apiKey || apiKey === "your_actual_openai_api_key_here") {
      throw new Error("Invalid OpenAI API key provided");
    }

    this.openai = new OpenAI({ apiKey });
    this.model = options?.model || "gpt-4o";
    this.temperature = options?.temperature || 0.1; // Low temperature for consistency
    this.maxTokens = options?.maxTokens || 4000;
  }

  /**
   * Main method to extract structured data from watershed documents
   */
  async extractWatershedData(
    text: string,
    sections?: { [key: string]: string },
    pageTexts?: Array<{ page: number; text: string; wordCount: number }>
  ): Promise<AIExtractionResult> {
    const startTime = Date.now();

    console.log("🚀 AI PROCESSOR - Starting extraction with text length:", text.length);
    console.log("📄 Number of pages:", pageTexts?.length || 0);

    try {
      // Use page-aware extraction for better results
      const relevantText = this.selectRelevantPages(text, pageTexts);
      console.log("✅ AI PROCESSOR - Relevant text selected, length:", relevantText.length);
      console.log("📝 First 500 chars of relevant text:", relevantText.substring(0, 500));

      // Use the WORKING AI function that generates summary (extend it to extract data too)
      console.log("🔄 AI PROCESSOR - Using the working combined approach...");
      const combinedResult = await this.generateSummaryAndExtractData(relevantText);
      console.log("✅ AI PROCESSOR - Combined AI call completed");
      console.log(`📊 Results: ${combinedResult.goals.length} goals, ${combinedResult.bmps.length} BMPs, ${combinedResult.quantData.length} quantitative data`);

      const goalsResult = combinedResult.goals;
      const bmpsResult = combinedResult.bmps;
      const quantDataResult = combinedResult.quantData;
      const summary = combinedResult.summary;

      // Validate and assess quality
      const qualityFlags = this.assessExtractionQuality(
        goalsResult,
        bmpsResult,
        quantDataResult
      );

      // Calculate overall confidence
      const overallConfidence = this.calculateOverallConfidence(
        goalsResult,
        bmpsResult,
        qualityFlags
      );

      const metadata: ExtractionMetadata = {
        modelUsed: this.model,
        processingTime: Date.now() - startTime,
        tokenUsage: {
          prompt: 0, // Will be updated with actual usage
          completion: 0,
          total: 0,
        },
        confidence: overallConfidence,
        qualityFlags,
      };

      return {
        goals: goalsResult,
        bmps: bmpsResult,
        quantitativeData: quantDataResult,
        documentSummary: summary,
        extractionMetadata: metadata,
      };
    } catch (error) {
      throw new Error(
        `AI processing failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Extract all watershed data in a single comprehensive call
   */
  private async extractAllWatershedData(
    text: string
  ): Promise<{
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
  }> {
    console.log("🎯 UNIFIED EXTRACTION - Starting comprehensive extraction");

    const prompt = `Extract watershed management data from this document. Return ONLY valid JSON.

From this document, extract:

1. GOALS - specific objectives like:
   - "Reduce sediment loading by 65%"
   - "Achieve 80% reduction in phosphorus loads"
   - "Implement conservation practices on 2,400 acres"

2. BMPS - conservation practices like:
   - "Cover crops"
   - "Conservation tillage"
   - "Riparian buffers"
   - "Structural BMPs"

3. QUANTITATIVE DATA - specific numbers like:
   - "65%" (reduction target)
   - "2,400 acres" (area)
   - "45 BMPs" (count)

Return this exact JSON structure:
{
  "goals": [
    {
      "text": "exact goal statement",
      "category": "water_quality",
      "confidence": 0.9,
      "sourceLocation": "document"
    }
  ],
  "bmps": [
    {
      "name": "practice name",
      "description": "brief description",
      "category": "agricultural",
      "confidence": 0.8,
      "sourceLocation": "document"
    }
  ],
  "quantData": [
    {
      "value": 65,
      "unit": "percent",
      "context": "reduce sediment loading by 65%",
      "type": "reduction_target",
      "confidence": 0.9
    }
  ]
}

Categories for goals: water_quality, nutrient_management, erosion, habitat, other
Categories for BMPs: agricultural, structural, management, vegetative, other
Types for quantData: reduction_target, cost, area, timeline, other

Document text:
${text.substring(0, 8000)}`;

    try {
      console.log("🔗 UNIFIED EXTRACTION - Making OpenAI API call...");
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        messages: [
          {
            role: "system",
            content: "You are a watershed management specialist. Extract specific goals, BMPs, and quantitative data. Return only valid JSON in the exact format requested."
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      console.log("✅ UNIFIED EXTRACTION - OpenAI API call successful");
      const response = completion.choices[0]?.message?.content;
      console.log("📝 UNIFIED EXTRACTION - Raw response:", response?.substring(0, 1000));

      if (!response) {
        console.error("❌ UNIFIED EXTRACTION - No response from AI model");
        return { goals: [], bmps: [], quantData: [] };
      }

      return this.parseUnifiedResponse(response);
    } catch (error) {
      console.error("❌ UNIFIED EXTRACTION - Error:", error);
      return { goals: [], bmps: [], quantData: [] };
    }
  }

  /**
   * Parse unified extraction response
   */
  private parseUnifiedResponse(response: string): {
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
  } {
    console.log("🔍 UNIFIED PARSING - Starting to parse response");
    console.log("📄 UNIFIED PARSING - Full response:", response);

    try {
      const parsed = JSON.parse(response);
      console.log("✅ UNIFIED PARSING - JSON parsing successful");

      const goals: WatershedGoal[] = [];
      const bmps: BestManagementPractice[] = [];
      const quantData: QuantitativeData[] = [];

      // Parse goals
      if (parsed.goals && Array.isArray(parsed.goals)) {
        console.log(`🎯 UNIFIED PARSING - Processing ${parsed.goals.length} goals`);
        for (const item of parsed.goals) {
          if (item.text && item.category) {
            goals.push({
              id: `goal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              text: item.text,
              category: item.category,
              confidence: Math.min(1, Math.max(0, item.confidence || 0.8)),
              sourceLocation: item.sourceLocation || "document",
              priority: null,
              completionStatus: null,
              targetDate: null,
              quantitativeData: this.extractQuantitativeFromText(item.text),
            });
            console.log("✅ UNIFIED PARSING - Added goal:", item.text);
          }
        }
      }

      // Parse BMPs
      if (parsed.bmps && Array.isArray(parsed.bmps)) {
        console.log(`🌱 UNIFIED PARSING - Processing ${parsed.bmps.length} BMPs`);
        for (const item of parsed.bmps) {
          if (item.name && item.category) {
            bmps.push({
              id: `bmp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: item.name,
              description: item.description || item.name,
              category: item.category as BMPCategory,
              type: 'other',
              implementation: {},
              effectiveness: undefined,
              confidence: Math.min(1, Math.max(0, item.confidence || 0.8)),
              sourceLocation: item.sourceLocation || "document",
            });
            console.log("✅ UNIFIED PARSING - Added BMP:", item.name);
          }
        }
      }

      // Parse quantitative data
      if (parsed.quantData && Array.isArray(parsed.quantData)) {
        console.log(`📊 UNIFIED PARSING - Processing ${parsed.quantData.length} quantitative items`);
        for (const item of parsed.quantData) {
          if (item.value !== undefined && item.unit && item.context) {
            quantData.push({
              value: item.value,
              unit: item.unit,
              context: item.context,
              type: item.type || "other",
              confidence: item.confidence || 0.8,
              parameter: item.parameter,
              location: item.location,
              measurement_type: item.measurement_type,
              bmp_type: item.bmp_type,
            });
            console.log("✅ UNIFIED PARSING - Added quantitative data:", item.context);
          }
        }
      }

      console.log(`✅ UNIFIED PARSING - Final result: ${goals.length} goals, ${bmps.length} BMPs, ${quantData.length} quantitative data`);
      return { goals, bmps, quantData };
    } catch (error) {
      console.error("❌ UNIFIED PARSING - Failed to parse response:", error);
      console.error("📄 UNIFIED PARSING - Raw response that failed:", response);
      return { goals: [], bmps: [], quantData: [] };
    }
  }

  /**
   * Extract watershed goals with enhanced prompting
   */
  private async extractGoals(
    fullText: string,
    relevantText: string
  ): Promise<WatershedGoal[]> {
    console.log("🎯 GOALS EXTRACTION - Starting with relevant text length:", relevantText.length);
    const prompt = this.buildGoalsPrompt(relevantText);
    console.log("📝 GOALS EXTRACTION - Prompt length:", prompt.length);

    try {
      console.log("🔗 GOALS EXTRACTION - Making OpenAI API call...");
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        messages: [
          {
            role: "system",
            content:
              "You are an elite agricultural conservation specialist with PhD-level expertise in watershed management, NRCS practices, EPA monitoring protocols, and environmental engineering. You must achieve >80% extraction accuracy through methodical analysis. CRITICAL: Extract COMPLETE goal statements exactly as written, never extract status classifications like 'high priority' or 'not started' as goals. Focus on actual project objectives that describe what will be accomplished.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      console.log("✅ GOALS EXTRACTION - OpenAI API call successful");
      const response = completion.choices[0]?.message?.content;
      console.log("📝 GOALS EXTRACTION - Raw response:", response?.substring(0, 500));

      if (!response) {
        console.error("❌ GOALS EXTRACTION - No response from AI model");
        throw new Error("No response from AI model");
      }

      const parsedGoals = this.parseGoalsResponse(response);
      console.log("✅ GOALS EXTRACTION - Parsed goals count:", parsedGoals.length);
      return parsedGoals;
    } catch (error) {
      if (error instanceof Error) {
        // Handle specific OpenAI errors
        if (error.message.includes("rate limit")) {
          throw new Error(
            "OpenAI API rate limit exceeded. Please try again later."
          );
        } else if (error.message.includes("quota")) {
          throw new Error(
            "OpenAI API quota exceeded. Please check your billing settings."
          );
        } else if (error.message.includes("API key")) {
          throw new Error(
            "Invalid OpenAI API key. Please check your configuration."
          );
        }
      }
      throw new Error(
        `Goals extraction failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Extract BMPs with category classification
   */
  private async extractBMPs(
    fullText: string,
    relevantText: string
  ): Promise<BestManagementPractice[]> {
    console.log("🌱 BMPs EXTRACTION - Starting with relevant text length:", relevantText.length);
    const prompt = this.buildBMPsPrompt(relevantText);

    try {
      console.log("🔗 BMPs EXTRACTION - Making OpenAI API call...");
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: this.temperature,
        max_tokens: this.maxTokens,
        messages: [
          {
            role: "system",
            content:
              "You are an elite agricultural conservation specialist with PhD-level expertise in NRCS practices and BMP implementation. Focus on ACTUAL conservation practices being planned or implemented, not background information or examples from other projects. Validate costs against realistic ranges: Structural BMPs ($500-$50,000), Management BMPs ($10-$500/acre).",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
      });

      console.log("✅ BMPs EXTRACTION - OpenAI API call successful");
      const response = completion.choices[0]?.message?.content;
      console.log("📝 BMPs EXTRACTION - Raw response:", response?.substring(0, 500));

      if (!response) {
        console.error("❌ BMPs EXTRACTION - No response from AI model");
        throw new Error("No response from AI model");
      }

      const parsedBMPs = this.parseBMPsResponse(response);
      console.log("✅ BMPs EXTRACTION - Parsed BMPs count:", parsedBMPs.length);
      return parsedBMPs;
    } catch (error) {
      console.error("❌ BMPs EXTRACTION - Error:", error);
      throw error;
    }
  }

  /**
   * Extract quantitative data with context
   */
  private async extractQuantitativeData(
    text: string
  ): Promise<QuantitativeData[]> {
    const prompt = this.buildQuantitativeDataPrompt(text);

    const completion = await this.openai.chat.completions.create({
      model: this.model,
      temperature: this.temperature,
      max_tokens: this.maxTokens,
      messages: [
        {
          role: "system",
          content:
            "You are an elite environmental engineer with expertise in EPA monitoring protocols and NRCS conservation standards. Extract ACTUAL measurements and data with proper validation. Water quality parameters must be within EPA standard ranges. Cost data must be realistic for conservation practices. Focus on quantified environmental outcomes, not proposed monitoring plans.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      return [];
    }

    return this.parseQuantitativeDataResponse(response);
  }

  /**
   * Build enhanced prompt for goals extraction with advanced agricultural conservation expertise
   */
  private buildGoalsPrompt(text: string): string {
    return `Extract watershed management goals from this document. Return only valid JSON.

Find specific goal statements like:
- "Reduce sediment loading by 65%"
- "Achieve 80% reduction in phosphorus loads"
- "Implement conservation practices on 2,400 acres"

Categories: water_quality, habitat, recreation, flood_control, nutrient_management, erosion, other

Return JSON array:
[
  {
    "text": "exact goal statement",
    "category": "water_quality",
    "confidence": 0.9,
    "sourceLocation": "page X"
  }
]

Document text:
${text.substring(0, 6000)}
`;
  }

  /**
   * Build enhanced prompt for BMPs extraction with agricultural conservation expertise
   */
  private buildBMPsPrompt(text: string): string {
    return `Extract Best Management Practices (BMPs) from this document. Return only valid JSON.

Find specific conservation practices like:
- "Cover crops on 100 acres"
- "Install 45 structural BMPs"
- "Riparian buffers"
- "Conservation tillage"
- "Nutrient management"

Categories: agricultural, structural, management, vegetative, urban_stormwater, other

Return JSON array:
[
  {
    "name": "practice name",
    "description": "brief description",
    "category": "agricultural",
    "confidence": 0.8,
    "sourceLocation": "page X"
  }
]

Document text:
${text.substring(0, 6000)}
`;
  }

  /**
   * Build prompt for quantitative data extraction with EPA standards
   */
  private buildQuantitativeDataPrompt(text: string): string {
    return `Extract quantitative data from this document. Return only valid JSON.

Find specific numbers like:
- "65% reduction in sediment loading"
- "80% reduction in phosphorus loads"
- "2,400 acres"
- "$150,000 cost"
- "45 BMPs"

Types: reduction_target, cost, area, timeline, water_quality, other

Return JSON array:
[
  {
    "value": 65,
    "unit": "percent",
    "context": "reduce sediment loading by 65%",
    "type": "reduction_target",
    "confidence": 0.9
  }
]

Document text:
${text.substring(0, 6000)}
`;
  }

  /**
   * Parse goals response from AI
   */
  private parseGoalsResponse(
    response: string
  ): WatershedGoal[] {
    console.log("🔍 PARSING GOALS - Starting to parse response");
    console.log("📄 PARSING GOALS - Full response:", response);

    try {
      const parsed = JSON.parse(response);
      console.log("✅ PARSING GOALS - JSON parsing successful");
      console.log("📊 PARSING GOALS - Parsed object:", parsed);

      const goals: WatershedGoal[] = [];

      if (Array.isArray(parsed)) {
        console.log(`🔢 PARSING GOALS - Processing ${parsed.length} items`);
        for (const item of parsed) {
          console.log("🔍 PARSING GOALS - Processing item:", item);
          if (item.text && item.category && item.confidence !== undefined) {
            const goal = {
              id: `goal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              text: item.text,
              category: item.category,
              confidence: Math.min(1, Math.max(0, item.confidence)),
              sourceLocation: item.sourceLocation || "Unknown",
              priority: null,
              completionStatus: null,
              targetDate: null,
              quantitativeData: this.extractQuantitativeFromText(item.text),
            };
            goals.push(goal);
            console.log("✅ PARSING GOALS - Added goal:", goal.text);
          } else {
            console.warn("⚠️ PARSING GOALS - Skipping invalid item:", item);
          }
        }
      } else {
        console.error("❌ PARSING GOALS - Response is not an array:", typeof parsed);
      }

      console.log(`✅ PARSING GOALS - Final result: ${goals.length} goals extracted`);
      return goals;
    } catch (error) {
      console.error("❌ PARSING GOALS - Failed to parse goals response:", error);
      console.error("📄 PARSING GOALS - Raw response that failed:", response);
      return [];
    }
  }

  /**
   * Parse BMPs response from AI
   */
  private parseBMPsResponse(
    response: string
  ): BestManagementPractice[] {
    console.log("🔍 PARSING BMPs - Starting to parse response");
    console.log("📄 PARSING BMPs - Full response:", response);

    try {
      const parsed = JSON.parse(response);
      console.log("✅ PARSING BMPs - JSON parsing successful");
      console.log("📊 PARSING BMPs - Parsed object:", parsed);

      const bmps: BestManagementPractice[] = [];

      if (Array.isArray(parsed)) {
        console.log(`🔢 PARSING BMPs - Processing ${parsed.length} items`);
        for (const item of parsed) {
          console.log("🔍 PARSING BMPs - Processing item:", item);
          if (item.name && item.description && item.category) {
            const bmp = {
              id: `bmp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: item.name,
              description: item.description,
              category: item.category as BMPCategory,
              type: 'other',
              implementation: {},
              effectiveness: undefined,
              confidence: Math.min(1, Math.max(0, item.confidence || 0.5)),
              sourceLocation: item.sourceLocation || "Unknown",
            };
            bmps.push(bmp);
            console.log("✅ PARSING BMPs - Added BMP:", bmp.name);
          } else {
            console.warn("⚠️ PARSING BMPs - Skipping invalid item:", item);
          }
        }
      } else {
        console.error("❌ PARSING BMPs - Response is not an array:", typeof parsed);
      }

      console.log(`✅ PARSING BMPs - Final result: ${bmps.length} BMPs extracted`);
      return bmps;
    } catch (error) {
      console.error("❌ PARSING BMPs - Failed to parse BMPs response:", error);
      console.error("📄 PARSING BMPs - Raw response that failed:", response);
      return [];
    }
  }

  /**
   * Parse quantitative data response
   */
  private parseQuantitativeDataResponse(response: string): QuantitativeData[] {
    try {
      const parsed = JSON.parse(response);
      const quantData: QuantitativeData[] = [];

      for (const item of parsed) {
        if (item.value !== undefined && item.unit && item.context) {
          quantData.push({
            value: item.value,
            unit: item.unit,
            context: item.context,
            type: item.type || "other",
            confidence: item.confidence,
            parameter: item.parameter,
            location: item.location,
            measurement_type: item.measurement_type,
            bmp_type: item.bmp_type,
          });
        }
      }

      return quantData;
    } catch (error) {
      console.error("Failed to parse quantitative data response:", error);
      return [];
    }
  }

  /**
   * Extract quantitative data from goal text
   */
  private extractQuantitativeFromText(
    text: string
  ): QuantitativeData | undefined {
    const patterns = [
      {
        regex: /(\d+(?:\.\d+)?)\s*%/,
        type: "reduction_target",
        unit: "percent",
      },
      { regex: /\$(\d+(?:,\d+)*(?:\.\d+)?)/, type: "cost", unit: "dollars" },
      {
        regex: /(\d+(?:,\d+)*(?:\.\d+)?)\s*acres?/i,
        type: "area",
        unit: "acres",
      },
      { regex: /(\d+(?:\.\d+)?)\s*years?/i, type: "timeline", unit: "years" },
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern.regex);
      if (match) {
        return {
          value: parseFloat(match[1].replace(/,/g, "")),
          unit: pattern.unit,
          context: text,
          type: pattern.type as QuantitativeData["type"],
        };
      }
    }

    return undefined;
  }

  /**
   * Generate document summary
   */
  private async generateSummary(
    text: string,
    goalsCount: number,
    bmpsCount: number
  ): Promise<string> {
    console.log("📝 GENERATE SUMMARY - Starting (this is the working function)");

    const summaryPrompt = `
Provide a brief summary (2-3 sentences) of this watershed plan focusing on:
1. Main watershed/location
2. Primary goals (${goalsCount} found)
3. Key management approaches (${bmpsCount} BMPs found)

TEXT:
${text.substring(0, 4000)}
`;

    try {
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.3,
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content: summaryPrompt,
          },
        ],
      });

      return (
        completion.choices[0]?.message?.content || "Summary generation failed"
      );
    } catch {
      return `Summary unavailable. Document contains ${goalsCount} goals and ${bmpsCount} BMPs.`;
    }
  }

  /**
   * Generate summary AND extract all data in one function (since this is the only working AI call)
   */
  private async generateSummaryAndExtractData(
    text: string
  ): Promise<{
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
  }> {
    console.log("🚀 COMBINED FUNCTION - Using the working AI approach for everything");

    const combinedPrompt = `
TASK: Analyze this watershed document and provide both a summary AND extract structured data.

PART 1: SUMMARY
Provide a brief summary (2-3 sentences) focusing on:
1. Main watershed/location
2. Primary goals
3. Key management approaches

PART 2: STRUCTURED DATA EXTRACTION
Extract specific data and return as JSON at the end:

GOALS - Find statements like:
- "Reduce sediment loading by 65%"
- "Achieve 80% reduction in phosphorus loads"
- "Implement conservation practices on 2,400 acres"

BMPS - Find practices like:
- "Cover crops"
- "Conservation tillage"
- "Riparian buffers"
- "45 structural BMPs"

QUANTITATIVE DATA - Find numbers like:
- "65%" (reduction target)
- "2,400 acres" (area)
- "45 BMPs" (count)

FORMAT: Write the summary first, then add this JSON structure:

EXTRACTED_DATA_JSON:
{
  "goals": [{"text": "exact goal", "category": "water_quality", "confidence": 0.9}],
  "bmps": [{"name": "practice name", "description": "description", "category": "agricultural", "confidence": 0.8}],
  "quantData": [{"value": 65, "unit": "percent", "context": "context", "type": "reduction_target", "confidence": 0.9}]
}

TEXT:
${text.substring(0, 6000)}
`;

    try {
      console.log("🔗 COMBINED FUNCTION - Making OpenAI API call...");
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.2,
        max_tokens: 2000,
        messages: [
          {
            role: "user",
            content: combinedPrompt,
          },
        ],
      });

      const response = completion.choices[0]?.message?.content;
      console.log("✅ COMBINED FUNCTION - Got response:", response?.substring(0, 500));

      if (!response) {
        return {
          summary: "Summary generation failed",
          goals: [],
          bmps: [],
          quantData: []
        };
      }

      return this.parseCombinedResponse(response);
    } catch (error) {
      console.error("❌ COMBINED FUNCTION - Error:", error);
      return {
        summary: "Summary generation failed",
        goals: [],
        bmps: [],
        quantData: []
      };
    }
  }

  /**
   * Parse the combined response (summary + JSON data)
   */
  private parseCombinedResponse(response: string): {
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
  } {
    console.log("🔍 COMBINED PARSING - Parsing combined response");

    // Extract summary (everything before JSON)
    const jsonMatch = response.match(/EXTRACTED_DATA_JSON:\s*(\{[\s\S]*\})/);
    let summary = response;
    let jsonData = null;

    if (jsonMatch) {
      summary = response.substring(0, jsonMatch.index).trim();
      try {
        jsonData = JSON.parse(jsonMatch[1]);
        console.log("✅ COMBINED PARSING - Found and parsed JSON data");
      } catch (error) {
        console.error("❌ COMBINED PARSING - Failed to parse JSON:", error);
      }
    } else {
      console.log("📝 COMBINED PARSING - No JSON found, trying alternate parsing");
      // Try to find any JSON in the response
      const jsonRegex = /\{[\s\S]*"goals"[\s\S]*\}/;
      const alternateMatch = response.match(jsonRegex);
      if (alternateMatch) {
        try {
          jsonData = JSON.parse(alternateMatch[0]);
          summary = response.replace(alternateMatch[0], '').trim();
          console.log("✅ COMBINED PARSING - Found alternate JSON format");
        } catch (error) {
          console.error("❌ COMBINED PARSING - Alternate JSON parsing failed:", error);
        }
      }
    }

    const goals: WatershedGoal[] = [];
    const bmps: BestManagementPractice[] = [];
    const quantData: QuantitativeData[] = [];

    if (jsonData) {
      // Parse goals
      if (jsonData.goals && Array.isArray(jsonData.goals)) {
        for (const item of jsonData.goals) {
          if (item.text && item.category) {
            goals.push({
              id: `goal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              text: item.text,
              category: item.category,
              confidence: item.confidence || 0.8,
              sourceLocation: "document",
              priority: null,
              completionStatus: null,
              targetDate: null,
              quantitativeData: this.extractQuantitativeFromText(item.text),
            });
            console.log("✅ COMBINED PARSING - Added goal:", item.text);
          }
        }
      }

      // Parse BMPs
      if (jsonData.bmps && Array.isArray(jsonData.bmps)) {
        for (const item of jsonData.bmps) {
          if (item.name && item.category) {
            bmps.push({
              id: `bmp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              name: item.name,
              description: item.description || item.name,
              category: item.category as BMPCategory,
              type: 'other',
              implementation: {},
              effectiveness: undefined,
              confidence: item.confidence || 0.8,
              sourceLocation: "document",
            });
            console.log("✅ COMBINED PARSING - Added BMP:", item.name);
          }
        }
      }

      // Parse quantitative data
      if (jsonData.quantData && Array.isArray(jsonData.quantData)) {
        for (const item of jsonData.quantData) {
          if (item.value !== undefined && item.unit && item.context) {
            quantData.push({
              value: item.value,
              unit: item.unit,
              context: item.context,
              type: item.type || "other",
              confidence: item.confidence || 0.8,
              parameter: item.parameter,
              location: item.location,
              measurement_type: item.measurement_type,
              bmp_type: item.bmp_type,
            });
            console.log("✅ COMBINED PARSING - Added quantitative data:", item.context);
          }
        }
      }
    }

    console.log(`✅ COMBINED PARSING - Final: ${goals.length} goals, ${bmps.length} BMPs, ${quantData.length} quantitative data`);

    return {
      summary: summary || "Summary not available",
      goals,
      bmps,
      quantData
    };
  }

  /**
   * Assess extraction quality and generate flags
   */
  private assessExtractionQuality(
    goals: WatershedGoal[],
    bmps: BestManagementPractice[],
    quantData: QuantitativeData[]
  ): QualityFlag[] {
    const flags: QualityFlag[] = [];

    // Check for low confidence items
    const lowConfidenceGoals = goals.filter((g) => g.confidence < 0.6);
    const lowConfidenceBMPs = bmps.filter((b) => b.confidence < 0.6);

    if (lowConfidenceGoals.length > 0) {
      flags.push({
        type: "low_confidence",
        message: `${lowConfidenceGoals.length} goals have low confidence scores`,
        severity: "medium",
        affectedItems: lowConfidenceGoals.map((g) => g.id),
      });
    }

    if (lowConfidenceBMPs.length > 0) {
      flags.push({
        type: "low_confidence",
        message: `${lowConfidenceBMPs.length} BMPs have low confidence scores`,
        severity: "medium",
        affectedItems: lowConfidenceBMPs.map((b) => b.id),
      });
    }

    // Check for missing data
    if (goals.length === 0) {
      flags.push({
        type: "missing_data",
        message: "No watershed goals were identified",
        severity: "high",
      });
    }

    if (bmps.length === 0) {
      flags.push({
        type: "missing_data",
        message: "No BMPs were identified",
        severity: "high",
      });
    }

    if (quantData.length === 0) {
      flags.push({
        type: "missing_data",
        message: "No quantitative data was extracted",
        severity: "low",
      });
    }

    return flags;
  }

  /**
   * Select most relevant pages for AI processing
   */
  private selectRelevantPages(
    fullText: string,
    pageTexts?: Array<{ page: number; text: string; wordCount: number }>
  ): string {
    if (!pageTexts || pageTexts.length === 0) {
      return fullText;
    }

    // For large documents, prioritize pages with substantial content
    // and filter out pages that are mostly administrative/cover pages
    const substantialPages = pageTexts.filter(page => {
      const text = page.text.toLowerCase();

      // Skip pages that are likely administrative
      if (page.wordCount < 50) return false;
      if (text.includes('table of contents') || text.includes('acknowledgments')) return false;

      // Prioritize pages with watershed-related content
      const watershedKeywords = [
        'watershed', 'bmp', 'best management', 'water quality', 'conservation',
        'goals', 'objectives', 'implementation', 'monitoring', 'practices',
        'nutrient', 'sediment', 'runoff', 'pollution', 'restoration'
      ];

      const keywordCount = watershedKeywords.filter(keyword =>
        text.includes(keyword)
      ).length;

      return keywordCount > 1 || page.wordCount > 200;
    });

    // If we filtered too much, fall back to original text
    if (substantialPages.length === 0) {
      return fullText;
    }

    // Combine the most relevant pages
    return substantialPages
      .map(page => `--- Page ${page.page} ---\n${page.text}`)
      .join('\n\n');
  }

  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(
    goals: WatershedGoal[],
    bmps: BestManagementPractice[],
    qualityFlags: QualityFlag[]
  ): number {
    let totalConfidence = 0;
    let itemCount = 0;

    // Average confidence of goals
    if (goals.length > 0) {
      totalConfidence += goals.reduce((sum, goal) => sum + goal.confidence, 0);
      itemCount += goals.length;
    }

    // Average confidence of BMPs
    if (bmps.length > 0) {
      totalConfidence += bmps.reduce((sum, bmp) => sum + bmp.confidence, 0);
      itemCount += bmps.length;
    }

    let baseConfidence = itemCount > 0 ? totalConfidence / itemCount : 0;

    // Reduce confidence based on quality flags
    const highSeverityFlags = qualityFlags.filter(
      (f) => f.severity === "high"
    ).length;
    const mediumSeverityFlags = qualityFlags.filter(
      (f) => f.severity === "medium"
    ).length;

    baseConfidence -= highSeverityFlags * 0.2 + mediumSeverityFlags * 0.1;

    return Math.max(0, Math.min(1, baseConfidence));
  }
}
