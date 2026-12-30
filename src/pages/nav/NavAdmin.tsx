import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { verifyAdmin, isAdmin, setAdmin } from '../../lib/pingpong';
import { NAV, type NavSettings, type NavFamily, type NavPoint, type NavScore } from '../../lib/nav';
import { PP, ppPage, ppWrap, ppCard, ppInput, ppLabel } from '../pingpong/theme';
import * as XLSX from 'xlsx';

const btn = (bg: string): React.CSSProperties => ({ background: bg, color: 'white', border: 'none', borderRadius: 10, padding: '9px 14px', fontSize: 13, fontWeight: 800, cursor: 'pointer' });
const th: React.CSSProperties = { textAlign: 'right', padding: '9px 10px', fontSize: 12, color: PP.dim, fontWeight: 700, whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '8px 10px', fontSize: 13, borderTop: `1px solid ${PP.line}`, whiteSpace: 'nowrap' };
const TABS = ['נרשמים', 'נקודות ניווט', 'ניקוד', 'הגדרות'] as const;

export default function NavAdmin() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(isAdmin());
  const [code, setCode] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState<typeof TABS[number]>('נרשמים');
  const [settings, setSettings] = useState<NavSettings | null>(null);
  const [fams, setFams] = useState<NavFamily[]>([]);
  const [points, setPoints] = useState<NavPoint[]>([]);
  const [scores, setScores] = useState<NavScore[]>([]);
  const [search, setSearch] = useState('');
  const [selFam, setSelFam] = useState('');

  async function loadAll() {
    const [{ data: s }, { data: f }, { data: pts }, { data: sc }] = await Promise.all([
      supabase.from('nav_settings').select('*').eq('id', 1).single(),
      supabase.from('nav_families').select('*').order('created_at'),
      supabase.from('nav_points').select('*').order('sort'),
      supabase.from('nav_scores').select('*'),
    ]);
    setSettings(s as NavSettings);
    setFams((f || []) as NavFamily[]);
    setPoints((pts || []) as NavPoint[]);
    setScores((sc || []) as NavScore[]);
  }
  useEffect(() => { if (authed) loadAll(); }, [authed]);

  async function toggleScore(familyId: string, point: NavPoint) {
    const existing = scores.find(s => s.family_id === familyId && s.point_id === point.id);
    if (existing) {
      setScores(ss => ss.filter(s => s.id !== existing.id));
      await supabase.from('nav_scores').delete().eq('id', existing.id);
    } else {
      const { data } = await supabase.from('nav_scores').insert({ family_id: familyId, point_id: point.id, points: point.points }).select().single();
      if (data) setScores(ss => [...ss, data as NavScore]);
    }
  }

  async function addPoint() {
    await supabase.from('nav_points').insert({ name: '', hint: '', riddle: '', task: '', points: 10, sort: points.length });
    loadAll();
  }
  async function patchPoint(id: string, fields: Partial<NavPoint>) {
    await supabase.from('nav_points').update(fields).eq('id', id);
    setPoints(ps => ps.map(p => p.id === id ? { ...p, ...fields } as NavPoint : p));
  }
  async function delPoint(id: string) {
    if (!confirm('למחוק את נקודת הניווט?')) return;
    await supabase.from('nav_points').delete().eq('id', id); loadAll();
  }

  async function doLogin(e: React.FormEvent) {
    e.preventDefault(); setLoginErr('');
    if (await verifyAdmin(code.trim())) { setAdmin(true); setAuthed(true); } else setLoginErr('קוד שגוי');
  }
  async function del(id: string) {
    if (!confirm('למחוק את המשפחה?')) return;
    await supabase.from('nav_families').delete().eq('id', id); loadAll();
  }
  async function saveSettings(fields: Partial<NavSettings>) {
    await supabase.from('nav_settings').update(fields).eq('id', 1);
    setSettings(s => s ? { ...s, ...fields } as NavSettings : s);
  }
  function exportExcel() {
    const rows = fams.map(f => ({
      'שם משפחה': f.family_name, 'איש קשר': f.contact_name || '', 'טלפון': f.phone || '',
      'מבוגרים': f.adults, 'ילדים': f.kids, 'סה"כ נפשות': f.adults + f.kids,
      'מייל': f.email || '', 'הערות': f.notes || '',
    }));
    if (!rows.length) { alert('אין נרשמים'); return; }
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ניווט משפחות');
    XLSX.writeFile(wb, 'ניווט-משפחות.xlsx');
  }

  if (!authed) {
    return (
      <div style={ppPage}>
        <div style={{ ...ppWrap, maxWidth: 380, paddingTop: 70 }}>
          <div style={{ textAlign: 'center', fontSize: 48 }}>🔐</div>
          <h1 style={{ textAlign: 'center', fontSize: 24, fontWeight: 900, margin: '6px 0 20px' }}>כניסת מנהל</h1>
          <form onSubmit={doLogin} style={ppCard}>
            <label style={ppLabel}>קוד מנהל</label>
            <input style={ppInput} type="password" inputMode="numeric" value={code} onChange={e => setCode(e.target.value)} placeholder="••••" autoFocus />
            {loginErr && <div style={{ color: '#fca5a5', fontSize: 14, fontWeight: 700, marginBottom: 10 }}>{loginErr}</div>}
            <button type="submit" style={{ ...btn(`linear-gradient(135deg,${NAV.lime},${NAV.green})`), width: '100%', padding: '13px', fontSize: 16 }}>כניסה</button>
          </form>
          <button onClick={() => navigate('/nav')} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 13, display: 'block', margin: '16px auto 0' }}>← חזרה</button>
        </div>
      </div>
    );
  }

  const totalPeople = fams.reduce((s, f) => s + f.adults + f.kids, 0);
  const shown = fams.filter(f => { const q = search.trim().toLowerCase(); return !q || f.family_name.toLowerCase().includes(q) || (f.phone || '').includes(q); });

  return (
    <div style={ppPage}>
      <div style={{ ...ppWrap, maxWidth: 940 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 }}>
          <h1 style={{ fontSize: 22, fontWeight: 900 }}>🧭 ניהול ניווט משפחות</h1>
          <button onClick={() => { setAdmin(false); setAuthed(false); }} style={btn('rgba(255,255,255,0.1)')}>יציאה</button>
        </div>
        <div style={{ display: 'flex', gap: 8, margin: '14px 0 16px' }}>
          {TABS.map(t => <button key={t} onClick={() => setTab(t)} style={btn(tab === t ? `linear-gradient(135deg,${NAV.lime},${NAV.green})` : 'rgba(255,255,255,0.07)')}>{t}</button>)}
        </div>

        {tab === 'נרשמים' && (
          <>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: NAV.green }}>👨‍👩‍👧‍👦 {fams.length} משפחות · {totalPeople} נפשות</span>
              <button onClick={exportExcel} style={{ ...btn('#15803d'), marginRight: 'auto' }}>📊 ייצוא Excel</button>
            </div>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 חיפוש שם / טלפון" style={{ ...ppInput, marginBottom: 10 }} />
            <div style={{ ...ppCard, padding: 0, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
                <thead><tr>{['שם משפחה', 'איש קשר', 'טלפון', 'מבוגרים', 'ילדים', 'סה"כ', 'הערות', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {shown.map(f => (
                    <tr key={f.id}>
                      <td style={{ ...td, fontWeight: 700 }}>{f.family_name}</td>
                      <td style={td}>{f.contact_name || '—'}</td>
                      <td style={{ ...td, direction: 'ltr', textAlign: 'right', fontFamily: 'monospace' }}>{f.phone || '—'}</td>
                      <td style={td}>{f.adults}</td>
                      <td style={td}>{f.kids}</td>
                      <td style={{ ...td, fontWeight: 700, color: NAV.green }}>{f.adults + f.kids}</td>
                      <td style={{ ...td, color: PP.dim }}>{f.notes || '—'}</td>
                      <td style={td}><button onClick={() => del(f.id)} style={btn('#7f1d1d')}>🗑️</button></td>
                    </tr>
                  ))}
                  {shown.length === 0 && <tr><td colSpan={8} style={{ ...td, textAlign: 'center', color: PP.dim, padding: 30 }}>אין נרשמים עדיין 🧭</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'נקודות ניווט' && (
          <>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: NAV.green }}>🧭 {points.length} נקודות ניווט · סה"כ {points.reduce((s, p) => s + (p.points || 0), 0)} נק'</span>
              <button onClick={addPoint} style={{ ...btn(`linear-gradient(135deg,${NAV.lime},${NAV.green})`), marginRight: 'auto' }}>➕ הוסף נקודת ניווט</button>
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {points.map((p, i) => (
                <div key={p.id} style={ppCard}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                    <span style={{ background: NAV.green, color: 'white', borderRadius: 999, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, flexShrink: 0 }}>{i + 1}</span>
                    <input style={{ ...ppInput, margin: 0, flex: 1 }} defaultValue={p.name} placeholder="מיקום הנקודה (לדוגמה: מגדל השמירה)" onBlur={e => patchPoint(p.id, { name: e.target.value })} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <input style={{ ...ppInput, margin: 0, width: 64, textAlign: 'center' }} type="number" defaultValue={p.points} title="כמה נקודות שווה" onBlur={e => patchPoint(p.id, { points: parseInt(e.target.value) || 0 })} />
                      <span style={{ fontSize: 12, color: PP.dim }}>נק'</span>
                    </div>
                    <button onClick={() => delPoint(p.id)} style={{ ...btn('#7f1d1d'), flexShrink: 0 }}>🗑️</button>
                  </div>
                  <label style={ppLabel}>💡 רמז מילולי</label>
                  <textarea style={{ ...ppInput, minHeight: 50 }} defaultValue={p.hint || ''} placeholder="רמז שיעזור למצוא את הנקודה" onBlur={e => patchPoint(p.id, { hint: e.target.value })} />
                  <label style={ppLabel}>🎯 משימה 1</label>
                  <textarea style={{ ...ppInput, minHeight: 50 }} defaultValue={p.task || ''} placeholder="משימה ראשונה (למשל תרגיל ספורטיבי)" onBlur={e => patchPoint(p.id, { task: e.target.value })} />
                  <label style={ppLabel}>🎯 משימה 2 (לבחירה)</label>
                  <textarea style={{ ...ppInput, minHeight: 50, marginBottom: 0 }} defaultValue={p.riddle || ''} placeholder="משימה שנייה (למשל שיר) — המשתתפ/ת יבחר/תבחר באחת" onBlur={e => patchPoint(p.id, { riddle: e.target.value })} />
                </div>
              ))}
              {points.length === 0 && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim, lineHeight: 1.7 }}><div style={{ fontSize: 32 }}>🧭</div>אין עדיין נקודות ניווט.<br />לחצי "➕ הוסף נקודת ניווט" כדי להתחיל.</div>}
            </div>
          </>
        )}

        {tab === 'ניקוד' && (() => {
          const pointVal: Record<string, number> = {};
          for (const p of points) pointVal[p.id] = p.points;
          const totalOf = (fid: string) => scores.filter(s => s.family_id === fid).reduce((sum, s) => sum + (pointVal[s.point_id] || 0), 0);
          const doneCount = (fid: string) => scores.filter(s => s.family_id === fid).length;
          const board = [...fams].map(f => ({ f, total: totalOf(f.id), done: doneCount(f.id) })).sort((a, b) => b.total - a.total);
          const famDone = (fid: string, pid: string) => scores.some(s => s.family_id === fid && s.point_id === pid);
          return (
          <>
            {/* Leaderboard */}
            <div style={{ ...ppCard, marginBottom: 14 }}>
              <div style={{ fontWeight: 900, color: NAV.green, marginBottom: 8 }}>🏆 טבלת דירוג</div>
              {board.length === 0 && <div style={{ color: PP.dim, fontSize: 13 }}>אין משפחות עדיין.</div>}
              {board.map((r, i) => (
                <div key={r.f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 8px', borderRadius: 10, marginBottom: 4, background: i === 0 && r.total > 0 ? 'rgba(22,163,74,0.18)' : 'transparent' }}>
                  <span style={{ width: 26, textAlign: 'center', fontWeight: 900, color: i === 0 && r.total > 0 ? NAV.green : PP.dim }}>{i === 0 && r.total > 0 ? '🏆' : i + 1}</span>
                  <span style={{ flex: 1, fontWeight: 700 }}>{r.f.family_name}</span>
                  <span style={{ fontSize: 12, color: PP.dim }}>{r.done} נק'</span>
                  <span style={{ fontWeight: 900, color: NAV.green, minWidth: 48, textAlign: 'left' }}>{r.total}</span>
                </div>
              ))}
            </div>

            {/* Per-family checklist */}
            <div style={ppCard}>
              <label style={ppLabel}>בחרי משפחה לסימון נקודות שסגרה</label>
              <select style={ppInput} value={selFam} onChange={e => setSelFam(e.target.value)}>
                <option value="">— בחרי משפחה —</option>
                {fams.map(f => <option key={f.id} value={f.id}>{f.family_name} ({totalOf(f.id)} נק')</option>)}
              </select>
              {selFam && points.length === 0 && <div style={{ color: PP.dim, fontSize: 13 }}>אין נקודות ניווט עדיין — הוסיפי בלשונית "נקודות ניווט".</div>}
              {selFam && (
                <div style={{ display: 'grid', gap: 8 }}>
                  {points.map((p, i) => {
                    const on = famDone(selFam, p.id);
                    return (
                      <div key={p.id} onClick={() => toggleScore(selFam, p)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10, cursor: 'pointer', border: `1.5px solid ${on ? NAV.green : PP.line}`, background: on ? 'rgba(22,163,74,0.18)' : '#0e1626' }}>
                        <span style={{ fontSize: 18 }}>{on ? '✅' : '⬜'}</span>
                        <span style={{ flex: 1, fontWeight: 700 }}>{i + 1}. {p.name || '(ללא שם)'}</span>
                        <span style={{ fontSize: 12, color: PP.dim }}>{p.points} נק'</span>
                      </div>
                    );
                  })}
                  <div style={{ textAlign: 'center', fontWeight: 900, color: NAV.green, marginTop: 4 }}>סה"כ למשפחה: {totalOf(selFam)} נק'</div>
                </div>
              )}
            </div>
          </>
          );
        })()}

        {tab === 'הגדרות' && settings && (
          <div style={ppCard}>
            <label style={ppLabel}>שם האירוע</label>
            <input style={ppInput} value={settings.title} onChange={e => setSettings({ ...settings, title: e.target.value })} onBlur={e => saveSettings({ title: e.target.value })} />
            <label style={ppLabel}>תאריך</label>
            <input style={ppInput} type="date" value={settings.event_date || ''} onChange={e => saveSettings({ event_date: e.target.value })} />
            <label style={ppLabel}>מיקום</label>
            <input style={ppInput} value={settings.location} onChange={e => setSettings({ ...settings, location: e.target.value })} onBlur={e => saveSettings({ location: e.target.value })} />
            <label style={ppLabel}>טקסט פתיחה</label>
            <textarea style={{ ...ppInput, minHeight: 70 }} value={settings.intro} onChange={e => setSettings({ ...settings, intro: e.target.value })} onBlur={e => saveSettings({ intro: e.target.value })} />
            <label style={ppLabel}>קישור לקבוצת וואטסאפ</label>
            <input style={ppInput} value={settings.whatsapp_link} onChange={e => setSettings({ ...settings, whatsapp_link: e.target.value })} onBlur={e => saveSettings({ whatsapp_link: e.target.value })} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 4 }}>
              <input type="checkbox" checked={settings.registration_open} onChange={e => saveSettings({ registration_open: e.target.checked })} />
              <span>ההרשמה פתוחה</span>
            </label>
            <div style={{ fontSize: 12, color: PP.dim, marginTop: 14, lineHeight: 1.6 }}>
              בשלב הבא יתווסף כאן ניהול <b style={{ color: PP.text }}>נקודות הציון</b> (חידה, משימה, ניקוד לפי מרחק) ומעקב הניקוד עד המשפחה הזוכה. 🧭
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
