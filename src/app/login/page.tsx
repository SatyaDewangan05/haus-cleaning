'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const PERSON_COLORS = [
  'from-indigo-500 to-purple-500',
  'from-pink-500 to-rose-500',
  'from-green-500 to-teal-500',
];

function personInitial(name: string): string {
  return name.trim()[0]?.toUpperCase() ?? '?';
}

export default function LoginPage() {
  const [people, setPeople] = useState<string[]>([]);
  const [selectedPerson, setSelectedPerson] = useState<string | null>(null);
  const [pin, setPin] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const refs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];
  const router = useRouter();

  useEffect(() => {
    fetch('/api/people')
      .then(r => r.json())
      .then(d => setPeople(d.people ?? []));
  }, []);

  function handlePersonSelect(p: string) {
    setSelectedPerson(p);
    setPin(['', '', '', '']);
    setError('');
    setTimeout(() => refs[0].current?.focus(), 50);
  }

  function handleChange(i: number, val: string) {
    if (!/^\d*$/.test(val)) return;
    const next = [...pin];
    next[i] = val.slice(-1);
    setPin(next);
    if (val && i < 3) refs[i + 1].current?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !pin[i] && i > 0) {
      refs[i - 1].current?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPerson) { setError('Select who you are'); return; }
    if (pin.some(d => d === '')) { setError('Enter all 4 digits'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pin.join(''), person: selectedPerson }),
      });
      if (res.ok) {
        router.push('/');
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error ?? 'Login failed');
        setPin(['', '', '', '']);
        refs[0].current?.focus();
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">🏠</div>
          <h1 className="text-2xl font-bold text-gray-800">Haus Cleaning</h1>
          <p className="text-gray-500 text-sm mt-1">Who are you?</p>
        </div>

        {/* Person selection */}
        <div className="flex gap-2 justify-center mb-6">
          {people.map((p, i) => (
            <button
              key={p}
              onClick={() => handlePersonSelect(p)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 transition-all ${
                selectedPerson === p
                  ? 'border-indigo-500 bg-indigo-50 scale-105 shadow-md'
                  : 'border-gray-200 hover:border-indigo-200 hover:bg-indigo-50'
              }`}
            >
              <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${PERSON_COLORS[i % PERSON_COLORS.length]} flex items-center justify-center text-white font-bold`}>
                {personInitial(p)}
              </div>
              <span className="text-xs font-medium text-gray-700 whitespace-nowrap">{p}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="text-center text-sm text-gray-500 mb-3">
              {selectedPerson ? `Enter ${selectedPerson}'s PIN` : 'Enter your PIN'}
            </p>
            <div className="flex gap-3 justify-center">
              {pin.map((digit, i) => (
                <input
                  key={i}
                  ref={refs[i]}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  disabled={!selectedPerson}
                  onChange={e => handleChange(i, e.target.value)}
                  onKeyDown={e => handleKeyDown(i, e)}
                  className="w-14 h-14 text-center text-2xl font-bold border-2 border-gray-200 rounded-xl focus:border-indigo-500 focus:outline-none transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                />
              ))}
            </div>
          </div>
          {error && (
            <p className="text-red-500 text-sm text-center">{error}</p>
          )}
          <button
            type="submit"
            disabled={loading || !selectedPerson || pin.some(d => d === '')}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Verifying...' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
