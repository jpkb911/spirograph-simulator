import React, { useState } from 'react';
import ControlPanel from './components/ControlPanel';
import SpirographCanvas from './components/SpirographCanvas';
import GearViewer3D from './components/GearViewer3D';
import Gear3DPanel from './components/Gear3DPanel';
import { GearParameters } from './types';

function App() {
  const [gearParams, setGearParams] = useState<GearParameters>({
    outerGearTeeth: 100,
    innerGearTeeth: 60,
    holeDistance: 0.6,
    rotationSpeed: 1.0,
    trailColor: '#ff6b6b',
    trailWidth: 2,
  });

  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldClear, setShouldClear] = useState(false);
  const [shouldSave, setShouldSave] = useState(false);

  const handleGearChange = (newParams: GearParameters) => {
    // If major parameters change, we might want to reset? 
    // Or just let the drawing continue with new physics (which creates interesting artifacts)
    // For now, just update.
    setGearParams(newParams);
  };

  const handleAnimationToggle = () => {
    setIsAnimating(!isAnimating);
  };

  const handleClear = () => {
    setShouldClear(true);
    setIsAnimating(false);
  };

  const handleSave = () => {
    setShouldSave(true);
  };
  
  const [view, setView] = useState<'spiro' | 'gear3d'>('spiro');
  const [sectionView, setSectionView] = useState(false);
  const [showPowerPath, setShowPowerPath] = useState(true);

  return (
    <div className="min-h-screen bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-sans overflow-hidden flex flex-col">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 shadow-sm z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              S
            </div>
            <h1 className="text-xl font-bold tracking-tight">Spirograph Simulator</h1>
          </div>
          <nav className="flex items-center gap-4">
            <button
              onClick={() => setView('spiro')}
              className={`text-sm font-medium transition-colors ${view === 'spiro' ? 'text-indigo-600' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}`}
            >
              绘图
            </button>
            <button
              onClick={() => setView('gear3d')}
              className={`text-sm font-medium transition-colors ${view === 'gear3d' ? 'text-indigo-600' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}`}
            >
              齿轮可视化
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col md:flex-row h-[calc(100vh-4rem)]">
        {/* Controls Sidebar */}
        {view === 'spiro' && (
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
        )}
        {view === 'gear3d' && (
          <aside className="w-full md:w-auto p-4 md:p-6 md:border-r border-zinc-200 dark:border-zinc-700 overflow-y-auto bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm z-10">
            <Gear3DPanel
              sectionView={sectionView}
              onToggleSectionView={() => setSectionView(!sectionView)}
              showPowerPath={showPowerPath}
              onTogglePowerPath={() => setShowPowerPath(!showPowerPath)}
            />
          </aside>
        )}

        {/* Canvas Area */}
        <section className="flex-1 relative bg-zinc-50 dark:bg-zinc-950 p-4 overflow-hidden">
           {view === 'spiro' ? (
             <SpirographCanvas 
               gearParams={gearParams}
               isAnimating={isAnimating}
               shouldClear={shouldClear}
               onClearComplete={() => setShouldClear(false)}
               shouldSave={shouldSave}
               onSaveComplete={() => setShouldSave(false)}
             />
           ) : (
             <GearViewer3D showPowerPath={showPowerPath} sectionView={sectionView} />
           )}
        </section>
      </main>
    </div>
  );
}

export default App;
