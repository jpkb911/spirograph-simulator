import React, { useEffect, useState } from 'react';
import { GearPairParameters } from '../types';
import { getParams, setParams, importFile } from '../api/gear';

interface Gear3DPanelProps {
  sectionView: boolean;
  onToggleSectionView: () => void;
  showPowerPath: boolean;
  onTogglePowerPath: () => void;
}

const Gear3DPanel: React.FC<Gear3DPanelProps> = ({ sectionView, onToggleSectionView, showPowerPath, onTogglePowerPath }) => {
  const [params, setLocal] = useState<GearPairParameters>(getParams());
  const ratio = ((params.driver.module * params.driver.teeth) / (params.driven.module * params.driven.teeth)).toFixed(2);

  useEffect(() => {
    setLocal(getParams());
  }, []);

  const update = (role: 'driver' | 'driven', key: keyof GearPairParameters['driver'], value: number | string) => {
    const next: GearPairParameters = {
      driver: { ...params.driver },
      driven: { ...params.driven },
    };
    (next[role] as any)[key] = value;
    setLocal(next);
    setParams(next);
  };

  const onImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const next = await importFile(file);
    setLocal(next);
  };

  return (
    <div className="bg-white dark:bg-zinc-800 p-4 rounded-xl shadow-lg w-full md:w-80 flex flex-col gap-4 h-fit">
      <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">齿轮3D控制面板</h3>
      
      <div className="text-xs text-zinc-500 dark:text-zinc-400">传动比（驱动/从动）: <span className="font-bold text-indigo-600 dark:text-indigo-400">{ratio}</span></div>
      
      <div className="flex items-center gap-3 text-xs">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={sectionView} onChange={onToggleSectionView} />
          剖面视图
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={showPowerPath} onChange={onTogglePowerPath} />
          动力路径
        </label>
      </div>
      
      <div className="space-y-2">
        <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">主动轮</div>
        <label className="text-xs">齿数: {params.driver.teeth}</label>
        <input type="range" min={10} max={200} value={params.driver.teeth}
          onChange={(e) => update('driver', 'teeth', parseInt(e.target.value))}
        />
        <label className="text-xs">模数 m: {params.driver.module}</label>
        <input type="range" min={1} max={8} value={params.driver.module}
          onChange={(e) => update('driver', 'module', parseInt(e.target.value))}
        />
        <label className="text-xs">压力角°: {params.driver.pressureAngleDeg}</label>
        <input type="range" min={15} max={25} value={params.driver.pressureAngleDeg}
          onChange={(e) => update('driver', 'pressureAngleDeg', parseInt(e.target.value))}
        />
        <label className="text-xs">厚度: {params.driver.thickness}</label>
        <input type="range" min={2} max={20} value={params.driver.thickness}
          onChange={(e) => update('driver', 'thickness', parseInt(e.target.value))}
        />
        <label className="text-xs">颜色</label>
        <input type="color" value={params.driver.color}
          onChange={(e) => update('driver', 'color', e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium text-zinc-600 dark:text-zinc-300">从动轮</div>
        <label className="text-xs">齿数: {params.driven.teeth}</label>
        <input type="range" min={10} max={200} value={params.driven.teeth}
          onChange={(e) => update('driven', 'teeth', parseInt(e.target.value))}
        />
        <label className="text-xs">模数 m: {params.driven.module}</label>
        <input type="range" min={1} max={8} value={params.driven.module}
          onChange={(e) => update('driven', 'module', parseInt(e.target.value))}
        />
        <label className="text-xs">压力角°: {params.driven.pressureAngleDeg}</label>
        <input type="range" min={15} max={25} value={params.driven.pressureAngleDeg}
          onChange={(e) => update('driven', 'pressureAngleDeg', parseInt(e.target.value))}
        />
        <label className="text-xs">厚度: {params.driven.thickness}</label>
        <input type="range" min={2} max={20} value={params.driven.thickness}
          onChange={(e) => update('driven', 'thickness', parseInt(e.target.value))}
        />
        <label className="text-xs">颜色</label>
        <input type="color" value={params.driven.color}
          onChange={(e) => update('driven', 'color', e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <label className="text-xs">导入参数文件(JSON/DXF/STEP)</label>
        <input type="file" accept=".json,.dxf,.step,.stp" onChange={onImport} />
      </div>
    </div>
  );
};

export default Gear3DPanel;
