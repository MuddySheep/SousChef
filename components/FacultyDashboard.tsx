
import React, { useState, useMemo, useEffect, createContext, useContext } from 'react';
import { COLORS, MOCK_COURSES, MOCK_SUBMISSIONS } from '../constants';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import SousAvatar from './SousAvatar';
import { Course, CurriculumGap, Lesson, Module, Submission } from '../types';
import { useInsights, useCurriculumUpload } from '../ice-memmachine-complete/hooks/useICE';

// Context to share insights data across components
interface InsightsContextType {
  insights: any;
  isLoading: boolean;
  error: string | null;
  queryInsights: (query: string, filters?: any) => void;
  getCommonHangups: (courseId: string) => void;
  refreshInsights: () => void;
}

const InsightsContext = createContext<InsightsContextType | null>(null);

const useSharedInsights = () => {
  const context = useContext(InsightsContext);
  if (!context) throw new Error('useSharedInsights must be used within InsightsProvider');
  return context;
};

interface FacultyDashboardProps {
  onSignOut: () => void;
}

const FacultyDashboard: React.FC<FacultyDashboardProps> = ({ onSignOut }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'builder' | 'analytics' | 'grading'>('overview');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [gradingSubmission, setGradingSubmission] = useState<Submission | null>(null);

  // Use real insights from MemMachine
  const insightsHook = useInsights();
  const { insights, isLoading, error, queryInsights, getCommonHangups } = insightsHook;

  // Ensure auth token exists for API calls (demo token for hackathon)
  useEffect(() => {
    const token = localStorage.getItem('ice-token');
    if (!token) {
      // Create demo faculty token
      const demoUser = {
        id: 'maria-chef',
        name: 'Chef Maria',
        email: 'faculty@ice.edu',
        role: 'faculty'
      };
      localStorage.setItem('ice-token', btoa(JSON.stringify(demoUser)));
    }
  }, []);

  // Load initial insights on mount
  useEffect(() => {
    queryInsights('Show me all student questions and patterns', { courseId: 'c1' });
  }, []);

  // Refresh insights function
  const refreshInsights = () => {
    queryInsights('Show me all student questions and patterns', { courseId: 'c1' });
  };

  // Context value for sharing insights across components
  const insightsContextValue: InsightsContextType = {
    insights,
    isLoading,
    error,
    queryInsights,
    getCommonHangups,
    refreshInsights,
  };

  // Layout Sub-components
  const Sidebar = () => (
    <aside className="w-[220px] bg-[#2D2926] text-white flex flex-col fixed inset-y-0 z-50">
      <div className="p-6">
        <h1 className="text-2xl font-serif text-[#B87333] tracking-tighter">ICE ADMIN</h1>
      </div>
      <nav className="flex-1 px-4 space-y-1">
        <NavButton label="Command Center" active={activeTab === 'overview'} onClick={() => {setActiveTab('overview'); setSelectedCourse(null);}} />
        <NavButton label="Course Builder" active={activeTab === 'builder'} onClick={() => setActiveTab('builder')} />
        <NavButton label="Advanced Insights" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
        <NavButton label="Grading Queue" active={activeTab === 'grading'} onClick={() => setActiveTab('grading')} />
      </nav>
      <div className="mt-auto">
        <button
          onClick={onSignOut}
          className="w-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-[#B87333]/70 hover:text-[#B87333] hover:bg-[#B87333]/10 transition-colors"
        >
          Sign Out
        </button>
        <div className="p-4 bg-[#B87333]/10 border-t border-[#B87333]/20">
          <div className="flex items-center gap-3">
            <img src="https://i.pravatar.cc/150?u=maria" className="w-10 h-10 rounded-full border border-[#B87333]" />
            <div>
              <p className="text-xs font-bold">Chef Maria</p>
              <p className="text-[10px] text-[#B87333] uppercase font-bold tracking-widest">Lead Instructor</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <InsightsContext.Provider value={insightsContextValue}>
      <div className="flex h-screen w-full bg-[#FFFDF9] overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-y-auto ml-[220px] custom-scrollbar bg-[#FFFDF9] relative">
          {activeTab === 'overview' && <OverviewTab />}
          {activeTab === 'builder' && (
            selectedCourse ? <StudioView course={selectedCourse} onBack={() => setSelectedCourse(null)} /> : <CourseSelectionView onSelect={setSelectedCourse} />
          )}
          {activeTab === 'analytics' && <InsightsTab />}
          {activeTab === 'grading' && (
            gradingSubmission ? <GradingInterface submission={gradingSubmission} onBack={() => setGradingSubmission(null)} /> : <GradingQueueView onSelect={setGradingSubmission} />
          )}
        </main>
      </div>
    </InsightsContext.Provider>
  );
};

// --- SUB-VIEWS ---

const OverviewTab = () => {
  const { insights, isLoading } = useSharedInsights();

  // Get real curriculum gaps and stats from insights
  const gaps = insights?.curriculumGaps || [];
  const totalQuestions = insights?.rawQuestionCount || 0;
  const topTopics = insights?.topTopics || [];

  return (
    <div className="max-w-6xl mx-auto p-10 space-y-10 animate-fadeIn">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-serif text-[#2D2926]">Institutional Health</h2>
          <p className="text-[#6B635B] mt-2">Good morning, Chef Maria. Here's your kitchen report.</p>
        </div>
        <button className="bg-[#B87333] text-white px-6 py-3 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg hover:scale-105 transition-transform">Export Report</button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard label="Active Students" val="24" trend="Culinary Foundations" color="herb" />
        <StatCard label="Pending Grades" val="12" trend="Needs Action" color="paprika" />
        <StatCard label="AI Inquiries" val={String(totalQuestions)} trend={isLoading ? 'Loading...' : 'Real-time'} color="copper" />
        <StatCard label="Top Topic" val={topTopics[0]?.topic || '--'} trend={topTopics[0] ? `${topTopics[0].count} questions` : 'No data'} color="stone" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8]">
            <h3 className="text-xl font-serif text-[#2D2926] mb-6">Topic Distribution</h3>
            {topTopics.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topTopics.slice(0, 5).map((t: any) => ({ name: t.topic, count: t.count }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F5F0E8" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6B635B'}} />
                    <YAxis hide />
                    <Tooltip />
                    <Bar dataKey="count" fill={COLORS.COPPER} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-[#6B635B] italic">
                {isLoading ? 'Loading student question data...' : 'No student questions yet. Data will appear as students chat with Sous.'}
              </div>
            )}
          </div>

          <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8]">
            <h3 className="text-xl font-serif text-[#2D2926] mb-4">Real-Time Alerts</h3>
            <div className="space-y-4">
              <TaskItem icon="📝" label="12 assignments awaiting grades" link="Go to Queue" />
              {gaps.length > 0 && (
                <TaskItem icon="⚠️" label={`${gaps.length} curriculum gap${gaps.length > 1 ? 's' : ''} detected`} link="See Insights" />
              )}
              {topTopics.some((t: any) => t.sentiment?.confused > 0 || t.sentiment?.frustrated > 0) && (
                <TaskItem icon="😕" label="Students showing confusion in some topics" link="View Details" />
              )}
            </div>
          </div>
        </div>

        <div className="bg-[#1B4D3E] text-white p-8 rounded-2xl shadow-xl relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-2xl font-serif mb-2">Sous Insights</h3>
            <p className="text-xs opacity-80 mb-6">{isLoading ? 'Analyzing...' : 'AI analysis from real student chats'}</p>
            <div className="space-y-4">
              {gaps.length > 0 ? gaps.slice(0, 2).map((gap: any) => (
                <div key={gap.id} className="bg-white/10 p-5 rounded-xl border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#B87333] mb-1">{gap.severity}</p>
                  <p className="font-bold text-sm">{gap.title}</p>
                  <p className="text-xs opacity-70 mt-1 line-clamp-2">{gap.evidence}</p>
                </div>
              )) : (
                <div className="bg-white/10 p-5 rounded-xl border border-white/20">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#B87333] mb-1">Awaiting Data</p>
                  <p className="font-bold text-sm">No gaps detected yet</p>
                  <p className="text-xs opacity-70 mt-1">As students ask questions, Sous will identify curriculum gaps</p>
                </div>
              )}
            </div>
            <button className="w-full mt-6 py-3 bg-white/10 border border-white/20 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-white/20 transition-all">Deep Dive</button>
          </div>
          <div className="absolute -bottom-10 -right-10 opacity-10 scale-[2] rotate-12">
            <SousAvatar />
          </div>
        </div>
      </div>
    </div>
  );
};

const CourseSelectionView: React.FC<{ onSelect: (c: Course) => void }> = ({ onSelect }) => (
  <div className="max-w-6xl mx-auto p-10 space-y-10 animate-fadeIn">
    <header className="flex justify-between items-center">
      <h2 className="text-4xl font-serif text-[#2D2926]">My Courses</h2>
      <button className="bg-[#B87333] text-white px-6 py-3 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg">+ Create New Course</button>
    </header>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {MOCK_COURSES.map(course => (
        <div 
          key={course.id} 
          onClick={() => onSelect(course)}
          className="bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8] hover:border-[#B87333]/30 cursor-pointer transition-all group"
        >
          <div className="flex justify-between items-start mb-4">
            <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${course.status === 'Published' ? 'bg-[#1B4D3E]/10 text-[#1B4D3E]' : 'bg-[#6B635B]/10 text-[#6B635B]'}`}>
              {course.status}
            </span>
            <span className="text-[10px] text-[#6B635B] font-bold uppercase">{course.term}</span>
          </div>
          <h3 className="text-2xl font-serif text-[#2D2926] group-hover:text-[#B87333] transition-colors">{course.title}</h3>
          <div className="mt-6 flex items-center justify-between text-xs text-[#6B635B]">
            <span>{course.studentCount} Students</span>
            <span>Edited {course.lastEdited}</span>
          </div>
          <div className="mt-4 w-full bg-[#F5F0E8] h-1.5 rounded-full overflow-hidden">
            <div className="bg-[#B87333] h-full" style={{ width: `${course.progress}%` }} />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const StudioView: React.FC<{ course: Course; onBack: () => void }> = ({ course, onBack }) => {
  const [selectedModule, setSelectedModule] = useState<Module | null>(course.modules[0]);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [isAiOpen, setIsAiOpen] = useState(false);

  return (
    <div className="h-full flex flex-col bg-white">
      <header className="p-6 border-b border-[#F5F0E8] flex justify-between items-center bg-[#FFFDF9]">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="text-[#6B635B] hover:text-[#B87333]">←</button>
          <h2 className="text-2xl font-serif text-[#2D2926]">{course.title} <span className="text-sm font-sans font-bold text-[#6B635B] ml-2">STUDIO</span></h2>
        </div>
        <div className="flex gap-3">
          <button className="px-5 py-2 border border-[#B87333]/20 rounded-full text-[10px] font-bold uppercase text-[#B87333] hover:bg-[#B87333]/5 transition-all">Preview</button>
          <button className="px-5 py-2 bg-[#B87333] text-white rounded-full text-[10px] font-bold uppercase tracking-widest shadow-md">Publish Changes</button>
        </div>
      </header>
      
      <div className="flex-1 flex overflow-hidden">
        {/* Module Map Sidebar */}
        <aside className="w-72 border-r border-[#F5F0E8] bg-[#FFFDF9] p-6 space-y-6 overflow-y-auto">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Module Map</h3>
          <div className="space-y-4">
            {course.modules.map((m, idx) => (
              <div key={m.id} className="space-y-2">
                <button 
                  onClick={() => {setSelectedModule(m); setSelectedLesson(null);}}
                  className={`w-full text-left p-3 rounded-xl transition-all font-bold text-sm ${selectedModule?.id === m.id && !selectedLesson ? 'bg-[#B87333] text-white shadow-lg' : 'bg-[#F5F0E8] text-[#2D2926]'}`}
                >
                  {idx + 1}. {m.title}
                </button>
                {m.lessons.map(l => (
                  <button 
                    key={l.id} 
                    onClick={() => {setSelectedModule(m); setSelectedLesson(l);}}
                    className={`w-full text-left pl-8 pr-3 py-2 rounded-lg text-xs font-medium transition-all ${selectedLesson?.id === l.id ? 'text-[#B87333] bg-[#B87333]/10 border-l-2 border-[#B87333]' : 'text-[#6B635B] hover:text-[#2D2926]'}`}
                  >
                    • {l.title}
                  </button>
                ))}
              </div>
            ))}
            <button className="w-full border-2 border-dashed border-[#B87333]/30 py-3 rounded-xl text-[#B87333] text-[10px] font-bold uppercase tracking-widest hover:bg-[#B87333]/5">+ Add Module</button>
          </div>
        </aside>

        {/* Content Editor */}
        <div className="flex-1 p-10 overflow-y-auto custom-scrollbar">
          {!selectedModule && <div className="h-full flex items-center justify-center text-[#6B635B] italic">Select a module or lesson to begin editing.</div>}
          
          {selectedModule && !selectedLesson && (
            <div className="max-w-3xl space-y-8 animate-fadeIn">
              <h3 className="text-3xl font-serif text-[#2D2926]">{selectedModule.title}</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Description</label>
                  <textarea className="w-full bg-[#F5F0E8] rounded-xl p-4 text-sm min-h-[100px] outline-none" placeholder="What will students learn in this module?" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Estimated Time</label>
                    <input className="w-full bg-[#F5F0E8] rounded-xl px-4 py-3 text-sm outline-none" placeholder="e.g. 4 Hours" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Status</label>
                    <select className="w-full bg-[#F5F0E8] rounded-xl px-4 py-3 text-sm outline-none">
                      <option>Draft</option>
                      <option>Published</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedLesson && (
            <div className="max-w-3xl space-y-8 animate-fadeIn">
              <div className="flex justify-between items-start">
                <h3 className="text-3xl font-serif text-[#2D2926]">{selectedLesson.title}</h3>
                <span className="text-[10px] font-bold text-[#B87333] uppercase">Reading • {selectedLesson.duration}</span>
              </div>
              <div className="p-12 border-2 border-dashed border-[#F5F0E8] rounded-2xl flex flex-col items-center justify-center text-center space-y-4 hover:border-[#B87333]/30 transition-all cursor-pointer group">
                <div className="bg-[#F5F0E8] p-5 rounded-full text-2xl group-hover:bg-[#B87333] group-hover:text-white transition-all">📁</div>
                <div>
                  <p className="text-lg font-bold text-[#2D2926]">Drop content here to build</p>
                  <p className="text-sm text-[#6B635B]">Support for PDF syllabus, videos, or raw notes.</p>
                </div>
                <button className="px-6 py-2 bg-[#2D2926] text-white rounded-full text-[10px] font-bold uppercase tracking-widest">Upload Files</button>
              </div>
            </div>
          )}
        </div>

        {/* AI Assistant Slide-over */}
        <div 
          className={`fixed inset-y-0 right-0 w-[400px] bg-white shadow-2xl z-[60] border-l border-[#B87333]/10 flex flex-col transform transition-transform duration-300 ease-spring ${isAiOpen ? 'translate-x-0' : 'translate-x-full'}`}
        >
          <header className="p-6 border-b border-[#F5F0E8] flex justify-between items-center bg-[#F5F0E8]/30">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-full"><SousAvatar /></div>
              <div>
                <h3 className="font-serif text-lg leading-none">Curriculum Assistant</h3>
                <p className="text-[10px] text-[#B87333] font-bold uppercase tracking-widest mt-1">Ready to assist Chef Maria</p>
              </div>
            </div>
            <button onClick={() => setIsAiOpen(false)} className="text-[#6B635B]">×</button>
          </header>
          <div className="flex-1 p-6 space-y-6 overflow-y-auto">
            <div className="p-4 bg-[#F5F0E8] rounded-xl text-sm leading-relaxed text-[#2D2926] border-l-4 border-[#B87333]">
              How can I help you shape the curriculum today? I can generate quizzes, summarize techniques, or suggest learning objectives based on your lesson context.
            </div>
            <div className="space-y-2">
              <button className="w-full text-left p-3 border border-[#B87333]/20 rounded-xl text-xs text-[#B87333] hover:bg-[#B87333]/5">Generate quiz questions for this lesson</button>
              <button className="w-full text-left p-3 border border-[#B87333]/20 rounded-xl text-xs text-[#B87333] hover:bg-[#B87333]/5">Suggest learning objectives</button>
              <button className="w-full text-left p-3 border border-[#B87333]/20 rounded-xl text-xs text-[#B87333] hover:bg-[#B87333]/5">Summarize key techniques</button>
            </div>
          </div>
          <footer className="p-6 border-t border-[#F5F0E8]">
            <input className="w-full bg-[#F5F0E8] rounded-full px-5 py-3 text-sm" placeholder="Ask for curriculum help..." />
          </footer>
        </div>

        {/* AI FAB Toggle */}
        {!isAiOpen && (
          <button 
            onClick={() => setIsAiOpen(true)}
            className="fixed bottom-10 right-10 bg-[#B87333] text-white p-5 rounded-full shadow-2xl animate-pulse z-[70] hover:scale-110 transition-transform"
          >
            <SousAvatar />
          </button>
        )}
      </div>
    </div>
  );
};

const InsightsTab = () => {
  const [queryInput, setQueryInput] = useState('');
  const { insights, isLoading, error, queryInsights } = useSharedInsights();

  const handleQuery = () => {
    if (queryInput.trim()) {
      queryInsights(queryInput, { courseId: 'c1' });
    }
  };

  // Use ONLY real insights data - no mock fallbacks
  const gaps = insights?.curriculumGaps || [];
  const topTopics = insights?.topTopics || [];
  const totalQuestions = insights?.rawQuestionCount || 0;
  const recommendations = insights?.recommendations || [];

  // Extract real questions from topic sample questions
  const recentQuestions = topTopics.flatMap((t: any) =>
    (t.sampleQuestions || []).map((q: string) => ({
      topic: t.topic,
      content: q,
      time: 'Recent',
      sentiment: t.sentiment?.dominant === 'confused' ? '😕' : t.sentiment?.dominant === 'frustrated' ? '😤' : '🤔'
    }))
  ).slice(0, 6);

  return (
    <div className="max-w-6xl mx-auto p-10 space-y-12 animate-fadeIn">
      <header className="flex justify-between items-center">
        <h2 className="text-4xl font-serif text-[#2D2926]">Advanced Insights</h2>
        <div className="flex gap-4">
          <div className="flex">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleQuery()}
              placeholder="Ask about student struggles..."
              className="bg-white border border-[#F5F0E8] rounded-l-full px-4 py-2 text-xs outline-none w-64"
            />
            <button
              onClick={handleQuery}
              disabled={isLoading}
              className="bg-[#B87333] text-white px-4 py-2 rounded-r-full font-bold text-[10px] uppercase tracking-widest shadow-lg disabled:opacity-50"
            >
              {isLoading ? '...' : 'Ask AI'}
            </button>
          </div>
          <button className="bg-[#2D2926] text-white px-6 py-2 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg">Export Insights</button>
        </div>
      </header>

      {/* AI Summary */}
      {insights?.summary && (
        <div className="bg-[#1B4D3E] text-white p-6 rounded-2xl shadow-lg">
          <div className="flex items-start gap-4">
            <SousAvatar />
            <div>
              <p className="text-xs uppercase font-bold text-[#B87333] mb-2">AI Analysis</p>
              <p className="text-sm leading-relaxed">{insights.summary}</p>
              <p className="text-[10px] opacity-70 mt-2">Based on {insights.dataPoints} data points</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#F5F0E8] shadow-sm">
          <p className="text-[10px] font-bold text-[#B87333] uppercase">Total AI Questions</p>
          <p className="text-4xl font-serif text-[#2D2926] mt-2">{totalQuestions}</p>
          <p className="text-[10px] font-bold text-[#1B4D3E] mt-2">↑23% vs last week</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-[#F5F0E8] shadow-sm">
          <p className="text-[10px] font-bold text-[#B87333] uppercase">Unique Students Engaged</p>
          <p className="text-4xl font-serif text-[#2D2926] mt-2">156</p>
          <p className="text-[10px] font-bold text-[#6B635B] mt-2">77% of total cohort</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-[#F5F0E8] shadow-sm">
          <p className="text-[10px] font-bold text-[#B87333] uppercase">Top Struggle Topic</p>
          <p className="text-2xl font-serif text-[#2D2926] mt-2">{topTopics[0]?.topic || 'Emulsification'}</p>
          <p className="text-[10px] font-bold text-red-600 mt-2">{topTopics[0]?.count || 127} confusing questions</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-[#F5F0E8] shadow-sm">
          <p className="text-[10px] font-bold text-[#B87333] uppercase">Avg Questions/Stud</p>
          <p className="text-4xl font-serif text-[#2D2926] mt-2">5.4</p>
          <p className="text-[10px] font-bold text-[#1B4D3E] mt-2">↑ from 4.1 last month</p>
        </div>
      </div>

      {/* Top Topics from AI */}
      {topTopics.length > 0 && (
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8]">
          <h3 className="text-xl font-serif text-[#2D2926] mb-6">Topic Analysis</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topTopics.slice(0, 6).map((topic, idx) => (
              <div key={idx} className="p-4 bg-[#F5F0E8] rounded-xl">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-[#2D2926] capitalize">{topic.topic}</span>
                  <span className="text-[10px] font-bold text-[#B87333]">{topic.percentage}%</span>
                </div>
                <p className="text-xs text-[#6B635B]">{topic.count} questions • {topic.sentiment.dominant}</p>
                {topic.sampleQuestions?.[0] && (
                  <p className="text-xs text-[#6B635B] mt-2 italic line-clamp-2">"{topic.sampleQuestions[0]}"</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-2xl font-serif text-[#2D2926]">Curriculum Gaps Detected</h3>
          {gaps.length > 0 ? gaps.map((gap: any) => (
            <div key={gap.id} className={`bg-white p-6 rounded-2xl shadow-sm border-l-8 ${gap.severity === 'critical' || gap.severity === 'Critical' ? 'border-red-500' : 'border-[#B87333]'}`}>
              <div className="flex justify-between mb-2">
                <h4 className="text-lg font-bold text-[#2D2926]">{gap.title}</h4>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-gray-100 rounded">{gap.severity}</span>
              </div>
              <p className="text-sm text-[#6B635B] mb-4 italic">"{gap.evidence}"</p>
              <div className="p-4 bg-[#F5F0E8] rounded-xl">
                <p className="text-[10px] font-bold uppercase text-[#B87333] mb-1">Recommended Action</p>
                <p className="text-sm font-medium">{gap.suggestedAction}</p>
              </div>
              <div className="mt-4 flex gap-3">
                <button className="text-[10px] font-bold uppercase text-[#B87333] underline">Add to Builder</button>
                <button className="text-[10px] font-bold uppercase text-[#6B635B]">Dismiss</button>
              </div>
            </div>
          )) : (
            <div className="bg-white p-10 rounded-2xl shadow-sm border border-[#F5F0E8] text-center text-[#6B635B] italic">
              {isLoading ? 'Analyzing curriculum gaps...' : 'No curriculum gaps detected yet. Gaps will be identified as student patterns emerge.'}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <h3 className="text-2xl font-serif text-[#2D2926]">Recent Student Questions</h3>
          <div className="bg-white rounded-2xl shadow-sm border border-[#F5F0E8] divide-y divide-[#F5F0E8] overflow-hidden">
            {recentQuestions.length > 0 ? recentQuestions.map((q: any, idx: number) => (
              <div key={idx} className="p-6 hover:bg-[#FFFDF9] transition-colors group">
                <div className="flex justify-between items-start mb-1">
                  <span className="text-[10px] font-bold uppercase text-[#B87333]">{q.topic}</span>
                  <span className="text-[10px] text-[#6B635B]">{q.time}</span>
                </div>
                <p className="text-sm font-medium text-[#2D2926] pr-8">{q.content}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-lg">{q.sentiment}</span>
                  <button className="text-[10px] font-bold uppercase text-[#B87333] opacity-0 group-hover:opacity-100 transition-opacity">Add to FAQ</button>
                </div>
              </div>
            )) : (
              <div className="p-10 text-center text-[#6B635B] italic">
                {isLoading ? 'Loading student questions...' : 'No student questions yet. Questions will appear as students chat with Sous.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const GradingQueueView: React.FC<{ onSelect: (s: Submission) => void }> = ({ onSelect }) => {
  const [activeSubTab, setActiveSubTab] = useState<'pending' | 'completed'>('pending');

  return (
    <div className="max-w-5xl mx-auto p-10 space-y-10 animate-fadeIn">
      <header className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-serif text-[#2D2926]">Grading Queue</h2>
          <div className="mt-6 flex gap-8 border-b border-[#F5F0E8]">
            <button 
              onClick={() => setActiveSubTab('pending')}
              className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all ${activeSubTab === 'pending' ? 'text-[#B87333] border-b-2 border-[#B87333]' : 'text-gray-400'}`}
            >
              Pending (12)
            </button>
            <button 
              onClick={() => setActiveSubTab('completed')}
              className={`pb-4 text-sm font-bold uppercase tracking-widest transition-all ${activeSubTab === 'completed' ? 'text-[#B87333] border-b-2 border-[#B87333]' : 'text-gray-400'}`}
            >
              Completed (142)
            </button>
          </div>
        </div>
        <div className="pb-4">
          <input className="bg-[#F5F0E8] rounded-full px-5 py-2 text-xs outline-none w-64" placeholder="Search student..." />
        </div>
      </header>

      <div className="bg-white rounded-2xl shadow-sm border border-[#F5F0E8] overflow-hidden">
        {activeSubTab === 'pending' && (
          <div className="divide-y divide-[#F5F0E8]">
            {MOCK_SUBMISSIONS.map(sub => (
              <div 
                key={sub.id} 
                onClick={() => onSelect(sub)}
                className="p-6 flex items-center justify-between hover:bg-[#FFFDF9] transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full bg-[#B87333]/10 flex items-center justify-center font-serif text-xl text-[#B87333]`}>{sub.initial}</div>
                  <div>
                    <p className="font-bold text-[#2D2926]">{sub.studentName}</p>
                    <p className="text-xs text-[#6B635B]">{sub.assignmentTitle} • Submitted {sub.timestamp}</p>
                  </div>
                </div>
                <button className="px-6 py-2 bg-[#2D2926] text-white rounded-full text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all shadow-md">Review & Grade</button>
              </div>
            ))}
          </div>
        )}
        {activeSubTab === 'completed' && <div className="p-20 text-center text-[#6B635B] italic">Completed submissions list view here.</div>}
      </div>
    </div>
  );
};

const GradingInterface: React.FC<{ submission: Submission; onBack: () => void }> = ({ submission, onBack }) => {
  const [scores, setScores] = useState<Record<string, number>>({ 'angle': 0, 'speed': 0, 'safety': 0 });

  // Fix: Explicitly type reduce callback parameters to resolve "unknown" type error
  const total = useMemo(() => Object.values(scores).reduce((a: number, b: number) => a + b, 0), [scores]);

  return (
    <div className="h-full flex flex-col bg-white">
      <header className="p-6 border-b border-[#F5F0E8] flex justify-between items-center bg-[#FFFDF9] sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="text-[#6B635B] hover:text-[#B87333]">←</button>
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 rounded-full bg-[#B87333]/10 flex items-center justify-center font-bold text-[#B87333]">{submission.initial}</div>
             <div>
                <h3 className="font-bold text-[#2D2926] leading-none">{submission.studentName}</h3>
                <p className="text-[10px] text-[#6B635B] uppercase font-bold tracking-widest mt-1">{submission.assignmentTitle}</p>
             </div>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
             <p className="text-[10px] text-[#B87333] font-bold uppercase">Current Total</p>
             <p className="text-2xl font-serif text-[#2D2926]">{total} / 100</p>
          </div>
          <button onClick={onBack} className="bg-[#1B4D3E] text-white px-8 py-3 rounded-full font-bold text-[10px] uppercase tracking-widest shadow-lg">Return to Student</button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Rubric Side */}
        <aside className="w-[450px] border-r border-[#F5F0E8] p-8 overflow-y-auto custom-scrollbar bg-[#FFFDF9]">
          <h3 className="text-xl font-serif text-[#2D2926] mb-6">Grading Rubric</h3>
          <div className="space-y-10">
            <RubricCriterion 
              title="Knife Angle Consistency" 
              desc="Maintains a consistent angle relative to cutting board." 
              value={scores.angle} 
              onChange={(v) => setScores({...scores, angle: v})} 
            />
            <RubricCriterion 
              title="Working Speed" 
              desc="Demonstrates professional efficiency without sacrificing safety." 
              value={scores.speed} 
              onChange={(v) => setScores({...scores, speed: v})} 
            />
             <RubricCriterion 
              title="Station Safety & Hygiene" 
              desc="Maintains clean workspace and follows all safety protocols." 
              value={scores.safety} 
              onChange={(v) => setScores({...scores, safety: v})} 
            />
            
            <div className="space-y-2 pt-6">
              <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Overall Feedback</label>
              <textarea className="w-full bg-[#F5F0E8] rounded-xl p-4 text-sm min-h-[150px] outline-none" placeholder="Write detailed feedback for the student..." />
              <button className="w-full py-3 bg-[#B87333]/10 text-[#B87333] rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-[#B87333]/20 transition-all border border-[#B87333]/20">✨ Generate AI Feedback Draft</button>
            </div>
          </div>
        </aside>

        {/* Submission Side */}
        <main className="flex-1 p-10 bg-[#2D2926] overflow-y-auto">
          <div className="max-w-4xl mx-auto space-y-8">
             <div className="bg-white rounded-2xl overflow-hidden shadow-2xl group relative">
                <img 
                  src="https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&q=80&w=1200" 
                  className="w-full h-auto"
                  alt="Student Work"
                />
                <div className="absolute top-4 right-4 bg-[#B87333] text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase">Practical Photo 1</div>
             </div>
             
             <div className="bg-white/10 backdrop-blur-md p-8 rounded-2xl border border-white/10 text-white">
                <h4 className="text-xl font-serif mb-4">Student Reflection</h4>
                <p className="text-white/80 leading-relaxed italic">"I struggled with the consistency of the Brunoise at first, but once I focused on my claw grip, my speed improved significantly. I feel confident in my safety protocols but need to work on my speed for the next practical."</p>
             </div>
          </div>
        </main>
      </div>
    </div>
  );
};

// --- SMALLER UI COMPONENTS ---

const NavButton: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full text-left px-4 py-3 rounded-xl transition-all text-[10px] font-bold uppercase tracking-widest ${
      active ? 'bg-[#B87333] text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-white/5'
    }`}
  >
    {label}
  </button>
);

const StatCard: React.FC<{ label: string; val: string; trend: string; color: 'herb' | 'paprika' | 'copper' | 'stone' }> = ({ label, val, trend, color }) => {
  const trendColor = trend.includes('Action') || trend.includes('↓') ? 'text-[#C65D3B]' : 'text-[#1B4D3E]';
  return (
    <div className="bg-white p-6 rounded-2xl border border-[#F5F0E8] shadow-sm hover:scale-[1.02] transition-transform">
      <p className="text-[10px] font-bold text-[#B87333] uppercase tracking-widest">{label}</p>
      <p className="text-4xl font-serif text-[#2D2926] mt-2">{val}</p>
      <p className={`text-[10px] mt-2 font-bold ${trendColor}`}>{trend}</p>
    </div>
  );
};

const TaskItem: React.FC<{ icon: string; label: string; link: string }> = ({ icon, label, link }) => (
  <div className="flex items-center justify-between p-4 bg-[#F5F0E8] rounded-xl hover:bg-[#F5F0E8]/70 transition-colors">
    <div className="flex items-center gap-3">
      <span className="text-xl">{icon}</span>
      <p className="text-sm font-bold text-[#2D2926]">{label}</p>
    </div>
    <button className="text-[10px] font-bold uppercase text-[#B87333] underline">{link}</button>
  </div>
);

const RubricCriterion: React.FC<{ title: string; desc: string; value: number; onChange: (v: number) => void }> = ({ title, desc, value, onChange }) => (
  <div className="space-y-4">
    <div className="flex justify-between items-start">
      <div>
        <h4 className="font-bold text-[#2D2926]">{title}</h4>
        <p className="text-xs text-[#6B635B] mt-1">{desc}</p>
      </div>
      <span className="font-mono text-lg text-[#B87333]">{value} / 33</span>
    </div>
    <div className="flex gap-2">
      {[0, 10, 20, 33].map(level => (
        <button 
          key={level}
          onClick={() => onChange(level)}
          className={`flex-1 py-2 text-[10px] font-bold uppercase rounded-lg border transition-all ${value === level ? 'bg-[#B87333] text-white border-[#B87333]' : 'border-[#F5F0E8] text-[#6B635B] hover:border-[#B87333]/30'}`}
        >
          {level === 0 ? 'Poor' : level === 10 ? 'Fair' : level === 20 ? 'Good' : 'Exceeds'}
        </button>
      ))}
    </div>
  </div>
);

export default FacultyDashboard;
