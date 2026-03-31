import { useEffect, useState, useMemo } from 'react';
import type { ProblemSummary } from '../types.js';

interface ProblemCatalogProps {
  onSelectProblem: (id: string) => void;
}

const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Beginner',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Advanced',
};

const DIFFICULTY_COLORS: Record<number, string> = {
  1: '#10b981',
  2: '#3b82f6',
  3: '#f59e0b',
  4: '#ef4444',
  5: '#7c3aed',
};

const CHAPTER_ORDER: Record<string, number> = {
  'Tutorial': 0,
  'C02S01': 1,
  'C02S02': 2,
  'C02S03': 3,
  'C02S04': 4,
  'C03S01': 5,
  'C03S02': 6,
  'C03S03': 7,
  'C03S04': 8,
  'C03S05': 9,
};

export function ProblemCatalog({ onSelectProblem }: ProblemCatalogProps) {
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [selectedDifficulty, setSelectedDifficulty] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout>;

    const fetchCatalog = () => {
      fetch('/api/problems')
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data: ProblemSummary[]) => {
          if (!cancelled) {
            setProblems(data);
            setLoading(false);
            setError(null);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setError('Connecting to server...');
            // Retry every 3 seconds
            retryTimer = setTimeout(fetchCatalog, 3000);
          }
        });
    };

    fetchCatalog();

    return () => {
      cancelled = true;
      clearTimeout(retryTimer);
    };
  }, []);

  const topics = useMemo(() => {
    const set = new Set<string>();
    for (const p of problems) {
      if (p.topic) set.add(p.topic);
    }
    return Array.from(set);
  }, [problems]);

  const difficulties = useMemo(() => {
    const set = new Set<number>();
    for (const p of problems) set.add(p.difficulty);
    return Array.from(set).sort();
  }, [problems]);

  const grouped = useMemo(() => {
    let filtered = problems;
    if (selectedTopic) filtered = filtered.filter(p => p.topic === selectedTopic);
    if (selectedDifficulty !== null) filtered = filtered.filter(p => p.difficulty === selectedDifficulty);

    const groups = new Map<string, ProblemSummary[]>();
    for (const p of filtered) {
      const key = p.chapter ?? 'Other';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(p);
    }

    return Array.from(groups.entries()).sort(
      ([a], [b]) => (CHAPTER_ORDER[a] ?? 99) - (CHAPTER_ORDER[b] ?? 99)
    );
  }, [problems, selectedTopic, selectedDifficulty]);

  if (loading) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '16px', color: '#6b7280', marginBottom: '8px' }}>
            {error ?? 'Loading catalog...'}
          </div>
          <div style={{
            width: '32px',
            height: '32px',
            border: '3px solid #e5e7eb',
            borderTop: '3px solid #4f46e5',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto',
          }} />
          {error && (
            <div style={{ fontSize: '13px', color: '#9ca3af', marginTop: '8px' }}>
              Make sure the server is running (bash dev.sh)
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Filters */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
        flexWrap: 'wrap',
      }}>
        <span style={{ fontSize: '14px', fontWeight: 600, color: '#374151' }}>Filter:</span>

        {/* Topic filter */}
        <select
          value={selectedTopic ?? ''}
          onChange={e => setSelectedTopic(e.target.value || null)}
          style={{
            padding: '6px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            backgroundColor: '#fff',
            cursor: 'pointer',
          }}
        >
          <option value="">All Topics</option>
          {topics.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        {/* Difficulty filter */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => setSelectedDifficulty(null)}
            style={{
              padding: '4px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '12px',
              fontSize: '13px',
              backgroundColor: selectedDifficulty === null ? '#4f46e5' : '#fff',
              color: selectedDifficulty === null ? '#fff' : '#374151',
              cursor: 'pointer',
            }}
          >
            All
          </button>
          {difficulties.map(d => (
            <button
              key={d}
              onClick={() => setSelectedDifficulty(selectedDifficulty === d ? null : d)}
              style={{
                padding: '4px 12px',
                border: `1px solid ${DIFFICULTY_COLORS[d] ?? '#d1d5db'}`,
                borderRadius: '12px',
                fontSize: '13px',
                backgroundColor: selectedDifficulty === d ? (DIFFICULTY_COLORS[d] ?? '#4f46e5') : '#fff',
                color: selectedDifficulty === d ? '#fff' : (DIFFICULTY_COLORS[d] ?? '#374151'),
                cursor: 'pointer',
              }}
            >
              {DIFFICULTY_LABELS[d] ?? `Level ${d}`}
            </button>
          ))}
        </div>

        <span style={{ marginLeft: 'auto', fontSize: '13px', color: '#9ca3af' }}>
          {grouped.reduce((n, [, ps]) => n + ps.length, 0)} problems
        </span>
      </div>

      {/* Problem list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 24px' }}>
        {grouped.map(([chapter, chapterProblems]) => (
          <div key={chapter} style={{ marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '13px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#6b7280',
              marginBottom: '8px',
              padding: '0 0 6px 0',
              borderBottom: '1px solid #f3f4f6',
            }}>
              {chapter === 'Tutorial' ? 'Tutorial' : `${chapter} — ${chapterProblems[0]?.topic ?? ''}`}
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '10px' }}>
              {chapterProblems.map(p => (
                <button
                  key={p.id}
                  onClick={() => onSelectProblem(p.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: '6px',
                    padding: '14px 16px',
                    border: '1px solid #e5e7eb',
                    borderRadius: '10px',
                    backgroundColor: '#fff',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'border-color 150ms, box-shadow 150ms',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = '#a5b4fc';
                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(79,70,229,0.1)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = '#e5e7eb';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                    <span style={{ fontSize: '15px', fontWeight: 600, color: '#111827', flex: 1 }}>
                      {p.title}
                    </span>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '10px',
                      backgroundColor: `${DIFFICULTY_COLORS[p.difficulty] ?? '#6b7280'}18`,
                      color: DIFFICULTY_COLORS[p.difficulty] ?? '#6b7280',
                      whiteSpace: 'nowrap',
                    }}>
                      {DIFFICULTY_LABELS[p.difficulty] ?? `Level ${p.difficulty}`}
                    </span>
                  </div>
                  <span style={{ fontSize: '13px', color: '#6b7280', lineHeight: 1.4 }}>
                    {p.description}
                  </span>
                  {p.tags && p.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' }}>
                      {p.tags.map(tag => (
                        <span key={tag} style={{
                          fontSize: '11px',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: '#f3f4f6',
                          color: '#6b7280',
                        }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
