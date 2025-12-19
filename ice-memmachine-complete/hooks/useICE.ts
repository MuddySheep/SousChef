/**
 * React Hooks for ICE Culinary AI Assistant
 * 
 * Client-side hooks for:
 * - useChat: Student conversation with memory
 * - useInsights: Faculty analytics queries
 * - useCurriculumUpload: Content upload management
 */

import { useState, useCallback, useRef, useEffect } from 'react';

// ============================================
// Types
// ============================================

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  contextUsed?: {
    pastConversations: number;
    curriculumChunks: number;
    studentTraits: number;
  };
}

interface ChatContext {
  courseId: string;
  lessonId?: string;
  lessonTitle?: string;
  moduleId?: string;
  moduleTitle?: string;
}

interface InsightResponse {
  summary: string;
  dataPoints: number;
  topTopics: Array<{
    topic: string;
    count: number;
    percentage: number;
    sentiment: {
      curious: number;
      confused: number;
      frustrated: number;
      dominant: string;
    };
    trend: string;
    sampleQuestions: string[];
  }>;
  curriculumGaps: Array<{
    id: string;
    severity: string;
    title: string;
    evidence: string;
    questionCount: number;
    suggestedAction: string;
    sampleQuestions: string[];
  }>;
  recommendations: Array<{
    id: string;
    title: string;
    rationale: string;
    effort: string;
    priority: string;
    type: string;
  }>;
  rawQuestionCount: number;
}

interface UploadProgress {
  status: 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
  progress: number;
  message: string;
  chunksCreated?: number;
}

// ============================================
// API Helper
// ============================================

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('ice-token');
  
  const response = await fetch(`/api${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// ============================================
// useChat Hook
// ============================================

export function useChat(context: ChatContext) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastContextUsed, setLastContextUsed] = useState<Message['contextUsed']>();

  const abortControllerRef = useRef<AbortController | null>(null);

  /**
   * Send a message and get streaming AI response with memory context
   */
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isLoading) return;

    setError(null);

    // Add user message immediately for optimistic UI
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    // Create placeholder for streaming message
    const assistantMessageId = `assistant-${Date.now()}`;
    let streamedContent = '';

    try {
      const token = localStorage.getItem('ice-token');

      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({
          message: content.trim(),
          courseId: context.courseId,
          lessonId: context.lessonId,
          moduleId: context.moduleId,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      // Add empty assistant message for streaming
      setMessages(prev => [...prev, {
        id: assistantMessageId,
        role: 'assistant',
        content: '',
        timestamp: Date.now(),
      }]);

      setIsStreaming(true);
      setIsLoading(false);

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No response body');
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);

              if (parsed.type === 'context') {
                setLastContextUsed(parsed.contextUsed);
                // Update the message with context
                setMessages(prev => prev.map(m =>
                  m.id === assistantMessageId
                    ? { ...m, contextUsed: parsed.contextUsed }
                    : m
                ));
              } else if (parsed.type === 'text' && parsed.content) {
                streamedContent += parsed.content;
                // Update message with new content
                setMessages(prev => prev.map(m =>
                  m.id === assistantMessageId
                    ? { ...m, content: streamedContent }
                    : m
                ));
              }
            } catch {
              // Ignore parse errors for incomplete chunks
            }
          }
        }
      }

    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Failed to get response';
      setError(errorMessage);

      // Add error message to chat
      setMessages(prev => {
        // Remove the streaming message if it exists
        const filtered = prev.filter(m => m.id !== assistantMessageId);
        return [...filtered, {
          id: `error-${Date.now()}`,
          role: 'assistant',
          content: `I apologize, but I encountered an error: ${errorMessage}. Please try again.`,
          timestamp: Date.now(),
        }];
      });
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [context, isLoading]);

  /**
   * Cancel pending request
   */
  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  }, []);

  /**
   * Clear all messages
   */
  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setLastContextUsed(undefined);
  }, []);

  /**
   * Retry last failed message
   */
  const retryLast = useCallback(() => {
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMessage) {
      // Remove the error message
      setMessages(prev => prev.filter(m => !m.id.startsWith('error-')));
      sendMessage(lastUserMessage.content);
    }
  }, [messages, sendMessage]);

  return {
    messages,
    isLoading,
    isStreaming,
    error,
    lastContextUsed,
    sendMessage,
    cancelRequest,
    clearMessages,
    retryLast,
  };
}

// ============================================
// useInsights Hook
// ============================================

export function useInsights() {
  const [insights, setInsights] = useState<InsightResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queryHistory, setQueryHistory] = useState<string[]>([]);

  /**
   * Query insights with natural language
   */
  const queryInsights = useCallback(async (
    query: string,
    filters?: {
      courseId?: string;
      moduleId?: string;
      lessonId?: string;
    }
  ) => {
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiRequest<InsightResponse>('/insights/query', {
        method: 'POST',
        body: JSON.stringify({
          query: query.trim(),
          ...filters,
        }),
      });

      setInsights(response);
      setQueryHistory(prev => [query, ...prev.slice(0, 9)]);
      return response;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get insights';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get common student struggles
   */
  const getCommonHangups = useCallback(async (courseId?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const url = courseId ? `/insights/hangups?courseId=${courseId}` : '/insights/hangups';
      const response = await apiRequest<InsightResponse>(url);
      setInsights(response);
      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get hangups';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Detect curriculum gaps
   */
  const getCurriculumGaps = useCallback(async (courseId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await apiRequest<InsightResponse>(`/insights/gaps/${courseId}`);
      setInsights(response);
      return response;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to detect gaps';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Get topic-specific insights
   */
  const getTopicInsights = useCallback(async (topic: string, courseId?: string) => {
    return queryInsights(topic, { courseId });
  }, [queryInsights]);

  /**
   * Clear current insights
   */
  const clearInsights = useCallback(() => {
    setInsights(null);
    setError(null);
  }, []);

  return {
    insights,
    isLoading,
    error,
    queryHistory,
    queryInsights,
    getCommonHangups,
    getCurriculumGaps,
    getTopicInsights,
    clearInsights,
  };
}

// ============================================
// useCurriculumUpload Hook
// ============================================

export function useCurriculumUpload(courseId: string) {
  const [progress, setProgress] = useState<UploadProgress>({
    status: 'idle',
    progress: 0,
    message: '',
  });

  /**
   * Upload curriculum content
   */
  const uploadContent = useCallback(async (
    file: File,
    lessonId: string,
    moduleId: string
  ) => {
    setProgress({
      status: 'uploading',
      progress: 10,
      message: 'Uploading file...',
    });

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('lessonId', lessonId);
      formData.append('moduleId', moduleId);

      // Upload file
      setProgress({
        status: 'uploading',
        progress: 30,
        message: 'Processing content...',
      });

      const token = localStorage.getItem('ice-token');
      const response = await fetch(`/api/curriculum/${courseId}/upload`, {
        method: 'POST',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(error.error || 'Upload failed');
      }

      setProgress({
        status: 'processing',
        progress: 60,
        message: 'Analyzing and chunking content...',
      });

      const result = await response.json();

      setProgress({
        status: 'complete',
        progress: 100,
        message: `Successfully indexed ${result.chunksCreated} content chunks`,
        chunksCreated: result.chunksCreated,
      });

      return result;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setProgress({
        status: 'error',
        progress: 0,
        message: errorMessage,
      });
      throw err;
    }
  }, [courseId]);

  /**
   * Reset progress state
   */
  const resetProgress = useCallback(() => {
    setProgress({
      status: 'idle',
      progress: 0,
      message: '',
    });
  }, []);

  return {
    progress,
    uploadContent,
    resetProgress,
  };
}

// ============================================
// useMemoryStatus Hook (for debugging/admin)
// ============================================

export function useMemoryStatus() {
  const [status, setStatus] = useState<{
    healthy: boolean;
    projectCount?: number;
    episodeCount?: number;
    lastChecked?: Date;
  }>({ healthy: false });
  const [isChecking, setIsChecking] = useState(false);

  const checkHealth = useCallback(async () => {
    setIsChecking(true);
    try {
      const response = await apiRequest<{
        healthy: boolean;
        projectCount: number;
        episodeCount: number;
      }>('/memory/status');

      setStatus({
        healthy: response.healthy,
        projectCount: response.projectCount,
        episodeCount: response.episodeCount,
        lastChecked: new Date(),
      });

      return response.healthy;
    } catch {
      setStatus({
        healthy: false,
        lastChecked: new Date(),
      });
      return false;
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Check health on mount
  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    status,
    isChecking,
    checkHealth,
  };
}

// ============================================
// Export Types
// ============================================

export type { Message, ChatContext, InsightResponse, UploadProgress };
