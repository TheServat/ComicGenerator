import React, { useState, useRef, useEffect } from 'react';
import { FlowBundle, Panel, PanelHistoryItem, Character } from '../types';
import { Flow } from 'flow-sdk';
import { performVisualQA } from '../services/qaChecker';
import { Layers, Wand2, Play, Pause, RefreshCw, CheckCircle2, XCircle, Loader2, Sparkles, History, Link2, ShieldAlert, ArrowRight, ArrowLeft, Download } from 'lucide-react';
interface TabPanelsProps {
  bundle: FlowBundle;
  onChangeBundle: (newBundle: FlowBundle) => void;
  selectedModel: string;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}
export const TabPanels: React.FC<TabPanelsProps> = ({
  bundle,
  onChangeBundle,
  selectedModel,
  onNextStep,
  onPrevStep
}) => {
  const [isBatchRunning, setIsBatchRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [activePanelId, setActivePanelId] = useState<string | null>(null);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);
  const pauseRef = useRef(false);
  pauseRef.current = isPaused;
  const bundleRef = useRef(bundle);
  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);
  const updatePanelInRef = (panelId: string, updates: Partial<Panel>) => {
    const currentBundle = bundleRef.current;
    const updatedPanels = currentBundle.panels.map((p) => (p.id === panelId ? { ...p, ...updates } : p));
    const newBundle = { ...currentBundle, panels: updatedPanels };
    bundleRef.current = newBundle;
    onChangeBundle(newBundle);
  };
  /**
   * Core Panel Generator & Visual QA Loop
   */
  const generateSinglePanel = async (panel: Panel, retryCount = 0): Promise<boolean> => {
    setActivePanelId(panel.id);
    updatePanelInRef(panel.id, { status: 'generating', retryCount });
    try {
      const currentBundle = bundleRef.current;
      const refMediaIds: string[] = [];
      // Add Global Style Anchor if available
      if (currentBundle.globalStyle?.mediaId) {
        refMediaIds.push(currentBundle.globalStyle.mediaId);
      }
      // Add character references ONLY for characters explicitly listed in charactersToUse
      const featuredCharObjs = panel.charactersToUse
        .map((charIdOrName) => currentBundle.characters.find((c) => c.id === charIdOrName || c.name === charIdOrName))
        .filter(Boolean) as Character[];
      featuredCharObjs.forEach((char) => {
        if (char.lockedMediaId && !refMediaIds.includes(char.lockedMediaId)) {
          refMediaIds.push(char.lockedMediaId);
        }
      });
      // Add Previous Panel if chained
      if (panel.chainPreviousPanel) {
        const panelIdx = currentBundle.panels.findIndex((p) => p.id === panel.id);
        if (panelIdx > 0) {
          const prevPanel = currentBundle.panels[panelIdx - 1];
          const prevLockedHistory = prevPanel.lockedHistoryIndex !== undefined
            ? prevPanel.history[prevPanel.lockedHistoryIndex]
            : prevPanel.history[prevPanel.history.length - 1];
          if (prevLockedHistory?.mediaId && !refMediaIds.includes(prevLockedHistory.mediaId)) {
            refMediaIds.push(prevLockedHistory.mediaId);
          }
        }
      }
      // Max 10 reference images allowed by model
      const finalRefMediaIds = refMediaIds.slice(0, 10);
      // Build explicit character differentiation prompt text
      let charPromptDetails = "";
      if (featuredCharObjs.length > 0) {
        const charNames = featuredCharObjs.map((c) => c.name).join(", ");
        const charDescs = featuredCharObjs.map((c) => `${c.name} (${c.description})`).join("; ");
        charPromptDetails = `. Featured characters in shot: [${charNames}]. Details: ${charDescs}. Maintain distinct individual appearances matching their locked reference sheets. Do NOT create duplicate clone people.`;
      }
      // 2. Build prompt with master style and corrective constraints if retrying
      let fullPrompt = `${currentBundle.artDirection.masterStyle}. ${panel.prompt}. Scene requirement: ${panel.continuityNote}${charPromptDetails}`;
      if (retryCount > 0) {
        fullPrompt += `. STRICT CORRECTION ATTEMPT #${retryCount}: Single frame full-bleed comic panel artwork ONLY. Absolutely NO white margins, NO text, NO speech bubbles, NO black border frames, NO multi-panel split layout. Clean unified shot.`;
      }
      // 3. Call Flow.generate.image
      const genResult = await Flow.generate.image({
        prompt: fullPrompt,
        aspectRatio: panel.aspectRatio,
        referenceImageMediaIds: finalRefMediaIds.length > 0 ? finalRefMediaIds : undefined,
        modelDisplayName: selectedModel
      });
      // 4. Perform Visual QA Check
      updatePanelInRef(panel.id, { status: 'qa_verifying' });
      const qaResult = await performVisualQA(
        genResult.base64,
        genResult.mimeType,
        currentBundle.qaRules,
        panel.prompt
      );
      const freshPanel = bundleRef.current.panels.find((p) => p.id === panel.id) || panel;
      const historyItem: PanelHistoryItem = {
        base64: genResult.base64,
        mimeType: genResult.mimeType,
        mediaId: genResult.mediaId,
        qaPassed: qaResult.passed,
        qaReason: qaResult.reason,
        timestamp: Date.now()
      };
      const newHistory = [...freshPanel.history, historyItem];
      if (qaResult.passed) {
        updatePanelInRef(panel.id, {
          status: 'passed',
          qaReason: undefined,
          history: newHistory,
          lockedHistoryIndex: newHistory.length - 1
        });
        return true;
      } else {
        if (retryCount < currentBundle.qaRules.maxAutoRetries) {
          console.warn(`Panel ${panel.fileName} QA failed. Auto retrying (${retryCount + 1}/${currentBundle.qaRules.maxAutoRetries})...`);
          updatePanelInRef(panel.id, { history: newHistory });
          return await generateSinglePanel({ ...freshPanel, history: newHistory }, retryCount + 1);
        } else {
          updatePanelInRef(panel.id, {
            status: 'failed',
            qaReason: qaResult.reason || 'QA failed: Max retries exceeded.',
            history: newHistory,
            lockedHistoryIndex: newHistory.length - 1
          });
          return false;
        }
      }
    } catch (err: any) {
      console.error(`Error generating panel ${panel.fileName}:`, err);
      updatePanelInRef(panel.id, {
        status: 'failed',
        qaReason: `Generation error: ${err.message || 'Unknown failure'}`
      });
      return false;
    }
  };
  const handleGenerateAllUnlocked = async () => {
    setIsBatchRunning(true);
    setIsPaused(false);
    pauseRef.current = false;
    const toProcess = bundleRef.current.panels.filter((p) => p.status !== 'passed');
    setBatchProgress({ current: 0, total: toProcess.length });
    for (let i = 0; i < toProcess.length; i++) {
      while (pauseRef.current) {
        await new Promise((r) => setTimeout(r, 500));
      }
      setBatchProgress({ current: i + 1, total: toProcess.length });
      const currentP = bundleRef.current.panels.find((p) => p.id === toProcess[i].id) || toProcess[i];
      await generateSinglePanel(currentP);
    }
    setIsBatchRunning(false);
    setActivePanelId(null);
    setBatchProgress(null);
  };
  const handleRetryFailed = async () => {
    const failedPanels = bundleRef.current.panels.filter((p) => p.status === 'failed');
    if (failedPanels.length === 0) return;
    setIsBatchRunning(true);
    setIsPaused(false);
    pauseRef.current = false;
    setBatchProgress({ current: 0, total: failedPanels.length });
    for (let i = 0; i < failedPanels.length; i++) {
      while (pauseRef.current) {
        await new Promise((r) => setTimeout(r, 500));
      }
      setBatchProgress({ current: i + 1, total: failedPanels.length });
      const currentP = bundleRef.current.panels.find((p) => p.id === failedPanels[i].id) || failedPanels[i];
      await generateSinglePanel(currentP, 0);
    }
    setIsBatchRunning(false);
    setActivePanelId(null);
    setBatchProgress(null);
  };
  const handleDownloadPanelImage = async (panel: Panel, item: PanelHistoryItem) => {
    try {
      await Flow.download({
        base64: item.base64,
        mimeType: 'image/png',
        filename: panel.fileName
      });
    } catch (err) {
      console.error("Failed to download panel:", err);
    }
  };
  const handleTogglePause = () => {
    setIsPaused(!isPaused);
  };
  const handleSelectHistoryItem = (panel: Panel, index: number) => {
    const item = panel.history[index];
    updatePanelInRef(panel.id, {
      lockedHistoryIndex: index,
      status: item.qaPassed ? 'passed' : 'failed',
      qaReason: item.qaReason
    });
  };
  // Group panels by page number
  const pageMap: Record<number, Panel[]> = {};
  bundle.panels.forEach((p) => {
    if (!pageMap[p.pageNumber]) pageMap[p.pageNumber] = [];
    pageMap[p.pageNumber].push(p);
  });
  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Top Header & Batch Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-wide">Chained Panel Producer & Auto-QA</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Generate sequential comic panels. Active Model: <span className="text-amber-400 font-mono font-bold">{selectedModel}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleGenerateAllUnlocked}
            disabled={isBatchRunning && !isPaused}
            className="bg-red-600 hover:bg-red-500 text-white text-xs px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-md transition-all disabled:opacity-50"
          >
            <Wand2 className="w-4 h-4 text-amber-300" />
            <span>Generate All Unlocked Panels</span>
          </button>
          {isBatchRunning && (
            <button
              onClick={handleTogglePause}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs px-3.5 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors"
            >
              {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4 text-amber-400" />}
              <span>{isPaused ? "Resume" : "Pause"}</span>
            </button>
          )}
          <button
            onClick={handleRetryFailed}
            disabled={isBatchRunning}
            className="bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-800 text-xs px-3.5 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4 text-amber-400" />
            <span>Retry Failed Panels</span>
          </button>
        </div>
      </div>
      {/* Progress Bar */}
      {isBatchRunning && batchProgress && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-white flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-red-500 animate-spin" />
              Batch Progress: Panel <span className="text-red-400">{batchProgress.current}</span> of {batchProgress.total}
            </span>
            <span className="text-amber-400 font-mono">{Math.round((batchProgress.current / batchProgress.total) * 100)}%</span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-red-600 via-amber-500 to-emerald-500 h-full transition-all duration-300"
              style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}
      {/* Pages & Panels */}
      {Object.entries(pageMap).map(([pageStr, panels]) => {
        const pageNum = parseInt(pageStr);
        return (
          <div key={pageNum} className="space-y-4">
            {/* Page Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-3">
                <span className="bg-red-950 text-red-400 border border-red-800 text-xs font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Page {pageNum}
                </span>
                <span className="text-xs text-slate-400">({panels.length} panels)</span>
              </div>
            </div>
            {/* Panel Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {panels.map((panel) => {
                const activeHistoryIndex = panel.lockedHistoryIndex !== undefined ? panel.lockedHistoryIndex : panel.history.length - 1;
                const activeHistoryItem = panel.history[activeHistoryIndex];
                const isWorking = panel.status === 'generating' || panel.status === 'qa_verifying';
                const isLocked = panel.status === 'passed' && activeHistoryItem;
                return (
                  <div
                    key={panel.id}
                    className={`bg-slate-900 border rounded-xl overflow-hidden flex flex-col transition-all ${
                      isLocked
                        ? 'border-emerald-500/40 shadow-emerald-950/20'
                        : panel.status === 'failed'
                        ? 'border-red-500/40'
                        : 'border-slate-800'
                    }`}
                  >
                    {/* Top Panel Meta Info Bar */}
                    <div className="p-3.5 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                          {panel.fileName}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider font-mono px-2 py-0.5 rounded bg-slate-800/80 text-amber-300 border border-slate-700">
                          {panel.layoutType.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                          {panel.aspectRatio}
                        </span>
                      </div>
                      {/* Chain Previous Panel Toggle */}
                      <label className="flex items-center gap-1.5 cursor-pointer text-xs font-medium text-slate-300 hover:text-white">
                        <input
                          type="checkbox"
                          checked={panel.chainPreviousPanel}
                          onChange={(e) => updatePanelInRef(panel.id, { chainPreviousPanel: e.target.checked })}
                          className="rounded border-slate-700 text-red-600 focus:ring-0"
                        />
                        <Link2 className={`w-3.5 h-3.5 ${panel.chainPreviousPanel ? 'text-amber-400' : 'text-slate-500'}`} />
                        <span className="text-[11px]">Chain Prev</span>
                      </label>
                    </div>
                    {/* Image Display Area: object-contain to show full image without cropping! */}
                    <div className="relative bg-slate-950 min-h-[260px] flex items-center justify-center overflow-hidden p-2 group">
                      {activeHistoryItem ? (
                        <img
                          src={`data:${activeHistoryItem.mimeType};base64,${activeHistoryItem.base64}`}
                          alt={panel.fileName}
                          className="w-full max-h-96 object-contain rounded transition-transform duration-300 group-hover:scale-102"
                        />
                      ) : (
                        <div className="text-center p-6 space-y-2">
                          <Sparkles className="w-8 h-8 text-slate-700 mx-auto" />
                          <p className="text-xs text-slate-500">Panel Not Generated Yet</p>
                        </div>
                      )}
                      {/* Working Overlay */}
                      {isWorking && (
                        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 text-center z-20">
                          <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
                          <span className="text-xs font-semibold text-white">
                            {panel.status === 'generating' ? `Generating Panel (${selectedModel})...` : 'Verifying Visual QA Rules...'}
                          </span>
                        </div>
                      )}
                      {/* QA Status Badge */}
                      {activeHistoryItem && !isWorking && (
                        <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
                          {activeHistoryItem.qaPassed ? (
                            <span className="bg-emerald-950/90 text-emerald-300 border border-emerald-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" /> QA PASSED
                            </span>
                          ) : (
                            <span className="bg-red-950/90 text-red-300 border border-red-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                              <XCircle className="w-3 h-3 text-red-400" /> QA FAILED
                            </span>
                          )}
                        </div>
                      )}
                      {/* Quick Download Single Panel Button */}
                      {activeHistoryItem && !isWorking && (
                        <button
                          onClick={() => handleDownloadPanelImage(panel, activeHistoryItem)}
                          className="absolute bottom-3 right-3 z-10 p-2 bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 rounded-lg text-xs flex items-center gap-1 shadow-lg transition-colors"
                          title="Download Image File"
                        >
                          <Download className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-[10px] font-mono">{panel.fileName}</span>
                        </button>
                      )}
                    </div>
                    {/* QA Failure Reason Alert */}
                    {activeHistoryItem && !activeHistoryItem.qaPassed && !isWorking && (
                      <div className="p-3 bg-red-950/60 border-t border-red-900/80 text-[11px] text-red-200 flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-red-300">QA Violation: {activeHistoryItem.qaReason || "Visual rules failed"}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">Use manual retry or edit prompt to correct.</div>
                        </div>
                      </div>
                    )}
                    {/* Characters In Use Tags */}
                    <div className="p-3 bg-slate-950/40 border-t border-slate-800/80 flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Characters:</span>
                      {panel.charactersToUse.map((cId) => {
                        const charObj = bundle.characters.find((c) => c.id === cId || c.name === cId);
                        return (
                          <span key={cId} className="bg-slate-800 border border-slate-700 text-slate-200 text-[10px] px-2 py-0.5 rounded font-medium">
                            {charObj ? charObj.name : cId}
                          </span>
                        );
                      })}
                    </div>
                    {/* Editable Prompt & Continuity Note */}
                    <div className="p-3 space-y-2 flex-1 bg-slate-950/20">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                          Continuity Note
                        </label>
                        <input
                          type="text"
                          value={panel.continuityNote}
                          onChange={(e) => updatePanelInRef(panel.id, { continuityNote: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                          Panel Prompt
                        </label>
                        <textarea
                          value={panel.prompt}
                          onChange={(e) => updatePanelInRef(panel.id, { prompt: e.target.value })}
                          rows={3}
                          className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs text-slate-200 focus:outline-none focus:border-red-500 resize-none"
                        />
                      </div>
                    </div>
                    {/* History Thumbnail Bar */}
                    {panel.history.length > 0 && (
                      <div className="p-3 bg-slate-950 border-t border-slate-800/80 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold uppercase">
                          <span className="flex items-center gap-1">
                            <History className="w-3 h-3 text-amber-400" /> Iteration History ({panel.history.length})
                          </span>
                          <span>Click to Lock Best</span>
                        </div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                          {panel.history.map((hist, hIdx) => {
                            const isSelected = activeHistoryIndex === hIdx;
                            return (
                              <button
                                key={hIdx}
                                onClick={() => handleSelectHistoryItem(panel, hIdx)}
                                className={`relative shrink-0 w-12 h-12 rounded border overflow-hidden transition-all ${
                                  isSelected
                                    ? 'border-emerald-400 ring-2 ring-emerald-500/50 scale-105'
                                    : 'border-slate-800 opacity-60 hover:opacity-100'
                                }`}
                              >
                                <img
                                  src={`data:${hist.mimeType};base64,${hist.base64}`}
                                  alt={`Iter ${hIdx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                                {hist.qaPassed && (
                                  <div className="absolute bottom-0 right-0 bg-emerald-500 w-2.5 h-2.5 rounded-tl-sm" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {/* Card Controls */}
                    <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {panel.history.length} Version{panel.history.length === 1 ? '' : 's'}
                      </span>
                      <button
                        onClick={() => generateSinglePanel(panel, 0)}
                        disabled={isWorking}
                        className="bg-red-600 hover:bg-red-500 text-white text-xs px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 shadow-md transition-all disabled:opacity-50"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        <span>{activeHistoryItem ? 'Regenerate' : 'Generate Panel'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {/* Wizard Step Navigation Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
        {onPrevStep ? (
          <button
            onClick={onPrevStep}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-5 py-3 rounded-xl font-bold flex items-center gap-2 border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Back to Characters</span>
          </button>
        ) : <div />}
        {onNextStep && (
          <button
            onClick={onNextStep}
            className="bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-red-950/40 transition-all"
          >
            <span>Next Step: Live Layout Preview & Export</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};