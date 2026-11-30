import React, { useState } from 'react';
import { FlowBundle } from '../types';
import { Flow } from 'flow-sdk';
import { SAMPLE_FLOW_BUNDLE } from '../constants';
import { FileJson, Upload, RefreshCw, Image, Sparkles, Check, AlertCircle, Trash2, ArrowRight } from 'lucide-react';
interface TabImportProps {
  bundle: FlowBundle;
  onChangeBundle: (newBundle: FlowBundle) => void;
  onNextStep?: () => void;
}
export const TabImport: React.FC<TabImportProps> = ({ bundle, onChangeBundle, onNextStep }) => {
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [showPasteArea, setShowPasteArea] = useState(false);
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        validateAndApplyJSON(parsed);
        setJsonError(null);
      } catch (err: any) {
        setJsonError("Invalid JSON format: " + err.message);
      }
    };
    reader.readAsText(file);
  };
  const handleParseTextJSON = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      validateAndApplyJSON(parsed);
      setJsonError(null);
      setShowPasteArea(false);
    } catch (err: any) {
      setJsonError("Invalid JSON text: " + err.message);
    }
  };
  const validateAndApplyJSON = (data: any) => {
    if (!data.projectTitle || !data.artDirection || !data.characters || !data.panels) {
      throw new Error("Missing required root fields (projectTitle, artDirection, characters, panels)");
    }
    const updated: FlowBundle = {
      projectTitle: data.projectTitle || "UNTITLED COMIC",
      artDirection: {
        masterStyle: data.artDirection?.masterStyle || "",
        negativePrompt: data.artDirection?.negativePrompt || ""
      },
      qaRules: {
        forbidText: Boolean(data.qaRules?.forbidText ?? true),
        forbidBorders: Boolean(data.qaRules?.forbidBorders ?? true),
        strictCharacterMatch: Boolean(data.qaRules?.strictCharacterMatch ?? true),
        maxAutoRetries: Number(data.qaRules?.maxAutoRetries ?? 2)
      },
      characters: Array.isArray(data.characters) ? data.characters.map((c: any, i: number) => ({
        id: c.id || `char_${i + 1}`,
        name: c.name || `Character ${i + 1}`,
        description: c.description || "",
        referencePrompt: c.referencePrompt || "",
        lockedMediaId: c.lockedMediaId,
        lockedBase64: c.lockedBase64,
        lockedMimeType: c.lockedMimeType,
        qaPassed: c.qaPassed,
        qaReason: c.qaReason
      })) : [],
      panels: Array.isArray(data.panels) ? data.panels.map((p: any, i: number) => ({
        id: p.id || `panel_${i + 1}`,
        pageNumber: Number(p.pageNumber || 1),
        panelIndex: Number(p.panelIndex || i + 1),
        fileName: p.fileName || `p0${p.pageNumber || 1}_${i + 1}.png`,
        layoutType: p.layoutType || "asymmetric_story",
        aspectRatio: p.aspectRatio || "16:9",
        charactersToUse: Array.isArray(p.charactersToUse) ? p.charactersToUse : [],
        continuityNote: p.continuityNote || "",
        prompt: p.prompt || "",
        chainPreviousPanel: Boolean(p.chainPreviousPanel ?? false),
        status: 'idle',
        retryCount: 0,
        history: []
      })) : [],
      globalStyle: data.globalStyle
    };
    onChangeBundle(updated);
  };
  const handleSelectGlobalStyle = async () => {
    try {
      const selected = await Flow.media.select({ filter: 'image' });
      if (selected) {
        onChangeBundle({
          ...bundle,
          globalStyle: {
            mediaId: selected.mediaId,
            base64: selected.base64,
            mimeType: selected.mimeType,
            sourceName: selected.name
          }
        });
      }
    } catch (err) {
      console.error("Failed to select media:", err);
    }
  };
  const handleClearGlobalStyle = () => {
    onChangeBundle({
      ...bundle,
      globalStyle: undefined
    });
  };
  const handleResetToDefault = () => {
    onChangeBundle(JSON.parse(JSON.stringify(SAMPLE_FLOW_BUNDLE)));
    setJsonError(null);
  };
  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Top Banner: Project Title & Import Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileJson className="w-5 h-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-wide">{bundle.projectTitle}</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Loaded project containing <span className="text-red-400 font-semibold">{bundle.characters.length} characters</span> and <span className="text-red-400 font-semibold">{bundle.panels.length} panels</span>.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs px-3.5 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
            <Upload className="w-4 h-4 text-red-400" />
            <span>Upload flow-bundle.json</span>
            <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
          </label>
          <button
            onClick={() => setShowPasteArea(!showPasteArea)}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs px-3.5 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            <FileJson className="w-4 h-4 text-amber-400" />
            <span>{showPasteArea ? "Hide JSON Input" : "Paste JSON"}</span>
          </button>
          <button
            onClick={handleResetToDefault}
            className="bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-800/60 text-xs px-3.5 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-red-400" />
            <span>Reset Sample</span>
          </button>
        </div>
      </div>
      {/* Optional Paste Area */}
      {showPasteArea && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Paste JSON Content</span>
            <button
              onClick={handleParseTextJSON}
              className="bg-red-600 hover:bg-red-500 text-white text-xs px-3 py-1.5 rounded font-medium flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" /> Parse & Load
            </button>
          </div>
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder='Paste {"projectTitle": "...", "artDirection": {...}, "qaRules": {...}, "characters": [...], "panels": [...]}'
            rows={6}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-red-500/70"
          />
        </div>
      )}
      {jsonError && (
        <div className="bg-red-950/80 border border-red-800 text-red-200 text-xs p-3.5 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{jsonError}</span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Editable Art Direction Box */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Dynamic Art Direction</h3>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Project Title
            </label>
            <input
              type="text"
              value={bundle.projectTitle}
              onChange={(e) => onChangeBundle({ ...bundle, projectTitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-medium text-white focus:outline-none focus:border-red-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Master Style Prompt (<span className="text-amber-400">artDirection.masterStyle</span>)
            </label>
            <textarea
              value={bundle.artDirection.masterStyle}
              onChange={(e) => onChangeBundle({
                ...bundle,
                artDirection: { ...bundle.artDirection, masterStyle: e.target.value }
              })}
              rows={4}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 focus:outline-none focus:border-red-500"
              placeholder="e.g. High-contrast graphic novel illustration, dramatic line art, rich cel-shading..."
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Negative Prompt (<span className="text-red-400">artDirection.negativePrompt</span>)
            </label>
            <textarea
              value={bundle.artDirection.negativePrompt}
              onChange={(e) => onChangeBundle({
                ...bundle,
                artDirection: { ...bundle.artDirection, negativePrompt: e.target.value }
              })}
              rows={3}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 focus:outline-none focus:border-red-500"
              placeholder="e.g. text, watermark, speech bubble, white borders..."
            />
          </div>
        </div>
        {/* QA Rules & Global Style Box */}
        <div className="space-y-6">
          {/* QA Rules Toggles */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white uppercase tracking-wider">Automated Visual QA Rules</span>
              <span className="text-[10px] bg-red-950/80 text-red-300 border border-red-800 px-2 py-0.5 rounded font-mono">DYNAMIC</span>
            </div>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-slate-700">
                <input
                  type="checkbox"
                  checked={bundle.qaRules.forbidText}
                  onChange={(e) => onChangeBundle({
                    ...bundle,
                    qaRules: { ...bundle.qaRules, forbidText: e.target.checked }
                  })}
                  className="mt-0.5 rounded border-slate-700 text-red-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">Forbid Text (<code className="text-amber-400 font-normal">forbidText</code>)</div>
                  <div className="text-[11px] text-slate-400">Strictly verify generated images contain zero text, speech bubbles, signatures, or logos.</div>
                </div>
              </label>
              <label className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-slate-700">
                <input
                  type="checkbox"
                  checked={bundle.qaRules.forbidBorders}
                  onChange={(e) => onChangeBundle({
                    ...bundle,
                    qaRules: { ...bundle.qaRules, forbidBorders: e.target.checked }
                  })}
                  className="mt-0.5 rounded border-slate-700 text-red-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">Forbid Borders & Multi-Splits (<code className="text-amber-400 font-normal">forbidBorders</code>)</div>
                  <div className="text-[11px] text-slate-400">Enforce full-bleed artwork. Reject white margins, letterboxes, or nested grid sub-panels.</div>
                </div>
              </label>
              <label className="flex items-start gap-3 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 cursor-pointer hover:border-slate-700">
                <input
                  type="checkbox"
                  checked={bundle.qaRules.strictCharacterMatch}
                  onChange={(e) => onChangeBundle({
                    ...bundle,
                    qaRules: { ...bundle.qaRules, strictCharacterMatch: e.target.checked }
                  })}
                  className="mt-0.5 rounded border-slate-700 text-red-600 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">Strict Character Match (<code className="text-amber-400 font-normal">strictCharacterMatch</code>)</div>
                  <div className="text-[11px] text-slate-400">Verify character faces, outfit colors, and features accurately match reference sheets.</div>
                </div>
              </label>
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Max Auto Retries</div>
                  <div className="text-[11px] text-slate-400">Automatic regeneration attempts when QA fails</div>
                </div>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={bundle.qaRules.maxAutoRetries}
                  onChange={(e) => onChangeBundle({
                    ...bundle,
                    qaRules: { ...bundle.qaRules, maxAutoRetries: Math.max(0, parseInt(e.target.value) || 0) }
                  })}
                  className="w-16 bg-slate-900 border border-slate-700 rounded text-center text-xs py-1 text-white font-mono"
                />
              </div>
            </div>
          </div>
          {/* Global Style Reference */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Image className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-bold text-white uppercase tracking-wider">Global Style Reference</span>
              </div>
              {bundle.globalStyle?.mediaId && (
                <span className="text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded font-mono">ACTIVE ANCHOR</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Attach a style keyart anchor from the Flow Media Gallery or lock any panel/character image to inject into every panel generator.
            </p>
            {bundle.globalStyle?.base64 || bundle.globalStyle?.mediaId ? (
              <div className="relative rounded-lg overflow-hidden border border-cyan-500/50 bg-slate-950 p-2 flex items-center gap-3">
                <img
                  src={bundle.globalStyle.base64 ? `data:${bundle.globalStyle.mimeType || 'image/png'};base64,${bundle.globalStyle.base64}` : ''}
                  alt="Global Style"
                  className="w-16 h-16 object-cover rounded-md border border-slate-800"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{bundle.globalStyle.sourceName || "Global Style Anchor"}</div>
                  <div className="text-[10px] font-mono text-cyan-400 truncate">ID: {bundle.globalStyle.mediaId}</div>
                </div>
                <button
                  onClick={handleClearGlobalStyle}
                  className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded transition-colors"
                  title="Remove Global Style"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleSelectGlobalStyle}
                className="w-full py-4 border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-xl text-xs text-slate-400 hover:text-slate-200 flex flex-col items-center justify-center gap-2 transition-colors bg-slate-950/40"
              >
                <Image className="w-6 h-6 text-slate-500" />
                <span>Click to Select Style Anchor Image from Flow Project</span>
              </button>
            )}
          </div>
        </div>
      </div>
      {/* Wizard Next Step Bar */}
      {onNextStep && (
        <div className="flex justify-end pt-4 border-t border-slate-800/80">
          <button
            onClick={onNextStep}
            className="bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white text-xs px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-red-950/40 transition-all"
          >
            <span>Next Step: Precision Character Engine</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};