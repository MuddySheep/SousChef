/**
 * MemMachine Service for ICE Culinary AI Assistant
 *
 * Provides persistent memory layer for:
 * - Student conversation history (episodic + semantic)
 * - Curriculum knowledge base (semantic)
 * - Aggregated analytics (anonymized patterns)
 *
 * Updated to match actual MemMachine v1 API
 */

interface MemMachineConfig {
  baseUrl: string;
  apiKey?: string;
  timeout?: number;
}

interface SessionData {
  group_id: string;
  agent_id: string[];
  user_id: string[];
  session_id: string;
}

interface AddMemoryParams {
  content: string;
  role: 'user' | 'assistant' | 'system';
  metadata?: Record<string, any>;
  producer?: string;
  producedFor?: string;
}

interface SearchOptions {
  limit?: number;
  filterDict?: Record<string, any>;
  types?: ('episodic' | 'semantic')[];
}

interface SearchResults {
  episodic_memory: EpisodicMemory[];
  semantic_memory: SemanticMemory[];
}

interface EpisodicMemory {
  id: string;
  content: string;
  role: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

interface SemanticMemory {
  id: string;
  feature: string;
  value: string;
  content: string;
  metadata?: Record<string, any>;
}

interface CurriculumChunk {
  content: string;
  lessonId: string;
  moduleId: string;
  chunkType: 'technique' | 'concept' | 'tip' | 'procedure' | 'glossary';
  techniques: string[];
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

interface AnalyticsEvent {
  question: string;
  topic: string;
  lessonId: string;
  moduleId: string;
  courseId: string;
  sentiment: 'curious' | 'confused' | 'frustrated';
}

class MemMachineService {
  private baseUrl: string;
  private apiKey?: string;
  private timeout: number;
  private groupId = 'ice-culinary';

  constructor(config?: Partial<MemMachineConfig>) {
    this.baseUrl = config?.baseUrl || process.env.MEMMACHINE_URL || 'http://localhost:8080';
    this.apiKey = config?.apiKey || process.env.MEMMACHINE_API_KEY;
    this.timeout = config?.timeout || 30000;
  }

  // ============================================
  // HTTP Helper Methods
  // ============================================

  private async request<T>(endpoint: string, body: any, method = 'POST'): Promise<T> {
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`MemMachine API error: ${response.status} - ${error}`);
    }

    const text = await response.text();
    if (!text || text === 'null') return null as T;
    return JSON.parse(text);
  }

  private createSession(userId: string, agentId: string, sessionId?: string): SessionData {
    return {
      group_id: this.groupId,
      agent_id: [agentId],
      user_id: [userId],
      session_id: sessionId || `${userId}-${Date.now()}`,
    };
  }

  // ============================================
  // Project Management (no-op for v1 API - projects are implicit)
  // ============================================

  async createProject(projectId: string, description: string): Promise<void> {
    // In MemMachine v1, projects are implicit via group_id
    console.log(`Project ${projectId} will be created implicitly via group_id`);
  }

  async initializeProjects(): Promise<void> {
    console.log('MemMachine v1 uses implicit projects via group_id - no initialization needed');
    console.log(`Using group_id: ${this.groupId}`);

    // Test connectivity
    const healthy = await this.healthCheck();
    if (!healthy) {
      throw new Error('MemMachine is not healthy');
    }
    console.log('MemMachine connection verified');
  }

  // ============================================
  // Memory Operations - Core
  // ============================================

  private async addMemory(
    userId: string,
    agentId: string,
    params: AddMemoryParams,
    sessionId?: string
  ): Promise<void> {
    await this.request('/v1/memories', {
      session: this.createSession(userId, agentId, sessionId),
      producer: params.producer || userId,
      produced_for: params.producedFor || agentId,
      episode_content: params.content,
      episode_type: params.role,
      metadata: {
        ...params.metadata,
        timestamp: new Date().toISOString(),
      },
    });
  }

  private async searchMemory(
    userId: string,
    agentId: string,
    query: string,
    options: SearchOptions = {},
    sessionId?: string
  ): Promise<SearchResults> {
    const result = await this.request<any>('/v1/memories/search', {
      session: this.createSession(userId, agentId, sessionId),
      query,
      top_k: options.limit || 20,
    });

    // Transform v1 API response to our interface
    const episodic = result?.content?.episodic_memory?.[0] || [];
    const profile = result?.content?.profile_memory || [];

    return {
      episodic_memory: episodic.map((ep: any) => ({
        id: ep.uuid,
        content: ep.content,
        role: ep.episode_type,
        timestamp: ep.timestamp,
        metadata: ep.user_metadata,
      })),
      semantic_memory: profile.map((p: any) => ({
        id: p.uuid || p.id,
        feature: p.feature || '',
        value: p.value || '',
        content: p.content || '',
        metadata: p.metadata,
      })),
    };
  }

  // ============================================
  // Student Conversation Memory
  // ============================================

  async searchStudentHistory(
    studentId: string,
    query: string,
    limit = 10
  ): Promise<SearchResults> {
    return this.searchMemory(studentId, 'sous', query, { limit }, `student-${studentId}`);
  }

  async addStudentMessage(
    studentId: string,
    content: string,
    role: 'user' | 'assistant',
    metadata?: {
      lessonId?: string;
      moduleId?: string;
      courseId?: string;
      context?: string;
    }
  ): Promise<void> {
    await this.addMemory(
      studentId,
      'sous',
      {
        content,
        role,
        producer: role === 'user' ? studentId : 'sous',
        producedFor: role === 'user' ? 'sous' : studentId,
        metadata,
      },
      `student-${studentId}`
    );
  }

  async getStudentProfile(studentId: string): Promise<SemanticMemory[]> {
    const results = await this.searchMemory(
      studentId,
      'sous',
      'student profile preferences struggles',
      { limit: 20 },
      `student-${studentId}`
    );
    return results.semantic_memory;
  }

  // ============================================
  // Curriculum Knowledge Base
  // ============================================

  async createCurriculumProject(courseId: string): Promise<void> {
    // Implicit in v1 API
    console.log(`Curriculum project for ${courseId} uses group: ${this.groupId}`);
  }

  async searchCurriculum(
    courseId: string,
    query: string,
    limit = 5
  ): Promise<SearchResults> {
    return this.searchMemory('system', `curriculum-${courseId}`, query, { limit }, `curriculum-${courseId}`);
  }

  async uploadCurriculumChunk(
    courseId: string,
    chunk: CurriculumChunk
  ): Promise<void> {
    await this.addMemory(
      'system',
      `curriculum-${courseId}`,
      {
        content: chunk.content,
        role: 'system',
        producer: 'curriculum-uploader',
        producedFor: `curriculum-${courseId}`,
        metadata: {
          courseId,
          lessonId: chunk.lessonId,
          moduleId: chunk.moduleId,
          chunkType: chunk.chunkType,
          techniques: chunk.techniques,
          difficulty: chunk.difficulty || 'intermediate',
        },
      },
      `curriculum-${courseId}`
    );
  }

  async bulkUploadCurriculum(
    courseId: string,
    chunks: CurriculumChunk[]
  ): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const chunk of chunks) {
      try {
        await this.uploadCurriculumChunk(courseId, chunk);
        success++;
      } catch (error) {
        console.error('Failed to upload chunk:', error);
        failed++;
      }
    }

    return { success, failed };
  }

  // ============================================
  // Analytics Memory (Anonymized)
  // ============================================

  async addAnalyticsEvent(event: AnalyticsEvent): Promise<void> {
    // Use proper ID format - MemMachine requires valid session structure
    const analyticsUserId = `analytics-${event.courseId}`;
    await this.addMemory(
      analyticsUserId,
      'sous',
      {
        content: event.question,
        role: 'user',
        producer: analyticsUserId,
        producedFor: 'sous',
        metadata: {
          topic: event.topic,
          lessonId: event.lessonId,
          moduleId: event.moduleId,
          courseId: event.courseId,
          sentiment: event.sentiment,
          isAnalytics: true,
          // Explicitly no student ID - this is anonymized
        },
      },
      `analytics-${event.courseId}`
    );
  }

  async queryAnalytics(
    query: string,
    filters?: {
      courseId?: string;
      moduleId?: string;
      lessonId?: string;
      sentiment?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<SearchResults> {
    // Build query with filters
    let searchQuery = query;
    if (filters?.courseId) searchQuery += ` ${filters.courseId}`;
    if (filters?.moduleId) searchQuery += ` ${filters.moduleId}`;
    if (filters?.topic) searchQuery += ` ${filters.topic}`;

    const analyticsUserId = filters?.courseId ? `analytics-${filters.courseId}` : 'analytics-all';
    const sessionId = filters?.courseId ? `analytics-${filters.courseId}` : 'analytics-all';
    return this.searchMemory(analyticsUserId, 'sous', searchQuery, { limit: 100 }, sessionId);
  }

  async getTopicDistribution(courseId?: string): Promise<Map<string, number>> {
    const results = await this.queryAnalytics('all questions topics', { courseId });

    const distribution = new Map<string, number>();

    for (const episode of results.episodic_memory) {
      const topic = episode.metadata?.topic || 'general';
      distribution.set(topic, (distribution.get(topic) || 0) + 1);
    }

    return distribution;
  }

  async getSentimentBreakdown(
    topic: string,
    courseId?: string
  ): Promise<{ curious: number; confused: number; frustrated: number }> {
    const results = await this.queryAnalytics(topic, { courseId });

    const breakdown = { curious: 0, confused: 0, frustrated: 0 };

    for (const episode of results.episodic_memory) {
      const sentiment = episode.metadata?.sentiment as keyof typeof breakdown;
      if (sentiment && sentiment in breakdown) {
        breakdown[sentiment]++;
      }
    }

    return breakdown;
  }

  // ============================================
  // Health Check
  // ============================================

  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const memMachineService = new MemMachineService();

// Export types for use in other modules
export type {
  MemMachineConfig,
  AddMemoryParams,
  SearchOptions,
  SearchResults,
  EpisodicMemory,
  SemanticMemory,
  CurriculumChunk,
  AnalyticsEvent,
};
