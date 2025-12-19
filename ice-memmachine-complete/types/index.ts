/**
 * ICE Culinary AI Assistant - Type Definitions
 *
 * Centralized type definitions for the MemMachine integration.
 * Re-exports types from services and adds shared application types.
 */

// ============================================
// User & Authentication Types
// ============================================

export type Role = 'student' | 'faculty';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface AuthToken {
  userId: string;
  role: Role;
  email: string;
  exp: number;
}

// ============================================
// Memory Types (from MemMachine)
// ============================================

export interface MemMachineConfig {
  baseUrl: string;
  apiKey?: string;
  timeout?: number;
}

export interface AddMemoryParams {
  content: string;
  role: 'user' | 'assistant' | 'system';
  metadata?: Record<string, any>;
  producer?: string;
  producedFor?: string;
}

export interface SearchOptions {
  limit?: number;
  filterDict?: Record<string, any>;
  types?: ('episodic' | 'semantic')[];
}

export interface SearchResults {
  episodic_memory: EpisodicMemory[];
  semantic_memory: SemanticMemory[];
}

export interface EpisodicMemory {
  id: string;
  content: string;
  role: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface SemanticMemory {
  id: string;
  feature: string;
  value: string;
  content: string;
  metadata?: Record<string, any>;
}

// ============================================
// Curriculum Types
// ============================================

export interface CurriculumChunk {
  content: string;
  lessonId: string;
  moduleId: string;
  chunkType: 'technique' | 'concept' | 'tip' | 'procedure' | 'glossary';
  techniques: string[];
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  content: string;
  videoUrl?: string;
  techniques: string[];
}

export interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
  progress: number;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  progress: number;
  modules: Module[];
  term?: string;
  studentCount?: number;
  lastEdited?: string;
  status?: 'Draft' | 'Published' | 'Archived';
}

// ============================================
// Chat Types
// ============================================

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  context?: string;
  contextUsed?: {
    pastConversations: number;
    curriculumChunks: number;
    studentTraits: number;
  };
}

export interface ChatContext {
  courseId: string;
  lessonId?: string;
  lessonTitle?: string;
  moduleId?: string;
  moduleTitle?: string;
}

export interface ChatRequest {
  message: string;
  courseId: string;
  lessonId?: string;
  moduleId?: string;
}

export interface ChatResponse {
  response: string;
  contextUsed: {
    pastConversations: number;
    curriculumChunks: number;
    studentTraits: number;
  };
  detectedTopic: string;
  detectedSentiment: Sentiment;
}

export type Sentiment = 'curious' | 'confused' | 'frustrated';

// ============================================
// Analytics Types
// ============================================

export interface AnalyticsEvent {
  question: string;
  topic: string;
  lessonId: string;
  moduleId: string;
  courseId: string;
  sentiment: Sentiment;
}

export interface TopicAnalysis {
  topic: string;
  count: number;
  percentage: number;
  sentiment: {
    curious: number;
    confused: number;
    frustrated: number;
    dominant: string;
  };
  trend: 'rising' | 'stable' | 'declining';
  sampleQuestions: string[];
}

export interface CurriculumGap {
  id: string;
  severity: 'Critical' | 'Notable' | 'Minor';
  title: string;
  evidence: string;
  questionCount: number;
  suggestedAction: string;
  sampleQuestions: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  rationale: string;
  effort: 'Quick win' | 'Medium effort' | 'Major addition';
  priority: 'high' | 'medium' | 'low';
  type: 'content' | 'technique' | 'pacing' | 'assessment' | 'suggestion' | 'alert';
}

export interface InsightResponse {
  summary: string;
  dataPoints: number;
  topTopics: TopicAnalysis[];
  curriculumGaps: CurriculumGap[];
  recommendations: Recommendation[];
  rawQuestionCount: number;
}

export interface InsightQuery {
  query: string;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
  startDate?: string;
  endDate?: string;
}

// ============================================
// Upload Types
// ============================================

export interface UploadProgress {
  status: 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  message: string;
  chunksCreated?: number;
}

export interface UploadResult {
  success: boolean;
  chunksCreated: number;
  courseId: string;
  lessonId: string;
  moduleId: string;
}

// ============================================
// Assignment Types
// ============================================

export interface Assignment {
  id: string;
  title: string;
  type: 'Quiz' | 'Practical' | 'Written';
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Graded';
  score?: number;
}

export interface Submission {
  id: string;
  studentName: string;
  assignmentTitle: string;
  timestamp: string;
  status: 'Pending' | 'Completed';
  score?: number;
  initial: string;
}

// ============================================
// API Request/Response Types
// ============================================

export interface ApiError {
  error: string;
  details?: string;
  code?: string;
}

export interface HealthCheckResponse {
  healthy: boolean;
  projectCount?: number;
  episodeCount?: number;
  memmachineStatus?: boolean;
}
