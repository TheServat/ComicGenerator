import React, { useState } from 'react';
import { FlowBundle, Panel, LayoutType } from '../types';
import { Flow } from 'flow-sdk';
import { Download, Save, Eye, Check, Image as ImageIcon, Sparkles, Loader2, ArrowLeft } from 'lucide-react';
interface TabExportProps {
  bundle: FlowBundle;
  onPrevStep?: () => void;
}
export const TabExport: React.FC<TabExportProps> = ({ bundle, onPrevStep }) => {
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ current: number; total: number; filename: string } | null>(null);
  // Filter panels that have a generated image (either locked or latest history item)
  const lockedPanels = bundle.panels.map((p) => {
    const activeIdx = p.lockedHistoryIndex !== undefined ? p.lockedHistoryIndex : p.history.length - 1;
    const activeItem = p.history[activeIdx];
    return {
      panel: p,
      activeItem
    };
  });
  const validPanelsCount = lockedPanels.filter((lp) => lp.activeItem).length;
  /**
   * Save all locked images to current Flow project Media Gallery
   */
  const handleSaveAllToFlow = async () => {
    setSaveStatus('saving');
    try {
      for (const { panel, activeItem } of lockedPanels) {
        if (activeItem) {
          await Flow.save({
            base64: activeItem.base64,
            mimeType: 'image/png',
            name: `${bundle.projectTitle}_${panel.fileName}`
          });
        }
      }
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 4000);
    } catch (err) {
      console.error("Failed to save panels to Flow Media Gallery:", err);
      setSaveStatus('error');
    }
  };
  /**
   * Download single panel
   */
  const handleDownloadSingle = async (panel: Panel, activeItem: any) => {
    try {
      await Flow.download({
        base64: activeItem.base64,
        mimeType: 'image/png',
        filename: panel.fileName
      });
    } catch (err) {
      console.error("Single download error:", err);
    }
  };
  /**
   * Download all locked panels sequentially with progress feedback and clean delay
   */
  const handleDownloadAllPanels = async () => {
    const validItems = lockedPanels.filter((lp) => lp.activeItem);
    if (validItems.length === 0) return;
    setDownloading(true);
    setDownloadProgress({ current: 0, total: validItems.length, filename: '' });
    try {
      for (let i = 0; i < validItems.length; i++) {
        const { panel, activeItem } = validItems[i];
        if (activeItem) {
          setDownloadProgress({ current: i + 1, total: validItems.length, filename: panel.fileName });
          await Flow.download({
            base64: activeItem.base64,
            mimeType: 'image/png',
            filename: panel.fileName
          });
          // 1200ms delay between downloads so browser doesn't block multi-file popups
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
    } catch (err) {
      console.error("Batch download error:", err);
    } finally {
      setDownloading(false);
      setDownloadProgress(null);
    }
  };
  // Group panels by page
  const pageMap: Record<number, Array<{ panel: Panel; activeItem?: any }>> = {};
  lockedPanels.forEach((item) => {
    const pageNum = item.panel.pageNumber;
    if (!pageMap[pageNum]) pageMap[pageNum] = [];
    pageMap[pageNum].push(item);
  });
  /**
   * Render layout preview container according to layoutType
   */
  const renderPageLayoutPreview = (pageNum: number, items: Array<{ panel: Panel; activeItem?: any }>) => {
    const firstLayout: LayoutType = items[0]?.panel.layoutType || 'asymmetric_story';
    let gridClasses = "grid grid-cols-1 md:grid-cols-2 gap-4";
    if (firstLayout === 'splash_cover') {
      gridClasses = "grid grid-cols-1 gap-4";
    } else if (firstLayout === 'bleed_merge') {
      gridClasses = "grid grid-cols-1 md:grid-cols-3 gap-2";
    } else if (firstLayout === 'cinematic_inset') {
      gridClasses = "grid grid-cols-1 md:grid-cols-12 gap-4";
    } else if (firstLayout === 'diagonal_action') {
      gridClasses = "grid grid-cols-1 md:grid-cols-2 gap-4";
    }
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-6 space-y-4 shadow-2xl relative">
        {/* Page Sheet Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <span className="bg-red-600 text-white font-mono font-bold text-xs px-2.5 py-1 rounded">
              PAGE {pageNum}
            </span>
            <span className="text-xs text-slate-300 font-medium">
              Layout Archetype: <span className="text-amber-400 uppercase font-mono">{firstLayout.replace('_', ' ')}</span>
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">PRINT 300 DPI PREVIEW</span>
        </div>
        {/* Dynamic Page Grid Canvas Container */}
        <div className={`p-4 bg-slate-900/90 rounded-lg border border-slate-800/80 min-h-[360px] ${gridClasses}`}>
          {items.map(({ panel, activeItem }, idx) => {
            let spanClass = "col-span-1";
            if (firstLayout === 'splash_cover') {
              spanClass = "col-span-1";
            } else if (firstLayout === 'cinematic_inset') {
              spanClass = idx === 0 ? "md:col-span-8 shadow-lg" : "md:col-span-4";
            } else if (firstLayout === 'bleed_merge') {
              spanClass = idx === 0 ? "md:col-span-2" : "md:col-span-1";
            }
            return (
              <div
                key={panel.id}
                className={`relative rounded-lg overflow-hidden border border-slate-700/80 bg-slate-950 flex flex-col justify-between group shadow-md p-2 min-h-[220px] ${spanClass}`}
              >
                {/* Panel Title Tag & Download Button */}
                <div className="flex items-center justify-between w-full mb-2">
                  <span className="bg-slate-950/90 border border-slate-800 px-2 py-0.5 rounded text-[10px] font-mono text-white">
                    {panel.fileName}
                  </span>
                  {activeItem && (
                    <button
                      onClick={() => handleDownloadSingle(panel, activeItem)}
                      className="p-1.5 bg-slate-900 hover:bg-slate-800 text-amber-400 border border-slate-700 rounded text-xs flex items-center gap-1 transition-colors"
                      title={`Download ${panel.fileName}`}
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {/* Image display: object-contain to display full panel image without cropping! */}
                {activeItem ? (
                  <div className="flex-1 flex items-center justify-center overflow-hidden">
                    <img
                      src={`data:${activeItem.mimeType};base64,${activeItem.base64}`}
                      alt={panel.fileName}
                      className="max-h-80 w-full object-contain rounded transition-transform duration-500 group-hover:scale-102"
                    />
                  </div>
                ) : (
                  <div className="h-48 flex flex-col items-center justify-center p-4 text-center space-y-2">
                    <ImageIcon className="w-8 h-8 text-slate-700" />
                    <span className="text-xs text-slate-500 font-medium">Empty Panel Frame</span>
                  </div>
                )}
                {/* Panel Footer Caption Bar */}
                <div className="p-2 bg-slate-950/90 border-t border-slate-800 text-[10px] text-slate-300 font-mono truncate mt-2">
                  {panel.prompt}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };
  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16">
      {/* Export Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-red-500" />
            <h2 className="text-xl font-bold text-white tracking-wide">Live Layout Preview & Exact Export</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Preview final comic pages rendered in full layout and export locked panel files with exact fileNames.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleSaveAllToFlow}
            disabled={saveStatus === 'saving' || validPanelsCount === 0}
            className={`text-xs px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-all shadow-md ${
              saveStatus === 'saved'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
            }`}
          >
            {saveStatus === 'saving' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : saveStatus === 'saved' ? (
              <Check className="w-4 h-4 text-emerald-300" />
            ) : (
              <Save className="w-4 h-4 text-amber-300" />
            )}
            <span>{saveStatus === 'saved' ? 'Saved to Project!' : 'Save All to Flow Project'}</span>
          </button>
          <button
            onClick={handleDownloadAllPanels}
            disabled={downloading || validPanelsCount === 0}
            className="bg-red-600 hover:bg-red-500 text-white text-xs px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-md shadow-red-950/40 transition-all disabled:opacity-50"
          >
            {downloading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Download className="w-4 h-4 text-amber-300" />
            )}
            <span>
              {downloading && downloadProgress
                ? `Downloading (${downloadProgress.current}/${downloadProgress.total})...`
                : 'Download All Locked Panels'}
            </span>
          </button>
        </div>
      </div>
      {/* Download Progress Banner */}
      {downloading && downloadProgress && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 animate-fadeIn">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-white flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
              Downloading panel file: <span className="text-amber-300 font-mono">{downloadProgress.filename}</span>
            </span>
            <span className="text-amber-400 font-mono">
              {downloadProgress.current} of {downloadProgress.total}
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
            <div
              className="bg-amber-500 h-full transition-all duration-300"
              style={{ width: `${(downloadProgress.current / downloadProgress.total) * 100}%` }}
            />
          </div>
        </div>
      )}
      {/* Pages Layout Display */}
      {Object.entries(pageMap).length > 0 ? (
        Object.entries(pageMap).map(([pageStr, items]) => (
          <React.Fragment key={pageStr}>
            {renderPageLayoutPreview(parseInt(pageStr), items)}
          </React.Fragment>
        ))
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center space-y-3">
          <Sparkles className="w-10 h-10 text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-white">No Comic Panels Generated Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Head over to Tab 2 to lock your characters and Tab 3 to generate your chained panel story!
          </p>
        </div>
      )}
      {/* Wizard Step Navigation Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800/80">
        {onPrevStep ? (
          <button
            onClick={onPrevStep}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-5 py-3 rounded-xl font-bold flex items-center gap-2 border border-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Back to Panels</span>
          </button>
        ) : <div />}
      </div>
    </div>
  );
};