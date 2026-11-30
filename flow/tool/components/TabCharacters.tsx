import React, { useState, useRef, useEffect } from 'react';
import { Character, FlowBundle } from '../types';
import { Flow } from 'flow-sdk';
import { performVisualQA } from '../services/qaChecker';
import { Users, Wand2, Lock, Unlock, Upload, CheckCircle2, XCircle, Loader2, Sparkles, AlertCircle, ArrowRight, ArrowLeft } from 'lucide-react';
interface TabCharactersProps {
  bundle: FlowBundle;
  onChangeBundle: (newBundle: FlowBundle) => void;
  selectedModel: string;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}
export const TabCharacters: React.FC<TabCharactersProps> = ({
  bundle,
  onChangeBundle,
  selectedModel,
  onNextStep,
  onPrevStep
}) => {
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; activeChar?: string } | null>(null);
  // Keep a ref to the latest bundle to avoid stale closures in loops!
  const bundleRef = useRef(bundle);
  useEffect(() => {
    bundleRef.current = bundle;
  }, [bundle]);
  const updateCharacterInRef = (charId: string, updates: Partial<Character>) => {
    const currentBundle = bundleRef.current;
    const updatedChars = currentBundle.characters.map((c) => (c.id === charId ? { ...c, ...updates } : c));
    const newBundle = { ...currentBundle, characters: updatedChars };
    bundleRef.current = newBundle;
    onChangeBundle(newBundle);
  };
  const handleGenerateCharacterSheet = async (char: Character): Promise<boolean> => {
    updateCharacterInRef(char.id, { status: 'generating', qaReason: undefined });
    try {
      const currentBundle = bundleRef.current;
      const prompt = `${currentBundle.artDirection.masterStyle}. ${char.referencePrompt}. Full body character reference sheet, clean plain light neutral background, head to toe visible figure, face close-up, sharp lines, zero text, no watermarks, full-bleed artwork.`;
      const genResult = await Flow.generate.image({
        prompt,
        aspectRatio: '3:4',
        modelDisplayName: selectedModel
      });
      updateCharacterInRef(char.id, { status: 'qa_verifying' });
      // Run automatic visual check against QA rules
      const qa = await performVisualQA(
        genResult.base64,
        genResult.mimeType,
        bundleRef.current.qaRules,
        `Character Reference Sheet for ${char.name}: ${char.referencePrompt}`
      );
      if (qa.passed) {
        updateCharacterInRef(char.id, {
          status: 'passed',
          lockedMediaId: genResult.mediaId,
          lockedBase64: genResult.base64,
          lockedMimeType: genResult.mimeType,
          qaPassed: true,
          qaReason: undefined
        });
        return true;
      } else {
        updateCharacterInRef(char.id, {
          status: 'failed',
          lockedMediaId: genResult.mediaId,
          lockedBase64: genResult.base64,
          lockedMimeType: genResult.mimeType,
          qaPassed: false,
          qaReason: qa.reason || 'Visual QA failed: potential cropping or border issue.'
        });
        return false;
      }
    } catch (err: any) {
      console.error(`Failed to generate character sheet for ${char.name}:`, err);
      updateCharacterInRef(char.id, {
        status: 'failed',
        qaPassed: false,
        qaReason: `Generation error: ${err.message || 'Unknown error'}`
      });
      return false;
    }
  };
  const handleSelectExistingAsset = async (char: Character) => {
    try {
      const item = await Flow.media.select({ filter: 'image' });
      if (item) {
        updateCharacterInRef(char.id, { status: 'qa_verifying' });
        const qa = await performVisualQA(
          item.base64,
          item.mimeType,
          bundleRef.current.qaRules,
          `Existing character asset for ${char.name}`
        );
        updateCharacterInRef(char.id, {
          lockedMediaId: item.mediaId,
          lockedBase64: item.base64,
          lockedMimeType: item.mimeType,
          qaPassed: qa.passed,
          qaReason: qa.passed ? undefined : qa.reason,
          status: qa.passed ? 'passed' : 'failed'
        });
      }
    } catch (err) {
      console.error("Failed to select media asset:", err);
    }
  };
  const handleFileUploadAsset = (char: Character, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      const matches = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (!matches) return;
      const mimeType = matches[1];
      const base64 = matches[2];
      updateCharacterInRef(char.id, { status: 'qa_verifying' });
      try {
        const uploadRes = await Flow.upload({
          base64,
          mimeType: mimeType as 'image/png' | 'image/jpeg',
          name: `${char.name}_reference`
        });
        const qa = await performVisualQA(
          base64,
          mimeType,
          bundleRef.current.qaRules,
          `Uploaded reference sheet for ${char.name}`
        );
        updateCharacterInRef(char.id, {
          lockedMediaId: uploadRes.mediaId,
          lockedBase64: base64,
          lockedMimeType: mimeType,
          qaPassed: qa.passed,
          qaReason: qa.passed ? undefined : qa.reason,
          status: qa.passed ? 'passed' : 'failed'
        });
      } catch (err: any) {
        console.error("Failed to upload custom character image:", err);
        updateCharacterInRef(char.id, { status: 'failed', qaReason: err.message });
      }
    };
    reader.readAsDataURL(file);
  };
  const handleToggleLock = (char: Character) => {
    if (char.qaPassed && char.lockedMediaId) {
      updateCharacterInRef(char.id, {
        qaPassed: !char.qaPassed
      });
    } else if (char.lockedMediaId) {
      updateCharacterInRef(char.id, {
        qaPassed: true,
        qaReason: undefined
      });
    }
  };
  const handleGenerateAllUnlocked = async () => {
    // Read from latest ref to avoid stale closures!
    const currentChars = bundleRef.current.characters;
    const unlocked = currentChars.filter((c) => !c.qaPassed || !c.lockedMediaId);
    if (unlocked.length === 0) return;
    setIsGeneratingBatch(true);
    setBatchProgress({ current: 0, total: unlocked.length });
    for (let i = 0; i < unlocked.length; i++) {
      const charToGen = unlocked[i];
      setBatchProgress({ current: i + 1, total: unlocked.length, activeChar: charToGen.name });
      await handleGenerateCharacterSheet(charToGen);
    }
    setIsGeneratingBatch(false);
    setBatchProgress(null);
  };
  const allLocked = bundle.characters.length > 0 && bundle.characters.every((c) => c.qaPassed && c.lockedMediaId);
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-wide">Precision Character Engine</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Generate clean 3:4 reference turnaround sheets. Active Model: <span className="text-amber-400 font-mono font-bold">{selectedModel}</span>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerateAllUnlocked}
            disabled={isGeneratingBatch || allLocked}
            className={`text-xs px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-all shadow-md ${
              allLocked
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                : isGeneratingBatch
                ? 'bg-red-800 text-slate-300 cursor-wait'
                : 'bg-red-600 hover:bg-red-500 text-white shadow-red-950/40'
            }`}
          >
            {isGeneratingBatch ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Generating ({batchProgress?.current}/{batchProgress?.total})...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4 text-amber-300" />
                <span>Generate All Unlocked Characters</span>
              </>
            )}
          </button>
        </div>
      </div>
      {/* Batch Progress Bar */}
      {isGeneratingBatch && batchProgress && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-white">Generating: <span className="text-red-400">{batchProgress.activeChar}</span></span>
            <span className="text-amber-400 font-mono">{Math.round((batchProgress.current / batchProgress.total) * 100)}%</span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-red-600 to-amber-500 h-full transition-all duration-300"
              style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}
      {/* Character Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {bundle.characters.map((char) => {
          const isLocked = Boolean(char.qaPassed && char.lockedMediaId);
          const isWorking = char.status === 'generating' || char.status === 'qa_verifying';
          return (
            <div
              key={char.id}
              className={`bg-slate-900 border rounded-xl overflow-hidden flex flex-col transition-all ${
                isLocked
                  ? 'border-emerald-500/50 shadow-emerald-950/20 shadow-lg'
                  : char.status === 'failed'
                  ? 'border-red-500/50'
                  : 'border-slate-800'
              }`}
            >
              {/* Card Header */}
              <div className="p-4 border-b border-slate-800/80 bg-slate-950/60 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    {char.name}
                    {isLocked && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{char.description}</p>
                </div>
                <button
                  onClick={() => handleToggleLock(char)}
                  disabled={!char.lockedMediaId}
                  className={`p-1.5 rounded-lg border transition-all ${
                    isLocked
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-800 hover:bg-emerald-900'
                      : char.lockedMediaId
                      ? 'bg-amber-950/80 text-amber-300 border-amber-800 hover:bg-amber-900'
                      : 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                  }`}
                  title={isLocked ? "Character Locked for Chained Panels" : "Click to Lock Character Sheet"}
                >
                  {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                </button>
              </div>
              {/* Character Reference Image Viewport (3:4 ratio) */}
              <div className="relative aspect-[3/4] bg-slate-950 flex items-center justify-center overflow-hidden group">
                {char.lockedBase64 ? (
                  <img
                    src={`data:${char.lockedMimeType || 'image/png'};base64,${char.lockedBase64}`}
                    alt={char.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="text-center p-6 space-y-2">
                    <Sparkles className="w-8 h-8 text-slate-700 mx-auto" />
                    <p className="text-xs text-slate-500 font-medium">No Reference Sheet Generated</p>
                  </div>
                )}
                {/* Status Overlay */}
                {isWorking && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-3 text-center z-20">
                    <Loader2 className="w-8 h-8 text-red-500 animate-spin" />
                    <span className="text-xs font-semibold text-white">
                      {char.status === 'generating' ? `Generating 3:4 Sheet (${selectedModel})...` : 'Running Visual QA Check...'}
                    </span>
                  </div>
                )}
                {/* QA Badge Overlay */}
                {char.lockedBase64 && !isWorking && (
                  <div className="absolute top-2 left-2 z-10">
                    {char.qaPassed ? (
                      <span className="bg-emerald-950/90 text-emerald-300 border border-emerald-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" /> QA PASSED
                      </span>
                    ) : (
                      <span className="bg-red-950/90 text-red-300 border border-red-700 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                        <XCircle className="w-3 h-3 text-red-400" /> QA REJECTED
                      </span>
                    )}
                  </div>
                )}
              </div>
              {/* QA Failure Reason alert */}
              {char.qaReason && !isWorking && (
                <div className="p-3 bg-red-950/50 border-t border-red-900/60 text-[11px] text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{char.qaReason}</span>
                </div>
              )}
              {/* Reference Prompt Field */}
              <div className="p-3 border-t border-slate-800/80 bg-slate-950/40 space-y-2 flex-1">
                <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Reference Sheet Prompt
                </label>
                <textarea
                  value={char.referencePrompt}
                  onChange={(e) => updateCharacterInRef(char.id, { referencePrompt: e.target.value })}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs text-slate-300 focus:outline-none focus:border-red-500 resize-none"
                  placeholder="Prompt for 3:4 full body turnaround..."
                />
              </div>
              {/* Card Action Controls */}
              <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleSelectExistingAsset(char)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 transition-colors"
                    title="Select from Flow Media Gallery"
                  >
                    Gallery
                  </button>
                  <label className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-medium border border-slate-700 cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileUploadAsset(char, e)}
                      className="hidden"
                    />
                  </label>
                </div>
                <button
                  onClick={() => handleGenerateCharacterSheet(char)}
                  disabled={isWorking}
                  className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                    isLocked
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                      : 'bg-red-600 hover:bg-red-500 text-white shadow-md'
                  }`}
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{char.lockedBase64 ? 'Regenerate' : 'Generate Sheet'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {/* Wizard Step Navigation Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
        {onPrevStep ? (
          <button
            onClick={onPrevStep}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-5 py-3 rounded-xl font-bold flex items-center gap-2 border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Back to Import</span>
          </button>
        ) : <div />}
        {onNextStep && (
          <button
            onClick={onNextStep}
            className="bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-red-950/40 transition-all"
          >
            <span>Next Step: Chained Panel Producer</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};