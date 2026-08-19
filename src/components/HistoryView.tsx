import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  Route,
  Download,
  Trash2,
  ChevronRight,
  ArrowLeft,
  AlertTriangle,
  Check,
  Edit3,
  Camera,
  MessageSquare,
} from 'lucide-react';
import { ActivitySession, Split, UserSettings } from '../types';
import {
  formatElapsedTime,
  exportToGPX,
  formatDistanceByUnit,
  getCumulativeDistanceForSplit,
} from '../utils/geoUtils';
import { OsmMap } from './OsmMap';
import { SplitDetailModal } from './SplitDetailModal';

interface HistoryViewProps {
  sessions: ActivitySession[];
  settings: UserSettings;
  onDeleteSession: (id: string) => void;
  onUpdateSession?: (updatedSession: ActivitySession) => void;
  onBack: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  settings,
  onDeleteSession,
  onUpdateSession,
  onBack,
}) => {
  const [selectedSession, setSelectedSession] = useState<ActivitySession | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<ActivitySession | null>(null);
  const [focusedSplitId, setFocusedSplitId] = useState<string | null>(null);
  const [editingSplit, setEditingSplit] = useState<Split | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleExportGPX = (session: ActivitySession) => {
    const gpxData = exportToGPX(session.title, session.coordinates, session.startTime);
    const blob = new Blob([gpxData], { type: 'application/gpx+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gps-activity-${session.id}.gpx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('GPX fájl letöltése elindult');
  };

  const confirmDelete = () => {
    if (!sessionToDelete) return;
    const id = sessionToDelete.id;
    onDeleteSession(id);
    if (selectedSession?.id === id) {
      setSelectedSession(null);
    }
    setSessionToDelete(null);
    showToast('Tevékenység sikeresen törölve');
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#f4f7fb] relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-fade-in pointer-events-none">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Delete Confirmation Modal (Avoids window.confirm iframe blocks) */}
      {sessionToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl border border-slate-100 animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-center font-black text-slate-800 text-lg font-heading">
              Tevékenység törlése?
            </h3>
            <p className="text-center text-xs text-slate-500 mt-1 mb-5">
              Biztosan törölni szeretnéd a(z) <strong className="text-slate-800 font-bold">"{sessionToDelete.title}"</strong> tracket? Ez a művelet nem visszavonható.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setSessionToDelete(null)}
                className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 active:scale-95 transition-all"
              >
                Mégsem
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md shadow-red-600/20 active:scale-95 transition-all flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Törlés</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedSession ? (
        /* Detailed Session View */
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 bg-white border-b border-slate-100">
            <button
              onClick={() => setSelectedSession(null)}
              className="flex items-center gap-1 text-[#0050cb] font-bold text-sm hover:bg-blue-50 px-2 py-1 rounded-lg"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Vissza</span>
            </button>
            <h2 className="text-lg font-black text-slate-800 truncate max-w-[200px]">
              {selectedSession.title}
            </h2>
            <button
              onClick={() => handleExportGPX(selectedSession)}
              className="p-2 text-[#0050cb] hover:bg-blue-50 rounded-xl"
              title="GPX Exportálása"
            >
              <Download className="w-5 h-5" />
            </button>
          </header>

          {/* Scrollable details */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {/* Map Preview */}
            <div className="w-full h-56 rounded-2xl overflow-hidden shadow-sm border border-slate-200">
              <OsmMap
                coordinates={selectedSession.coordinates}
                currentLocation={null}
                splits={selectedSession.splits}
                mapLayer={settings.mapLayer}
                interactive={true}
                focusedSplitId={focusedSplitId}
                onSelectSplit={(split) => setFocusedSplitId(split.id)}
              />
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
                <span className="text-xs font-semibold text-slate-400 uppercase">Távolság</span>
                {(() => {
                  const distObj = formatDistanceByUnit(selectedSession.totalDistanceKm, settings.unit);
                  return (
                    <div className="text-2xl font-black text-[#0060e6] mt-1 font-heading">
                      {distObj.value} <span className="text-sm font-bold font-heading">{distObj.unitLabel}</span>
                    </div>
                  );
                })()}
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-slate-100 shadow-sm">
                <span className="text-xs font-semibold text-slate-400 uppercase">Időtartam</span>
                <div className="text-2xl font-black text-slate-800 font-heading mt-1">
                  {formatElapsedTime(selectedSession.totalDurationSec)}
                </div>
              </div>
            </div>

            {/* Splits list */}
            <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <span>Résztávok ({selectedSession.splits.length})</span>
                </h3>
                <span className="text-xs font-medium text-slate-400">Kattints a térkép zoomhoz</span>
              </div>

              <div className="space-y-2">
                {selectedSession.splits.map((split) => {
                  const splitDist = formatDistanceByUnit(split.distanceKm, settings.unit);
                  const totalKm = getCumulativeDistanceForSplit(split, selectedSession.splits);
                  const totalDist = formatDistanceByUnit(totalKm, settings.unit);
                  const isFocused = focusedSplitId === split.id;
                  const hasPhotos = split.photos && split.photos.length > 0;
                  const hasNotes = !!split.notes;

                  return (
                    <div
                      key={split.id}
                      onClick={() => setFocusedSplitId(split.id === focusedSplitId ? null : split.id)}
                      className={`p-2.5 rounded-xl border-l-4 transition-all cursor-pointer flex flex-col gap-1.5 ${
                        isFocused
                          ? 'bg-blue-100/90 border-l-[#0050cb] ring-2 ring-[#0050cb]/30 shadow-md scale-[1.01]'
                          : 'bg-[#eaf2ff] border-l-[#0060e6] hover:bg-[#e1edff] active:scale-[0.99]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-lg font-black w-6 text-center font-heading flex-shrink-0 ${
                              isFocused ? 'text-[#0050cb]' : 'text-[#0060e6]'
                            }`}
                          >
                            {split.formattedIndex}
                          </span>
                          <div className="min-w-0">
                            {split.name && (
                              <div className="text-xs font-black text-[#0050cb] truncate font-heading">
                                {split.name}
                              </div>
                            )}
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-base font-black text-slate-900 font-heading">
                                {splitDist.value} {splitDist.unitLabel}
                              </span>
                              <span className="text-xs font-bold text-slate-500 font-heading">
                                {totalDist.value} {totalDist.unitLabel}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="text-sm font-bold font-mono text-[#0060e6]">
                            {split.formattedTime}
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingSplit(split);
                            }}
                            className="p-1.5 bg-white/80 hover:bg-white text-[#0050cb] hover:text-blue-700 rounded-lg shadow-2xs transition-all active:scale-90 cursor-pointer border border-blue-200/50"
                            title="Résztáv szerkesztése, megjegyzés, fotó, megosztás"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Notes / Photos preview badge */}
                      {(hasNotes || hasPhotos) && (
                        <div className="flex items-center gap-2 pt-0.5 pl-8 flex-wrap text-[11px]">
                          {hasNotes && (
                            <div className="flex items-center gap-1 bg-white/70 px-2 py-0.5 rounded-md text-slate-700 font-medium truncate max-w-[200px]">
                              <MessageSquare className="w-3 h-3 text-[#0050cb] flex-shrink-0" />
                              <span className="truncate">{split.notes}</span>
                            </div>
                          )}
                          {hasPhotos && (
                            <div className="flex items-center gap-1 bg-white/70 px-2 py-0.5 rounded-md text-[#0050cb] font-bold">
                              <Camera className="w-3 h-3 flex-shrink-0" />
                              <span>{split.photos!.length} fotó</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleExportGPX(selectedSession)}
                className="flex-1 bg-[#0060e6] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md hover:bg-blue-700 active:scale-95 transition-all"
              >
                <Download className="w-4 h-4" /> GPX Letöltése
              </button>
              <button
                type="button"
                onClick={() => setSessionToDelete(selectedSession)}
                className="px-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-bold flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                title="Tevékenység törlése"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Sessions List View */
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Header */}
          <header className="flex-shrink-0 px-3.5 py-3 bg-white border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-1 text-[#0050cb] font-bold text-sm hover:bg-blue-50 px-2 py-1 rounded-xl active:scale-95 transition-all cursor-pointer"
                title="Vissza a Főoldalra"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Vissza</span>
              </button>
              <h1 className="text-lg font-black text-slate-800">Előzmények</h1>
            </div>
            <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
              {sessions.length} mentve
            </span>
          </header>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {sessions.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-white rounded-2xl border border-slate-100 shadow-sm mt-4">
                <Route className="w-12 h-12 text-blue-300 mb-2" />
                <h3 className="text-base font-bold text-slate-700">Még nincsenek mentett trackek</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">
                  Indíts egy nyomkövetést a Főoldalon, majd a Stop gombbal mentsd el!
                </p>
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-4 bg-[#0060e6] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm active:scale-95 transition-all"
                >
                  Ugrás az Activity nézethez
                </button>
              </div>
            ) : (
              sessions.map((session) => {
                const distObj = formatDistanceByUnit(session.totalDistanceKm, settings.unit);

                return (
                  <div
                    key={session.id}
                    onClick={() => setSelectedSession(session)}
                    className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:border-blue-200 transition-all cursor-pointer flex items-center justify-between group relative"
                  >
                    <div className="space-y-1.5 flex-1 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {session.formattedDate}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {session.formattedStartTime}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0050cb] transition-colors">
                        {session.title}
                      </h3>

                      <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                        <div>
                          Táv:{' '}
                          <strong className="text-slate-900 font-heading font-bold">
                            {distObj.value} {distObj.unitLabel}
                          </strong>
                        </div>
                        <div>
                          Idő:{' '}
                          <strong className="text-slate-900 font-mono font-bold">
                            {formatElapsedTime(session.totalDurationSec)}
                          </strong>
                        </div>
                        <div>
                          Laps: <strong className="text-[#0050cb] font-bold">{session.splits.length}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 pl-2">
                      {/* Direct Delete Button on List Card */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSessionToDelete(session);
                        }}
                        className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all active:scale-95"
                        title="Törlés"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <div className="p-1 text-slate-400 group-hover:text-[#0050cb] transition-colors">
                        <ChevronRight className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Split Details & Edit Modal */}
      {editingSplit && selectedSession && (
        <SplitDetailModal
          split={editingSplit}
          allSplits={selectedSession.splits}
          unit={settings.unit}
          isOpen={true}
          onClose={() => setEditingSplit(null)}
          onSave={(updatedSplit) => {
            const updatedSplits = selectedSession.splits.map((s) =>
              s.id === updatedSplit.id ? updatedSplit : s
            );
            const updatedSession = {
              ...selectedSession,
              splits: updatedSplits,
            };
            setSelectedSession(updatedSession);
            if (onUpdateSession) {
              onUpdateSession(updatedSession);
            }
            showToast('Résztáv módosításai mentve!');
            setEditingSplit(null);
          }}
        />
      )}
    </div>
  );
};

