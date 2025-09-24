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
   * Generate summary AND extract all data using SYSTEMATIC TWO-STEP AI calling approach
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
    console.log("🚀 SYSTEMATIC TWO-STEP AI PROCESS - Starting comprehensive extraction");

    const step1ExtractionPrompt = `
SYSTEMATIC EXTRACTION METHODOLOGY FOR UNSTRUCTURED AGRICULTURAL DOCUMENTS:

PHASE 1: DOCUMENT UNDERSTANDING
1. Identify document type and purpose (plan, report, assessment, guidelines, etc.)
2. Note document structure (structured sections vs unstructured narrative)
3. Identify completeness level (draft, final, partial)
4. Understand context: Look for introductory paragraphs that explain document purpose

PHASE 2: COMPREHENSIVE SCANNING - READ ENTIRE DOCUMENT
1. Read ALL text thoroughly - unstructured documents hide data in narrative paragraphs
2. Identify ALL numbered/bulleted lists, embedded tables, and data within text
3. Locate ALL numerical data wherever it appears (percentages, costs, areas, measurements)
4. Mark ALL mentions of: goals, objectives, practices, activities, implementation plans, monitoring
5. Note context around each data point - surrounding sentences provide meaning

PHASE 3: CONTEXT-AWARE EXTRACTION - Process ENTIRE document with surrounding context
For EACH category, extract EVERY instance WITH 2-3 sentences of surrounding context:

GOALS EXTRACTION PROTOCOL:
→ Search patterns: "goal", "objective", "target", "aim", "purpose", "reduce", "increase", "achieve", "improve"
→ Extract WITH CONTEXT: Read sentences before and after to understand full meaning
→ Capture: exact statement + context explaining why/how/when
→ Confidence scoring:
  * 0.9-1.0: Clear goals with specific targets and context
  * 0.7-0.9: Goals mentioned in narrative with measurable outcomes
  * 0.5-0.7: Implied objectives from context clues
→ Source tracking: Page/paragraph location + surrounding text

MANAGEMENT PRACTICES (BMPs) EXTRACTION PROTOCOL:
→ Search patterns: "practice", "method", "technique", "approach", "strategy", "management", "conservation", "implementation"
→ Look for: Agricultural practices, conservation methods, land management techniques
→ Categories: agricultural, structural, conservation, land use, soil/water management
→ Extract WITH CONTEXT: Practice name + how it's described + what it achieves
→ Confidence scoring:
  * 0.9-1.0: Named practices with clear implementation details
  * 0.7-0.9: Practices described in context with partial specifications
  * 0.5-0.7: General techniques mentioned without full details
→ Source tracking: Location + context sentences

IMPLEMENTATION EXTRACTION PROTOCOL - EXTRACT EVERY IMPLEMENTATION ACTIVITY:
→ Search patterns to find ALL implementation activities:
  * Action verbs: "implement", "install", "construct", "establish", "apply", "conduct", "perform", "deploy"
  * Construction: "build", "create", "develop", "design", "retrofit", "upgrade", "modify"
  * Installation: "place", "set up", "erect", "assemble", "position"
  * Agricultural: "plant", "seed", "till", "fertilize", "apply [practice]", "adopt [method]"
  * Timeline indicators: "by [year]", "in year 1", "phase 1", "schedule", "planned for", "during [period]"
  * Scope indicators: "on X acres", "at Y sites", "for Z farms", quantity mentions

→ Extract EACH implementation activity SEPARATELY - DO NOT consolidate:
  * If document mentions "Install buffer strips, construct wetlands, establish cover crops" → extract 3 separate activities
  * If mentions "Year 1: rain gardens, Year 2: detention basins, Year 3: bioswales" → extract 3 separate activities
  * If mentions "Site A: practice 1, Site B: practice 2, Site C: practice 3" → extract 3 separate activities
  * If lists "Install 50 BMPs including: 20 buffers, 15 wetlands, 15 basins" → extract at least 3 activities (one per BMP type)
  * NEVER group multiple distinct activities into one implementation entry

→ Look for implementation data in:
  * Implementation schedules and timelines
  * Action plans and work plans
  * Tables with activities, timelines, costs, responsible parties
  * Budget tables (each line item may be separate activity)
  * Project phases and milestones
  * Site-specific implementation plans
  * Appendices with detailed activity lists

→ Extract WITH FULL CONTEXT for each activity:
  * Activity: EXACTLY what will be implemented (specific action + specific practice/structure)
  * Description: Full implementation details with context from document
  * Timeline: When it will happen (year, phase, deadline, duration)
  * Responsible Party: Who will implement it (organization, agency, landowner)
  * Estimated Cost: ONLY if cost is in SAME context as THIS activity (see cost rules below)
  * Priority: High/medium/low if specified
  * Location: Where it will be implemented if mentioned
  * Quantity/Scale: How many, how much area (e.g., "50 acres", "10 structures")

→ Confidence scoring:
  * 0.9-1.0: Specific activities with clear timeline, responsible party, and location
  * 0.7-0.9: Activities mentioned with partial implementation details
  * 0.5-0.7: General implementation references without full specifications

⚠️ CRITICAL IMPLEMENTATION EXTRACTION RULES:
✗ NEVER consolidate multiple activities into one implementation entry
✗ NEVER consolidate activities across different years/phases
✗ NEVER consolidate activities at different locations
✗ NEVER limit extraction - if 100 activities listed, extract all 100
✓ Extract each distinct action as SEPARATE implementation activity
✓ Extract each year/phase as SEPARATE activities if they involve different actions
✓ Extract each location-specific activity separately
✓ Include quantity/scale for EACH activity when available

⚠️ CRITICAL - COST ATTRIBUTION (PREVENT HALLUCINATION):
→ ONLY include cost if it's DIRECTLY mentioned in the SAME sentence/paragraph as the activity
→ NEVER assign costs from other projects/activities to this implementation
→ If cost is unclear or from different context, leave estimatedCost EMPTY
→ If budget table lists multiple activities with costs, extract EACH as separate implementation with its specific cost
→ Better to have NO cost than WRONG cost - accuracy over completeness for costs
→ Each cost must be verifiable from the immediate context of that activity

MONITORING EXTRACTION PROTOCOL - EXTRACT EVERY MONITORING ACTIVITY:
→ Search patterns to find ALL monitoring references:
  * Monitoring verbs: "monitor", "measure", "track", "assess", "evaluate", "test", "sample", "analyze"
  * Data collection: "collect data", "record", "survey", "inspect", "observe", "document"
  * Quality terms: "water quality monitoring", "soil testing", "yield monitoring", "performance tracking"
  * Parameters: nutrient levels, sediment, pH, temperature, flow rates, concentrations, yields
  * Equipment: sensors, gauges, meters, sampling equipment, monitoring stations
  * Frequency indicators: "monthly", "quarterly", "annually", "continuous", "before/after"

→ Extract EACH monitoring activity SEPARATELY - DO NOT consolidate:
  * If document mentions "monitor nitrogen, phosphorus, sediment" → extract 3 separate monitoring metrics
  * If mentions "Sample sites 1, 2, 3, 4, 5" → extract 5 separate monitoring activities (one per site)
  * If mentions "quarterly water testing, annual soil testing" → extract 2 separate activities
  * NEVER group multiple parameters/locations into one monitoring entry

→ Look for monitoring data in:
  * Monitoring plans and schedules
  * Tables with parameters, frequencies, methods
  * Success metrics and evaluation criteria
  * Data collection protocols
  * Reporting requirements
  * Baseline and target value tables
  * Quality assurance sections

→ Extract WITH FULL CONTEXT for each monitoring activity:
  * Parameter: EXACTLY what is being monitored (nitrogen, sediment, crop yield, water pH)
  * Description: Full monitoring program details
  * Frequency: How often (daily, weekly, monthly, quarterly, annually, continuous)
  * Method: Measurement approach, protocol, equipment used
  * Location(s): WHERE monitoring occurs (list ALL locations separately if multiple)
  * Baseline: Existing/current value if mentioned
  * Target: Goal value or success threshold
  * Purpose: Why this parameter is monitored (track goal, assess BMP effectiveness)

→ Confidence scoring:
  * 0.9-1.0: Specific parameters with clear frequency, method, and location
  * 0.7-0.9: Parameters mentioned with partial monitoring details
  * 0.5-0.7: General monitoring references without full specifications

⚠️ CRITICAL MONITORING EXTRACTION RULES:
✗ NEVER consolidate multiple parameters into one monitoring entry
✗ NEVER consolidate multiple locations into one monitoring entry
✗ NEVER skip parameters mentioned in tables or lists - extract ALL
✗ NEVER limit extraction - if 30 parameters monitored, extract all 30
✓ Extract each parameter as SEPARATE monitoring metric
✓ Extract each location as SEPARATE monitoring activity (or list all in locations array)
✓ Include baseline AND target values when available
✓ Extract monitoring even if incomplete details - context is valuable

QUANTITATIVE DATA EXTRACTION PROTOCOL - CRITICAL FOR UNSTRUCTURED DOCS:
→ Extract ALL numbers found ANYWHERE with their FULL surrounding context (2-3 sentences)
→ Types: percentages, areas, costs, measurements, counts, rates, yields, concentrations
→ Context is KEY: Read before/after sentences to understand what number represents
→ Link to related goals/practices by understanding narrative flow
→ Confidence scoring: 0.9+ for explicit stated values, 0.7+ for values in context, 0.5+ for implied values

⚠️ ANTI-HALLUCINATION RULES:
→ ONLY extract numbers that ACTUALLY exist in the document
→ NEVER make up or estimate values
→ relatedTo field: ONLY fill if the relationship is EXPLICIT in the text
→ If unsure what a number relates to, describe context clearly - don't guess

OUTREACH/EDUCATION EXTRACTION PROTOCOL:
→ Search patterns: "education", "outreach", "training", "workshop", "engagement", "communication", "awareness", "extension"
→ Extract WITH CONTEXT: activity purpose + target audience + delivery method + expected outcomes
→ Look in narrative descriptions, not just formal sections

GEOGRAPHIC AREAS EXTRACTION PROTOCOL - EXTRACT EVERY LOCATION MENTION:
→ Search patterns to find ALL geographic references:
  * Location names: county, city, town, village, municipality, region, district names
  * Area descriptors: "area", "site", "zone", "section", "parcel", "tract", "field"
  * Agricultural: farm names, ranch names, field IDs, plot numbers, land units
  * Water bodies: watershed names, river names, creek names, basin names, HUC codes
  * Administrative: township, range, section numbers, GPS coordinates
  * Descriptive: "north area", "south region", "upper watershed", "priority zone 1"
  * In tables: location columns, area columns, site lists
  * In maps/figures: area labels, zone designations

→ Extract EACH location SEPARATELY - DO NOT consolidate:
  * If document mentions "County A, County B, County C" → extract 3 separate geographic areas
  * If mentions "Site 1, Site 2, Site 3, Site 4" → extract 4 separate areas
  * If mentions "northern area, southern area, eastern zone" → extract 3 separate areas
  * NEVER group multiple locations into one entry

→ Look for geographic data in:
  * Introductory sections (project area descriptions)
  * Implementation sections (where activities occur)
  * Tables with location/site columns
  * Maps and figure captions
  * Appendices with site lists
  * Narrative paragraphs describing locations

→ Extract WITH FULL CONTEXT for each area:
  * Exact name/designation from document
  * Type: watershed, county, site, zone, field, farm, etc.
  * Size if mentioned (acres, square miles, hectares)
  * Characteristics: soil type, land use, priority level
  * What happens there: which BMPs/activities planned for this area

→ Confidence scoring:
  * 0.9-1.0: Named locations with clear boundaries/size
  * 0.7-0.9: Descriptive areas with context (e.g., "priority agricultural areas")
  * 0.5-0.7: General location references (e.g., "affected areas")

⚠️ CRITICAL GEOGRAPHIC EXTRACTION RULES:
✗ NEVER consolidate multiple locations into one geographic area
✗ NEVER skip locations mentioned in passing - extract ALL
✗ NEVER limit extraction - if 20 sites mentioned, extract all 20
✓ Extract each county/city/site/zone/field as SEPARATE geographic area
✓ Include size/acreage for EACH area when available
✓ Extract even vague geographic references with context

CRITICAL REQUIREMENTS FOR UNSTRUCTURED DOCUMENTS:
✓ Read ENTIRE document completely - unstructured docs hide data in narrative paragraphs
✓ Extract items INDIVIDUALLY with their surrounding context (2-3 sentences)
✓ Context is EVERYTHING - numbers and practices mean nothing without surrounding text
✓ Assign confidence score (0-1) based on context clarity and information completeness
✓ Note source location (page/paragraph) and include context snippet for EACH item
✓ Continue until EVERY paragraph processed - don't skip narrative sections
✓ For unstructured docs: Read between the lines, infer relationships from narrative flow

⚠️ MANDATORY ANTI-HALLUCINATION RULES:
✗ NEVER assign values (costs, areas, quantities) to items unless DIRECTLY stated together
✗ NEVER make up data - if not in document, don't extract it
✗ NEVER stop extraction early - extract EVERY matching item, no limits
✗ NEVER consolidate items - extract each instance separately
✗ NEVER skip sections - process entire document thoroughly

EXTRACTION COMPLETENESS REQUIREMENT:
→ There is NO LIMIT on how many items you can extract
→ Extract 5 goals? Keep looking for more. 10? Keep going. 50? Extract all 50.
→ Same for BMPs, implementation activities, ALL categories
→ Only stop when you've processed the ENTIRE document
→ Thoroughness is MORE important than speed

OUTPUT FORMAT - Extract ALL items, no limits:

EXTRACTED_DATA_JSON:
{
  "documentType": "implementation plan|TMDL|assessment|other",
  "completenessLevel": "complete|partial|draft",
  "summary": "2-3 sentence overview",
  "goals": [
    {"text": "exact text from document", "category": "...", "targetValue": ..., "targetUnit": "...", "timeline": "...", "confidence": 0.0-1.0, "source": "page/section"}
    // Extract EVERY goal - if there are 50, include all 50
  ],
  "bmps": [
    {"name": "practice name", "description": "full context", "category": "...", "quantity": "...", "targetArea": "...", "confidence": 0.0-1.0, "source": "..."}
    // Extract EVERY practice mentioned - no limit
  ],
  "implementation": [
    {
      "activity": "Install riparian buffer strips",
      "description": "Establish native vegetation buffers along 5 miles of stream",
      "timeline": "Year 1 (2024)",
      "responsibleParty": "County Conservation District",
      "estimatedCost": "$125,000",
      "priority": "high",
      "confidence": 0.95,
      "source": "page 15, implementation table"
    },
    {
      "activity": "Construct detention basins",
      "description": "Build 3 stormwater detention basins in priority areas",
      "timeline": "Year 2 (2025)",
      "responsibleParty": "Engineering Dept",
      "estimatedCost": "$450,000",
      "priority": "high",
      "confidence": 0.9,
      "source": "page 15, implementation table"
    },
    {
      "activity": "Establish cover crops on agricultural lands",
      "description": "Implement cover crop program on 500 acres",
      "timeline": "Ongoing, starting 2024",
      "responsibleParty": "Farm Bureau",
      "estimatedCost": "$75,000",
      "priority": "medium",
      "confidence": 0.85,
      "source": "page 16"
    }
    // Extract EVERY activity separately - if 100 activities listed, include all 100
    // NEVER consolidate multiple activities into one entry
    // Each year/phase/location = separate entry if different activity
  ],
  "monitoring": [
    {"parameter": "Nitrogen levels", "description": "Monitor total nitrogen in runoff", "frequency": "monthly", "method": "laboratory analysis", "locations": ["Site A", "Site B"], "baseline": "15 mg/L", "target": "10 mg/L", "confidence": 0.95, "source": "page 12"},
    {"parameter": "Phosphorus concentration", "description": "Track phosphorus reduction", "frequency": "quarterly", "method": "grab samples", "locations": ["Outlet 1"], "baseline": "2.5 mg/L", "target": "1.2 mg/L", "confidence": 0.9, "source": "page 12"},
    {"parameter": "Sediment load", "description": "Measure sediment in waterways", "frequency": "after storm events", "method": "turbidity meter", "locations": ["Creek inlet", "Creek outlet"], "baseline": "...", "target": "...", "confidence": 0.85, "source": "page 13"}
    // Extract EVERY parameter separately - if monitoring 20 parameters, include all 20
    // NEVER consolidate multiple parameters into one entry
  ],
  "outreach": [{"activity": "...", "targetAudience": "...", "description": "...", "timeline": "...", "deliverables": "...", "confidence": 0.0-1.0, "source": "..."}],
  "geographicAreas": [
    {"name": "County A", "type": "county", "description": "...", "areaSize": ..., "areaUnit": "...", "huc": "...", "confidence": 0.0-1.0, "source": "..."},
    {"name": "County B", "type": "county", "description": "...", "areaSize": ..., "areaUnit": "...", "huc": "...", "confidence": 0.0-1.0, "source": "..."},
    {"name": "Site 1", "type": "implementation_site", "description": "...", "areaSize": ..., "areaUnit": "...", "confidence": 0.0-1.0, "source": "..."}
    // Extract EVERY location separately - if 15 sites mentioned, include all 15
    // NEVER consolidate multiple locations into one entry
  ],
  "quantData": [
    {"value": ..., "unit": "...", "context": "2-3 sentences of surrounding text", "type": "...", "relatedTo": "ONLY if relationship is explicit, else empty", "confidence": 0.0-1.0, "source": "..."}
    // Extract EVERY number with context - all of them
  ]
}

REMINDER: Extract EVERY item that matches criteria. There is NO maximum. Quality AND quantity both matter.

TEXT TO ANALYZE:
${text}
`;

    try {
      console.log("🔗 STEP 1 - Making validation and extraction API call...");
      const step1Completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.1,
        max_tokens: 16000,
        messages: [
          {
            role: "user",
            content: step1ExtractionPrompt,
          },
        ],
      });

      const step1Response = step1Completion.choices[0]?.message?.content;
      console.log("✅ STEP 1 - Got validation response:", step1Response?.substring(0, 500));

      if (!step1Response) {
        console.error("❌ STEP 1 - No response received");
        return {
          summary: "Validation failed",
          goals: [],
          bmps: [],
          quantData: [],
          implementation: [],
          monitoring: [],
          outreach: [],
          geographicAreas: []
        };
      }

      console.log("🔗 STEP 2 - Validation, cross-referencing, and gap analysis...");
      const step2ValidationPrompt = `
VALIDATION & ENHANCEMENT - SYSTEMATIC REVIEW:

STEP 1 EXTRACTED DATA:
${step1Response}

PHASE 1: VALIDATION AGAINST SOURCE
Review EACH extracted item against original document context:
${text.substring(0, 6000)}

1. Verify each item's accuracy by checking source text
2. Validate confidence scores reflect actual clarity
3. Correct any misinterpreted values or units
4. Enhance incomplete descriptions with context from document

PHASE 2: GAP ANALYSIS - Find what was MISSED
Systematically scan for keywords/patterns NOT captured in Step 1:

Goal gap detection:
→ Search: "will", "shall", "plan to", "target", "by [year]" - are these in extracted goals?
→ Check numbered lists (1., 2., 3.) that might be objectives
→ Look for implicit goals in problem statements
→ Count: If document has 10+ goal-like statements but only 3 extracted, you missed some

Practice/BMP gap detection:
→ Search: specific practice names, "using [method]", "through [technique]"
→ Check for practices mentioned in tables or appendices
→ Identify activities that ARE practices but not labeled as such
→ Count: If document mentions practices repeatedly but few extracted, dig deeper

Quantitative gap detection:
→ Find ALL numbers with units (%, $, acres, tons, years) not in quantData
→ Extract numbers from narrative paragraphs, not just tables
→ Capture baseline values, current state data, projected outcomes
→ VERIFY: Does each number have correct context? Is it associated with right item?

Implementation gap detection - CRITICAL:
→ Scan for ALL action verbs: install, construct, establish, implement, build, create, apply, conduct
→ Check implementation tables: often have multiple rows - extract EACH row as separate activity
→ Look for timeline-based activities: "Year 1: [activities]", "Phase 1: [activities]" - extract each separately
→ Check budget tables: each line item with cost may be separate implementation activity
→ Look for activity lists: "Activities include: A, B, C, D" → should have 4 separate implementation entries
→ Check if activities were consolidated: If "5 activities" mentioned but only 1 extracted, find the other 4
→ Verify NO consolidation: Each distinct action/year/location = separate implementation entry
→ Count activity mentions: If implementation table has 20 rows but only 5 extracted, you missed 15
→ COST VERIFICATION: Check each cost is assigned to correct activity - no mixing! Each cost must be from same context as activity

Geographic areas gap detection - CRITICAL:
→ Scan for ALL location mentions: county names, city names, site IDs, zone numbers
→ Check tables: often have columns with multiple sites/locations - extract EACH row as separate area
→ Look for lists: "Sites include: A, B, C, D" → should have 4 separate geographic areas
→ Check if areas were consolidated: If "3 counties" mentioned but only 1 extracted, find the other 2
→ Verify NO consolidation happened: Each distinct location = separate geographic area entry
→ Count location mentions: If 10+ locations referenced but <5 extracted, you missed most of them

Monitoring gap detection - CRITICAL:
→ Scan for ALL parameter mentions: nitrogen, phosphorus, sediment, pH, temperature, flow, yield, etc.
→ Check monitoring tables: often list multiple parameters - extract EACH parameter as separate monitoring metric
→ Look for parameter lists: "Monitor nitrogen, phosphorus, sediment" → should have 3 separate monitoring entries
→ Check if parameters were consolidated: If "5 parameters" mentioned but only 1 extracted, find the other 4
→ Verify NO consolidation: Each distinct parameter = separate monitoring entry
→ Check for location-based monitoring: If "monitor at 5 sites" → could need 5+ monitoring entries
→ Count parameter mentions: If document has monitoring table with 15 rows but only 3 extracted, you missed 12

PHASE 3: CROSS-REFERENCE & RELATIONSHIP BUILDING
Build connections between extracted items:

1. Link goals ↔ practices: Which practices achieve which goals?
2. Link practices ↔ implementation: Where/when/how are practices implemented?
3. Link quantData ↔ goals/practices: Which numbers relate to which items?
4. Link monitoring ↔ goals: What metrics track which objectives?
5. Identify orphaned items and attempt to connect them

⚠️ IMPLEMENTATION VALIDATION - PREVENT CONSOLIDATION:
→ Check if Step 1 consolidated multiple activities into one entry
→ If you see "multiple activities" or "several actions" in one implementation entry, SPLIT them:
  * Example: If one entry says "Install buffers, construct wetlands, establish cover crops" → create 3 separate activities
  * Example: If one entry covers "Year 1-3 activities" → split into separate yearly activities
  * Example: If one entry mentions "Activities at 5 sites" → consider if should be 5 separate entries
→ Scan for implementation tables/schedules not fully extracted
→ Verify each distinct activity has its own implementation entry
→ Check timelines: Activities in different years/phases should be separate entries
→ Count: If implementation table has 25 activities but only 8 extracted, extract the missing 17

⚠️ COST VALIDATION - PREVENT HALLUCINATION:
→ For EACH implementation activity with a cost, verify:
  * Is the cost mentioned in the SAME context as the activity?
  * Is this cost for THIS activity or a different one?
  * If cost is from different project/activity, REMOVE it and set to empty
→ Better to have missing cost than wrong cost
→ If unsure, leave cost field empty

⚠️ GEOGRAPHIC AREAS VALIDATION - PREVENT CONSOLIDATION:
→ Check if Step 1 consolidated multiple locations into one entry
→ If you see "multiple counties" or "several sites" in one geographic area, SPLIT them:
  * Example: If one entry says "Counties A, B, C" → create 3 separate geographic areas
  * Example: If one entry says "Sites 1-5" → create 5 separate geographic areas
→ Scan for location lists in document that weren't extracted
→ Verify each distinct location name has its own geographic area entry
→ Count: If document mentions "10 sites" but only 3 geographic areas, extract the missing 7

⚠️ MONITORING VALIDATION - PREVENT CONSOLIDATION:
→ Check if Step 1 consolidated multiple parameters into one entry
→ If you see "multiple parameters" or "several metrics" in one monitoring entry, SPLIT them:
  * Example: If one entry says "Monitor nitrogen, phosphorus, sediment" → create 3 separate monitoring metrics
  * Example: If one entry mentions "Parameters: pH, temperature, DO, turbidity" → create 4 separate entries
→ Scan for monitoring tables that weren't fully extracted
→ Verify each distinct parameter has its own monitoring entry
→ Check locations: If "monitor nitrogen at 5 sites" in one entry → consider if should be 5 separate entries
→ Count: If monitoring table has 12 parameters but only 4 extracted, extract the missing 8

PHASE 4: CONTEXT ENRICHMENT
Enhance each item with contextual information:

For goals: Add "why" context - why is this goal important?
For practices: Add implementation context - how will this be done?
For quantData: Add meaning context - what does this number represent?
For all: Extract relationships from surrounding narrative

OUTPUT FORMAT - Enhanced and gap-filled data:

DOCUMENT_SUMMARY:
[2-3 sentence summary incorporating Step 1 data + newly found items]

EXTRACTED_DATA_JSON:
{
  "summary": "...",
  "validationNotes": "corrections/enhancements made",
  "gapsIdentified": ["Item type: Description of missed item found in gap analysis"],
  "goals": [... Step 1 goals + any newly found + relatedBMPs/relatedImplementation],
  "bmps": [... Step 1 BMPs + any newly found + relatedGoals],
  "implementation": [
    // Step 1 implementation activities +
    // Newly found activities from gap analysis +
    // Split any consolidated activity entries into separate items +
    // Each with verified cost (only if from same context)
  ],
  "monitoring": [
    // Step 1 monitoring entries +
    // Newly found parameters from gap analysis +
    // Split any consolidated parameter entries into separate items
  ],
  "outreach": [... Step 1 + newly found],
  "geographicAreas": [... Step 1 + newly found],
  "quantData": [... Step 1 + ALL missed numbers + validated relatedTo links]
}

CRITICAL REQUIREMENTS:
✓ Preserve ALL Step 1 data - don't remove anything
✓ ADD all newly found items from gap analysis
✓ ENHANCE with relationships, but ONLY if relationships are explicit
✓ REMOVE any hallucinated costs - verify each cost is with correct activity
✓ Extract EVERY item - no limits on quantity
✓ Better to have incomplete data than WRONG data (especially for costs)
`;

      const step2Completion = await this.openai.chat.completions.create({
        model: this.model,
        temperature: 0.2,
        max_tokens: 16000,
        messages: [
          {
            role: "user",
            content: step2ValidationPrompt,
          },
        ],
      });

      const step2Response = step2Completion.choices[0]?.message?.content;
      console.log("✅ STEP 2 - Got contextualized response:", step2Response?.substring(0, 500));

      if (!step2Response) {
        console.error("❌ STEP 2 - No response received, using step 1 data");
        return this.parseCombinedResponse(step1Response);
      }

      return this.parseCombinedResponse(step2Response);
    } catch (error) {
      console.error("❌ TWO-STEP PROCESS - Error:", error);
      return {
        summary: "Processing failed",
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
   * Parse combined response with MULTIPLE FALLBACK STRATEGIES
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
    console.log("🔍 ROBUST PARSING - Attempting multiple parsing strategies");

    const strategies = [
      () => this.parseJsonBlock(response),
      () => this.parseCodeBlock(response),
      () => this.parseInlineJson(response),
      () => this.parseFromMarkdown(response)
    ];

    for (let i = 0; i < strategies.length; i++) {
      try {
        const result = strategies[i]();
        if (result.jsonData && this.validateExtractedJson(result.jsonData)) {
          console.log(`✅ ROBUST PARSING - Strategy ${i + 1} succeeded`);
          return this.buildExtractedData(result.summary, result.jsonData);
        }
      } catch (error) {
        console.log(`⚠️ ROBUST PARSING - Strategy ${i + 1} failed, trying next...`);
      }
    }

    console.error("❌ ROBUST PARSING - All strategies failed, returning empty data");
    return this.createEmptyExtractedData("Parsing failed - no valid data extracted");
  }

  private parseJsonBlock(response: string): { summary: string; jsonData: any } {
    const jsonMatch = response.match(/EXTRACTED_DATA_JSON:\s*(\{[\s\S]*\})/);
    if (jsonMatch) {
      const summary = response.substring(0, jsonMatch.index).trim();
      const jsonData = JSON.parse(jsonMatch[1]);
      return { summary, jsonData };
    }
    throw new Error("No JSON block found");
  }

  private parseCodeBlock(response: string): { summary: string; jsonData: any } {
    const codeMatch = response.match(/```json\s*(\{[\s\S]*?\})\s*```/);
    if (codeMatch) {
      const summary = response.replace(codeMatch[0], '').trim();
      const jsonData = JSON.parse(codeMatch[1]);
      return { summary, jsonData };
    }
    throw new Error("No code block found");
  }

  private parseInlineJson(response: string): { summary: string; jsonData: any } {
    const jsonRegex = /\{[\s\S]*"goals"[\s\S]*\}/;
    const match = response.match(jsonRegex);
    if (match) {
      const jsonData = JSON.parse(match[0]);
      const summary = response.replace(match[0], '').trim();
      return { summary, jsonData };
    }
    throw new Error("No inline JSON found");
  }

  private parseFromMarkdown(response: string): { summary: string; jsonData: any } {
    const lines = response.split('\n');
    let jsonStart = -1;
    let braceCount = 0;

    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes('{')) {
        if (jsonStart === -1) jsonStart = i;
        braceCount += (lines[i].match(/\{/g) || []).length;
        braceCount -= (lines[i].match(/\}/g) || []).length;
        if (braceCount === 0 && jsonStart !== -1) {
          const jsonText = lines.slice(jsonStart, i + 1).join('\n');
          const jsonData = JSON.parse(jsonText);
          const summary = lines.slice(0, jsonStart).join('\n').trim();
          return { summary, jsonData };
        }
      }
    }
    throw new Error("No markdown JSON found");
  }

  private validateExtractedJson(jsonData: any): boolean {
    if (!jsonData || typeof jsonData !== 'object') return false;
    if (!jsonData.goals && !jsonData.bmps && !jsonData.quantData) return false;
    return true;
  }

  private buildExtractedData(summary: string, jsonData: any): {
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
  } {
    console.log("🔍 COMBINED PARSING - Building extracted data structures");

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

  private createEmptyExtractedData(summaryMsg: string): {
    summary: string;
    goals: WatershedGoal[];
    bmps: BestManagementPractice[];
    quantData: QuantitativeData[];
    implementation: ImplementationActivity[];
    monitoring: MonitoringMetric[];
    outreach: OutreachActivity[];
    geographicAreas: GeographicArea[];
  } {
    return {
      summary: summaryMsg,
      goals: [],
      bmps: [],
      quantData: [],
      implementation: [],
      monitoring: [],
      outreach: [],
      geographicAreas: []
    };
  }

  /**
   * Comprehensive quality assessment with missed keywords, orphaned data, and cross-reference checks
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

    console.log("🔍 QUALITY ASSESSMENT - Starting comprehensive validation...");

    // 1. Check for low confidence items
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

    // 2. Scan for MISSED KEYWORDS - Check if document has keywords we didn't extract
    const textLower = originalText.toLowerCase();

    const goalKeywords = ['goal', 'objective', 'target', 'aim', 'reduce', 'achieve', 'improve', 'increase'];
    const practiceKeywords = ['practice', 'method', 'technique', 'approach', 'bmp', 'management', 'conservation'];
    const monitoringKeywords = ['monitor', 'measure', 'track', 'assess', 'evaluate', 'sample', 'test'];
    const implementKeywords = ['implement', 'install', 'apply', 'conduct', 'establish', 'schedule'];

    const missedGoalKeywords = this.findMissedKeywords(textLower, goals.map(g => g.text.toLowerCase()), goalKeywords);
    const missedPracticeKeywords = this.findMissedKeywords(textLower, bmps.map(b => b.name.toLowerCase()), practiceKeywords);
    const missedMonitoringKeywords = this.findMissedKeywords(textLower, monitoring.map(m => m.parameter.toLowerCase()), monitoringKeywords);

    if (missedGoalKeywords.length > 0) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document contains goal keywords not captured: ${missedGoalKeywords.join(', ')}`,
        severity: "high"
      });
    }

    if (missedPracticeKeywords.length > 0) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document contains practice keywords not captured: ${missedPracticeKeywords.join(', ')}`,
        severity: "high"
      });
    }

    // 3. Check for ORPHANED NUMBERS - numerical data without clear context/linkage
    const orphanedNumbers = quantData.filter(q => !q.relatedTo || q.relatedTo === '');
    if (orphanedNumbers.length > 0) {
      flags.push({
        type: "data_quality",
        message: `${orphanedNumbers.length} quantitative values lack clear context or linkage`,
        severity: "medium"
      });
    }

    // 4. CROSS-REFERENCE CHECK - Find goals without linked implementation
    const unlinkedGoals = goals.filter(goal => {
      const hasLinkedImpl = implementation.some(impl =>
        impl.description?.toLowerCase().includes(goal.text.substring(0, 30).toLowerCase())
      );
      const hasLinkedBMP = bmps.some(bmp =>
        goal.text.toLowerCase().includes(bmp.name.toLowerCase())
      );
      return !hasLinkedImpl && !hasLinkedBMP;
    });

    if (unlinkedGoals.length > 0) {
      flags.push({
        type: "missing_relationships",
        message: `${unlinkedGoals.length} goals lack linked implementation activities or BMPs`,
        severity: "medium",
        affectedItems: unlinkedGoals.map(g => g.id)
      });
    }

    // 5. Check document has expected content based on keywords
    const hasGoalKeywords = goalKeywords.some(kw => textLower.includes(kw));
    const hasBMPKeywords = practiceKeywords.some(kw => textLower.includes(kw));
    const hasMonitoringKeywords = monitoringKeywords.some(kw => textLower.includes(kw));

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

    // 6. NUMERICAL CONSISTENCY CHECK
    const inconsistentData = this.validateNumericalConsistency(goals, bmps, quantData);
    if (inconsistentData.length > 0) {
      flags.push({
        type: "data_quality",
        message: `Found ${inconsistentData.length} potential numerical inconsistencies`,
        severity: "low"
      });
    }

    // 7. COST HALLUCINATION CHECK - verify costs are with correct activities
    const suspiciousCosts = implementation.filter(impl => {
      if (!impl.cost) return false;
      const costInDescription = impl.description?.toLowerCase().includes('cost') ||
                                impl.description?.toLowerCase().includes('$') ||
                                impl.description?.toLowerCase().includes(impl.cost.toString());
      return !costInDescription && impl.confidence < 0.8;
    });

    if (suspiciousCosts.length > 0) {
      flags.push({
        type: "data_quality",
        message: `${suspiciousCosts.length} implementation activities have costs that may not match context`,
        severity: "high",
        affectedItems: suspiciousCosts.map(s => s.id)
      });
    }

    // 8. GEOGRAPHIC AREAS COMPLETENESS CHECK - detect missing or consolidated locations
    const locationKeywords = ['county', 'site', 'area', 'zone', 'region', 'district', 'field', 'farm', 'township'];
    const locationMentions = locationKeywords.reduce((count, keyword) => {
      return count + (textLower.match(new RegExp(keyword, 'g')) || []).length;
    }, 0);

    // Check for location lists (e.g., "sites: A, B, C, D")
    const commaListMatches = originalText.match(/(?:site|area|county|zone|field)s?(?:\s+include)?:\s*([A-Z][^.]+)/gi);
    let expectedLocations = geographicAreas.length;

    if (commaListMatches) {
      commaListMatches.forEach(match => {
        const commas = (match.match(/,/g) || []).length;
        expectedLocations = Math.max(expectedLocations, commas + 1);
      });
    }

    if (locationMentions > 10 && geographicAreas.length < 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document has ${locationMentions} location keyword mentions but only ${geographicAreas.length} geographic areas extracted - likely missing many locations`,
        severity: "high"
      });
    }

    if (expectedLocations > geographicAreas.length && expectedLocations > 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document appears to list ${expectedLocations} locations but only ${geographicAreas.length} extracted - possible consolidation occurred`,
        severity: "high"
      });
    }

    // Check for numeric site/zone IDs that suggest multiple areas
    const siteNumbers = originalText.match(/(?:site|zone|area|field)\s*(?:#|no\.?)?\s*\d+/gi);
    if (siteNumbers && siteNumbers.length > geographicAreas.length * 2) {
      flags.push({
        type: "incomplete_extraction",
        message: `Found ${siteNumbers.length} numbered site/zone/area references but only ${geographicAreas.length} geographic areas - many locations not extracted`,
        severity: "high"
      });
    }

    // 9. MONITORING COMPLETENESS CHECK - detect missing or consolidated parameters
    const monitoringKeywordsCheck = ['monitor', 'measure', 'track', 'test', 'sample', 'assess', 'parameter', 'metric'];
    const monitoringMentions = monitoringKeywordsCheck.reduce((count, keyword) => {
      return count + (textLower.match(new RegExp(keyword, 'g')) || []).length;
    }, 0);

    // Common monitoring parameters
    const parameterKeywords = ['nitrogen', 'phosphorus', 'sediment', 'ph', 'temperature', 'turbidity', 'oxygen', 'flow', 'yield', 'concentration'];
    const parameterMentions = parameterKeywords.reduce((count, keyword) => {
      return count + (textLower.match(new RegExp(keyword, 'g')) || []).length;
    }, 0);

    // Check for parameter lists (e.g., "parameters: nitrogen, phosphorus, sediment")
    const parameterListMatches = originalText.match(/(?:parameter|metric|measure)s?\s*(?:include|:)?\s*([a-z][^.]+(?:,\s*[a-z][^.]+)+)/gi);
    let expectedParameters = monitoring.length;

    if (parameterListMatches) {
      parameterListMatches.forEach(match => {
        const commas = (match.match(/,/g) || []).length;
        expectedParameters = Math.max(expectedParameters, commas + 1);
      });
    }

    if (monitoringMentions > 15 && monitoring.length < 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document has ${monitoringMentions} monitoring keyword mentions but only ${monitoring.length} monitoring entries extracted - likely missing many parameters`,
        severity: "high"
      });
    }

    if (parameterMentions > 10 && monitoring.length < 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document mentions ${parameterMentions} monitoring parameters but only ${monitoring.length} extracted - many parameters not captured`,
        severity: "high"
      });
    }

    if (expectedParameters > monitoring.length && expectedParameters > 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document appears to list ${expectedParameters} monitoring parameters but only ${monitoring.length} extracted - possible consolidation occurred`,
        severity: "high"
      });
    }

    // Check for monitoring tables (often have multiple rows of parameters)
    const tableParameterPattern = /(?:parameter|metric|pollutant|constituent)\s*\|?\s*(?:frequency|method|location)/gi;
    const monitoringTableIndicators = (originalText.match(tableParameterPattern) || []).length;

    if (monitoringTableIndicators > 0 && monitoring.length < 5) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document contains monitoring table(s) but only ${monitoring.length} parameters extracted - table may not be fully processed`,
        severity: "medium"
      });
    }

    // 10. IMPLEMENTATION COMPLETENESS CHECK - detect missing or consolidated activities
    const implementationKeywords = ['implement', 'install', 'construct', 'establish', 'build', 'create', 'apply', 'conduct', 'perform'];
    const implementationMentions = implementationKeywords.reduce((count, keyword) => {
      return count + (textLower.match(new RegExp(keyword, 'g')) || []).length;
    }, 0);

    // Check for activity lists (e.g., "activities: install buffers, construct wetlands, establish cover crops")
    const activityListMatches = originalText.match(/(?:activit|action|task)(?:y|ies)?\s*(?:include|:)?\s*([a-z][^.]+(?:,\s*[a-z][^.]+)+)/gi);
    let expectedActivities = implementation.length;

    if (activityListMatches) {
      activityListMatches.forEach(match => {
        const commas = (match.match(/,/g) || []).length;
        expectedActivities = Math.max(expectedActivities, commas + 1);
      });
    }

    // Check for timeline-based activities (Year 1, Year 2, Phase 1, etc.)
    const timelineActivities = originalText.match(/(?:year|phase)\s*\d+\s*[:]\s*[^.\n]+/gi);
    if (timelineActivities && timelineActivities.length > implementation.length) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document has ${timelineActivities.length} timeline-based activities but only ${implementation.length} implementation entries - activities may be consolidated`,
        severity: "high"
      });
    }

    if (implementationMentions > 20 && implementation.length < 5) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document has ${implementationMentions} implementation keyword mentions but only ${implementation.length} activities extracted - likely missing many activities`,
        severity: "high"
      });
    }

    if (expectedActivities > implementation.length && expectedActivities > 3) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document appears to list ${expectedActivities} implementation activities but only ${implementation.length} extracted - possible consolidation occurred`,
        severity: "high"
      });
    }

    // Check for implementation/budget tables
    const tableActivityPattern = /(?:activity|action|task|bmp)\s*\|?\s*(?:timeline|cost|responsible|year|phase)/gi;
    const implementationTableIndicators = (originalText.match(tableActivityPattern) || []).length;

    if (implementationTableIndicators > 0 && implementation.length < 5) {
      flags.push({
        type: "incomplete_extraction",
        message: `Document contains implementation/budget table(s) but only ${implementation.length} activities extracted - table may not be fully processed`,
        severity: "medium"
      });
    }

    // 11. Overall confidence assessment
    const allItems = [...goals, ...bmps, ...implementation, ...monitoring, ...outreach, ...geographicAreas];
    const avgConfidence = allItems.length > 0
      ? allItems.reduce((sum, item) => sum + item.confidence, 0) / allItems.length
      : 0;

    if (avgConfidence < 0.7) {
      flags.push({
        type: "low_confidence",
        message: `Overall extraction confidence is low (${(avgConfidence * 100).toFixed(1)}%)`,
        severity: "medium",
      });
    }

    console.log(`✅ QUALITY ASSESSMENT - Generated ${flags.length} quality flags`);
    return flags;
  }

  private findMissedKeywords(docText: string, extractedTexts: string[], keywords: string[]): string[] {
    const missed: string[] = [];

    for (const keyword of keywords) {
      if (docText.includes(keyword)) {
        const capturedInExtraction = extractedTexts.some(text => text.includes(keyword));
        if (!capturedInExtraction) {
          const occurrences = (docText.match(new RegExp(keyword, 'g')) || []).length;
          if (occurrences >= 2) {
            missed.push(`${keyword} (${occurrences}x)`);
          }
        }
      }
    }

    return missed;
  }

  private validateNumericalConsistency(goals: WatershedGoal[], bmps: BestManagementPractice[], quantData: QuantitativeData[]): string[] {
    const inconsistencies: string[] = [];

    for (const goal of goals) {
      if (goal.quantitativeData) {
        const matchingQuant = quantData.find(q =>
          Math.abs(q.value - goal.quantitativeData!.value) < 0.01 &&
          q.unit === goal.quantitativeData!.unit
        );

        if (!matchingQuant && goal.quantitativeData.value > 0) {
          inconsistencies.push(`Goal "${goal.text.substring(0, 50)}..." has value not in quantData`);
        }
      }
    }

    return inconsistencies;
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
   * Create prioritized text for large unstructured documents - context-aware chunking
   */
  private createPrioritizedText(
    contentPages: Array<{ page: number; text: string; wordCount: number; score: number }>,
    fullText: string
  ): string {
    console.log("🧠 CONTEXT-AWARE PRIORITIZATION - Processing large unstructured document");

    contentPages.sort((a, b) => b.score - a.score);

    const sections: string[] = [];
    const maxPages = 30;
    const selectedPages = contentPages.slice(0, maxPages);

    sections.push("=== HIGH-PRIORITY CONTENT (scored by relevance) ===");
    selectedPages.forEach(page => {
      sections.push(`--- PAGE ${page.page} (importance: ${page.score}) ---\n${page.text}`);
    });

    const finalText = sections.join('\n\n');
    console.log(`✅ Context-aware extraction prepared: ${finalText.length} characters from top ${selectedPages.length} pages`);

    return finalText;
  }

  /**
   * Legacy method - Create intelligent text summary for very large documents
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
    const monitoringKeywordsFilter = ['monitor', 'measure', 'assess', 'evaluate', 'track', 'sample', 'frequency'];
    const monitoringPages = contentPages.filter(page => {
      const text = page.text.toLowerCase();
      const keywordCount = monitoringKeywordsFilter.filter(keyword => text.includes(keyword)).length;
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
