
import React, { useState, useEffect, useMemo } from 'react';
import { 
  DailyLog, 
  UserAccount, 
  HabitState, 
  FinanceData, 
  MacrosData, 
  WhoopData, 
  JEData 
} from './types';
import { 
  DEFAULT_HABITS, 
  CATEGORIES, 
  INITIAL_GOALS,
  COLOR_CLASSES 
} from './constants';
import { 
  calculateCBE, 
  calculateNA, 
  calculateRS, 
  calculateCR,
  getDaysRemainingUntil27th 
} from './utils/math';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend 
} from 'recharts';

// --- Sub-components ---

const SummaryBox: React.FC<{ title: string; text: string }> = ({ title, text }) => {
  const copyToClipboard = () => {
    navigator.clipboard.writeText(text);
    alert('Summary copied to clipboard!');
  };

  return (
    <div className="bg-slate-800/50 p-6 rounded-2xl mt-8 border border-blue-900/50 shadow-xl">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-xl font-bold text-blue-400">{title}</h3>
        <button 
          onClick={copyToClipboard}
          className="bg-blue-600 hover:bg-blue-700 text-sm px-4 py-2 rounded-full transition-all"
        >
          Copy Text
        </button>
      </div>
      <pre className="whitespace-pre-wrap font-mono text-sm text-slate-300 bg-slate-900 p-4 rounded-xl border border-blue-900/30">
        {text}
      </pre>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('finance');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showPersistencePrompt, setShowPersistencePrompt] = useState(false);

  // Initialize: Load session if marked to "stay logged in"
  useEffect(() => {
    const db = JSON.parse(localStorage.getItem('program_me_db') || '{}');
    const sessionUser = localStorage.getItem('program_me_session');
    const stayLoggedIn = localStorage.getItem('program_me_stay_logged_in') === 'true';
    
    if (stayLoggedIn && sessionUser && db[sessionUser]) {
      setUser(db[sessionUser]);
    }
  }, []);

  // Central function to sync local user state to the mock "global database"
  const syncToDB = (updatedUser: UserAccount) => {
    const db = JSON.parse(localStorage.getItem('program_me_db') || '{}');
    db[updatedUser.username] = updatedUser;
    localStorage.setItem('program_me_db', JSON.stringify(db));
    setUser(updatedUser);
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    
    if (!username || !password) {
      setAuthError('Please fill in both fields.');
      return;
    }

    const db = JSON.parse(localStorage.getItem('program_me_db') || '{}');

    if (authMode === 'signup') {
      if (db[username]) {
        setAuthError('Username already exists. Try logging in or picking another.');
        return;
      }
      const newUser: UserAccount = {
        username,
        password, // In a real app, this would be hashed
        logs: {},
        settings: {
          monthlyIncome: INITIAL_GOALS.income,
          macrosGoals: INITIAL_GOALS.macros,
          whoopGoals: INITIAL_GOALS.whoop,
          habits: [...DEFAULT_HABITS]
        }
      };
      db[username] = newUser;
      localStorage.setItem('program_me_db', JSON.stringify(db));
      setUser(newUser);
      setShowPersistencePrompt(true);
    } else {
      const existingUser = db[username];
      if (!existingUser) {
        setAuthError('User not found.');
        return;
      }
      if (existingUser.password !== password) {
        setAuthError('Invalid password.');
        return;
      }
      setUser(existingUser);
      // Only ask if preference is not already established
      if (localStorage.getItem('program_me_stay_logged_in') === null) {
        setShowPersistencePrompt(true);
      } else {
        localStorage.setItem('program_me_session', existingUser.username);
      }
    }
  };

  const handlePersistenceChoice = (choice: boolean) => {
    if (user) {
      localStorage.setItem('program_me_stay_logged_in', choice ? 'true' : 'false');
      localStorage.setItem('program_me_session', user.username);
    }
    setShowPersistencePrompt(false);
  };

  const logout = () => {
    localStorage.removeItem('program_me_session');
    localStorage.removeItem('program_me_stay_logged_in');
    setUser(null);
    setUsername('');
    setPassword('');
  };

  const currentLog = useMemo(() => {
    return user?.logs[selectedDate] || {
      date: selectedDate,
      scores: { cbe: 0, na: 0, rs: 0, cr: 0 }
    };
  }, [user, selectedDate]);

  const updateLog = (category: string, data: any) => {
    if (!user) return;
    const updatedLogs = { ...user.logs };
    const log = { ...currentLog, [category]: data };

    // Calculate scores using updated formulas
    if (log.finance) log.scores.cbe = calculateCBE(log.finance, selectedDate);
    if (log.macros) log.scores.na = calculateNA(log.macros);
    if (log.whoop) log.scores.rs = calculateRS(log.whoop);
    if (log.je) log.scores.cr = calculateCR(log.je, user.settings.habits.length);

    updatedLogs[selectedDate] = log;
    syncToDB({ ...user, logs: updatedLogs });
  };

  const updateSettings = (key: keyof UserAccount['settings'], value: any) => {
    if (!user) return;
    const updatedSettings = { ...user.settings, [key]: value };
    syncToDB({ ...user, settings: updatedSettings });
  };

  const daysRemaining = useMemo(() => getDaysRemainingUntil27th(selectedDate), [selectedDate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
        <div className="w-full max-w-md bg-slate-900 p-10 rounded-[3rem] shadow-2xl border border-blue-900/50">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-black text-blue-500 mb-2 italic tracking-tighter">PROGRAM ME</h1>
            <p className="text-slate-500 font-medium">Quantify your progress.</p>
          </div>
          
          {authError && (
            <div className="mb-6 p-4 bg-red-900/20 border border-red-500/30 text-red-400 text-sm font-bold rounded-2xl text-center">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Username</label>
              <input 
                type="text" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-white font-bold" 
                placeholder="User123"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2 ml-1">Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-white font-bold" 
                placeholder="••••••••"
              />
            </div>
            <button className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black text-lg py-4 rounded-2xl transition-all shadow-xl shadow-blue-900/20 uppercase">
              {authMode === 'login' ? 'Enter Terminal' : 'Create Identity'}
            </button>
          </form>
          <div className="mt-8 text-center">
            <button 
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login');
                setAuthError('');
              }}
              className="text-blue-400 font-bold hover:text-blue-300 transition-colors"
            >
              {authMode === 'login' ? "New operative? Register here" : "Known user? Login here"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const chartData = (Object.values(user.logs) as DailyLog[])
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(log => ({
      date: log.date.split('-').slice(1).join('/'),
      CBE: log.scores.cbe,
      NA: log.scores.na,
      RS: log.scores.rs,
      CR: log.scores.cr
    }));

  return (
    <div className="min-h-screen pb-20 relative bg-[#0f172a]">
      {/* Stay Logged In Prompt */}
      {showPersistencePrompt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-6">
          <div className="bg-slate-900 border-2 border-blue-500/50 p-10 rounded-[3rem] max-w-sm w-full text-center shadow-[0_0_50px_rgba(59,130,246,0.3)] animate-in zoom-in duration-300">
            <div className="text-4xl mb-4">🔐</div>
            <h3 className="text-2xl font-black text-white mb-3">Stay Logged In?</h3>
            <p className="text-slate-400 font-medium mb-8 leading-relaxed">
              Would you like to stay logged in on this device even if you close the window?
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handlePersistenceChoice(true)}
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-2xl transition-all"
              >
                Yes, keep me in
              </button>
              <button 
                onClick={() => handlePersistenceChoice(false)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 font-bold py-4 rounded-2xl transition-all"
              >
                No, ask next time
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <nav className="sticky top-0 z-50 bg-slate-900/90 backdrop-blur-xl border-b border-blue-900/40">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span className="text-2xl">⚡</span>
            <h1 className="text-2xl font-black text-blue-500 italic tracking-tighter">PROGRAM ME</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden sm:block text-right">
              <p className="text-[10px] text-slate-500 font-black uppercase">Active Agent</p>
              <p className="text-sm font-bold text-slate-200">{user.username}</p>
            </div>
            <button 
              onClick={logout} 
              className="text-xs font-black bg-red-950/30 text-red-400 border border-red-900/50 px-4 py-2 rounded-full hover:bg-red-900/40 transition-all uppercase tracking-widest"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Date Selector and Summary Overview */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-16">
          <div className="space-y-3">
            <label className="block text-xs font-black text-blue-400 uppercase tracking-[0.2em] mb-1">Time Dimension</label>
            <input 
              type="date" 
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-blue-900/20 border-2 border-blue-500/30 rounded-[2rem] px-8 py-4 text-2xl font-black text-white focus:outline-none focus:ring-4 focus:ring-blue-500/20 shadow-2xl cursor-pointer"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full lg:w-auto">
            {[
              { label: 'CBE', val: currentLog.scores.cbe, color: 'text-blue-400' },
              { label: 'NA', val: currentLog.scores.na, color: 'text-green-400' },
              { label: 'RS', val: currentLog.scores.rs, color: 'text-purple-400' },
              { label: 'CR', val: currentLog.scores.cr, color: 'text-amber-400' },
            ].map(score => (
              <div key={score.label} className="bg-slate-900 p-5 rounded-[2rem] border border-blue-900/50 text-center shadow-xl hover:border-blue-500/50 transition-colors group">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-1 group-hover:text-slate-400">{score.label}</p>
                <p className={`text-3xl font-black ${score.color}`}>{score.val}%</p>
              </div>
            ))}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`flex flex-col items-center justify-center gap-2 p-6 rounded-[2.5rem] transition-all border-2 ${
                activeCategory === cat.id 
                  ? 'bg-blue-600 border-blue-300 shadow-[0_0_30px_rgba(59,130,246,0.4)] transform -translate-y-1' 
                  : 'bg-slate-900 border-blue-900/30 text-slate-400 hover:border-blue-500/50'
              }`}
            >
              <span className="text-2xl">{cat.icon}</span>
              <span className="font-black uppercase text-xs tracking-widest">{cat.label}</span>
            </button>
          ))}
        </div>

        {/* Dynamic Content Cards */}
        <div className="bg-slate-900/40 border-2 border-blue-900/30 rounded-[3.5rem] p-8 md:p-14 shadow-3xl backdrop-blur-sm relative overflow-hidden">
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
          
          {activeCategory === 'finance' && (
            <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <h2 className="text-4xl font-black text-white flex items-center gap-4">
                  <span className="p-4 bg-blue-900/40 rounded-3xl text-3xl">💰</span>
                  Finance
                </h2>
                <div className="flex gap-4">
                  <div className="bg-blue-600/20 px-6 py-4 rounded-[2rem] border-2 border-blue-500/30 text-center min-w-[140px] shadow-lg">
                    <p className="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-1">Dr Countdown</p>
                    <p className="text-3xl font-black text-white">{daysRemaining} <span className="text-sm">Days</span></p>
                    <p className="text-[9px] text-blue-500 font-bold uppercase mt-1">to next 27th</p>
                  </div>
                  <div className="bg-slate-800/50 p-4 rounded-3xl border border-slate-700/50">
                    <label className="block text-[10px] text-slate-500 font-black uppercase mb-1 ml-1">Salary (S)</label>
                    <input 
                      type="number" 
                      value={user.settings.monthlyIncome}
                      onChange={(e) => updateSettings('monthlyIncome', Number(e.target.value))}
                      className="bg-transparent text-xl font-black text-blue-400 w-32 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[
                  { id: 'balance', label: 'Cash Today (B)', icon: '💳' },
                  { id: 'fixedBills', label: 'Fixed Bills', icon: '📝' },
                  { id: 'food', label: 'Food Budget', icon: '🍔' },
                  { id: 'subscriptions', label: 'Subscriptions', icon: '📺' },
                  { id: 'needs', label: 'Essentials', icon: '🛡️' },
                  { id: 'hangouts', label: 'Social Spend', icon: '🤝' },
                  { id: 'shopping', label: 'Shopping', icon: '🛍️' },
                ].map(field => (
                  <div key={field.id} className="group">
                    <label className="block text-xs font-black text-slate-500 uppercase mb-3 ml-2 group-hover:text-slate-400 transition-colors">
                      {field.icon} {field.label}
                    </label>
                    <input 
                      type="number"
                      value={field.id === 'balance' ? (currentLog.finance?.balance ?? 0) : (currentLog.finance?.expenses as any)?.[field.id] ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const prev = currentLog.finance || { salary: user.settings.monthlyIncome, balance: 0, expenses: { fixedBills: 0, food: 0, subscriptions: 0, needs: 0, hangouts: 0, shopping: 0 } };
                        if (field.id === 'balance') {
                          updateLog('finance', { ...prev, balance: val });
                        } else {
                          updateLog('finance', { ...prev, expenses: { ...prev.expenses, [field.id]: val } });
                        }
                      }}
                      className="w-full bg-slate-800/60 border-2 border-slate-700/50 rounded-3xl px-6 py-5 text-2xl font-black focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all text-white"
                    />
                  </div>
                ))}
              </div>

              {currentLog.finance && (
                <SummaryBox 
                  title="Finance Audit" 
                  text={`💰 Cash Balance Efficiency Log – [${selectedDate}]\nS: ${user.settings.monthlyIncome}\nDr: ${daysRemaining} days remaining\nB: ${currentLog.finance.balance}\n\nExpenditure Breakdowns:\n• Fixed: ${currentLog.finance.expenses.fixedBills}\n• Food: ${currentLog.finance.expenses.food}\n• Subs: ${currentLog.finance.expenses.subscriptions}\n• Essentials: ${currentLog.finance.expenses.needs}\n• Social: ${currentLog.finance.expenses.hangouts}\n• Items: ${currentLog.finance.expenses.shopping}\n\nEfficiency Score (CBE): ${currentLog.scores.cbe}%`}
                />
              )}
            </div>
          )}

          {activeCategory === 'macros' && (
            <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-4xl font-black text-white flex items-center gap-4">
                <span className="p-4 bg-green-900/40 rounded-3xl text-3xl">🥗</span>
                Nutrients
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                <div className="space-y-8">
                  <h3 className="text-xl font-black text-green-400 uppercase tracking-widest border-l-4 border-green-500 pl-4">Daily Intake</h3>
                  {['calories', 'protein', 'carbs', 'fat'].map(m => (
                    <div key={m} className="space-y-3">
                      <label className="block text-xs font-black text-slate-500 capitalize">{m}</label>
                      <input 
                        type="number"
                        value={(currentLog.macros?.intake as any)?.[m] ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          const prev = currentLog.macros || { intake: { calories: 0, protein: 0, carbs: 0, fat: 0 }, goals: user.settings.macrosGoals };
                          updateLog('macros', { ...prev, intake: { ...prev.intake, [m]: val } });
                        }}
                        className="w-full bg-slate-800/60 border-2 border-slate-700/50 rounded-3xl px-6 py-5 text-2xl font-black focus:ring-4 focus:ring-green-500/20 focus:border-green-500/50 transition-all"
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-8">
                  <h3 className="text-xl font-black text-slate-600 uppercase tracking-widest border-l-4 border-slate-700 pl-4">Goal Vectors</h3>
                  {['calories', 'protein', 'carbs', 'fat'].map(m => (
                    <div key={m} className="space-y-3">
                      <label className="block text-xs font-black text-slate-600 capitalize">{m} Target</label>
                      <input 
                        type="number"
                        value={(user.settings.macrosGoals as any)?.[m] ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateSettings('macrosGoals', { ...user.settings.macrosGoals, [m]: val });
                        }}
                        className="w-full bg-slate-900 border-2 border-slate-800 rounded-3xl px-6 py-4 text-xl font-black text-slate-400"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {currentLog.macros && (
                <SummaryBox 
                  title="Nutrient Summary" 
                  text={`🥗 Macros Profile – [${selectedDate}]\nRecorded Intake:\n• Cal: ${currentLog.macros.intake.calories}\n• Prot: ${currentLog.macros.intake.protein}g\n• Carb: ${currentLog.macros.intake.carbs}g\n• Fat: ${currentLog.macros.intake.fat}g\n\nTarget Variance NA Score: ${currentLog.scores.na}%`}
                />
              )}
            </div>
          )}

          {activeCategory === 'whoop' && (
            <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
              <h2 className="text-4xl font-black text-white flex items-center gap-4">
                <span className="p-4 bg-purple-900/40 rounded-3xl text-3xl">🧠</span>
                WHOOP
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                <div className="space-y-8">
                  <h3 className="text-xl font-black text-purple-400 uppercase tracking-widest border-l-4 border-purple-500 pl-4">Bio-Metrics</h3>
                  {['sleep', 'recovery', 'strain'].map(m => (
                    <div key={m} className="space-y-3">
                      <label className="block text-xs font-black text-slate-500 capitalize">{m} {m !== 'strain' ? '(%)' : ''}</label>
                      <input 
                        type="number"
                        value={(currentLog.whoop?.metrics as any)?.[m] ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          const prev = currentLog.whoop || { metrics: { sleep: 0, recovery: 0, strain: 0 }, goals: user.settings.whoopGoals };
                          updateLog('whoop', { ...prev, metrics: { ...prev.metrics, [m]: val } });
                        }}
                        className="w-full bg-slate-800/60 border-2 border-slate-700/50 rounded-3xl px-6 py-5 text-2xl font-black focus:ring-4 focus:ring-purple-500/20 focus:border-purple-500/50 transition-all"
                      />
                    </div>
                  ))}
                </div>
                <div className="space-y-8">
                  <h3 className="text-xl font-black text-slate-600 uppercase tracking-widest border-l-4 border-slate-700 pl-4">Optimization Targets</h3>
                  {['sleep', 'recovery', 'strain'].map(m => (
                    <div key={m} className="space-y-3">
                      <label className="block text-xs font-black text-slate-600 capitalize">{m} Goal</label>
                      <input 
                        type="number"
                        value={(user.settings.whoopGoals as any)?.[m] ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateSettings('whoopGoals', { ...user.settings.whoopGoals, [m]: val });
                        }}
                        className="w-full bg-slate-900 border-2 border-slate-800 rounded-3xl px-6 py-4 text-xl font-black text-slate-400"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {currentLog.whoop && (
                <SummaryBox 
                  title="WHOOP Performance Report" 
                  text={`🧠 Bio-Analysis – [${selectedDate}]\n• Sleep: ${currentLog.whoop.metrics.sleep}%\n• Recovery: ${currentLog.whoop.metrics.recovery}%\n• Strain: ${currentLog.whoop.metrics.strain}\n\nRecovery Score: ${currentLog.scores.rs}%`}
                />
              )}
            </div>
          )}

          {activeCategory === 'je' && (
            <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-4xl font-black text-white flex items-center gap-4">
                  <span className="p-4 bg-amber-900/40 rounded-3xl text-3xl">📊</span>
                  Habits
                </h2>
                <div className="bg-slate-800/50 px-6 py-3 rounded-full border border-amber-900/30">
                  <span className="text-amber-500 font-black">Day {new Date(selectedDate).getDate()} / 30</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {user.settings.habits.map((habit, idx) => (
                  <div key={idx} className="bg-slate-800/40 p-6 rounded-[2.5rem] border border-slate-700/50 shadow-lg flex flex-col gap-6 group hover:border-amber-500/30 transition-all">
                    <div className="flex justify-between items-center">
                      <span className="font-black text-slate-200 truncate pr-4 text-lg">{habit}</span>
                      <button 
                        onClick={() => {
                          const newName = prompt('Rename protocol:', habit);
                          if (newName) {
                            const newHabits = [...user.settings.habits];
                            newHabits[idx] = newName;
                            updateSettings('habits', newHabits);
                          }
                        }}
                        className="text-[10px] font-black uppercase text-slate-500 hover:text-blue-400 transition-colors tracking-tighter"
                      >
                        Rename
                      </button>
                    </div>
                    <div className="flex gap-2">
                      {[HabitState.SKIPPED, HabitState.REST, HabitState.DONE].map(state => (
                        <button
                          key={state}
                          onClick={() => {
                            const prev = currentLog.je || { habits: {} };
                            updateLog('je', { ...prev, habits: { ...prev.habits, [habit]: state } });
                          }}
                          className={`flex-1 py-4 rounded-2xl transition-all font-black text-[10px] uppercase tracking-widest ${
                            (currentLog.je?.habits[habit] ?? HabitState.SKIPPED) === state 
                              ? COLOR_CLASSES[state] + ' shadow-lg scale-105 z-10' 
                              : 'bg-slate-900 text-slate-600 hover:bg-slate-800'
                          }`}
                        >
                          {state === HabitState.SKIPPED ? 'Skip' : state === HabitState.REST ? 'Rest' : 'Done'}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                
                <button 
                  onClick={() => {
                    const newHabit = prompt('Add new habit protocol:');
                    if (newHabit) updateSettings('habits', [...user.settings.habits, newHabit]);
                  }}
                  className="bg-slate-900/30 border-2 border-dashed border-slate-700/50 rounded-[2.5rem] p-8 text-slate-500 hover:text-amber-400 hover:border-amber-500/50 transition-all font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3"
                >
                  <span className="text-xl">+</span> Add Protocol
                </button>
              </div>

              {currentLog.je && (
                <SummaryBox 
                  title="Habit Protocol History" 
                  text={`📊 Habits Log – [${selectedDate}]\nDay ${new Date(selectedDate).getDate()} of 30 cycle.\n\n${user.settings.habits.map(h => {
                    const status = currentLog.je?.habits[h];
                    const icon = status === HabitState.DONE ? '🔵' : status === HabitState.REST ? '⚫️' : '🔴';
                    return `${icon} ${h}`;
                  }).join('\n')}\n\nProtocol Consistency (CR): ${currentLog.scores.cr}%`}
                />
              )}
            </div>
          )}
        </div>

        {/* Chart Section */}
        <div className="mt-24 space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-4xl font-black text-white italic tracking-tighter">PROGRESS TRAJECTORY</h2>
            <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">Visualize your metrics over time</p>
          </div>
          <div className="bg-slate-900/80 border-2 border-blue-900/30 rounded-[4rem] p-8 md:p-12 shadow-3xl h-[500px] backdrop-blur-sm">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis 
                    dataKey="date" 
                    stroke="#475569" 
                    fontSize={10} 
                    fontWeight="bold"
                    tickMargin={15} 
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis 
                    domain={[0, 100]} 
                    stroke="#475569" 
                    fontSize={10} 
                    fontWeight="bold"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val) => `${val}%`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#0f172a', 
                      borderColor: '#1e293b', 
                      borderRadius: '2rem', 
                      color: '#fff',
                      boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                      padding: '1.5rem',
                      border: '2px solid rgba(59,130,246,0.2)'
                    }}
                    itemStyle={{ fontSize: '12px', fontWeight: 'bold', padding: '4px 0' }}
                    labelStyle={{ marginBottom: '10px', color: '#64748b', fontSize: '10px', fontWeight: 'black', textTransform: 'uppercase' }}
                  />
                  <Legend verticalAlign="top" height={50} iconType="circle" wrapperStyle={{ fontWeight: 'black', textTransform: 'uppercase', fontSize: '10px', letterSpacing: '1px' }} />
                  <Line type="monotone" dataKey="CBE" stroke="#3b82f6" strokeWidth={5} dot={{ r: 6, strokeWidth: 2, fill: '#0f172a' }} activeDot={{ r: 10, strokeWidth: 0 }} />
                  <Line type="monotone" dataKey="NA" stroke="#10b981" strokeWidth={5} dot={{ r: 6, strokeWidth: 2, fill: '#0f172a' }} activeDot={{ r: 10, strokeWidth: 0 }} />
                  <Line type="monotone" dataKey="RS" stroke="#a855f7" strokeWidth={5} dot={{ r: 6, strokeWidth: 2, fill: '#0f172a' }} activeDot={{ r: 10, strokeWidth: 0 }} />
                  <Line type="monotone" dataKey="CR" stroke="#f59e0b" strokeWidth={5} dot={{ r: 6, strokeWidth: 2, fill: '#0f172a' }} activeDot={{ r: 10, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-6">
                <span className="text-7xl opacity-20">📡</span>
                <p className="font-black text-center uppercase tracking-[0.3em] text-xs max-w-xs leading-loose">
                  Insufficient data packets. Please log your metrics for at least one day to initialize trajectory visualization.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="text-center py-16 border-t border-slate-900">
        <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.4em]">
          &copy; {new Date().getFullYear()} PROGRAM ME // OPERATIONAL EFFICIENCY ACHIEVED.
        </p>
      </footer>
    </div>
  );
}
