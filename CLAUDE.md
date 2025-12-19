# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ICE Culinary AI Assistant v2 ("SousChef") is a React/TypeScript web application serving as an AI-powered learning management system for the Institute of Culinary Education. It features dual interfaces for students and faculty, with an AI assistant named "Sous" powered by Claude API with persistent memory via MemMachine.

## Commands

```bash
# Frontend Development
npm install        # Install dependencies
npm run dev        # Start Vite dev server on port 3000
npm run build      # Production build (outputs to dist/)

# Backend API Server (MemMachine integration)
npm run dev:server    # Start Express API server on port 3001
npm run dev:all       # Run both frontend and API server concurrently

# Memory Initialization
npm run memory:init   # Initialize MemMachine projects (run once)
```

## Architecture

### Frontend Components
- **App.tsx** - Main entry handling demo auth and routing between student/faculty views
- **components/StudentView.tsx** - Student dashboard with AI chat using `useChat` hook
- **components/FacultyDashboard.tsx** - Faculty interface with analytics using `useInsights` hook
- **types.ts** - TypeScript interfaces (User, Message, Course, Module, Lesson, etc.)
- **constants.ts** - Mock data, color palette, and system prompts

### MemMachine Integration (`ice-memmachine-complete/`)
- **services/memMachineService.ts** - MemMachine API client for memory operations
- **services/chatService.ts** - Student chat with memory context, sentiment detection, topic detection
- **services/insightsService.ts** - Faculty analytics with natural language queries
- **hooks/useICE.ts** - React hooks (`useChat`, `useInsights`, `useCurriculumUpload`)
- **api/routes/index.ts** - Express API routes for chat, insights, curriculum
- **types/index.ts** - Centralized type definitions
- **config/memmachine.yml** - MemMachine server configuration

### API Endpoints
- `POST /api/chat` - Student chat with memory (requires student token)
- `POST /api/insights/query` - Natural language analytics query
- `GET /api/insights/hangups` - Common student struggles
- `GET /api/insights/gaps/:courseId` - Curriculum gap detection
- `POST /api/curriculum/:courseId/upload` - Upload curriculum content
- `GET /api/memory/status` - MemMachine health check
- `POST /api/memory/initialize` - Initialize memory projects

### Memory Architecture
Three MemMachine projects:
1. **student-conversations** - Per-student episodic + semantic memory
2. **curriculum-{courseId}** - Course content as searchable knowledge
3. **analytics-aggregate** - Anonymized question patterns for faculty

### AI Integration
- **Claude API** (via `@anthropic-ai/sdk`) - Conversations and analysis
- **OpenAI Embeddings** - Vector search for memory retrieval
- System prompt creates "Sous" persona - a warm culinary mentor
- Sentiment detection: curious, confused, frustrated
- Topic detection: knife-skills, sauces, stocks, baking, proteins, etc.

### Design System
Color palette defined in constants.ts:
- Copper (`#B87333`) - primary accent
- Cast-iron (`#2D2926`) - dark elements
- Linen cream (`#F5F0E8`) - backgrounds
- Kitchen herb (`#1B4D3E`) - secondary accent
- Paprika (`#C65D3B`) - alerts/warnings

## Development Setup

1. Copy `.env.example` to `.env` and fill in API keys:
   - `MEMMACHINE_URL` - MemMachine server URL (default: http://localhost:8080)
   - `ANTHROPIC_API_KEY` - Claude API key
   - `OPENAI_API_KEY` - For embeddings

2. Start MemMachine (Docker):
   ```bash
   docker-compose up -d  # If using local MemMachine
   ```

3. Start development:
   ```bash
   npm install
   npm run dev:all       # Starts both frontend (3000) and API (3001)
   ```

4. Initialize memory projects (first time only):
   ```bash
   npm run memory:init
   ```

## Demo Credentials

- **Student**: `student@ice.edu` / `demo2024`
- **Faculty**: `faculty@ice.edu` / `demo2024`

Tokens are auto-generated for API authentication in demo mode.
