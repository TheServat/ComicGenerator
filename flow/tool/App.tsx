import React, { useState } from 'react';
import { FlowBundle } from './types';
import { SAMPLE_FLOW_BUNDLE, AVAILABLE_IMAGE_MODELS, DEFAULT_MODEL_NAME } from './constants';
import { TabImport } from './components/TabImport';
import { TabCharacters } from './components/TabCharacters';
import { TabPanels } from './components/TabPanels';
import { TabExport } from './components/TabExport';
import { IntroModal } from './components/IntroModal';
import { FileJson, Users, Layers, Eye, HelpCircle, Sparkles, ChevronRight, Cpu } from 'lucide-react';
export default function App() {
  const [bundle, setBundle] = useState<FlowBundle>(JSON.parse(JSON.stringify(SAMPLE_FLOW_BUNDLE)));
  const [selectedModel, setSelectedModel] = useState<string>(DEFAULT_MODEL_NAME);
  const [activeTab, setActiveTab] = useState<1 | 2 | 3 | 4>(1);
  const [showIntroModal, setShowIntroModal] = useState(false);
  // Compute counts
  const lockedCharsCount = bundle.characters.filter((c) => c.qaPassed && c.lockedMediaId).length;
  const passedPanelsCount = bundle.panels.filter((p) => p.status === 'passed').length;
  const handleNextStep = () => {
    if (activeTab < 4) {
      setActiveTab((activeTab + 1) as 1 | 2 | 3 | 4);
    }
  };
  const handlePrevStep = () => {
    if (activeTab > 1) {
      setActiveTab((activeTab - 1) as 1 | 2 | 3 | 4);
    }
  };
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-red-900 selection:text-red-100">
      {/* Top Studio Header Bar */}
      <header className="bg-slate-900/90 border-b border-slate-800 sticky top-0 z-30 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center text-white font-extrabold text-sm shadow-md shadow-red-950/50">
              UC
            </div>
            <div>
              <span className="font-extrabold tracking-wider text-white text-base block leading-none">
                {bundle.projectTitle || 'UNIVERSAL COMIC STUDIO'}
              </span>
              <span className="text-[10px] text-amber-400 font-mono">AUTOMATED QA & CONSISTENCY ENGINE</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Model Selector dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 shadow-inner">
              <Cpu className="w-4 h-4 text-amber-400 shrink-0" />
              <label className="text-[10px] font-bold text-slate-400 uppercase hidden sm:inline">Model:</label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer pr-1"
              >
                {AVAILABLE_IMAGE_MODELS.map((model) => (
                  <option key={model} value={model} className="bg-slate-900 text-white">
                    {model}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setShowIntroModal(true)}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg text-xs flex items-center gap-1.5 transition-colors"
              title="About Tool & Workflow Guide"
            >
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline text-xs font-medium">About Tool</span>
            </button>
          </div>
        </div>
        {/* 4 Wizard Tabs Navigation Bar */}
        <div className="bg-slate-950 border-t border-slate-800/80 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-start sm:justify-center gap-1 overflow-x-auto py-1.5 scrollbar-none">
            <button
              onClick={() => setActiveTab(1)}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 border ${
                activeTab === 1
                  ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-950/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <FileJson className="w-4 h-4 text-amber-300" />
              <span>1. Import & Art Direction</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
            <button
              onClick={() => setActiveTab(2)}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 border ${
                activeTab === 2
                  ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-950/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Users className="w-4 h-4 text-amber-300" />
              <span>2. Characters ({lockedCharsCount}/{bundle.characters.length})</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
            <button
              onClick={() => setActiveTab(3)}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 border ${
                activeTab === 3
                  ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-950/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Layers className="w-4 h-4 text-amber-300" />
              <span>3. Panels & Auto-QA ({passedPanelsCount}/{bundle.panels.length})</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0 hidden sm:block" />
            <button
              onClick={() => setActiveTab(4)}
              className={`px-4 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shrink-0 border ${
                activeTab === 4
                  ? 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-950/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Eye className="w-4 h-4 text-amber-300" />
              <span>4. Preview & Export</span>
            </button>
          </div>
        </div>
      </header>
      {/* Main Workspace Stage */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
        {activeTab === 1 && (
          <TabImport
            bundle={bundle}
            onChangeBundle={setBundle}
            onNextStep={handleNextStep}
          />
        )}
        {activeTab === 2 && (
          <TabCharacters
            bundle={bundle}
            onChangeBundle={setBundle}
            selectedModel={selectedModel}
            onNextStep={handleNextStep}
            onPrevStep={handlePrevStep}
          />
        )}
        {activeTab === 3 && (
          <TabPanels
            bundle={bundle}
            onChangeBundle={setBundle}
            selectedModel={selectedModel}
            onNextStep={handleNextStep}
            onPrevStep={handlePrevStep}
          />
        )}
        {activeTab === 4 && (
          <TabExport
            bundle={bundle}
            onPrevStep={handlePrevStep}
          />
        )}
      </main>
      {/* Introductory Modal */}
      <IntroModal isOpen={showIntroModal} onClose={() => setShowIntroModal(false)} />
    </div>
  );
}