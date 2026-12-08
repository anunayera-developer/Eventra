import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast() {
  const { toast } = useApp();

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md animate-fade-in">
      <div className={`p-4 rounded-2xl shadow-xl border flex items-start gap-3 backdrop-blur-md ${
        isError 
          ? 'bg-rose-50/95 border-rose-200 text-rose-900' 
          : isInfo 
            ? 'bg-sky-50/95 border-sky-200 text-sky-900' 
            : 'bg-emerald-50/95 border-emerald-200 text-emerald-900'
      }`}>
        <div className="shrink-0 mt-0.5">
          {isError ? (
            <AlertCircle className="w-5 h-5 text-rose-600" />
          ) : isInfo ? (
            <Info className="w-5 h-5 text-sky-600" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          )}
        </div>
        <div className="flex-1 text-xs font-semibold leading-relaxed">
          {toast.message}
        </div>
      </div>
    </div>
  );
}
