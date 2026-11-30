import React from 'react';
import { Wand2, Users, Layers, ShieldCheck, Sparkles, X } from 'lucide-react';
interface IntroModalProps {
  isOpen: boolean;
  onClose: () => void;
}
export const IntroModal: React.FC<IntroModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative space-y-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        {/* Modal Title */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-950/80 border border-red-800 rounded-xl">
            <Wand2 className="w-7 h-7 text-red-500" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-wide">Universal Comic Studio</h2>
            <p className="text-xs text-amber-400 font-medium">Genre-Agnostic AI Graphic Novel Engine</p>
          </div>
        </div>
        {/* Features List */}
        <div className="space-y-3.5 text-xs text-slate-300">
          <div className="flex items-start gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <Users className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white mb-0.5">Precision Character Engine</div>
              <div className="text-slate-400">Automates clean 3:4 character turnaround sheets and locks consistent reference IDs for every panel.</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <Layers className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white mb-0.5">Chained Panel Producer</div>
              <div className="text-slate-400">Combines master art direction, character references, style anchors, and previous panel continuity in sequence.</div>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-white mb-0.5">Automated Visual QA Engine</div>
              <div className="text-slate-400">Verifies full-bleed artwork, forbids text/speech bubbles, checks character accuracy, and auto-retries on failure.</div>
            </div>
          </div>
        </div>
        {/* CTA Button */}
        <button
          onClick={onClose}
          className="w-full py-3 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-red-950/50 flex items-center justify-center gap-2 transition-all"
        >
          <Sparkles className="w-4 h-4 text-amber-200" />
          <span>Launch Universal Comic Studio</span>
        </button>
      </div>
    </div>
  );
};