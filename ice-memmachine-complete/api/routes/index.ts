/**
 * Express API Routes for ICE Culinary AI Assistant
 * 
 * Endpoints:
 * - POST /api/chat - Student chat with memory
 * - POST /api/insights/query - Natural language analytics
 * - GET /api/insights/hangups - Common student struggles
 * - GET /api/insights/gaps/:courseId - Curriculum gaps
 * - POST /api/curriculum/:courseId/upload - Upload curriculum content
 * - GET /api/memory/status - Memory system health check
 */

import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { handleStudentChat, handleStudentChatStream, curriculumAssistant, generateFeedback } from '../../services/chatService.ts';
import {
  queryInsights,
  getCommonHangups,
  getCurriculumGaps,
  getSentimentOverview,
  getTrendingTopics,
} from '../../services/insightsService.ts';
import { memMachineService } from '../../services/memMachineService.ts';

const router = Router();

// File upload configuration
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'video/mp4',
      'video/quicktime',
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  },
});

// ============================================
// Middleware
// ============================================

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: 'student' | 'faculty';
  };
}

/**
 * Authentication middleware (simplified for demo)
 */
function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // In production, verify JWT token here
  // For demo, we'll decode a simple base64 encoded user object
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64').toString());
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/**
 * Role-based access control
 */
function requireRole(role: 'student' | 'faculty') {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== role && req.user?.role !== 'faculty') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

// ============================================
// Chat Routes
// ============================================

/**
 * POST /api/chat
 * Handle student chat with memory integration
 */
router.post('/chat', authMiddleware, requireRole('student'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, courseId, lessonId, lessonTitle, moduleId, moduleTitle } = req.body;

    if (!message || !courseId) {
      return res.status(400).json({ error: 'Message and courseId are required' });
    }

    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const result = await handleStudentChat(message, {
      studentId: req.user.id,
      studentName: req.user.name,
      courseId,
      lessonId,
      lessonTitle,
      moduleId,
      moduleTitle,
    });

    res.json(result);
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

/**
 * POST /api/chat/stream
 * Handle student chat with streaming response
 */
router.post('/chat/stream', authMiddleware, requireRole('student'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, courseId, lessonId, lessonTitle, moduleId, moduleTitle } = req.body;

    if (!message || !courseId) {
      return res.status(400).json({ error: 'Message and courseId are required' });
    }

    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Get the async generator for streaming
    const streamGenerator = handleStudentChatStream(message, {
      studentId: req.user.id,
      studentName: req.user.name,
      courseId,
      lessonId,
      lessonTitle,
      moduleId,
      moduleTitle,
    });

    // Stream the response
    for await (const chunk of streamGenerator) {
      res.write(`data: ${JSON.stringify(chunk)}\n\n`);
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('Chat stream error:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to process chat message' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Stream error' })}\n\n`);
      res.end();
    }
  }
});

// ============================================
// Insights Routes
// ============================================

/**
 * POST /api/insights/query
 * Natural language query for insights
 */
router.post('/insights/query', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { query, courseId, moduleId, lessonId, dateRange } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const insights = await queryInsights({
      query,
      courseId,
      moduleId,
      lessonId,
      dateRange,
    });

    res.json(insights);
  } catch (error) {
    console.error('Insights query error:', error);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
});

/**
 * GET /api/insights/hangups
 * Get common student struggles
 */
router.get('/insights/hangups', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courseId = req.query.courseId as string | undefined;
    const insights = await getCommonHangups(courseId);
    res.json(insights);
  } catch (error) {
    console.error('Hangups error:', error);
    res.status(500).json({ error: 'Failed to get common hangups' });
  }
});

/**
 * GET /api/insights/gaps/:courseId
 * Detect curriculum gaps
 */
router.get('/insights/gaps/:courseId', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courseId } = req.params;
    const insights = await getCurriculumGaps(courseId);
    res.json(insights);
  } catch (error) {
    console.error('Gaps error:', error);
    res.status(500).json({ error: 'Failed to detect curriculum gaps' });
  }
});

/**
 * GET /api/insights/sentiment/:courseId
 * Get sentiment overview
 */
router.get('/insights/sentiment/:courseId', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { courseId } = req.params;
    const sentiment = await getSentimentOverview(courseId);
    
    // Convert Map to object for JSON serialization
    const byTopicObj: Record<string, any> = {};
    sentiment.byTopic.forEach((value, key) => {
      byTopicObj[key] = value;
    });

    res.json({
      overall: sentiment.overall,
      byTopic: byTopicObj,
    });
  } catch (error) {
    console.error('Sentiment error:', error);
    res.status(500).json({ error: 'Failed to get sentiment overview' });
  }
});

/**
 * GET /api/insights/trending
 * Get trending topics
 */
router.get('/insights/trending', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const courseId = req.query.courseId as string | undefined;
    const topics = await getTrendingTopics(courseId);
    res.json({ topics });
  } catch (error) {
    console.error('Trending error:', error);
    res.status(500).json({ error: 'Failed to get trending topics' });
  }
});

// ============================================
// Curriculum Routes
// ============================================

/**
 * POST /api/curriculum/:courseId/upload
 * Upload and process curriculum content
 */
router.post(
  '/curriculum/:courseId/upload',
  authMiddleware,
  requireRole('faculty'),
  upload.single('file'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { courseId } = req.params;
      const { lessonId, moduleId } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: 'File is required' });
      }

      if (!lessonId || !moduleId) {
        return res.status(400).json({ error: 'lessonId and moduleId are required' });
      }

      // Process file and extract content
      const content = await extractContentFromFile(file.path, file.mimetype);
      
      // Chunk the content
      const chunks = chunkContent(content);
      
      // Enrich and upload each chunk
      let chunksCreated = 0;
      for (const chunk of chunks) {
        await memMachineService.uploadCurriculumChunk(courseId, {
          content: chunk.text,
          lessonId,
          moduleId,
          chunkType: chunk.type as any,
          techniques: chunk.techniques,
        });
        chunksCreated++;
      }

      // Clean up uploaded file
      const fs = await import('fs/promises');
      await fs.unlink(file.path).catch(() => {});

      res.json({
        success: true,
        chunksCreated,
        courseId,
        lessonId,
        moduleId,
      });
    } catch (error) {
      console.error('Curriculum upload error:', error);
      res.status(500).json({ error: 'Failed to upload curriculum content' });
    }
  }
);

/**
 * POST /api/curriculum/assistant
 * AI assistant for curriculum development
 */
router.post('/curriculum/assistant', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { action, content, lessonTitle, moduleTitle } = req.body;

    if (!action || !content) {
      return res.status(400).json({ error: 'Action and content are required' });
    }

    const validActions = ['generate-quiz', 'summarize', 'suggest-objectives', 'create-rubric', 'identify-gaps'];
    if (!validActions.includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    const result = await curriculumAssistant({
      action,
      content,
      lessonTitle,
      moduleTitle,
    });

    res.json({ result });
  } catch (error) {
    console.error('Curriculum assistant error:', error);
    res.status(500).json({ error: 'Failed to process request' });
  }
});

// ============================================
// Grading Routes
// ============================================

/**
 * POST /api/grading/feedback
 * Generate AI feedback for grading
 */
router.post('/grading/feedback', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { studentName, assignmentTitle, rubricCriteria, studentReflection } = req.body;

    if (!studentName || !assignmentTitle || !rubricCriteria) {
      return res.status(400).json({ error: 'studentName, assignmentTitle, and rubricCriteria are required' });
    }

    const feedback = await generateFeedback({
      studentName,
      assignmentTitle,
      rubricCriteria,
      studentReflection,
    });

    res.json({ feedback });
  } catch (error) {
    console.error('Feedback generation error:', error);
    res.status(500).json({ error: 'Failed to generate feedback' });
  }
});

// ============================================
// Memory Status Routes
// ============================================

/**
 * GET /api/memory/status
 * Check memory system health
 */
router.get('/memory/status', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const healthy = await memMachineService.healthCheck();
    
    res.json({
      healthy,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.json({
      healthy: false,
      error: 'Health check failed',
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * POST /api/memory/initialize
 * Initialize memory projects (admin only)
 */
router.post('/memory/initialize', authMiddleware, requireRole('faculty'), async (req: AuthenticatedRequest, res: Response) => {
  try {
    await memMachineService.initializeProjects();
    res.json({ success: true, message: 'Memory projects initialized' });
  } catch (error) {
    console.error('Memory initialization error:', error);
    res.status(500).json({ error: 'Failed to initialize memory projects' });
  }
});

// ============================================
// Helper Functions
// ============================================

/**
 * Extract text content from uploaded files
 */
async function extractContentFromFile(filePath: string, mimeType: string): Promise<string> {
  const fs = await import('fs/promises');
  
  if (mimeType === 'text/plain') {
    return fs.readFile(filePath, 'utf-8');
  }
  
  if (mimeType === 'application/pdf') {
    // In production, use pdf-parse or similar
    // For demo, return placeholder
    return `[PDF content from ${filePath}]`;
  }
  
  if (mimeType.includes('wordprocessingml')) {
    // In production, use mammoth or similar
    // For demo, return placeholder
    return `[DOCX content from ${filePath}]`;
  }
  
  if (mimeType.startsWith('video/')) {
    // In production, use whisper for transcription
    // For demo, return placeholder
    return `[Video transcript from ${filePath}]`;
  }
  
  throw new Error(`Unsupported file type: ${mimeType}`);
}

/**
 * Chunk content into smaller pieces for embedding
 */
function chunkContent(content: string): Array<{
  text: string;
  type: string;
  techniques: string[];
}> {
  const chunks: Array<{ text: string; type: string; techniques: string[] }> = [];
  
  // Split by paragraphs or double newlines
  const paragraphs = content.split(/\n\n+/).filter(p => p.trim());
  
  let currentChunk = '';
  const maxChunkSize = 500; // characters
  
  for (const para of paragraphs) {
    if (currentChunk.length + para.length > maxChunkSize && currentChunk) {
      chunks.push({
        text: currentChunk.trim(),
        type: detectChunkType(currentChunk),
        techniques: extractTechniques(currentChunk),
      });
      currentChunk = '';
    }
    currentChunk += para + '\n\n';
  }
  
  // Add remaining content
  if (currentChunk.trim()) {
    chunks.push({
      text: currentChunk.trim(),
      type: detectChunkType(currentChunk),
      techniques: extractTechniques(currentChunk),
    });
  }
  
  return chunks;
}

/**
 * Detect the type of content chunk
 */
function detectChunkType(text: string): string {
  const lowerText = text.toLowerCase();
  
  if (lowerText.includes('step') || lowerText.includes('1.') || lowerText.includes('procedure')) {
    return 'procedure';
  }
  if (lowerText.includes('tip') || lowerText.includes('note:') || lowerText.includes('remember')) {
    return 'tip';
  }
  if (lowerText.includes('technique') || lowerText.includes('method')) {
    return 'technique';
  }
  if (lowerText.includes('definition') || lowerText.includes('glossary') || lowerText.includes('means')) {
    return 'glossary';
  }
  
  return 'concept';
}

/**
 * Extract culinary techniques mentioned in text
 */
function extractTechniques(text: string): string[] {
  const techniques: string[] = [];
  const lowerText = text.toLowerCase();
  
  const knownTechniques = [
    'julienne', 'brunoise', 'chiffonade', 'mince', 'dice',
    'sauté', 'braise', 'roast', 'grill', 'poach',
    'blanch', 'deglaze', 'reduce', 'emulsify', 'temper',
    'roux', 'beurre manié', 'liaison', 'monter au beurre',
    'fold', 'cream', 'whip', 'knead', 'proof',
  ];
  
  for (const technique of knownTechniques) {
    if (lowerText.includes(technique)) {
      techniques.push(technique);
    }
  }
  
  return techniques;
}

export default router;
