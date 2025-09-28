# Agricultural Data Analytics Dashboard

A sophisticated web application that leverages artificial intelligence to extract, analyze, and visualize structured data from agricultural management documents. This tool transforms complex PDF documents into organized, interactive datasets that can be easily analyzed and understood.

## Project Overview

The Agricultural Data Analytics Dashboard is designed to automate the tedious process of manually extracting information from agricultural implementation plans, conservation documents, and farming reports. Using advanced AI-powered text processing and natural language understanding, the application identifies and categorizes key information including goals, best management practices, quantitative data, implementation timelines, monitoring protocols, outreach activities, and geographic information.

This tool serves agricultural researchers, government agencies, environmental consultants, and data analysts who need to process large volumes of agricultural documentation efficiently and accurately.

## Key Features

### AI-Powered Data Extraction
- Intelligent text recognition and processing from complex PDF layouts
- Context-aware categorization of agricultural information
- Confidence scoring for each extracted data point
- Relationship mapping between goals, practices, and implementation activities
- Real-time quality assessment and extraction completeness indicators

### Data Types Extracted
- Agricultural Goals and Objectives: Environmental targets, productivity goals, sustainability metrics
- Best Management Practices: Conservation techniques, soil management, water practices, structural implementations
- Quantitative Data: Costs, areas, percentages, reduction targets, yield metrics
- Implementation Plans: Timelines, responsibilities, project phases, milestones
- Monitoring Programs: Measurement protocols, frequency schedules, success metrics
- Outreach Activities: Education programs, stakeholder engagement initiatives
- Geographic Information: Locations, coordinates, area boundaries, land use data

### Interactive Dashboard Features
- Color-coded data tables with sortable and searchable functionality
- Visual analytics with charts and graphs showing data distribution and trends
- Document summary generation with AI-powered executive summaries
- Quality metrics displaying extraction accuracy and document analysis
- Export capabilities for downloaded data in multiple formats
- Responsive design optimized for desktop and mobile devices

### Advanced Processing Capabilities
- Comprehensive PDF text extraction including OCR for image-based documents
- Multi-page document processing with content preservation
- Table structure recognition and data relationship mapping
- Numerical data pattern recognition critical for agricultural analysis
- Percentage and measurement value preservation for accurate quantitative analysis

## Technology Stack

### Frontend
- Next.js 15.5.3 - React framework for production applications
- React 19.1.0 - Component-based user interface library
- TypeScript 5 - Static type checking for enhanced development experience
- Tailwind CSS 4 - Utility-first CSS framework for responsive design
- Heroicons React - High-quality SVG icons for user interface elements
- Recharts 3.2.1 - Composable charting library for data visualization

### Backend and AI Processing
- Next.js API Routes - Server-side API endpoints for data processing
- OpenAI 5.22.0 - Large language model integration for intelligent text analysis
- PDF.js 5.4.149 - Client-side PDF rendering and text extraction
- pdf-parse 1.1.1 - Server-side PDF content extraction

### Development Tools
- ESLint 9 - Code linting for consistent code quality
- React Dropzone 14.3.8 - File upload interface with drag-and-drop functionality
- TypeScript definitions for enhanced development experience

## Installation and Setup

### Prerequisites
- Node.js version 18.0 or higher
- npm, yarn, pnpm, or bun package manager
- OpenAI API key for AI processing functionality

### Installation Steps

1. Clone the repository to your local machine:
```bash
git clone <repository-url>
cd pdf-extraction-tool
```

2. Install project dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

3. Create environment configuration file:
```bash
cp .env.local.example .env.local
```

4. Configure your OpenAI API key in the environment file:
```bash
OPENAI_API_KEY=your_actual_openai_api_key_here
```

5. Start the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

6. Open your browser and navigate to http://localhost:3000

## Configuration

### Environment Variables

The application requires the following environment variables to be configured in your `.env.local` file:

- `OPENAI_API_KEY`: Your OpenAI API key for AI processing functionality
- `NEXT_PUBLIC_APP_URL`: The base URL of your application (optional, defaults to localhost in development)

### OpenAI API Configuration

To obtain an OpenAI API key:
1. Visit the OpenAI Platform at https://platform.openai.com
2. Create an account or sign in to your existing account
3. Navigate to the API keys section
4. Generate a new API key
5. Copy the key and add it to your `.env.local` file

Ensure your OpenAI account has sufficient credits and appropriate usage limits for processing PDF documents.

## Usage Guide

### Basic Operation

1. **Document Upload**: Click the upload area or drag and drop a PDF file onto the designated zone
2. **Processing**: The application will automatically extract text and process it through AI analysis
3. **Results Review**: Examine the extracted data organized in interactive tables across different categories
4. **Data Analysis**: Use the dashboard charts and statistics to understand data patterns and distributions
5. **Export Options**: Download the processed data in your preferred format for further analysis

### Supported Document Types

- Agricultural implementation plans
- Conservation management documents
- Farm management reports
- Environmental impact assessments
- Best management practice guidelines
- Monitoring and evaluation reports
- Outreach and education program documentation

### Best Practices for Document Processing

- Ensure PDF documents are text-based rather than image-only scans for optimal extraction quality
- Documents should be well-structured with clear headings and organized content
- File sizes should be under 50MB for optimal processing performance
- Multiple page documents are fully supported and recommended for comprehensive analysis

## Project Structure

```
src/
├── app/                          # Next.js app directory
│   ├── api/                      # API route handlers
│   │   └── test-extract/         # PDF extraction API endpoint
│   ├── globals.css               # Global stylesheet
│   ├── layout.tsx                # Root layout component
│   └── page.tsx                  # Main dashboard page
├── components/                   # React components
│   ├── dashboard/                # Dashboard-specific components
│   │   ├── DashboardCharts.tsx   # Data visualization charts
│   │   ├── DashboardStats.tsx    # Statistics overview
│   │   └── ResultsDisplay.tsx    # Results presentation
│   ├── data/                     # Data category components
│   │   ├── BMPsTab.tsx          # Best management practices table
│   │   ├── DataTabsContainer.tsx # Tab container for data categories
│   │   ├── GeographicTab.tsx    # Geographic information table
│   │   ├── GoalsTab.tsx         # Agricultural goals table
│   │   ├── ImplementationTab.tsx # Implementation plans table
│   │   ├── MonitoringTab.tsx    # Monitoring programs table
│   │   ├── OutreachTab.tsx      # Outreach activities table
│   │   └── QuantitativeTab.tsx  # Quantitative data table
│   ├── ui/                      # User interface components
│   │   ├── ErrorDisplay.tsx     # Error handling display
│   │   └── ProgressIndicator.tsx # Processing progress indicator
│   └── upload/                  # File upload components
│       └── FileUpload.tsx       # File upload interface
├── lib/                         # Utility libraries and processors
│   ├── ai-processor.ts          # AI processing and data extraction
│   ├── enhanced-pdf-extractor.ts # Advanced PDF content extraction
│   └── pdf-extractor.ts         # Basic PDF text extraction
└── types/                       # TypeScript type definitions
    └── index.ts                 # Application type definitions
```

## API Documentation

### POST /api/test-extract

Primary endpoint for PDF document processing and data extraction.

**Request Format:**
- Method: POST
- Content-Type: multipart/form-data
- Body: PDF file uploaded as form data

**Response Format:**
```typescript
{
  success: boolean;
  data: {
    aiExtraction: {
      goals: Goal[];
      bmps: BestManagementPractice[];
      quantitativeData: QuantitativeData[];
      implementation: ImplementationActivity[];
      monitoring: MonitoringMetric[];
      outreach: OutreachActivity[];
      geographicAreas: GeographicArea[];
      documentSummary: string;
    };
    pdfExtraction: {
      rawText: string;
      processedText: string;
      metadata: PDFMetadata;
      qualityMetrics: QualityMetrics;
    };
    overallQuality: {
      score: number;
      recommendations: string[];
    };
  };
  error?: {
    code: string;
    message: string;
  };
}
```

**Error Codes:**
- `MISSING_API_KEY`: OpenAI API key not configured
- `INVALID_API_KEY`: OpenAI API key is invalid
- `RATE_LIMIT_EXCEEDED`: API rate limit exceeded
- `QUOTA_EXCEEDED`: OpenAI API usage quota exceeded
- `PDF_EXTRACTION_FAILED`: Unable to extract text from PDF
- `AI_PROCESSING_FAILED`: AI analysis failed
- `FILE_TOO_LARGE`: File exceeds maximum size limit
- `INVALID_FILE_TYPE`: File type not supported

## Development

### Running in Development Mode

```bash
npm run dev
```

The application will start on http://localhost:3000 with hot-reload enabled for development.

### Building for Production

```bash
npm run build
npm run start
```

### Code Quality and Linting

```bash
npm run lint
```

The project uses ESLint for code quality enforcement and TypeScript for static type checking.

### Adding New Features

When extending the application with new features:

1. Follow the existing component structure and naming conventions
2. Add new data types to `src/types/index.ts`
3. Update AI processing logic in `src/lib/ai-processor.ts` as needed
4. Create corresponding UI components in the appropriate `src/components/` subdirectory
5. Ensure proper TypeScript typing throughout new code
6. Test thoroughly with various PDF document types

## Performance Considerations

### Optimization Features
- Automatic text quality assessment and processing optimization
- Intelligent page selection for large documents
- Client-side PDF rendering with server-side fallback
- Response caching for improved performance
- Efficient component rendering with React optimization

### Limitations
- Maximum file size: 50MB per document
- Processing time varies based on document complexity and length
- OpenAI API rate limits may affect processing speed during high usage
- OCR processing may take longer for image-based PDF documents

## Security and Privacy

### Data Handling
- PDF documents are processed server-side and not permanently stored
- Extracted text is temporarily processed through OpenAI's API
- No document content is cached or retained after processing
- API keys and sensitive configuration are handled through environment variables

### Recommendations
- Ensure OpenAI API key is kept secure and not exposed in client-side code
- Regularly rotate API keys according to security best practices
- Monitor API usage to detect any unusual activity
- Consider implementing additional file validation for production deployments

## Contributing

### Guidelines for Contributors

1. Fork the repository and create a feature branch from main
2. Ensure all new code includes appropriate TypeScript types
3. Follow the existing code style and component structure
4. Add comprehensive comments for complex processing logic
5. Test new features with various PDF document formats
6. Update documentation as needed for new features
7. Submit pull requests with clear descriptions of changes

### Code Standards
- Use TypeScript for all new code
- Follow React best practices for component development
- Implement proper error handling for all new features
- Ensure responsive design compatibility
- Maintain accessibility standards in UI components

## License

This project is private and proprietary. All rights reserved.

## Support and Contact

For technical support, feature requests, or questions about the Agricultural Data Analytics Dashboard, please refer to the project documentation or contact the development team through the appropriate channels.

## Changelog

### Version 0.1.0
- Initial release with basic PDF extraction and AI processing
- Complete agricultural data categorization system
- Interactive dashboard with table-based data visualization
- OpenAI integration for intelligent text analysis
- Responsive web interface with modern design
- Comprehensive error handling and user feedback systems