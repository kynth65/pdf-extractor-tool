import OpenAI from "openai";
import {
  AIExtractionResult,
  WatershedGoal,
  BestManagementPractice,
  QuantitativeData,
  ImplementationActivity,
  MonitoringMetric,
  OutreachActivity,
  GeographicArea,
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
      // Use comprehensive document processing for complete extraction
      const processedText = this.prepareComprehensiveText(text, pageTexts);
      console.log("✅ AI PROCESSOR - Document prepared for comprehensive analysis, length:", processedText.length);
      console.log("📝 First 500 chars of processed text:", processedText.substring(0, 500));

      // Use the WORKING AI function that generates summary (extend it to extract data too)
      console.log("🔄 AI PROCESSOR - Using the working combined approach...");
      const combinedResult = await this.generateSummaryAndExtractData(processedText);
      console.log("✅ AI PROCESSOR - Combined AI call completed");
      console.log(`📊 Results: ${combinedResult.goals.length} goals, ${combinedResult.bmps.length} BMPs, ${combinedResult.quantData.length} quantitative data`);

      const goalsResult = combinedResult.goals;
      const bmpsResult = combinedResult.bmps;
      const quantDataResult = combinedResult.quantData;
      const summary = combinedResult.summary;

      // Validate and assess quality with comprehensive checks
      const qualityFlags = this.assessExtractionQuality(
        goalsResult,
        bmpsResult,
        quantDataResult,
        combinedResult.implementation,
        combinedResult.monitoring,
        combinedResult.outreach,
        combinedResult.geographicAreas,
        processedText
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
        implementation: combinedResult.implementation,
        monitoring: combinedResult.monitoring,
        outreach: combinedResult.outreach,
        geographicAreas: combinedResult.geographicAreas,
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
   * Generate summary AND extract all data in one function using comprehensive extraction instructions
   */
  private async generateSummaryAndExtractData(
    text: string
  ): Promise<{
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
  }> {
    console.log("🚀 COMBINED FUNCTION - Using comprehensive watershed extraction instructions");

    const combinedPrompt = `
TASK: Extract ALL data from watershed document comprehensively using these detailed instructions.

CRITICAL REQUIREMENTS:
- Process ENTIRE document - never truncate or skip sections
- Extract each item individually - no consolidation
- Include confidence scores (0-1) for each item
- Cite source location (page/section) when possible
- Be systematic and thorough - missing data significantly reduces accuracy

PART 1: SUMMARY (2-3 sentences max)
Focus on: Main watershed/location, Primary goals, Key management approaches

PART 2: SYSTEMATIC DATA EXTRACTION

Follow this EXTRACTION STRATEGY:
1. Scan entire document systematically, section by section
2. Check tables, lists, appendices, and body text thoroughly
3. Look for keywords: goal, objective, BMP, practice, implement, monitor, target, reduce
4. Extract exact quotes for goals and specific values
5. Include ALL instances - completeness over brevity
6. Look for numbered lists (1., 2., 3...), bullet points (•, -, *), and tables
7. Don't stop at first few items - continue through entire document

GOALS - Extract EVERY INDIVIDUAL goal statement:
- Specific reduction targets (e.g., "Reduce sediment loading by 65%")
- Water quality objectives (e.g., "Achieve 80% reduction in phosphorus loads")
- Implementation targets (e.g., "Implement conservation practices on 2,400 acres")
- Water quality standards and criteria
- TMDL targets and requirements
- Mission statements and objectives
- Look in executive summaries, goal sections, and conclusion chapters

BMPS - Extract EVERY INDIVIDUAL BMP mentioned:
- Agricultural practices (cover crops, conservation tillage, riparian buffers)
- Structural practices (tail-water recovery, water control structures, detention basins)
- Management practices (land leveling, two-stage ditch, nutrient management)
- Urban practices (rain gardens, permeable pavement, green roofs)
- Numbers/quantities (e.g., "45 structural BMPs", "30 water control structures")
- Look in practice lists, implementation sections, and technical descriptions

IMPLEMENTATION ACTIVITIES - Extract EVERY implementation action:
- Specific installation activities (e.g., "Install 50 rain gardens by 2025")
- Construction projects (e.g., "Establish buffer strips along 10 miles of stream")
- Educational activities (e.g., "Conduct farmer education workshops")
- Regulatory activities (e.g., "Develop ordinances for stormwater management")
- Timeline-specific activities and milestones
- Budget and funding activities

MONITORING - Extract EVERY monitoring activity:
- Water quality monitoring (parameters, frequency, locations)
- BMP effectiveness monitoring (performance assessment methods)
- Parameter-specific monitoring (nitrogen, phosphorus, sediment levels)
- Sampling protocols and schedules
- Data collection efforts and reporting requirements
- Baseline establishment activities

OUTREACH - Extract EVERY education/outreach activity:
- Stakeholder engagement (meetings, workshops, committees)
- Educational programs (training sessions, certification programs)
- Public awareness activities (campaigns, materials, events)
- Technical assistance and capacity building
- Communication strategies and media outreach

GEOGRAPHIC AREAS - Extract EVERY geographic location/area:
- Watershed subunits and drainage areas
- Priority areas and focus zones
- Land use zones and development areas
- HUC watersheds and water body names
- Counties, cities, municipalities, and specific locations
- Size information (acres, square miles) when available

QUANTITATIVE DATA - Extract EVERY number with context:
- Percentages (reduction targets, effectiveness rates)
- Areas (acres, square miles, implementation coverage)
- Counts (number of BMPs, practices, activities)
- Costs (implementation costs, total budgets, unit costs)
- Water quality values (concentrations, loads, standards)
- Timeline values (years, deadlines, duration)

OUTPUT FORMAT: Summary first, then JSON with confidence scores and source citations:

EXTRACTED_DATA_JSON:
{
  "summary": "2-3 sentence document summary",
  "goals": [
    {
      "text": "exact goal statement from document",
      "category": "water_quality|reduction_target|implementation|regulatory",
      "targetValue": "number if quantifiable",
      "targetUnit": "unit if applicable",
      "timeline": "deadline if mentioned",
      "confidence": 0.9,
      "source": "Section 3.2 or Page 15"
    }
  ],
  "bmps": [
    {
      "name": "practice name",
      "description": "detailed description from document",
      "category": "agricultural|structural|urban|riparian",
      "quantity": "number if specified",
      "targetArea": "acres/miles if specified",
      "confidence": 0.8,
      "source": "Page 15 or Section 4.1"
    }
  ],
  "implementation": [
    {
      "activity": "specific action from document",
      "description": "full implementation details",
      "timeline": "start-end dates or deadline",
      "responsibleParty": "implementing organization",
      "estimatedCost": "dollar amount if mentioned",
      "priority": "high|medium|low if specified",
      "confidence": 0.85,
      "source": "Implementation Plan section"
    }
  ],
  "monitoring": [
    {
      "parameter": "what is measured (e.g., nitrogen, sediment)",
      "description": "monitoring program details",
      "frequency": "how often (quarterly, annually)",
      "method": "measurement approach or protocol",
      "locations": ["monitoring station names"],
      "baseline": "existing value if mentioned",
      "target": "goal value if specified",
      "confidence": 0.9,
      "source": "Monitoring section"
    }
  ],
  "outreach": [
    {
      "activity": "engagement activity name",
      "targetAudience": "who is targeted",
      "description": "activity details and purpose",
      "timeline": "when activity occurs",
      "deliverables": "expected outcomes or products",
      "confidence": 0.8,
      "source": "Outreach Plan section"
    }
  ],
  "geographicAreas": [
    {
      "name": "area name from document",
      "type": "watershed|subbasin|priority_area|county",
      "description": "area characteristics",
      "areaSize": 1200,
      "areaUnit": "acres|square_miles",
      "huc": "HUC code if available",
      "confidence": 0.9,
      "source": "Geographic description section"
    }
  ],
  "quantData": [
    {
      "value": 65,
      "unit": "percent|acres|dollars|tons|mg/L",
      "context": "what this number represents",
      "type": "reduction_target|baseline|cost|area|concentration",
      "relatedTo": "which goal/BMP this relates to",
      "confidence": 0.95,
      "source": "Table 3 or Section 2.1"
    }
  ]
}

TEXT TO ANALYZE:
${text}
`;

    try {
      console.log("🔗 COMBINED FUNCTION - Making OpenAI API call...");
      const completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.2,
        max_tokens: 8000,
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
          quantData: [],
          implementation: [],
          monitoring: [],
          outreach: [],
          geographicAreas: []
        };
      }

      return this.parseCombinedResponse(response);
    } catch (error) {
      console.error("❌ COMBINED FUNCTION - Error:", error);
      return {
        summary: "Summary generation failed",
        goals: [],
        bmps: [],
        quantData: [],
        implementation: [],
        monitoring: [],
        outreach: [],
        geographicAreas: []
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
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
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
    const implementation: ImplementationActivity[] = [];
    const monitoring: MonitoringMetric[] = [];
    const outreach: OutreachActivity[] = [];
    const geographicAreas: GeographicArea[] = [];

    if (jsonData) {
      // Parse goals with enhanced schema
      if (jsonData.goals && Array.isArray(jsonData.goals)) {
        for (let i = 0; i < jsonData.goals.length; i++) {
          const item = jsonData.goals[i];
          if (item.text && item.category) {
            goals.push({
              id: `goal_${i}`,
              text: item.text,
              category: item.category,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
              priority: null,
              completionStatus: null,
              targetDate: item.timeline || null,
              quantitativeData: item.targetValue ? {
                value: item.targetValue,
                unit: item.targetUnit || "unknown",
                context: item.text,
                type: "reduction_target",
                confidence: item.confidence || 0.8
              } : this.extractQuantitativeFromText(item.text),
            });
            console.log("✅ COMBINED PARSING - Added goal:", item.text.substring(0, 100));
          }
        }
      }

      // Parse BMPs with enhanced schema
      if (jsonData.bmps && Array.isArray(jsonData.bmps)) {
        for (let i = 0; i < jsonData.bmps.length; i++) {
          const item = jsonData.bmps[i];
          if (item.name && item.category) {
            bmps.push({
              id: `bmp_${i}`,
              name: item.name,
              description: item.description || item.name,
              category: item.category as BMPCategory,
              type: 'other',
              implementation: {
                quantity: item.quantity || undefined,
                targetArea: item.targetArea || undefined,
                timeline: item.timeline || undefined
              },
              effectiveness: undefined,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
            });
            console.log("✅ COMBINED PARSING - Added BMP:", item.name);
          }
        }
      }

      // Parse quantitative data with enhanced schema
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
              relatedTo: item.relatedTo,
              sourceLocation: item.source || "document"
            });
            console.log("✅ COMBINED PARSING - Added quantitative data:", item.context.substring(0, 50));
          }
        }
      }

      // Parse implementation activities with enhanced schema
      if (jsonData.implementation && Array.isArray(jsonData.implementation)) {
        for (let i = 0; i < jsonData.implementation.length; i++) {
          const item = jsonData.implementation[i];
          if (item.activity) {
            implementation.push({
              id: `impl_${i}`,
              activity: item.activity,
              description: item.description || item.activity,
              timeline: item.timeline || "Not specified",
              responsibleParty: item.responsibleParty || "Not specified",
              cost: item.estimatedCost || item.cost,
              priority: item.priority,
              status: item.status,
              associatedBMPs: item.associatedBMPs,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
            });
            console.log("✅ COMBINED PARSING - Added implementation activity:", item.activity.substring(0, 50));
          }
        }
      }

      // Parse monitoring metrics with enhanced schema
      if (jsonData.monitoring && Array.isArray(jsonData.monitoring)) {
        for (let i = 0; i < jsonData.monitoring.length; i++) {
          const item = jsonData.monitoring[i];
          if (item.parameter) {
            monitoring.push({
              id: `monitor_${i}`,
              parameter: item.parameter,
              description: item.description || item.parameter,
              frequency: item.frequency || "Not specified",
              method: item.method || "Not specified",
              location: Array.isArray(item.locations) ? item.locations.join(", ") : (item.location || "Not specified"),
              targetValue: item.target || item.targetValue,
              unit: item.unit,
              baseline: item.baseline,
              responsibleParty: item.responsibleParty,
              cost: item.cost,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
            });
            console.log("✅ COMBINED PARSING - Added monitoring metric:", item.parameter);
          }
        }
      }

      // Parse outreach activities with enhanced schema
      if (jsonData.outreach && Array.isArray(jsonData.outreach)) {
        for (let i = 0; i < jsonData.outreach.length; i++) {
          const item = jsonData.outreach[i];
          if (item.activity) {
            outreach.push({
              id: `outreach_${i}`,
              activity: item.activity,
              description: item.description || item.activity,
              targetAudience: item.targetAudience || "Not specified",
              timeline: item.timeline || "Not specified",
              responsibleParty: item.responsibleParty || "Not specified",
              cost: item.cost,
              expectedOutcome: item.expectedOutcome,
              deliverables: item.deliverables,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
            });
            console.log("✅ COMBINED PARSING - Added outreach activity:", item.activity.substring(0, 50));
          }
        }
      }

      // Parse geographic areas with enhanced schema
      if (jsonData.geographicAreas && Array.isArray(jsonData.geographicAreas)) {
        for (let i = 0; i < jsonData.geographicAreas.length; i++) {
          const item = jsonData.geographicAreas[i];
          if (item.name) {
            geographicAreas.push({
              id: `geo_${i}`,
              name: item.name,
              description: item.description || item.name,
              areaSize: item.areaSize,
              areaUnit: item.areaUnit,
              coordinates: item.coordinates,
              watershedSubunit: item.watershedSubunit,
              priorityLevel: item.priorityLevel,
              landUse: item.landUse,
              associatedBMPs: item.associatedBMPs,
              confidence: item.confidence || 0.8,
              sourceLocation: item.source || "document",
              huc: item.huc,
              type: item.type
            });
            console.log("✅ COMBINED PARSING - Added geographic area:", item.name);
          }
        }
      }
    }

    console.log(`✅ COMBINED PARSING - Final: ${goals.length} goals, ${bmps.length} BMPs, ${quantData.length} quantitative data, ${implementation.length} implementation activities, ${monitoring.length} monitoring metrics, ${outreach.length} outreach activities, ${geographicAreas.length} geographic areas`);

    return {
      summary: summary || "Summary not available",
      goals,
      bmps,
      quantData,
      implementation,
      monitoring,
      outreach,
      geographicAreas
    };
  }

  /**
   * Assess extraction quality and generate flags with comprehensive validation
   */
  private assessExtractionQuality(
    goals: WatershedGoal[],
    bmps: BestManagementPractice[],
    quantData: QuantitativeData[],
    implementation: ImplementationActivity[],
    monitoring: MonitoringMetric[],
    outreach: OutreachActivity[],
    geographicAreas: GeographicArea[],
    originalText: string
  ): QualityFlag[] {
    const flags: QualityFlag[] = [];

    // Check for low confidence items across all categories
    const lowConfidenceGoals = goals.filter((g) => g.confidence < 0.6);
    const lowConfidenceBMPs = bmps.filter((b) => b.confidence < 0.6);
    const lowConfidenceImpl = implementation.filter((i) => i.confidence < 0.6);
    const lowConfidenceMonitor = monitoring.filter((m) => m.confidence < 0.6);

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

    // Check for missing critical data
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
        severity: "medium",
      });
    }

    if (implementation.length === 0) {
      flags.push({
        type: "missing_data",
        message: "No implementation activities were identified",
        severity: "medium",
      });
    }

    if (monitoring.length === 0) {
      flags.push({
        type: "missing_data",
        message: "No monitoring activities were identified",
        severity: "medium",
      });
    }

    // Check for expected content based on document keywords
    const textLower = originalText.toLowerCase();
    const hasGoalKeywords = /goal|objective|target|reduce|achieve|improve/i.test(originalText);
    const hasBMPKeywords = /bmp|practice|conservation|management|structural|agricultural/i.test(originalText);
    const hasMonitoringKeywords = /monitor|measure|track|assess|evaluate|sample/i.test(originalText);

    if (hasGoalKeywords && goals.length < 3) {
      flags.push({
        type: "incomplete_extraction",
        message: "Document contains goal-related keywords but few goals were extracted",
        severity: "medium",
      });
    }

    if (hasBMPKeywords && bmps.length < 3) {
      flags.push({
        type: "incomplete_extraction",
        message: "Document contains BMP-related keywords but few BMPs were extracted",
        severity: "medium",
      });
    }

    if (hasMonitoringKeywords && monitoring.length === 0) {
      flags.push({
        type: "incomplete_extraction",
        message: "Document contains monitoring keywords but no monitoring activities were extracted",
        severity: "medium",
      });
    }

    // Check for extraction completeness based on confidence patterns
    const allItems = [...goals, ...bmps, ...implementation, ...monitoring, ...outreach, ...geographicAreas];
    const avgConfidence = allItems.reduce((sum, item) => sum + item.confidence, 0) / allItems.length;

    if (avgConfidence < 0.7) {
      flags.push({
        type: "low_confidence",
        message: `Overall extraction confidence is low (${(avgConfidence * 100).toFixed(1)}%)`,
        severity: "medium",
      });
    }

    return flags;
  }

  /**
   * Prepare comprehensive text with INTELLIGENT CHUNKING for large documents
   */
  private prepareComprehensiveText(
    fullText: string,
    pageTexts?: Array<{ page: number; text: string; wordCount: number }>
  ): string {
    if (!pageTexts || pageTexts.length === 0) {
      return fullText;
    }

    // For comprehensive extraction, process ALL pages with substantial content
    // Only filter out obviously non-content pages
    const contentPages = pageTexts.filter(page => {
      const text = page.text.toLowerCase();

      // Skip completely empty or very short pages
      if (page.wordCount < 10) return false;

      // Skip obvious non-content pages
      if (text.includes('intentionally left blank') ||
          text.includes('this page left blank') ||
          (text.includes('table of contents') && page.wordCount < 100)) {
        return false;
      }

      return true;
    });

    const totalWordCount = contentPages.reduce((sum, page) => sum + page.wordCount, 0);
    console.log(`📊 COMPREHENSIVE TEXT - Total words: ${totalWordCount}, Pages: ${contentPages.length}`);

    // For very large documents, implement intelligent prioritization
    if (totalWordCount > 15000) {
      console.log(`⚠️ Large document detected (${totalWordCount} words) - using intelligent prioritization`);
      return this.createIntelligentTextSummary(contentPages, fullText);
    }

    // Return all substantial content with page markers for source tracking
    return contentPages
      .map(page => `--- PAGE ${page.page} ---\n${page.text}`)
      .join('\n\n');
  }

  /**
   * Create intelligent text summary for very large documents while preserving ALL crucial data
   */
  private createIntelligentTextSummary(
    contentPages: Array<{ page: number; text: string; wordCount: number }>,
    fullText: string
  ): string {
    console.log("🧠 Creating intelligent text summary to preserve crucial watershed data");

    const sections: string[] = [];

    // 1. PRIORITY SECTION: Extract sections with watershed keywords (ALWAYS INCLUDE)
    const watershedKeywords = [
      'goal', 'objective', 'target', 'reduce', 'bmp', 'practice', 'management', 'conservation',
      'implementation', 'monitor', 'cost', 'acre', '%', '$', 'by 20', 'sediment', 'nutrient',
      'phosphorus', 'nitrogen', 'runoff', 'pollution', 'water quality'
    ];

    const priorityPages = contentPages.filter(page => {
      const text = page.text.toLowerCase();
      const keywordCount = watershedKeywords.filter(keyword => text.includes(keyword)).length;
      return keywordCount >= 3; // Pages with 3+ watershed keywords are high priority
    });

    if (priorityPages.length > 0) {
      sections.push("=== HIGH PRIORITY WATERSHED CONTENT ===");
      priorityPages.forEach(page => {
        sections.push(`--- PAGE ${page.page} (Priority) ---\n${page.text}`);
      });
    }

    // 2. NUMERICAL DATA SECTION: Extract all pages with significant numerical data
    const numericalPages = contentPages.filter(page => {
      const numberMatches = page.text.match(/\d+(?:\.\d+)?/g);
      const percentageMatches = page.text.match(/\d+(?:\.\d+)?%/g);
      const dollarMatches = page.text.match(/\$\d+/g);
      const acreMatches = page.text.match(/\d+(?:\.\d+)?\s*acres?/gi);

      return (numberMatches && numberMatches.length >= 5) ||
             (percentageMatches && percentageMatches.length >= 1) ||
             (dollarMatches && dollarMatches.length >= 1) ||
             (acreMatches && acreMatches.length >= 1);
    });

    if (numericalPages.length > 0) {
      sections.push("\n=== NUMERICAL DATA AND TARGETS ===");
      numericalPages.forEach(page => {
        if (!priorityPages.includes(page)) { // Avoid duplicates
          sections.push(`--- PAGE ${page.page} (Numerical) ---\n${page.text}`);
        }
      });
    }

    // 3. IMPLEMENTATION SECTION: Pages with implementation keywords
    const implementationKeywords = ['implement', 'install', 'construct', 'establish', 'schedule', 'timeline', 'responsible'];
    const implementationPages = contentPages.filter(page => {
      const text = page.text.toLowerCase();
      const keywordCount = implementationKeywords.filter(keyword => text.includes(keyword)).length;
      return keywordCount >= 2;
    });

    if (implementationPages.length > 0) {
      sections.push("\n=== IMPLEMENTATION ACTIVITIES ===");
      implementationPages.forEach(page => {
        if (!priorityPages.includes(page) && !numericalPages.includes(page)) { // Avoid duplicates
          sections.push(`--- PAGE ${page.page} (Implementation) ---\n${page.text}`);
        }
      });
    }

    // 4. MONITORING SECTION: Pages with monitoring keywords
    const monitoringKeywords = ['monitor', 'measure', 'assess', 'evaluate', 'track', 'sample', 'frequency'];
    const monitoringPages = contentPages.filter(page => {
      const text = page.text.toLowerCase();
      const keywordCount = monitoringKeywords.filter(keyword => text.includes(keyword)).length;
      return keywordCount >= 2;
    });

    if (monitoringPages.length > 0) {
      sections.push("\n=== MONITORING AND EVALUATION ===");
      monitoringPages.forEach(page => {
        if (!priorityPages.includes(page) && !numericalPages.includes(page) && !implementationPages.includes(page)) {
          sections.push(`--- PAGE ${page.page} (Monitoring) ---\n${page.text}`);
        }
      });
    }

    // 5. REMAINDER: Sample remaining important pages
    const processedPages = new Set([
      ...priorityPages.map(p => p.page),
      ...numericalPages.map(p => p.page),
      ...implementationPages.map(p => p.page),
      ...monitoringPages.map(p => p.page)
    ]);

    const remainingPages = contentPages.filter(page => !processedPages.has(page.page));
    if (remainingPages.length > 0) {
      // Take first 3 and last 2 remaining pages
      const samplePages = [
        ...remainingPages.slice(0, 3),
        ...remainingPages.slice(-2)
      ];

      sections.push("\n=== ADDITIONAL CONTENT ===");
      samplePages.forEach(page => {
        sections.push(`--- PAGE ${page.page} (Additional) ---\n${page.text}`);
      });
    }

    const finalText = sections.join('\n\n');
    console.log(`✅ Intelligent summary created: ${finalText.length} characters from ${contentPages.length} pages`);

    return finalText;
  }

  /**
   * Select most relevant pages for AI processing (legacy method - kept for compatibility)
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
