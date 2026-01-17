import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import ControlPanel from './components/ControlPanel';
import SpirographCanvas from './components/SpirographCanvas';
import { GearParameters } from './types';
import { useTheme } from './hooks/useTheme';

function App() {
  const { theme, toggleTheme } = useTheme();
  const [gearParams, setGearParams] = useState<GearParameters>({
    outerGearTeeth: 96,
    innerGearTeeth: 52,
    holeDistance: 0.6,
    rotationSpeed: 1.0,
    trailColor: '#6366f1', // Indigo-500
    trailWidth: 2,
    module: 4,
    showTooth: true,
  });

  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldClear, setShouldClear] = useState(false);
  const [shouldSave, setShouldSave] = useState(false);

  const handleGearChange = (newParams: GearParameters) => {
    setGearParams(newParams);
  };

  const handleAnimationToggle = () => {
    setIsAnimating(!isAnimating);
  };

  const handleClear = () => {
    setShouldClear(true);
  };

  const handleSave = () => {
    setShouldSave(true);
  };

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-sans overflow-hidden flex flex-col">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 shadow-sm z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600 dark:from-indigo-400 dark:to-violet-400">
              万花尺模拟器
            </h1>
          </div>
          
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-600 transition-colors text-zinc-600 dark:text-zinc-300"
            title={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        <aside className="w-full md:w-auto p-4 md:p-6 md:border-r border-zinc-200 dark:border-zinc-700 overflow-y-auto bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm z-10">
          <ControlPanel
            gearParams={gearParams}
            onGearChange={handleGearChange}
            isAnimating={isAnimating}
            onAnimationToggle={handleAnimationToggle}
            onCanvasClear={handleClear}
            onImageSave={handleSave}
          />
        </aside>

        {/* Canvas Area */}
        <section className="flex-1 relative bg-zinc-50 dark:bg-zinc-950 p-4 overflow-hidden">
          <SpirographCanvas
            gearParams={gearParams}
            isAnimating={isAnimating}
            shouldClear={shouldClear}
            onClearComplete={() => setShouldClear(false)}
            shouldSave={shouldSave}
            onSaveComplete={() => setShouldSave(false)}
          />
        </section>
      </main>
    </div>
  );
}

export default App;
