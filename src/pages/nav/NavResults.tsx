import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { NAV, type NavFamily, type NavPoint, type NavScore } from '../../lib/nav';
import { PP, ppPage, ppWrap, ppCard } from '../pingpong/theme';

function Confetti() {
  const colors = ['#16a34a', '#65a30d', '#eab308', '#0d9488', '#ffffff'];
  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 5 }}>
      <style>{`@keyframes navfall{0%{transform:translateY(-10vh) rotate(0);opacity:1}100%{transform:translateY(110vh) rotate(720deg);opacity:.9}}`}</style>
      {Array.from({ length: 36 }).map((_, i) => (
        <span key={i} style={{ position: 'absolute', top: '-10vh', left: `${(i * 2.8) % 100}%`, width: 9, height: 14, background: colors[i % colors.length], borderRadius: 2, animation: `navfall ${3 + (i % 5) * 0.6}s linear ${(i % 10) * 0.3}s infinite` }} />
      ))}
    </div>
  );
}

export default function NavResults() {
  const navigate = useNavigate();
  const [fams, setFams] = useState<NavFamily[]>([]);
  const [points, setPoints] = useState<NavPoint[]>([]);
  const [scores, setScores] = useState<NavScore[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const [{ data: f }, { data: p }, { data: sc }] = await Promise.all([
      supabase.from('nav_families').select('*'),
      supabase.from('nav_points').select('*'),
      supabase.from('nav_scores').select('*'),
    ]);
    setFams((f || []) as NavFamily[]); setPoints((p || []) as NavPoint[]); setScores((sc || []) as NavScore[]);
    setLoading(false);
  }
  useEffect(() => { load(); const iv = setInterval(load, 15000); return () => clearInterval(iv); }, []);

  const pointVal: Record<string, number> = {};
  for (const p of points) pointVal[p.id] = p.points;
  const board = fams.map(f => {
    const fs = scores.filter(s => s.family_id === f.id);
    return { f, total: fs.reduce((sum, s) => sum + (pointVal[s.point_id] || 0), 0), done: fs.length };
  }).sort((a, b) => b.total - a.total);
  const hasScores = board.some(b => b.total > 0);

  return (
    <div style={ppPage}>
      {hasScores && <Confetti />}
      <div style={{ ...ppWrap, position: 'relative', zIndex: 10 }}>
        <button onClick={() => navigate('/nav')} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 14, padding: '10px 0' }}>← חזרה</button>
        <h1 style={{ fontSize: 26, fontWeight: 900, margin: '2px 0 16px' }}>🏆 טבלת הניקוד</h1>

        {loading && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim }}>טוען...</div>}

        {!loading && hasScores && (
          <div style={{ ...ppCard, textAlign: 'center', borderColor: NAV.green, background: 'linear-gradient(160deg,rgba(101,163,13,0.2),rgba(22,163,74,0.12))', marginBottom: 14 }}>
            <div style={{ fontSize: 40 }}>🏆</div>
            <div style={{ fontSize: 13, color: PP.dim }}>המשפחה המובילה</div>
            <div style={{ fontSize: 26, fontWeight: 900, color: NAV.green }}>{board[0].f.family_name}</div>
            <div style={{ fontSize: 14, color: PP.dim }}>{board[0].total} נקודות</div>
          </div>
        )}

        {!loading && board.length === 0 && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim }}><div style={{ fontSize: 36 }}>🧭</div>עדיין אין משפחות.</div>}

        {!loading && board.length > 0 && (
          <div style={{ ...ppCard, padding: 10 }}>
            {board.map((r, i) => (
              <div key={r.f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 8px', borderRadius: 10, marginBottom: 4, background: i === 0 && r.total > 0 ? 'rgba(22,163,74,0.16)' : 'transparent' }}>
                <span style={{ width: 28, textAlign: 'center', fontWeight: 900, color: i === 0 && r.total > 0 ? NAV.green : PP.dim }}>{i === 0 && r.total > 0 ? '🏆' : i + 1}</span>
                <span style={{ flex: 1, fontWeight: 700 }}>{r.f.family_name}</span>
                <span style={{ fontSize: 12, color: PP.dim }}>{r.done} נק'</span>
                <span style={{ fontWeight: 900, color: NAV.green, minWidth: 46, textAlign: 'left' }}>{r.total}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
