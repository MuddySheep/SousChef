
import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { COLORS, MOCK_COURSE, MOCK_ASSIGNMENTS } from '../constants';
import { Lesson, Message } from '../types';
import SousAvatar from './SousAvatar';
import { useChat } from '../ice-memmachine-complete/hooks/useICE';

interface StudentViewProps {
  onSignOut: () => void;
}

const StudentView: React.FC<StudentViewProps> = ({ onSignOut }) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'course' | 'lesson' | 'grades'>('dashboard');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(MOCK_COURSE.modules[1].lessons[1]);
  const [input, setInput] = useState('');
  const [isSousOpen, setIsSousOpen] = useState(false);
  const [isChatMaximized, setIsChatMaximized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get the current module for context
  const currentModule = MOCK_COURSE.modules.find(m =>
    m.lessons.some(l => l.id === activeLesson?.id)
  );

  // Use the MemMachine-integrated chat hook
  const {
    messages,
    isLoading,
    isStreaming,
    lastContextUsed,
    sendMessage: sendChatMessage,
    clearMessages
  } = useChat({
    courseId: MOCK_COURSE.id,
    lessonId: activeLesson?.id,
    lessonTitle: activeLesson?.title,
    moduleId: currentModule?.id,
    moduleTitle: currentModule?.title,
  });

  // Ensure auth token exists for API calls (demo token for hackathon)
  useEffect(() => {
    const token = localStorage.getItem('ice-token');
    if (!token) {
      // Create demo student token
      const demoUser = {
        id: 'jordan-chen',
        name: 'Jordan Chen',
        email: 'student@ice.edu',
        role: 'student'
      };
      localStorage.setItem('ice-token', btoa(JSON.stringify(demoUser)));
    }
  }, []);

  const handleSend = async (text: string = input) => {
    if (!text.trim()) return;
    setInput('');
    setIsSousOpen(true);
    await sendChatMessage(text);
  };

  return (
    <div className="flex h-screen w-full bg-[#FFFDF9] overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-[#F5F0E8] border-r border-[#B87333]/10 flex flex-col p-6">
        <div className="mb-10">
          <h1 className="text-2xl font-serif text-[#B87333] tracking-tighter">ICE LMS</h1>
        </div>
        <nav className="flex-1 space-y-2">
          <NavItem icon="🏠" label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavItem icon="📖" label="My Course" active={activeTab === 'course'} onClick={() => setActiveTab('course')} />
          <NavItem icon="💯" label="Grades" active={activeTab === 'grades'} onClick={() => setActiveTab('grades')} />
          <NavItem icon="📚" label="Resources" active={false} onClick={() => {}} />
        </nav>
        <div className="mt-auto space-y-3">
          <button
            onClick={onSignOut}
            className="w-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-[#6B635B] hover:text-[#2D2926] hover:bg-white rounded-lg transition-colors"
          >
            Sign Out
          </button>
          <div className="p-4 bg-white rounded-xl shadow-sm border border-[#B87333]/10">
            <div className="flex items-center gap-3">
              <img src="https://i.pravatar.cc/150?u=jordan" className="w-10 h-10 rounded-full border border-[#B87333]" />
              <div>
                <p className="text-sm font-bold text-[#2D2926]">Jordan Chen</p>
                <p className="text-[10px] text-[#6B635B] uppercase font-bold tracking-widest">Student</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto custom-scrollbar p-10 relative bg-[#FFFDF9]">
        {activeTab === 'dashboard' && (
          <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn">
            <header>
              <h2 className="text-3xl font-serif text-[#2D2926]">Welcome back, Chef Jordan</h2>
              <p className="text-[#6B635B] mt-2">You've mastered 47% of Culinary Foundations. Keep pushing.</p>
            </header>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8] hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-xl font-serif text-[#2D2926]">Current Module</h3>
                    <p className="text-[#B87333] font-bold text-sm uppercase tracking-widest">Sauce Fundamentals</p>
                  </div>
                  <div className="w-16 h-16 rounded-full border-4 border-[#B87333]/20 flex items-center justify-center relative">
                    <span className="text-xs font-bold text-[#B87333]">25%</span>
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle cx="32" cy="32" r="28" fill="transparent" stroke={COLORS.COPPER} strokeWidth="4" strokeDasharray={`${Math.PI*56*0.25} ${Math.PI*56}`} strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveTab('lesson')}
                  className="w-full bg-[#B87333] text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest animate-shine hover:scale-[1.01] transition-transform shadow-lg"
                >
                  Continue Lesson: Béchamel Mastery
                </button>
              </div>

              <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#F5F0E8]">
                <h3 className="text-xl font-serif text-[#2D2926] mb-4">Upcoming</h3>
                <div className="space-y-4">
                  {MOCK_ASSIGNMENTS.filter(a => a.status === 'Pending').map(a => (
                    <div key={a.id} className="p-3 bg-[#F5F0E8] rounded-lg border-l-4 border-[#B87333]">
                      <p className="text-xs font-bold text-[#2D2926]">{a.title}</p>
                      <p className="text-[10px] text-[#6B635B] mt-1">Due {a.dueDate}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'course' && (
          <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn">
            <header>
              <h2 className="text-3xl font-serif text-[#2D2926]">{MOCK_COURSE.title}</h2>
              <p className="text-[#6B635B] mt-2">Instructor: {MOCK_COURSE.instructor} • {MOCK_COURSE.term}</p>
            </header>

            <div className="space-y-6">
              {MOCK_COURSE.modules.map((module, idx) => (
                <div key={module.id} className="bg-white p-6 rounded-2xl shadow-sm border border-[#F5F0E8]">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <span className="text-[10px] font-bold text-[#B87333] uppercase tracking-widest">Module {idx + 1}</span>
                      <h3 className="text-xl font-serif text-[#2D2926]">{module.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 bg-[#F5F0E8] rounded-full overflow-hidden">
                        <div className="h-full bg-[#1B4D3E]" style={{ width: `${module.progress}%` }} />
                      </div>
                      <span className="text-xs font-bold text-[#6B635B]">{module.progress}%</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {module.lessons.map((lesson) => (
                      <button
                        key={lesson.id}
                        onClick={() => { setActiveLesson(lesson); setActiveTab('lesson'); }}
                        className="w-full flex items-center justify-between p-4 bg-[#F5F0E8] rounded-xl hover:bg-[#B87333]/10 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${lesson.completed ? 'bg-[#1B4D3E] text-white' : 'bg-white border-2 border-[#B87333]/30'}`}>
                            {lesson.completed ? '✓' : ''}
                          </span>
                          <span className="font-medium text-[#2D2926] group-hover:text-[#B87333]">{lesson.title}</span>
                        </div>
                        <span className="text-xs text-[#6B635B]">{lesson.duration}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'lesson' && activeLesson && (
          <div className="max-w-3xl mx-auto space-y-10 animate-fadeIn">
            <header className="space-y-4">
              <div className="flex items-center gap-2 text-[10px] font-bold text-[#B87333] uppercase tracking-widest">
                <span>Module 2</span>
                <span>•</span>
                <span>Lesson 4</span>
              </div>
              <h2 className="text-4xl font-serif text-[#2D2926]">{activeLesson.title}</h2>
              <div className="flex items-center gap-4 text-sm text-[#6B635B]">
                <span className="flex items-center gap-1">⏱️ {activeLesson.duration}</span>
                <span className="flex items-center gap-1">🎓 Master Technique</span>
              </div>
            </header>

            <div className="aspect-video bg-[#2D2926] rounded-2xl flex items-center justify-center text-white shadow-xl overflow-hidden relative group border border-[#B87333]/10">
              <img src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=1200" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700" />
              <button className="bg-[#B87333] p-6 rounded-full shadow-2xl z-10 hover:scale-110 transition-transform">
                <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              </button>
            </div>

            <article className="prose prose-stone max-w-none text-lg leading-relaxed text-[#2D2926]">
              <p>The Béchamel sauce is arguably the most versatile of the five mother sauces. At its core, it is a simple emulsion of <strong>white roux</strong> and <strong>milk</strong>, infused with an <em>onion piqué</em>.</p>
              
              <div className="my-8 p-8 bg-white border-l-4 border-[#B87333] rounded-r-xl shadow-sm relative overflow-hidden">
                <h4 className="font-serif text-[#B87333] text-xl mb-2">Chef's Tip</h4>
                <p className="font-handwritten text-[#6B635B] text-2xl leading-snug">"Always whisk the cold milk into the hot roux gradually. This is the secret to avoiding lumps and achieving that silky-smooth consistency."</p>
                <div className="absolute top-[-20px] right-[-20px] opacity-[0.03] scale-150 rotate-12">
                   <SousAvatar />
                </div>
              </div>

              <h3>The Technique: Making the Roux</h3>
              <ol>
                <li>Melt unsalted butter in a heavy-bottomed saucepan over low heat.</li>
                <li>Whisk in an equal part of all-purpose flour.</li>
                <li>Cook for 2-3 minutes until the raw flour smell is gone, but do not allow it to color.</li>
              </ol>

              <button 
                onClick={() => setIsSousOpen(true)}
                className="flex items-center gap-3 px-6 py-4 bg-[#F5F0E8] rounded-full text-[#B87333] font-bold text-sm hover:bg-[#B87333] hover:text-white transition-all border border-[#B87333]/20 shadow-sm"
              >
                <SousAvatar isThinking={false} />
                Ask Sous about Béchamel variations
              </button>
            </article>

            <footer className="pt-10 border-t border-[#F5F0E8] flex justify-between items-center">
              <button onClick={() => setActiveTab('course')} className="text-xs font-bold text-[#6B635B] uppercase tracking-widest hover:text-[#2D2926]">← Back to Module</button>
              <button className="bg-[#1B4D3E] text-white px-8 py-4 rounded-full font-bold text-xs uppercase tracking-widest shadow-lg hover:scale-105 transition-transform">Mark as Complete</button>
            </footer>
          </div>
        )}

        {activeTab === 'grades' && (
          <div className="max-w-5xl mx-auto space-y-8 animate-fadeIn">
            <h2 className="text-3xl font-serif text-[#2D2926]">Academic Standing</h2>
            <div className="bg-white rounded-2xl shadow-sm border border-[#F5F0E8] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F5F0E8] text-[10px] uppercase font-bold tracking-widest text-[#6B635B]">
                  <tr>
                    <th className="px-6 py-4">Assignment</th>
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Due Date</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5F0E8]">
                  {MOCK_ASSIGNMENTS.map(a => (
                    <tr key={a.id} className="hover:bg-[#FFFDF9] transition-colors">
                      <td className="px-6 py-5 text-sm font-bold text-[#2D2926]">{a.title}</td>
                      <td className="px-6 py-5 text-xs text-[#6B635B]">{a.type}</td>
                      <td className="px-6 py-5 text-xs text-[#6B635B]">{a.dueDate}</td>
                      <td className="px-6 py-5">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                          a.status === 'Graded' ? 'bg-[#1B4D3E]/10 text-[#1B4D3E]' : 
                          a.status === 'Submitted' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-6 py-5 font-mono text-sm text-[#B87333] font-bold">{a.score ? `${a.score}%` : '--'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Floating AI Panel (Sous) */}
      <div
        className={`fixed top-0 bottom-0 bg-white shadow-2xl z-50 transform transition-all duration-300 ease-spring flex flex-col ${
          isSousOpen ? 'translate-x-0' : 'translate-x-full'
        } ${isChatMaximized ? 'left-0 right-0 w-full border-none' : 'right-0 w-[400px] border-l border-[#B87333]/10'}`}
      >
        <header className="p-4 border-b border-[#F5F0E8] flex justify-between items-center bg-[#F5F0E8]/30">
          <div className="flex items-center gap-3">
            <SousAvatar isThinking={isLoading || isStreaming} />
            <div>
              <h3 className="font-serif text-lg leading-none">Sous</h3>
              <p className="text-[10px] text-[#B87333] font-bold uppercase tracking-widest mt-1">
                Context: {activeLesson?.title || 'General Study'}
              </p>
              {lastContextUsed && lastContextUsed.pastConversations > 0 && (
                <p className="text-[9px] text-[#1B4D3E] font-medium mt-0.5">
                  Using {lastContextUsed.pastConversations} past conversations
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Maximize/Minimize Button */}
            <button
              onClick={() => setIsChatMaximized(!isChatMaximized)}
              className="p-2 hover:bg-white rounded-full text-[#6B635B] transition-colors"
              title={isChatMaximized ? 'Minimize' : 'Maximize'}
            >
              {isChatMaximized ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25"/>
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"/>
                </svg>
              )}
            </button>
            {/* Close Button */}
            <button onClick={() => { setIsSousOpen(false); setIsChatMaximized(false); }} className="p-2 hover:bg-white rounded-full text-[#6B635B] transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
            </button>
          </div>
        </header>

        <div className={`flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[#FFFDF9] ${isChatMaximized ? 'max-w-4xl mx-auto w-full' : ''}`}>
          {messages.length === 0 && (
            <div className="text-center py-10 px-6 space-y-6">
              <div className="flex justify-center"><SousAvatar /></div>
              <p className="font-serif text-2xl text-[#2D2926]">How can I help your mise en place today?</p>
              <div className={`grid gap-2 ${isChatMaximized ? 'grid-cols-3 max-w-xl mx-auto' : 'grid-cols-1'}`}>
                {['Save a broken sauce', 'Perfecting the Roux', 'Onion Piqué steps'].map(t => (
                  <button key={t} onClick={() => handleSend(t)} className="p-4 bg-white border border-[#B87333]/10 rounded-xl text-xs font-medium text-[#6B635B] hover:border-[#B87333] hover:text-[#B87333] transition-all shadow-sm">{t}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-fadeIn`}>
              <div className={`${isChatMaximized ? 'max-w-[70%]' : 'max-w-[90%]'} p-5 rounded-xl shadow-sm ${
                m.role === 'user'
                  ? 'bg-[#F5F0E8] text-[#2D2926] border-l-2 border-[#6B635B]'
                  : 'bg-white border-l-4 border-[#B87333]'
              }`}>
                {m.role === 'assistant' ? (
                  <div className="prose prose-sm prose-stone max-w-none sous-response">
                    <ReactMarkdown
                      components={{
                        strong: ({children}) => <strong className="text-[#B87333] font-bold">{children}</strong>,
                        em: ({children}) => <em className="text-[#1B4D3E]">{children}</em>,
                        h1: ({children}) => <h1 className="text-lg font-serif text-[#2D2926] mt-4 mb-2">{children}</h1>,
                        h2: ({children}) => <h2 className="text-base font-serif text-[#2D2926] mt-4 mb-2">{children}</h2>,
                        h3: ({children}) => <h3 className="text-sm font-bold text-[#B87333] mt-3 mb-1">{children}</h3>,
                        h4: ({children}) => <h4 className="text-sm font-bold text-[#2D2926] mt-2 mb-1">{children}</h4>,
                        p: ({children}) => <p className="text-sm leading-relaxed text-[#2D2926] mb-3">{children}</p>,
                        ul: ({children}) => <ul className="list-disc list-inside space-y-1 mb-3 text-sm">{children}</ul>,
                        ol: ({children}) => <ol className="list-decimal list-inside space-y-1 mb-3 text-sm">{children}</ol>,
                        li: ({children}) => <li className="text-[#2D2926]">{children}</li>,
                        blockquote: ({children}) => (
                          <blockquote className="border-l-2 border-[#B87333] pl-4 italic text-[#6B635B] my-3">{children}</blockquote>
                        ),
                        code: ({children}) => (
                          <code className="bg-[#F5F0E8] px-1.5 py-0.5 rounded text-xs font-mono text-[#1B4D3E]">{children}</code>
                        ),
                      }}
                    >
                      {m.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed">{m.content}</p>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border-l-4 border-[#B87333] p-4 rounded-xl shadow-sm flex items-center gap-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-[#B87333] rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-[#B87333] rounded-full animate-bounce" style={{animationDelay: '0.15s'}}></div>
                  <div className="w-2 h-2 bg-[#B87333] rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
                </div>
                <span className="text-xs text-[#6B635B]">Gathering context...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <footer className={`p-4 bg-white border-t border-[#F5F0E8] ${isChatMaximized ? 'max-w-4xl mx-auto w-full' : ''}`}>
          <div className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask a question..."
              className="w-full bg-[#F5F0E8] rounded-full px-6 py-4 pr-16 focus:outline-none focus:ring-2 focus:ring-[#B87333]/50 text-sm border border-transparent transition-all"
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || isLoading || isStreaming}
              className="absolute right-2 p-3 bg-[#B87333] text-white rounded-full disabled:opacity-50 hover:scale-105 transition-transform"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
            </button>
          </div>
        </footer>
      </div>

      {/* FAB */}
      {!isSousOpen && (
        <button 
          onClick={() => setIsSousOpen(true)}
          className="fixed bottom-10 right-10 bg-[#B87333] text-white p-5 rounded-full shadow-2xl hover:scale-110 active:scale-95 transition-all z-40 animate-pulse"
        >
          <SousAvatar isThinking={false} />
        </button>
      )}
    </div>
  );
};

const NavItem: React.FC<{ icon: string; label: string; active: boolean; onClick: () => void }> = ({ icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
      active ? 'bg-[#B87333] text-white shadow-lg translate-x-1' : 'text-[#6B635B] hover:bg-white hover:text-[#B87333]'
    }`}
  >
    <span className="text-xl">{icon}</span>
    <span className="text-sm font-bold uppercase tracking-widest">{label}</span>
  </button>
);

export default StudentView;
