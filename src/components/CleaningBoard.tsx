'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Assignment {
  id: number;
  monthKey: string;
  area: string;
  person: string;
  completed: boolean;
  notes: string;
}

const AREA_ICONS: Record<string, string> = {
  Bathroom: '🚿',
  Kitchen: '🍳',
  'Common Area': '🛋️',
};

const AREA_COLORS: Record<string, string> = {
  Bathroom: 'from-blue-400 to-cyan-400',
  Kitchen: 'from-orange-400 to-amber-400',
  'Common Area': 'from-green-400 to-emerald-400',
};

export default function CleaningBoard({
  monthKey,
  initialAssignments,
  currentPerson,
}: {
  monthKey: string;
  initialAssignments: Assignment[];
  currentPerson: string;
}) {
  const [assignments, setAssignments] = useState<Assignment[]>(initialAssignments);
  const [editingNotes, setEditingNotes] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [downloading, setDownloading] = useState(false);
  const router = useRouter();

  const completed = assignments.filter(a => a.completed).length;
  const progress = assignments.length > 0 ? (completed / assignments.length) * 100 : 0;
  const allDone = completed === assignments.length && assignments.length > 0;

  async function toggleComplete(a: Assignment) {
    const updated = { ...a, completed: !a.completed };
    setAssignments(prev => prev.map(x => x.id === a.id ? updated : x));
    await fetch(`/api/assignments/${a.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: updated.completed }),
    });
  }

  function startEditNote(a: Assignment) {
    setEditingNotes(a.id);
    setNoteDraft(a.notes);
  }

  async function saveNote(a: Assignment) {
    const updated = { ...a, notes: noteDraft };
    setAssignments(prev => prev.map(x => x.id === a.id ? updated : x));
    setEditingNotes(null);
    await fetch(`/api/assignments/${a.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: noteDraft }),
    });
  }

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    router.push('/login');
  }

  async function downloadHistory() {
    setDownloading(true);
    try {
      const res = await fetch('/api/download');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cleaning-schedule-${monthKey}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-lg mx-auto p-4">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pt-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">🏠 Haus Cleaning</h1>
            <p className="text-gray-500 text-sm">{monthKey} · {currentPerson}</p>
          </div>
          <button
            onClick={logout}
            className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            Logout
          </button>
        </div>

        {/* Progress */}
        <div className="bg-white rounded-2xl p-4 mb-4 shadow-sm">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-600">Monthly Progress</span>
            <span className="text-sm font-bold text-gray-800">{completed}/{assignments.length}</span>
          </div>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          {allDone && (
            <div className="mt-3 text-center text-green-600 font-semibold text-sm">
              🎉 All areas cleaned this month!
            </div>
          )}
        </div>

        {/* Download history */}
        <div className="mb-4">
          <button
            onClick={downloadHistory}
            disabled={downloading}
            className="w-full py-2 text-sm font-medium text-indigo-600 border border-indigo-200 rounded-xl hover:bg-indigo-50 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {downloading ? '⏳ Preparing...' : '⬇️ Download Schedule (last 6 months)'}
          </button>
        </div>

        {/* Assignment Cards */}
        <div className="space-y-4">
          {assignments.map(a => {
            const isMyCard = a.person === currentPerson;
            return (
              <div
                key={a.id}
                className={`bg-white rounded-2xl shadow-sm overflow-hidden transition-all duration-300 ${
                  a.completed ? 'opacity-75' : ''
                } ${isMyCard ? 'ring-2 ring-indigo-400 shadow-indigo-100 shadow-md' : ''}`}
              >
                <div className={`h-2 bg-gradient-to-r ${AREA_COLORS[a.area] ?? 'from-gray-400 to-gray-500'}`} />
                <div className="p-4">
                  {isMyCard && (
                    <div className="text-xs font-semibold text-indigo-600 mb-2 flex items-center gap-1">
                      <span>👤</span> Your assignment
                    </div>
                  )}
                  <div className="flex items-start gap-3">
                    <div className="text-3xl">{AREA_ICONS[a.area] ?? '🧹'}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className={`font-bold text-gray-800 ${a.completed ? 'line-through text-gray-400' : ''}`}>
                            {a.area}
                          </h2>
                          <p className="text-sm text-gray-500">{a.person}</p>
                        </div>
                        <button
                          onClick={() => toggleComplete(a)}
                          aria-label={a.completed ? 'Mark incomplete' : 'Mark complete'}
                          className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                            a.completed
                              ? 'bg-green-500 text-white shadow-green-200 shadow-md'
                              : 'bg-gray-100 text-gray-400 hover:bg-green-50 hover:text-green-500'
                          }`}
                        >
                          {a.completed ? '✓' : '○'}
                        </button>
                      </div>
                      <div className="mt-3">
                        {editingNotes === a.id ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={noteDraft}
                              onChange={e => setNoteDraft(e.target.value)}
                              placeholder="Add a note..."
                              className="flex-1 text-sm border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-indigo-400"
                              autoFocus
                              onKeyDown={e => {
                                if (e.key === 'Enter') saveNote(a);
                                if (e.key === 'Escape') setEditingNotes(null);
                              }}
                            />
                            <button
                              onClick={() => saveNote(a)}
                              className="text-xs px-2 py-1 bg-indigo-600 text-white rounded-lg"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingNotes(null)}
                              className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-lg"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEditNote(a)}
                            className="text-sm text-gray-400 hover:text-indigo-500 transition-colors"
                          >
                            {a.notes ? `📝 ${a.notes}` : '+ Add note'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
