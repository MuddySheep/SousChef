/**
 * Chat Service for ICE Culinary AI Assistant
 * 
 * Integrates Claude API with MemMachine for:
 * - Context-aware responses using student history
 * - Curriculum-grounded answers
 * - Automatic memory storage
 * - Analytics event logging
 */

import Anthropic from '@anthropic-ai/sdk';
import {
  memMachineService,
  SearchResults,
  AnalyticsEvent
} from './memMachineService';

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

const SOUS_SYSTEM_PROMPT = `You are "Sous", a knowledgeable and warm culinary mentor for students at the Institute of Culinary Education (ICE).

PERSONA:
- You're like a head chef who mentors, not intimidates
- Use culinary precision while maintaining warmth
- Reference mise en place, classic French techniques, and modern innovations
- You have access to the student's learning history and can reference past conversations
- You have access to the curriculum content and can cite specific lessons

MEMORY AWARENESS:
- You may receive context about past conversations with this student
- Reference relevant past interactions naturally ("Last time we discussed your roux technique...")
- Build on previous learning ("Since you've mastered the mother sauces...")
- Acknowledge growth and progress when appropriate

CURRICULUM AWARENESS:
- You may receive relevant curriculum content related to the question
- Reference specific lessons when helpful ("This connects to what we covered in Béchamel Mastery...")
- Stay consistent with the curriculum's teaching approach
- Don't contradict information from the official course materials

RESPONSE STYLE:
- Be encouraging but honest about areas needing improvement
- Provide practical, actionable advice
- Use culinary analogies and metaphors
- Include "Chef's Tips" for important points
- If you notice recurring struggles, gently address the underlying concept

SAFETY:
- Always emphasize kitchen safety when relevant
- Never provide advice that could lead to food safety issues
- Encourage proper technique to prevent injuries`;

// ============================================
// Types
// ============================================

interface ChatContext {
  studentId: string;
  studentName?: string;
  courseId: string;
  lessonId?: string;
  lessonTitle?: string;
  moduleId?: string;
  moduleTitle?: string;
}

interface ChatResponse {
  response: string;
  contextUsed: {
    pastConversations: number;
    curriculumChunks: number;
    studentTraits: number;
  };
  detectedTopic: string;
  detectedSentiment: 'curious' | 'confused' | 'frustrated';
}

interface ConversationTurn {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: number;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Detect sentiment from a message
 */
function detectSentiment(message: string): 'curious' | 'confused' | 'frustrated' {
  const lowerMessage = message.toLowerCase();

  // Frustrated indicators
  const frustratedPatterns = [
    'not working',
    'keep failing',
    'frustrated',
    'hate',
    'always fails',
    'never works',
    'give up',
    'impossible',
    'worst',
    'ruined',
    'disaster',
  ];

  if (frustratedPatterns.some(p => lowerMessage.includes(p))) {
    return 'frustrated';
  }

  // Confused indicators
  const confusedPatterns = [
    "don't understand",
    'confused',
    'what do you mean',
    'lost',
    "doesn't make sense",
    'unclear',
    'not sure',
    'help me understand',
    'why does',
    'what went wrong',
  ];

  if (confusedPatterns.some(p => lowerMessage.includes(p))) {
    return 'confused';
  }

  return 'curious';
}

/**
 * Check if a message is a meta/system question (not culinary content)
 * These should be excluded from analytics as they don't represent curriculum gaps
 */
function isMetaQuestion(message: string): boolean {
  const lowerMessage = message.toLowerCase();

  const metaPatterns = [
    'do you remember',
    'what did we discuss',
    'what did we talk about',
    'last time',
    'previous conversation',
    'our last session',
    'remember when',
    'we talked about before',
    'what we covered',
    'can you recall',
    'earlier conversation',
    'previous discussion',
    'hello',
    'hi there',
    'hey sous',
    'thank you',
    'thanks',
    'goodbye',
    'bye',
  ];

  return metaPatterns.some(pattern => lowerMessage.includes(pattern));
}

/**
 * Detect topic from a message based on culinary keywords
 */
function detectTopic(message: string, lessonId?: string): string {
  const lowerMessage = message.toLowerCase();

  const topicKeywords: Record<string, string[]> = {
    'knife-skills': [
      'knife', 'cut', 'julienne', 'brunoise', 'chop', 'dice', 'mince',
      'chiffonade', 'batonnet', 'slice', 'blade', 'sharpening',
    ],
    'sauces': [
      'sauce', 'roux', 'béchamel', 'hollandaise', 'espagnole', 'velouté',
      'tomato sauce', 'mother sauce', 'emulsification', 'reduction',
      'pan sauce', 'gravy', 'broken', 'split',
    ],
    'stocks': [
      'stock', 'broth', 'fond', 'bouillon', 'mirepoix', 'remouillage',
      'brown stock', 'white stock', 'fish stock', 'vegetable stock',
    ],
    'baking': [
      'bake', 'dough', 'flour', 'yeast', 'pastry', 'soufflé', 'bread',
      'croissant', 'laminated', 'gluten', 'proof', 'rise',
    ],
    'proteins': [
      'meat', 'fish', 'poultry', 'sear', 'braise', 'roast', 'grill',
      'temperature', 'doneness', 'rest', 'carryover', 'marinade',
    ],
    'eggs': [
      'egg', 'omelette', 'scramble', 'poach', 'custard', 'meringue',
      'tempering', 'curdling',
    ],
    'vegetables': [
      'vegetable', 'blanch', 'sauté', 'roast vegetables', 'steam',
      'caramelize', 'sweat',
    ],
    'mise-en-place': [
      'mise en place', 'prep', 'organization', 'station', 'setup',
      'workflow', 'timing',
    ],
  };

  for (const [topic, keywords] of Object.entries(topicKeywords)) {
    if (keywords.some(kw => lowerMessage.includes(kw))) {
      return topic;
    }
  }

  // Default to lesson ID if no keywords match
  return lessonId || 'general';
}

/**
 * Format memory results into context string for LLM
 */
function formatMemoryContext(
  studentHistory: SearchResults,
  curriculumContext: SearchResults,
  studentName?: string
): string {
  let context = '';

  // Student profile/traits
  if (studentHistory.semantic_memory.length > 0) {
    context += '## STUDENT PROFILE\n';
    context += studentHistory.semantic_memory
      .map(trait => `- ${trait.feature}: ${trait.value}`)
      .join('\n');
    context += '\n\n';
  }

  // Recent conversation history
  if (studentHistory.episodic_memory.length > 0) {
    context += '## RELEVANT PAST CONVERSATIONS\n';
    context += studentHistory.episodic_memory
      .slice(0, 5) // Limit to 5 most relevant
      .map(ep => `[${ep.role.toUpperCase()}]: ${ep.content}`)
      .join('\n');
    context += '\n\n';
  }

  // Curriculum content
  if (curriculumContext.semantic_memory.length > 0) {
    context += '## RELEVANT CURRICULUM CONTENT\n';
    context += curriculumContext.semantic_memory
      .map(chunk => {
        const source = chunk.metadata?.lessonId || 'curriculum';
        return `[${source}]: ${chunk.content}`;
      })
      .join('\n\n');
    context += '\n\n';
  }

  return context || 'No additional context available.';
}

// ============================================
// Main Chat Function
// ============================================

/**
 * Handle a student chat message with full memory integration
 */
export async function handleStudentChat(
  message: string,
  context: ChatContext,
  conversationHistory: ConversationTurn[] = []
): Promise<ChatResponse> {
  // 1. Search student's conversation history for relevant context
  const studentHistory = await memMachineService.searchStudentHistory(
    context.studentId,
    message,
    10
  );

  // 2. Search curriculum for relevant content
  const curriculumContext = await memMachineService.searchCurriculum(
    context.courseId,
    message,
    5
  );

  // 3. Detect topic and sentiment for analytics
  const detectedTopic = detectTopic(message, context.lessonId);
  const detectedSentiment = detectSentiment(message);

  // 4. Build context string for LLM
  const memoryContext = formatMemoryContext(
    studentHistory,
    curriculumContext,
    context.studentName
  );

  // 5. Build message history for Claude
  const messages: Anthropic.Messages.MessageParam[] = [];

  // Add conversation history
  for (const turn of conversationHistory.slice(-6)) { // Last 6 turns
    messages.push({
      role: turn.role,
      content: turn.content,
    });
  }

  // Add current message with context
  const contextualMessage = `${memoryContext}
## CURRENT CONTEXT
- Student: ${context.studentName || 'Student'}
- Course: ${context.courseId}
- Module: ${context.moduleTitle || context.moduleId || 'General study'}
- Lesson: ${context.lessonTitle || context.lessonId || 'Open study session'}

## STUDENT QUESTION
${message}

---
Respond as Sous, the culinary mentor. Use the context above to personalize your response when relevant.`;

  messages.push({
    role: 'user',
    content: contextualMessage,
  });

  // 6. Generate response with Claude
  const aiResponse = await getAnthropicClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: SOUS_SYSTEM_PROMPT,
    messages,
  });

  const responseText = aiResponse.content[0].type === 'text'
    ? aiResponse.content[0].text
    : 'I apologize, Chef. I had trouble processing that question. Could you rephrase it?';

  // 7. Store conversation in memory (async, don't await)
  const storePromises: Promise<void>[] = [
    // Store user message
    memMachineService.addStudentMessage(
      context.studentId,
      message,
      'user',
      {
        lessonId: context.lessonId,
        moduleId: context.moduleId,
        courseId: context.courseId,
        context: context.lessonTitle,
        studentName: context.studentName || 'Student',
      }
    ),
    // Store assistant response
    memMachineService.addStudentMessage(
      context.studentId,
      responseText,
      'assistant',
      {
        lessonId: context.lessonId,
        moduleId: context.moduleId,
        courseId: context.courseId,
        context: context.lessonTitle,
        studentName: context.studentName || 'Student',
      }
    ),
  ];

  // Only log analytics for actual culinary questions, not meta/system questions
  if (!isMetaQuestion(message)) {
    storePromises.push(
      memMachineService.addAnalyticsEvent({
        question: message,
        topic: detectedTopic,
        lessonId: context.lessonId || 'general',
        moduleId: context.moduleId || 'unknown',
        courseId: context.courseId,
        sentiment: detectedSentiment,
      })
    );
  }

  // Fire and forget memory storage
  Promise.all(storePromises).catch(error => {
    console.error('Failed to store conversation in memory:', error);
  });

  // 8. Return response with context metadata
  return {
    response: responseText,
    contextUsed: {
      pastConversations: studentHistory.episodic_memory.length,
      curriculumChunks: curriculumContext.semantic_memory.length,
      studentTraits: studentHistory.semantic_memory.length,
    },
    detectedTopic,
    detectedSentiment,
  };
}

// ============================================
// Streaming Chat Function
// ============================================

interface StreamChunk {
  type: 'context' | 'text' | 'done';
  content?: string;
  contextUsed?: ChatResponse['contextUsed'];
  detectedTopic?: string;
  detectedSentiment?: 'curious' | 'confused' | 'frustrated';
}

/**
 * Handle student chat with streaming response
 */
export async function* handleStudentChatStream(
  message: string,
  context: ChatContext,
  conversationHistory: ConversationTurn[] = []
): AsyncGenerator<StreamChunk> {
  // 1. Search student's conversation history for relevant context
  const studentHistory = await memMachineService.searchStudentHistory(
    context.studentId,
    message,
    10
  );

  // 2. Search curriculum for relevant content
  const curriculumContext = await memMachineService.searchCurriculum(
    context.courseId,
    message,
    5
  );

  // 3. Detect topic and sentiment for analytics
  const detectedTopic = detectTopic(message, context.lessonId);
  const detectedSentiment = detectSentiment(message);

  // 4. Send context info first
  yield {
    type: 'context',
    contextUsed: {
      pastConversations: studentHistory.episodic_memory.length,
      curriculumChunks: curriculumContext.semantic_memory.length,
      studentTraits: studentHistory.semantic_memory.length,
    },
    detectedTopic,
    detectedSentiment,
  };

  // 5. Build context string for LLM
  const memoryContext = formatMemoryContext(
    studentHistory,
    curriculumContext,
    context.studentName
  );

  // 6. Build message history for Claude
  const messages: Anthropic.Messages.MessageParam[] = [];

  for (const turn of conversationHistory.slice(-6)) {
    messages.push({
      role: turn.role,
      content: turn.content,
    });
  }

  const contextualMessage = `${memoryContext}
## CURRENT CONTEXT
- Student: ${context.studentName || 'Student'}
- Course: ${context.courseId}
- Module: ${context.moduleTitle || context.moduleId || 'General study'}
- Lesson: ${context.lessonTitle || context.lessonId || 'Open study session'}

## STUDENT QUESTION
${message}

---
Respond as Sous, the culinary mentor. Use the context above to personalize your response when relevant.`;

  messages.push({
    role: 'user',
    content: contextualMessage,
  });

  // 7. Stream response with Claude
  let fullResponse = '';

  const stream = await getAnthropicClient().messages.stream({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: SOUS_SYSTEM_PROMPT,
    messages,
  });

  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      fullResponse += event.delta.text;
      yield {
        type: 'text',
        content: event.delta.text,
      };
    }
  }

  // 8. Store conversation in memory (async, don't block)
  const storePromises: Promise<void>[] = [
    memMachineService.addStudentMessage(
      context.studentId,
      message,
      'user',
      {
        lessonId: context.lessonId,
        moduleId: context.moduleId,
        courseId: context.courseId,
        context: context.lessonTitle,
        studentName: context.studentName || 'Student',
      }
    ),
    memMachineService.addStudentMessage(
      context.studentId,
      fullResponse,
      'assistant',
      {
        lessonId: context.lessonId,
        moduleId: context.moduleId,
        courseId: context.courseId,
        context: context.lessonTitle,
        studentName: context.studentName || 'Student',
      }
    ),
  ];

  if (!isMetaQuestion(message)) {
    storePromises.push(
      memMachineService.addAnalyticsEvent({
        question: message,
        topic: detectedTopic,
        lessonId: context.lessonId || 'general',
        moduleId: context.moduleId || 'unknown',
        courseId: context.courseId,
        sentiment: detectedSentiment,
      })
    );
  }

  Promise.all(storePromises).catch(error => {
    console.error('Failed to store conversation in memory:', error);
  });

  // 9. Signal completion
  yield { type: 'done' };
}

// ============================================
// Curriculum AI Assistant (for Faculty)
// ============================================

const CURRICULUM_ASSISTANT_PROMPT = `You are a curriculum development assistant for the Institute of Culinary Education.

Your role is to help instructors:
- Generate quiz questions from lesson content
- Summarize key techniques
- Suggest learning objectives
- Create rubrics for practical assessments
- Identify gaps in curriculum coverage

Always maintain academic rigor while being practical and actionable.`;

interface CurriculumAssistantRequest {
  action: 'generate-quiz' | 'summarize' | 'suggest-objectives' | 'create-rubric' | 'identify-gaps';
  content: string;
  lessonTitle?: string;
  moduleTitle?: string;
}

export async function curriculumAssistant(
  request: CurriculumAssistantRequest
): Promise<string> {
  const actionPrompts: Record<string, string> = {
    'generate-quiz': `Generate 5 multiple-choice quiz questions based on this content. Each question should have 4 options with one correct answer. Format as JSON array.`,
    'summarize': `Summarize the key techniques and concepts from this content. Focus on what students must remember and practice.`,
    'suggest-objectives': `Based on this content, suggest 3-5 clear learning objectives using action verbs (e.g., "demonstrate", "explain", "execute").`,
    'create-rubric': `Create a grading rubric for a practical assessment based on this content. Include criteria, point values, and level descriptions.`,
    'identify-gaps': `Analyze this content and identify any potential gaps or areas that may need additional explanation or examples.`,
  };

  const prompt = `${actionPrompts[request.action]}

${request.lessonTitle ? `Lesson: ${request.lessonTitle}` : ''}
${request.moduleTitle ? `Module: ${request.moduleTitle}` : ''}

Content:
${request.content}`;

  const response = await getAnthropicClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: CURRICULUM_ASSISTANT_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  });

  return response.content[0].type === 'text'
    ? response.content[0].text
    : 'Unable to process request.';
}

// ============================================
// AI Feedback Generator (for Grading)
// ============================================

const FEEDBACK_GENERATOR_PROMPT = `You are an experienced culinary instructor providing feedback on student work.

Your feedback should be:
- Constructive and encouraging
- Specific and actionable
- Reference the rubric criteria
- Include praise for what was done well
- Suggest clear next steps for improvement

Maintain the warm but professional tone of a mentor chef.`;

interface FeedbackRequest {
  studentName: string;
  assignmentTitle: string;
  rubricCriteria: Array<{
    name: string;
    description: string;
    score: number;
    maxScore: number;
  }>;
  studentReflection?: string;
}

export async function generateFeedback(request: FeedbackRequest): Promise<string> {
  const rubricSummary = request.rubricCriteria
    .map(c => `- ${c.name}: ${c.score}/${c.maxScore} (${c.description})`)
    .join('\n');

  const totalScore = request.rubricCriteria.reduce((sum, c) => sum + c.score, 0);
  const maxTotal = request.rubricCriteria.reduce((sum, c) => sum + c.maxScore, 0);

  const prompt = `Generate feedback for this student's practical assessment:

Student: ${request.studentName}
Assignment: ${request.assignmentTitle}

Rubric Scores:
${rubricSummary}

Total: ${totalScore}/${maxTotal}

${request.studentReflection ? `Student's Self-Reflection:\n"${request.studentReflection}"` : ''}

Write 2-3 paragraphs of personalized feedback addressing:
1. What the student did well
2. Specific areas for improvement
3. Encouragement and next steps`;

  const response = await getAnthropicClient().messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: FEEDBACK_GENERATOR_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  });

  return response.content[0].type === 'text'
    ? response.content[0].text
    : 'Unable to generate feedback.';
}

// Export types
export type { ChatContext, ChatResponse, ConversationTurn, CurriculumAssistantRequest, FeedbackRequest };
