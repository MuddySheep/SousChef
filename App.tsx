
import React, { useState, useEffect } from 'react';
import StudentView from './components/StudentView';
import FacultyDashboard from './components/FacultyDashboard';
import { User } from './types';
import { DEMO_STUDENT, DEMO_FACULTY, COLORS } from './constants';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setAuthError('');

    setTimeout(() => {
      if (email === 'student@ice.edu' && password === 'demo2024') {
        setUser(DEMO_STUDENT);
        // Create and store token for API authentication
        const token = btoa(JSON.stringify({
          id: DEMO_STUDENT.id,
          name: DEMO_STUDENT.name,
          email: DEMO_STUDENT.email,
          role: 'student'
        }));
        localStorage.setItem('ice-token', token);
      } else if (email === 'faculty@ice.edu' && password === 'demo2024') {
        setUser(DEMO_FACULTY);
        // Create and store token for API authentication
        const token = btoa(JSON.stringify({
          id: DEMO_FACULTY.id,
          name: DEMO_FACULTY.name,
          email: DEMO_FACULTY.email,
          role: 'faculty'
        }));
        localStorage.setItem('ice-token', token);
      } else {
        setAuthError('Invalid credentials. Please use demo@ice.edu / demo2024');
      }
      setIsLoggingIn(false);
    }, 1200);
  };

  if (!user) {
    return (
      <div className="h-screen flex bg-[#FFFDF9]">
        {/* Left Side: Photography */}
        <div className="hidden lg:block w-[40%] relative overflow-hidden">
          <img 
            src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&q=80&w=1200" 
            className="absolute inset-0 w-full h-full object-cover brightness-75 hover:scale-105 transition-transform duration-10000" 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2D2926]/80 to-transparent p-12 flex flex-col justify-end">
            <h1 className="text-4xl font-serif text-white mb-2">Master the Art of the Kitchen</h1>
            <p className="text-white/80 max-w-sm">Institutional Culinary Education, Redefined by Intelligence.</p>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex-1 flex flex-col justify-center items-center p-10 animate-fadeIn">
          <div className="w-full max-w-md space-y-10">
            <header className="text-center">
              <div className="text-4xl font-serif text-[#B87333] mb-4">ICE</div>
              <h2 className="text-2xl font-serif text-[#2D2926]">Welcome to the Teaching Kitchen</h2>
              <p className="text-[#6B635B] mt-2 text-sm">Sign in to your professional workspace</p>
            </header>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Email Address</label>
                  <input 
                    type="email" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#F5F0E8] rounded-xl px-5 py-3 border border-[#B87333]/10 focus:outline-none focus:ring-2 focus:ring-[#B87333]/40"
                    placeholder="name@ice.edu"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-[#B87333]">Password</label>
                  <input 
                    type="password" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#F5F0E8] rounded-xl px-5 py-3 border border-[#B87333]/10 focus:outline-none focus:ring-2 focus:ring-[#B87333]/40"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>

              {authError && <p className="text-xs text-red-600 font-bold text-center animate-pulse">{authError}</p>}

              <button 
                type="submit"
                disabled={isLoggingIn}
                className="w-full bg-[#B87333] text-white py-4 rounded-xl font-bold uppercase text-xs tracking-widest animate-shine shadow-lg hover:scale-[1.02] active:scale-95 transition-transform disabled:opacity-50"
              >
                {isLoggingIn ? 'Establishing Connection...' : 'Sign In to Station'}
              </button>
            </form>

            <div className="text-center p-6 bg-[#F5F0E8]/50 rounded-2xl border border-[#B87333]/5">
              <p className="text-[10px] text-[#6B635B] uppercase font-bold tracking-widest mb-3">Demo Credentials</p>
              <div className="flex justify-around text-xs gap-4">
                <button onClick={() => {setEmail('student@ice.edu'); setPassword('demo2024');}} className="text-[#B87333] hover:underline">Student Demo</button>
                <button onClick={() => {setEmail('faculty@ice.edu'); setPassword('demo2024');}} className="text-[#B87333] hover:underline">Faculty Demo</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    localStorage.removeItem('ice-token');
    setUser(null);
  };

  return (
    <div className="min-h-screen w-full relative">
      {user.role === 'student' ? <StudentView onSignOut={handleSignOut} /> : <FacultyDashboard onSignOut={handleSignOut} />}

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out forwards;
        }
        .ease-spring {
          transition-timing-function: cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }
      `}</style>
    </div>
  );
};

export default App;
