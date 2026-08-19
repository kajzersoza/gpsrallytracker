import React from 'react';
import { User, Award, Flame, Zap, ShieldCheck, Smartphone, Info, RefreshCw } from 'lucide-react';
import { ActivitySession, UserSettings } from '../types';
import { formatElapsedTime } from '../utils/geoUtils';

interface ProfileViewProps {
  sessions: ActivitySession[];
  settings: UserSettings;
  onResetData: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  sessions,
  settings,
  onResetData,
}) => {
  // Lifetime stats calculations
  const totalKm = sessions.reduce((acc, s) => acc + s.totalDistanceKm, 0);
  const totalSec = sessions.reduce((acc, s) => acc + s.totalDurationSec, 0);
  const totalSplits = sessions.reduce((acc, s) => acc + s.splits.length, 0);

  const isMiles = settings.unit === 'mi';
  const displayTotalDistance = isMiles
    ? `${(totalKm * 0.621371).toFixed(1)} mi`
    : `${totalKm.toFixed(1)} km`;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#f4f7fb]">
      {/* Header */}
      <header className="flex-shrink-0 px-4 py-3 bg-white border-b border-slate-100 flex items-center justify-between">
        <h1 className="text-xl font-black text-[#0050cb]">Profil & Statisztikák</h1>
      </header>

      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* User Card */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-[#0060e6] text-white flex items-center justify-center text-xl font-black shadow-md">
            GPS
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-800 leading-tight">GPS Futó & Túrázó</h2>
            <p className="text-xs text-slate-500 font-medium mt-0.5">PWA GPS Tracker</p>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full mt-1.5">
              <ShieldCheck className="w-3 h-3" /> Aktív & Offline Kész
            </div>
          </div>
        </div>

        {/* Aggregate Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-[#eaf2ff] rounded-2xl p-3.5 border-l-4 border-l-[#0060e6] shadow-sm">
            <span className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[#0060e6]" /> Összes Távolság
            </span>
            <div className="text-2xl font-black text-[#0060e6] mt-1">
              {displayTotalDistance}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm">
            <span className="text-xs font-semibold text-slate-400 uppercase flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500" /> Trackek Száma
            </span>
            <div className="text-2xl font-black text-slate-800 mt-1">
              {sessions.length} <span className="text-xs font-normal text-slate-400">alkalom</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm">
            <span className="text-xs font-semibold text-slate-400 uppercase">Összes Idő</span>
            <div className="text-xl font-black text-slate-800 font-mono mt-1">
              {formatElapsedTime(totalSec)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm">
            <span className="text-xs font-semibold text-slate-400 uppercase">Résztávok</span>
            <div className="text-xl font-black text-slate-800 mt-1">
              {totalSplits} <span className="text-xs font-normal text-slate-400">részidő</span>
            </div>
          </div>
        </div>

        {/* PWA / App Info */}
        <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#0050cb]" /> PWA Web Alkalmazás
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Ez az alkalmazás teljes értékű Progressive Web App (PWA), amely közvetlenül a kezdőképernyőre telepíthető, és internetkapcsolat nélkül (offline) is rögzíti a GPS útvonalat és a résztávokat.
          </p>
        </div>

        {/* Danger zone / Reset */}
        <div className="pt-2">
          <button
            onClick={() => {
              if (confirm('Biztosan törölni szeretnéd az összes mentett tracket és alaphelyzetbe állítani az adatokat?')) {
                onResetData();
              }
            }}
            className="w-full bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Adatok és minták alaphelyzetbe állítása
          </button>
        </div>
      </div>
    </div>
  );
};
