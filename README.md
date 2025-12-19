<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6.2-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Claude_AI-Powered-B87333?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude AI" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
</p>

<h1 align="center">SousChef</h1>

<h3 align="center">AI-Powered Culinary Education Assistant</h3>

<p align="center">
  <em>An intelligent learning management system for culinary education, featuring a conversational AI tutor named "Sous" with persistent memory capabilities.</em>
</p>

<p align="center">
  <a href="#features">Features</a> |
  <a href="#quick-start">Quick Start</a> |
  <a href="#installation">Installation</a> |
  <a href="#configuration">Configuration</a> |
  <a href="#usage">Usage</a> |
  <a href="#architecture">Architecture</a> |
  <a href="#license">License</a>
</p>

---

## Features

### For Students
- **AI Tutor "Sous"** - A warm, knowledgeable culinary mentor powered by Claude AI
- **Persistent Memory** - Sous remembers your learning journey and adapts to your needs
- **Course Management** - Track progress across culinary modules and lessons
- **Interactive Chat** - Natural conversation with context-aware responses
- **Markdown Support** - Rich text formatting for recipes, techniques, and explanations

### For Faculty
- **Analytics Dashboard** - Real-time insights into student performance
- **Natural Language Queries** - Ask questions about student progress in plain English
- **Struggle Detection** - Identify common topics where students need help
- **Curriculum Gap Analysis** - Find areas needing additional content

---

## Quick Start

### Prerequisites

- **Node.js** 18+
- **Docker** (for MemMachine)
- **API Keys**: Anthropic Claude API, OpenAI (for embeddings)

### 1. Clone & Install

```bash
git clone https://github.com/muddysheep/SousChef.git
cd SousChef
npm install
```

### 2. Start MemMachine

SousChef uses [MemMachine](https://github.com/MemMachine/MemMachine) for persistent AI memory. Run the quickstart:

```bash
# Pull and start MemMachine via Docker
docker run -d -p 8080:8080 --name memmachine memmachine/memmachine:latest
```

Or follow the full setup at: **https://github.com/MemMachine/MemMachine**

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with your API keys:

```env
MEMMACHINE_URL=http://localhost:8080
ANTHROPIC_API_KEY=your-anthropic-api-key
OPENAI_API_KEY=your-openai-api-key
```

### 4. Initialize & Run

```bash
# Initialize MemMachine projects (first time only)
npm run memory:init

# Start both frontend and backend
npm run dev:all
```

Open **http://localhost:3000** in your browser.

---

## Installation

### Full Installation Steps

```bash
# Clone the repository
git clone https://github.com/muddysheep/SousChef.git
cd SousChef

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your API keys (see Configuration section)

# Start MemMachine (Docker required)
docker run -d -p 8080:8080 --name memmachine memmachine/memmachine:latest

# Initialize memory projects
npm run memory:init

# Start development servers
npm run dev:all
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite frontend dev server (port 3000) |
| `npm run dev:server` | Start Express API server (port 3001) |
| `npm run dev:all` | Run both frontend and API concurrently |
| `npm run build` | Production build |
| `npm run memory:init` | Initialize MemMachine memory projects |

---

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# MemMachine Server
MEMMACHINE_URL=http://localhost:8080

# Anthropic Claude API (required for AI chat)
ANTHROPIC_API_KEY=sk-ant-...

# OpenAI API (required for embeddings/vector search)
OPENAI_API_KEY=sk-...
```

### Demo Credentials

For testing without full setup:

| Role | Email | Password |
|------|-------|----------|
| Student | `student@ice.edu` | `demo2024` |
| Faculty | `faculty@ice.edu` | `demo2024` |

---

## Usage

### Student View

1. Log in with student credentials
2. Browse courses and lessons in the sidebar
3. Click the "Sous" button to open the AI assistant
4. Chat naturally about culinary topics - Sous remembers your conversations!

### Faculty View

1. Log in with faculty credentials
2. View the analytics dashboard
3. Use natural language queries like:
   - "What topics are students struggling with?"
   - "Show me student progress in knife skills"
   - "Which lessons have the lowest completion rates?"

---

## Architecture

```
SousChef/
├── App.tsx                    # Main app with auth routing
├── components/
│   ├── StudentView.tsx        # Student dashboard + AI chat
│   └── FacultyDashboard.tsx   # Faculty analytics interface
├── ice-memmachine-complete/
│   ├── services/
│   │   ├── memMachineService.ts   # MemMachine API client
│   │   ├── chatService.ts         # Student chat with memory
│   │   └── insightsService.ts     # Faculty analytics
│   ├── hooks/
│   │   └── useICE.ts              # React hooks (useChat, useInsights)
│   └── api/
│       └── routes/index.ts        # Express API routes
├── types.ts                   # TypeScript interfaces
├── constants.ts               # Mock data & system prompts
└── server.ts                  # Express backend server
```

### Memory Architecture

Three MemMachine projects power the memory system:

1. **student-conversations** - Per-student episodic + semantic memory
2. **curriculum-{courseId}** - Course content as searchable knowledge
3. **analytics-aggregate** - Anonymized question patterns for faculty

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS
- **Backend**: Express.js, Node.js
- **AI**: Claude API (Anthropic), OpenAI Embeddings
- **Memory**: [MemMachine](https://github.com/MemMachine/MemMachine)
- **Charts**: Recharts

---

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License with an **attribution requirement**.

See [LICENSE](LICENSE) for details.

**Attribution Required**: Any use, modification, or distribution must include visible attribution to the original author.

---

## Credits

Created by [@muddysheep](https://github.com/muddysheep)

Powered by [MemMachine](https://github.com/MemMachine/MemMachine) for persistent AI memory.

---

<p align="center">
  <sub>Built with love for culinary education</sub>
</p>
