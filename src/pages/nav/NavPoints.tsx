import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { NAV, type NavPoint } from '../../lib/nav';
import { PP, ppPage, ppWrap, ppCard } from '../pingpong/theme';

const KEY = 'nav_revealed';
const loadRevealed = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const saveRevealed = (ids: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* ignore */ } };

export default function NavPoints() {
  const navigate = useNavigate();
  const [points, setPoints] = useState<NavPoint[]>([]);
  const [revealed, setRevealed] = useState<string[]>(loadRevealed());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('nav_points').select('*').order('sort').then(({ data }) => {
      setPoints((data || []) as NavPoint[]); setLoading(false);
    });
  }, []);

  const reveal = (id: string) => { const n = [...new Set([...revealed, id])]; setRevealed(n); saveRevealed(n); };

  return (
    <div style={ppPage}>
      <div style={ppWrap}>
        <button onClick={() => navigate('/nav')} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 14, padding: '10px 0' }}>← חזרה</button>
        <h1 style={{ fontSize: 26, fontWeight: 900, margin: '2px 0 4px' }}>🧭 נקודות הניווט</h1>
        <p style={{ color: PP.dim, fontSize: 14, marginBottom: 16, lineHeight: 1.6 }}>פתרו את הרמז, הגיעו לנקודה, ואז לחצו "פתרנו!" כדי לגלות את המשימה והניקוד.</p>

        {loading && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim }}>טוען...</div>}
        {!loading && points.length === 0 && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim }}><div style={{ fontSize: 36 }}>🧭</div>הנקודות יפורסמו כאן בקרוב.</div>}

        <div style={{ display: 'grid', gap: 12 }}>
          {points.map((p, i) => {
            const open = revealed.includes(p.id);
            return (
              <div key={p.id} style={{ ...ppCard, borderColor: open ? NAV.green : PP.line }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{ background: open ? NAV.green : '#334155', color: 'white', borderRadius: 999, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, flexShrink: 0 }}>{i + 1}</span>
                  <span style={{ fontWeight: 800, fontSize: 16 }}>{open ? (p.name || `נקודה ${i + 1}`) : `נקודה ${i + 1}`}</span>
                </div>

                <div style={{ fontSize: 13, color: PP.dim, fontWeight: 700, marginBottom: 2 }}>💡 רמז</div>
                <div style={{ fontSize: 15, marginBottom: 12, lineHeight: 1.5 }}>{p.hint || '—'}</div>

                {!open ? (
                  <button onClick={() => reveal(p.id)} style={{ width: '100%', background: `linear-gradient(135deg,${NAV.lime},${NAV.green})`, color: 'white', border: 'none', borderRadius: 999, padding: '12px', fontSize: 15, fontWeight: 900, cursor: 'pointer' }}>
                    🔓 פתרנו! גלו את המשימה והניקוד
                  </button>
                ) : (
                  <div style={{ borderTop: `1px solid ${PP.line}`, paddingTop: 10 }}>
                    <div style={{ display: 'inline-block', background: 'rgba(22,163,74,0.2)', color: '#bbf7d0', borderRadius: 999, padding: '4px 12px', fontSize: 13, fontWeight: 800, marginBottom: 10 }}>⭐ שווה {p.points} נקודות</div>
                    <div style={{ fontSize: 13, color: PP.dim, fontWeight: 700, marginBottom: 6 }}>🎯 בחרו משימה אחת לביצוע:</div>
                    {p.task && <div style={{ background: '#0e1626', border: `1px solid ${PP.line}`, borderRadius: 10, padding: '10px 12px', fontSize: 14, marginBottom: 8, lineHeight: 1.5 }}><b style={{ color: NAV.green }}>משימה 1:</b> {p.task}</div>}
                    {p.riddle && <div style={{ background: '#0e1626', border: `1px solid ${PP.line}`, borderRadius: 10, padding: '10px 12px', fontSize: 14, lineHeight: 1.5 }}><b style={{ color: NAV.green }}>משימה 2:</b> {p.riddle}</div>}
                    {!p.task && !p.riddle && <div style={{ color: PP.dim, fontSize: 13 }}>אין משימה לנקודה זו.</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {revealed.length > 0 && (
          <button onClick={() => { setRevealed([]); saveRevealed([]); }} style={{ display: 'block', margin: '18px auto 0', background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 12 }}>איפוס הגילויים במכשיר הזה</button>
        )}
      </div>
    </div>
  );
}
