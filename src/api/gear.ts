import { Gear3DParameters, GearPairParameters } from '../types';

type Listener = (params: GearPairParameters) => void;
let currentParams: GearPairParameters = {
  driver: { module: 2, teeth: 40, pressureAngleDeg: 20, thickness: 8, color: '#ff6b35' },
  driven: { module: 2, teeth: 20, pressureAngleDeg: 20, thickness: 8, color: '#4ecdc4' },
};
const listeners: Set<Listener> = new Set();

export function getParams(): GearPairParameters {
  return currentParams;
}

export function setParams(next: GearPairParameters) {
  currentParams = next;
  listeners.forEach((l) => l(currentParams));
}

export function onParamsChange(cb: Listener) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export async function importFile(file: File): Promise<GearPairParameters> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.json')) {
    const text = await file.text();
    const data = JSON.parse(text);
    const driver: Gear3DParameters = {
      module: data.driver?.module ?? 2,
      teeth: data.driver?.teeth ?? 40,
      pressureAngleDeg: data.driver?.pressureAngleDeg ?? 20,
      thickness: data.driver?.thickness ?? 8,
      color: data.driver?.color ?? '#ff6b35',
    };
    const driven: Gear3DParameters = {
      module: data.driven?.module ?? 2,
      teeth: data.driven?.teeth ?? 20,
      pressureAngleDeg: data.driven?.pressureAngleDeg ?? 20,
      thickness: data.driven?.thickness ?? 8,
      color: data.driven?.color ?? '#4ecdc4',
    };
    const params = { driver, driven };
    setParams(params);
    return params;
  }
  if (name.endsWith('.dxf') || name.endsWith('.step') || name.endsWith('.stp')) {
    // Placeholder: real CAD parsing should be added here using proper libraries
    // For now, we return current params and log a notice
    console.warn('CAD file parsing is not implemented. Using default parameters.');
    return currentParams;
  }
  throw new Error('Unsupported file format');
}

// expose for external integrations
declare global {
  interface Window {
    gearViewerApi?: {
      getParams: typeof getParams;
      setParams: typeof setParams;
      importFile: typeof importFile;
      onParamsChange: typeof onParamsChange;
    };
  }
}

if (typeof window !== 'undefined') {
  window.gearViewerApi = { getParams, setParams, importFile, onParamsChange };
}
