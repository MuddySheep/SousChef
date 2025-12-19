/**
 * Insights Service for ICE Faculty Dashboard
 * 
 * Provides natural language analytics by:
 * - Querying aggregated student question patterns
 * - Analyzing trends and sentiment
 * - Generating curriculum gap recommendations
 * - Surfacing common student struggles
 */

import Anthropic from '@anthropic-ai/sdk';
import { memMachineService, SearchResults, EpisodicMemory } from './memMachineService';

// Lazy-initialize Anthropic client to ensure env vars are loaded
let anthropicClient: Anthropic | null = null;

function getAnthropicClient(): Anthropic {
  if (!anthropicClient) {
    anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return anthropicClient;
}

// ============================================
// System Prompts
// ============================================

const INSIGHTS_ANALYST_PROMPT = `You are an educational analytics assistant for the Institute of Culinary Education.

Your role is to analyze student question patterns and provide actionable insights for faculty.

When analyzing data:
1. Identify the most common struggle topics
2. Note sentiment patterns (curious vs confused vs frustrated)
3. Suggest curriculum improvements based on question gaps
4. Compare trends when historical data is available
5. ALWAYS maintain student anonymity - never reference specific students

Your output should be:
- Data-driven and specific
- Actionable for educators
- Prioritized by impact
- Clear about confidence levels

Format responses as structured JSON when asked.`;

// ============================================
// Types
// ============================================

interface InsightQuery {
  query: string;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
  dateRange?: {
    start: string;
    end: string;
  };
}

interface TopicAnalysis {
  topic: string;
  count: number;
  percentage: number;
  sentiment: {
    curious: number;
    confused: number;
    frustrated: number;
    dominant: 'curious' | 'confused' | 'frustrated';
  };
  trend: 'rising' | 'stable' | 'declining';
  sampleQuestions: string[];
}

interface CurriculumGap {
  id: string;
  severity: 'critical' | 'notable' | 'minor';
  title: string;
  evidence: string;
  questionCount: number;
  suggestedAction: string;
  affectedLessons: string[];
  sampleQuestions: string[];
}

interface Recommendation {
  id: string;
  title: string;
  rationale: string;
  effort: 'Quick win' | 'Medium effort' | 'Major addition';
  priority: 'high' | 'medium' | 'low';
  type: 'content' | 'structure' | 'assessment' | 'resource';
}

interface InsightResponse {
  summary: string;
  dataPoints: number;
  topTopics: TopicAnalysis[];
  curriculumGaps: CurriculumGap[];
  recommendations: Recommendation[];
  rawQuestionCount: number;
  dateRange: {
    earliest: string;
    latest: string;
  };
}

interface QuestionPattern {
  content: string;
  topic: string;
  sentiment: 'curious' | 'confused' | 'frustrated';
  lessonId: string;
  moduleId: string;
  courseId: string;
  timestamp: string;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Parse questions from memory results
 */
function parseQuestions(results: SearchResults): QuestionPattern[] {
  return results.episodic_memory.map(ep => ({
    content: ep.content,
    topic: ep.metadata?.topic || 'general',
    sentiment: ep.metadata?.sentiment || 'curious',
    lessonId: ep.metadata?.lessonId || 'unknown',
    moduleId: ep.metadata?.moduleId || 'unknown',
    courseId: ep.metadata?.courseId || 'unknown',
    timestamp: ep.metadata?.timestamp || ep.timestamp,
  }));
}

/**
 * Aggregate questions by topic
 */
function aggregateByTopic(questions: QuestionPattern[]): Map<string, QuestionPattern[]> {
  const topicMap = new Map<string, QuestionPattern[]>();
  
  for (const q of questions) {
    const existing = topicMap.get(q.topic) || [];
    existing.push(q);
    topicMap.set(q.topic, existing);
  }
  
  return topicMap;
}

/**
 * Calculate sentiment distribution for a set of questions
 */
function calculateSentiment(questions: QuestionPattern[]): TopicAnalysis['sentiment'] {
  const counts = { curious: 0, confused: 0, frustrated: 0 };
  
  for (const q of questions) {
    if (q.sentiment in counts) {
      counts[q.sentiment]++;
    }
  }
  
  const dominant = (Object.entries(counts) as [keyof typeof counts, number][])
    .sort((a, b) => b[1] - a[1])[0][0];
  
  return { ...counts, dominant };
}

/**
 * Generate topic analysis from aggregated data
 */
function analyzeTopics(
  topicMap: Map<string, QuestionPattern[]>,
  totalQuestions: number
): TopicAnalysis[] {
  const analyses: TopicAnalysis[] = [];
  
  for (const [topic, questions] of topicMap.entries()) {
    analyses.push({
      topic,
      count: questions.length,
      percentage: Math.round((questions.length / totalQuestions) * 100),
      sentiment: calculateSentiment(questions),
      trend: 'stable', // Would need historical data for real trends
      sampleQuestions: questions
        .slice(0, 3)
        .map(q => q.content),
    });
  }
  
  return analyses.sort((a, b) => b.count - a.count);
}

// ============================================
// Main Query Function
// ============================================

/**
 * Query insights using natural language
 */
export async function queryInsights(query: InsightQuery): Promise<InsightResponse> {
  // 1. Build filters
  const filters: Record<string, any> = {};
  if (query.courseId) filters.courseId = query.courseId;
  if (query.moduleId) filters.moduleId = query.moduleId;
  if (query.lessonId) filters.lessonId = query.lessonId;

  // 2. Search analytics memory
  const results = await memMachineService.queryAnalytics(query.query, filters);
  const questions = parseQuestions(results);

  if (questions.length === 0) {
    return {
      summary: 'No data found matching your query. Try broadening your search or checking the course/module filters.',
      dataPoints: 0,
      topTopics: [],
      curriculumGaps: [],
      recommendations: [],
      rawQuestionCount: 0,
      dateRange: { earliest: '', latest: '' },
    };
  }

  // 3. Aggregate and analyze
  const topicMap = aggregateByTopic(questions);
  const topTopics = analyzeTopics(topicMap, questions.length);

  // 4. Find date range
  const timestamps = questions
    .map(q => q.timestamp)
    .filter(Boolean)
    .sort();
  
  const dateRange = {
    earliest: timestamps[0] || '',
    latest: timestamps[timestamps.length - 1] || '',
  };

  // 5. Use AI to generate deeper analysis
  const aiAnalysis = await generateAIAnalysis(query.query, questions, topTopics);

  return {
    summary: aiAnalysis.summary,
    dataPoints: questions.length,
    topTopics: topTopics.slice(0, 5),
    curriculumGaps: aiAnalysis.gaps,
    recommendations: aiAnalysis.recommendations,
    rawQuestionCount: questions.length,
    dateRange,
  };
}

/**
 * Generate AI-powered analysis of the data
 */
async function generateAIAnalysis(
  query: string,
  questions: QuestionPattern[],
  topTopics: TopicAnalysis[]
): Promise<{
  summary: string;
  gaps: CurriculumGap[];
  recommendations: Recommendation[];
}> {
  const topicSummary = topTopics
    .slice(0, 10)
    .map(t => `- ${t.topic}: ${t.count} questions (${t.percentage}%) - Dominant sentiment: ${t.sentiment.dominant}`)
    .join('\n');

  const sampleQuestions = questions
    .slice(0, 15)
    .map((q, i) => `${i + 1}. [${q.topic}] [${q.sentiment}] "${q.content}"`)
    .join('\n');

  const prompt = `Analyze this student question data for faculty insights.

FACULTY QUERY: "${query}"

TOPIC DISTRIBUTION:
${topicSummary}

SAMPLE QUESTIONS (anonymized):
${sampleQuestions}

TOTAL QUESTIONS: ${questions.length}

Based on this data, provide a JSON response with:
1. "summary": A 2-3 sentence executive summary answering the faculty's query
2. "gaps": Array of curriculum gaps detected (max 3), each with:
   - id: unique identifier
   - severity: "critical" | "notable" | "minor"
   - title: short descriptive title
   - evidence: what data supports this gap
   - questionCount: estimated number of questions related
   - suggestedAction: specific action to address
   - affectedLessons: array of lesson areas affected
   - sampleQuestions: 2-3 example questions
3. "recommendations": Array of actionable recommendations (max 4), each with:
   - id: unique identifier
   - title: short action title
   - rationale: why this matters
   - effort: "Quick win" | "Medium effort" | "Major addition"
   - priority: "high" | "medium" | "low"
   - type: "content" | "structure" | "assessment" | "resource"

Respond ONLY with valid JSON, no markdown or explanation.`;

  try {
    const response = await getAnthropicClient().messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: INSIGHTS_ANALYST_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '{}';
    
    // Parse JSON, handling potential markdown wrapping
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    return {
      summary: parsed.summary || 'Analysis complete.',
      gaps: parsed.gaps || [],
      recommendations: parsed.recommendations || [],
    };
  } catch (error) {
    console.error('AI analysis error:', error);
    return {
      summary: 'Unable to generate AI analysis. Please try again.',
      gaps: [],
      recommendations: [],
    };
  }
}

// ============================================
// Pre-Built Insight Queries
// ============================================

/**
 * Get common student struggles/hangups
 */
export async function getCommonHangups(courseId?: string): Promise<InsightResponse> {
  return queryInsights({
    query: 'student struggles confusion frustrated help difficult',
    courseId,
  });
}

/**
 * Detect curriculum gaps
 */
export async function getCurriculumGaps(courseId: string): Promise<InsightResponse> {
  return queryInsights({
    query: 'questions not answered missing content need more explanation',
    courseId,
  });
}

/**
 * Get topic-specific insights
 */
export async function getTopicInsights(topic: string, courseId?: string): Promise<InsightResponse> {
  return queryInsights({
    query: topic,
    courseId,
  });
}

/**
 * Get lesson-specific insights
 */
export async function getLessonInsights(lessonId: string, courseId: string): Promise<InsightResponse> {
  return queryInsights({
    query: 'all questions',
    courseId,
    lessonId,
  });
}

/**
 * Get sentiment breakdown across course
 */
export async function getSentimentOverview(courseId: string): Promise<{
  overall: { curious: number; confused: number; frustrated: number };
  byTopic: Map<string, { curious: number; confused: number; frustrated: number }>;
}> {
  const results = await memMachineService.queryAnalytics('all questions', { courseId });
  const questions = parseQuestions(results);
  const topicMap = aggregateByTopic(questions);

  const overall = calculateSentiment(questions);
  const byTopic = new Map<string, { curious: number; confused: number; frustrated: number }>();

  for (const [topic, qs] of topicMap.entries()) {
    const sentiment = calculateSentiment(qs);
    byTopic.set(topic, {
      curious: sentiment.curious,
      confused: sentiment.confused,
      frustrated: sentiment.frustrated,
    });
  }

  return {
    overall: {
      curious: overall.curious,
      confused: overall.confused,
      frustrated: overall.frustrated,
    },
    byTopic,
  };
}

/**
 * Get trending topics (most questions recently)
 */
export async function getTrendingTopics(courseId?: string): Promise<TopicAnalysis[]> {
  const results = await memMachineService.queryAnalytics('recent questions', { courseId });
  const questions = parseQuestions(results);
  const topicMap = aggregateByTopic(questions);
  
  return analyzeTopics(topicMap, questions.length).slice(0, 10);
}

/**
 * Compare two time periods
 */
export async function comparePeriods(
  courseId: string,
  period1: { start: string; end: string },
  period2: { start: string; end: string }
): Promise<{
  period1: InsightResponse;
  period2: InsightResponse;
  changes: Array<{
    topic: string;
    countChange: number;
    sentimentChange: string;
  }>;
}> {
  const [p1Results, p2Results] = await Promise.all([
    queryInsights({ query: 'all questions', courseId, dateRange: period1 }),
    queryInsights({ query: 'all questions', courseId, dateRange: period2 }),
  ]);

  // Calculate changes
  const p1Topics = new Map(p1Results.topTopics.map(t => [t.topic, t]));
  const p2Topics = new Map(p2Results.topTopics.map(t => [t.topic, t]));
  
  const allTopics = new Set([...p1Topics.keys(), ...p2Topics.keys()]);
  const changes: Array<{ topic: string; countChange: number; sentimentChange: string }> = [];

  for (const topic of allTopics) {
    const p1 = p1Topics.get(topic);
    const p2 = p2Topics.get(topic);
    
    changes.push({
      topic,
      countChange: (p2?.count || 0) - (p1?.count || 0),
      sentimentChange: p1?.sentiment.dominant !== p2?.sentiment.dominant
        ? `${p1?.sentiment.dominant || 'none'} → ${p2?.sentiment.dominant || 'none'}`
        : 'unchanged',
    });
  }

  return {
    period1: p1Results,
    period2: p2Results,
    changes: changes.sort((a, b) => Math.abs(b.countChange) - Math.abs(a.countChange)),
  };
}

// Export types
export type {
  InsightQuery,
  TopicAnalysis,
  CurriculumGap,
  Recommendation,
  InsightResponse,
};
