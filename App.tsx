import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, Grid } from '@react-three/drei';
import { DuctType, DEFAULT_PARAMS, DuctDimensions } from './types';
import { StraightDuct, ElbowDuct, ReducerDuct, OffsetDuct, JunctionDuct, PantsDuct } from './components/DuctMesh';
import { Settings, Info, Ruler, CornerDownLeft, ArrowRightLeft, Spline, Split, GitBranch } from 'lucide-react';

const Controls = ({ 
  type, 
  params, 
  setParams 
}: { 
  type: DuctType, 
  params: DuctDimensions, 
  setParams: (p: DuctDimensions) => void 
}) => {
  
  const handleChange = (key: keyof DuctDimensions, value: number) => {
    setParams({ ...params, [key]: value });
  };

  const InputRow = ({ label, propKey, min = 0, max = 3000, step = 10 }: { label: string, propKey: keyof DuctDimensions, min?: number, max?: number, step?: number }) => (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <label className="text-xs font-medium text-gray-600 uppercase">{label}</label>
        <span className="text-xs text-gray-500 font-mono">{params[propKey]} mm</span>
      </div>
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step}
        value={params[propKey] || 0} 
        onChange={(e) => handleChange(propKey, parseFloat(e.target.value))}
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
    </div>
  );

  return (
    <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-100 w-80 max-h-[80vh] overflow-y-auto pointer-events-auto">
      <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-100">
        <Settings className="w-4 h-4 text-blue-600" />
        <h2 className="text-sm font-bold text-gray-800">Parameters</h2>
      </div>

      <InputRow label="Main Width (a)" propKey="a" />
      <InputRow label="Main Height (b)" propKey="b" />
      
      {(type === DuctType.STRAIGHT || type === DuctType.REDUCER || type === DuctType.OFFSET || type === DuctType.JUNCTION) && (
        <InputRow label="Length (L)" propKey="l" />
      )}

      {type === DuctType.ELBOW && (
         <InputRow label="Throat Radius (r)" propKey="radius" min={50} max={1000} />
      )}

      {/* Output Dimensions for Reducer and Offset */}
      {(type === DuctType.REDUCER || type === DuctType.OFFSET) && (
        <>
          <div className="my-3 border-t border-gray-100 pt-3">
             <span className="text-xs font-bold text-gray-400 block mb-2">OUTPUT SIZE</span>
             <InputRow label="Width 2 (a2)" propKey="a2" />
             <InputRow label="Height 2 (b2)" propKey="b2" />
          </div>
        </>
      )}

      {(type === DuctType.OFFSET || type === DuctType.REDUCER) && (
        <>
          <div className="my-3 border-t border-gray-100 pt-3">
            <span className="text-xs font-bold text-gray-400 block mb-2">
                {type === DuctType.REDUCER ? 'ECCENTRICITY & EXTENSIONS' : 'OFFSET CONFIG'}
            </span>
            <InputRow label="Offset X" propKey="offsetX" min={-500} max={500} />
            <InputRow label="Offset Y" propKey="offsetY" min={-500} max={500} />
            <div className="pt-2">
              <span className="text-[10px] font-bold text-gray-400 block mb-2 uppercase">Extensions</span>
              <InputRow label="Straight 1 (Start)" propKey="straight1" max={1000} />
              <InputRow label="Straight 2 (End)" propKey="straight2" max={1000} />
            </div>
          </div>
        </>
      )}

      {(type === DuctType.JUNCTION || type === DuctType.PANTS) && (
        <>
          <div className="my-3 border-t border-gray-100 pt-3">
            <span className="text-xs font-bold text-gray-400 block mb-2">BRANCH SETTINGS</span>
            <InputRow label="Branch Width (a2)" propKey="a2" max={params.a} />
            <InputRow label="Right Radius" propKey="radius" min={50} max={1000} />
            {type === DuctType.PANTS && (
              <InputRow label="Left Radius" propKey="radius2" min={50} max={1000} />
            )}
            
            <div className="pt-2">
              <span className="text-[10px] font-bold text-gray-400 block mb-2 uppercase">Extensions</span>
              <InputRow label="Inlet Straight" propKey="straight1" max={500} />
              <InputRow label={type === DuctType.JUNCTION ? "Branch Extension" : "Right Extension"} propKey="straight2" max={500} />
              {type === DuctType.PANTS && (
                <InputRow label="Left Extension" propKey="straight3" max={500} />
              )}
            </div>
          </div>
        </>
      )}
      
      <div className="mt-4 pt-4 border-t border-gray-100">
        <InputRow label="Thickness (s)" propKey="thickness" min={1} max={10} step={0.5} />
      </div>
    </div>
  );
};

const TypeSelector = ({ current, onSelect }: { current: DuctType, onSelect: (t: DuctType) => void }) => {
  const buttons = [
    { type: DuctType.STRAIGHT, icon: Ruler, label: 'Straight' },
    { type: DuctType.ELBOW, icon: CornerDownLeft, label: 'Elbow' },
    { type: DuctType.REDUCER, icon: Spline, label: 'Reducer' },
    { type: DuctType.OFFSET, icon: ArrowRightLeft, label: 'Offset' },
    { type: DuctType.JUNCTION, icon: GitBranch, label: 'Junction' },
    { type: DuctType.PANTS, icon: Split, label: 'Y-Piece' },
  ];

  return (
    <div className="flex flex-col gap-2 bg-white p-2 rounded-xl shadow-lg border border-gray-100 pointer-events-auto overflow-y-auto max-h-[80vh]">
      {buttons.map((btn) => (
        <button
          key={btn.type}
          onClick={() => onSelect(btn.type)}
          className={`flex flex-col items-center justify-center p-3 rounded-lg transition-all w-20 h-20 shrink-0 ${
            current === btn.type 
              ? 'bg-blue-50 text-blue-600 border border-blue-200' 
              : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <btn.icon className="w-6 h-6 mb-1" />
          <span className="text-[10px] font-medium text-center leading-tight">{btn.label}</span>
        </button>
      ))}
    </div>
  );
};

const App = () => {
  const [ductType, setDuctType] = useState<DuctType>(DuctType.STRAIGHT);
  
  // State for all types so values persist when switching
  const [params, setAllParams] = useState<Record<DuctType, DuctDimensions>>({
    ...DEFAULT_PARAMS
  });

  const handleParamChange = (newParams: DuctDimensions) => {
    setAllParams(prev => ({
      ...prev,
      [ductType]: newParams
    }));
  };

  const CurrentModel = () => {
    const p = params[ductType];
    switch (ductType) {
      case DuctType.STRAIGHT: return <StraightDuct params={p} />;
      case DuctType.ELBOW: return <ElbowDuct params={p} />;
      case DuctType.REDUCER: return <ReducerDuct params={p} />;
      case DuctType.OFFSET: return <OffsetDuct params={p} />;
      case DuctType.JUNCTION: return <JunctionDuct params={p} />;
      case DuctType.PANTS: return <PantsDuct params={p} />;
      default: return null;
    }
  };

  return (
    <div className="relative w-full h-screen bg-gray-50">
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Canvas shadows camera={{ position: [2000, 2000, 2000], fov: 45, far: 10000 }}>
          <color attach="background" args={['#f0f2f5']} />
          <Stage environment="city" intensity={0.5} adjustCamera={false}>
            <CurrentModel />
          </Stage>
          <Grid 
            infiniteGrid 
            cellSize={100} 
            sectionSize={1000} 
            fadeDistance={5000} 
            sectionColor="#cbd5e1" 
            cellColor="#e2e8f0" 
          />
          <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 1.75} />
        </Canvas>
      </div>

      {/* UI Overlay */}
      <div className="absolute top-6 left-6 z-10 flex flex-col gap-4 pointer-events-none">
        <header className="bg-white/90 backdrop-blur-md px-6 py-4 rounded-xl shadow-sm border border-gray-200 pointer-events-auto">
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <span className="bg-blue-600 text-white p-1 rounded">AC</span> 
            Parametric Duct Modeler
          </h1>
          <p className="text-xs text-gray-500 mt-1">Based on ATC technical standards</p>
        </header>
        
        <TypeSelector current={ductType} onSelect={setDuctType} />
      </div>

      <div className="absolute top-6 right-6 z-10 pointer-events-none">
        <Controls 
          type={ductType} 
          params={params[ductType]} 
          setParams={handleParamChange} 
        />
        
        <div className="mt-4 bg-blue-50 p-4 rounded-xl border border-blue-100 text-blue-800 text-xs pointer-events-auto max-w-xs ml-auto">
           <div className="flex items-start gap-2">
             <Info className="w-4 h-4 shrink-0 mt-0.5" />
             <p>Use left click to rotate, right click to pan, and scroll to zoom.</p>
           </div>
        </div>
      </div>
    </div>
  );
};

export default App;
