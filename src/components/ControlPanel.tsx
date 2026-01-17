import React from 'react';
import { Settings, Play, Pause, Download, RefreshCw } from 'lucide-react';
import { GearParameters } from '../types';

interface ControlPanelProps {
  gearParams: GearParameters;
  onGearChange: (params: GearParameters) => void;
  isAnimating: boolean;
  onAnimationToggle: () => void;
  onCanvasClear: () => void;
  onImageSave: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  gearParams,
  onGearChange,
  isAnimating,
  onAnimationToggle,
  onCanvasClear,
  onImageSave,
}) => {
  const handleChange = (key: keyof GearParameters, value: number | string | boolean) => {
    onGearChange({ ...gearParams, [key]: value });
  };

  const trailColors = [
    { name: '宝石蓝', value: '#2563EB' },
    { name: '红宝石', value: '#DC2626' },
    { name: '翡翠绿', value: '#059669' },
    { name: '紫水晶', value: '#7C3AED' },
    { name: '琥珀金', value: '#D97706' },
  ];

  return (
    <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-lg w-full md:w-80 flex flex-col gap-6 h-fit max-h-[calc(100vh-2rem)] overflow-y-auto">
      <div className="flex items-center gap-2 border-b border-zinc-200 dark:border-zinc-700 pb-4">
        <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
        <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-100">控制面板</h2>
      </div>

      {/* Gear System */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">齿轮系统</h3>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>定齿轮齿数</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{gearParams.outerGearTeeth}</span>
          </label>
          <input
            type="range"
            min="50"
            max="150"
            value={gearParams.outerGearTeeth}
            onChange={(e) => handleChange('outerGearTeeth', parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>动齿轮齿数</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{gearParams.innerGearTeeth}</span>
          </label>
          <input
            type="range"
            min="5"
            max="100"
            value={gearParams.innerGearTeeth}
            onChange={(e) => handleChange('innerGearTeeth', parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>模数 (大小)</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{gearParams.module}</span>
          </label>
          <input
            type="range"
            min="1"
            max="8"
            step="0.5"
            value={gearParams.module}
            onChange={(e) => handleChange('module', parseFloat(e.target.value))}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
        
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">显示齿形细节</label>
          <input 
            type="checkbox" 
            checked={gearParams.showTooth} 
            onChange={(e) => handleChange('showTooth', e.target.checked)}
            className="rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
          />
        </div>
      </div>

      {/* Hole Selection */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">画笔位置</h3>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>孔距 (相对半径)</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{Math.round(gearParams.holeDistance * 100)}%</span>
          </label>
          <input
            type="range"
            min="10"
            max="100"
            value={gearParams.holeDistance * 100}
            onChange={(e) => handleChange('holeDistance', parseInt(e.target.value) / 100)}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
      </div>

      {/* Style & Speed */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">样式与速度</h3>
        
        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">轨迹颜色</label>
          <div className="flex gap-2 flex-wrap">
            {trailColors.map((color) => (
              <button
                key={color.value}
                onClick={() => handleChange('trailColor', color.value)}
                title={color.name}
                className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                  gearParams.trailColor === color.value ? 'border-zinc-600 dark:border-zinc-200 scale-110 ring-2 ring-offset-1 ring-indigo-500' : 'border-transparent'
                }`}
                style={{ backgroundColor: color.value }}
              />
            ))}
            <input
              type="color"
              value={gearParams.trailColor}
              onChange={(e) => handleChange('trailColor', e.target.value)}
              className="w-6 h-6 p-0 border-0 rounded-full overflow-hidden cursor-pointer"
              title="自定义颜色"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>线条宽度</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{gearParams.trailWidth}px</span>
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={gearParams.trailWidth}
            onChange={(e) => handleChange('trailWidth', parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex justify-between">
            <span>旋转速度</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold">{gearParams.rotationSpeed}x</span>
          </label>
          <input
            type="range"
            min="1"
            max="50"
            value={gearParams.rotationSpeed * 10}
            onChange={(e) => handleChange('rotationSpeed', parseInt(e.target.value) / 10)}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3 mt-auto pt-4 border-t border-zinc-200 dark:border-zinc-700">
        <button
          onClick={onAnimationToggle}
          className={`flex items-center justify-center gap-2 py-2 px-4 rounded-lg font-medium transition-colors ${
            isAnimating
              ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
              : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg'
          } col-span-2`}
        >
          {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {isAnimating ? '暂停' : '开始'}
        </button>
        
        <button
          onClick={onCanvasClear}
          className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg font-medium bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          清除画布
        </button>
        
        <button
          onClick={onImageSave}
          className="flex items-center justify-center gap-2 py-2 px-4 rounded-lg font-medium bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600 transition-colors"
        >
          <Download className="w-4 h-4" />
          保存图片
        </button>
      </div>
    </div>
  );
};

export default ControlPanel;
