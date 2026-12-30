import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import {
  verifyAdmin, isAdmin, setAdmin, suggestCategories,
  genderHe, type TTSettings, type TTCategory, type TTParticipant,
} from '../../lib/pingpong';
import { PP, ppPage, ppWrap, ppCard, ppInput, ppLabel } from './theme';
import PPTournamentAdmin from './PPTournamentAdmin';

const btn = (bg: string): React.CSSProperties => ({ background: bg, color: 'white', border: 'none', borderRadius: 10, padding: '9px 14px', fontSize: 13, fontWeight: 800, cursor: 'pointer' });
const th: React.CSSProperties = { textAlign: 'right', padding: '9px 10px', fontSize: 12, color: PP.dim, fontWeight: 700, whiteSpace: 'nowrap' };
const td: React.CSSProperties = { padding: '8px 10px', fontSize: 13, borderTop: `1px solid ${PP.line}`, whiteSpace: 'nowrap' };
const sel: React.CSSProperties = { background: '#0e1626', color: PP.text, border: `1px solid ${PP.line}`, borderRadius: 8, padding: '5px 8px', fontSize: 12, fontFamily: 'system-ui' };
const TABS = ['לוח בקרה', 'משתתפים', 'קטגוריות', 'טורניר', 'שולחנות', 'הגדרות'] as const;

export default function PPAdmin() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(isAdmin());
  const [code, setCode] = useState('');
  const [loginErr, setLoginErr] = useState('');
  const [tab, setTab] = useState<typeof TABS[number]>('לוח בקרה');

  const [settings, setSettings] = useState<TTSettings | null>(null);
  const [participants, setParticipants] = useState<TTParticipant[]>([]);
  const [categories, setCategories] = useState<TTCategory[]>([]);
  const [edit, setEdit] = useState<TTParticipant | null>(null);
  const [suggested, setSuggested] = useState<Omit<TTCategory, 'id'>[] | null>(null);
  const [pFilter, setPFilter] = useState<string>(''); // '', 'male', 'female', 'table', or category id
  const [pSearch, setPSearch] = useState('');
  const [pSort, setPSort] = useState<{ key: string; dir: number }>({ key: '', dir: 1 });
  const [addForm, setAddForm] = useState<{ full_name: string; gender: string; age: string; phone: string; has_table: boolean } | null>(null);
  const [ttTables, setTtTables] = useState<any[]>([]);
  const [newTable, setNewTable] = useState<{ owner_name: string; phone: string } | null>(null);

  async function loadAll() {
    const [{ data: s }, { data: p }, { data: c }] = await Promise.all([
      supabase.from('tt_settings').select('*').eq('id', 1).single(),
      supabase.from('tt_participants').select('*').order('created_at'),
      supabase.from('tt_categories').select('*').order('sort'),
    ]);
    setSettings(s as TTSettings);
    setParticipants((p || []) as TTParticipant[]);
    setCategories((c || []) as TTCategory[]);
    // tt_tables is optional (added later) — don't let a missing table break the admin.
    try {
      const { data: tb } = await supabase.from('tt_tables').select('*').order('created_at');
      setTtTables(tb || []);
    } catch { setTtTables([]); }
  }
  useEffect(() => { if (authed) loadAll(); }, [authed]);

  async function doLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr('');
    const ok = await verifyAdmin(code.trim());
    if (ok) { setAdmin(true); setAuthed(true); } else setLoginErr('קוד שגוי');
  }

  // ---- Login screen ----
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
            <button type="submit" style={{ ...btn('linear-gradient(135deg,#ff7a18,#d6002a)'), width: '100%', padding: '13px', fontSize: 16 }}>כניסה</button>
          </form>
          <button onClick={() => navigate('/pingpong')} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 13, display: 'block', margin: '16px auto 0' }}>← חזרה לטורניר</button>
        </div>
      </div>
    );
  }

  const males = participants.filter(p => p.gender === 'male').length;
  const females = participants.filter(p => p.gender === 'female').length;
  const tables = participants.filter(p => p.has_table).length;
  const catName = (id?: string | null) => categories.find(c => c.id === id)?.name || '—';

  async function patch(id: string, fields: Partial<TTParticipant>) {
    await supabase.from('tt_participants').update(fields).eq('id', id);
    loadAll();
  }
  async function del(id: string) {
    if (!confirm('למחוק את המשתתף? פעולה זו אינה הפיכה.')) return;
    await supabase.from('tt_participants').delete().eq('id', id);
    loadAll();
  }
  async function addParticipant() {
    if (!addForm) return;
    const name = addForm.full_name.trim();
    const age = parseInt(addForm.age, 10);
    if (!name) { alert('נא למלא שם'); return; }
    if (!age || age < 4 || age > 100) { alert('נא למלא גיל תקין'); return; }
    const { error } = await supabase.from('tt_participants').insert({
      full_name: name, gender: addForm.gender, age, phone: addForm.phone.trim() || null,
      has_table: addForm.has_table, table_status: addForm.has_table ? 'pending' : null,
    });
    if (error) { alert(error.message); return; }
    setAddForm(null); loadAll();
  }
  async function addTable() {
    if (!newTable) return;
    const name = newTable.owner_name.trim();
    if (!name) { alert('נא למלא שם'); return; }
    const { error } = await supabase.from('tt_tables').insert({ owner_name: name, phone: newTable.phone.trim() || null, status: 'pending' });
    if (error) { alert(error.message); return; }
    setNewTable(null); loadAll();
  }
  async function patchTable(id: string, fields: any) { await supabase.from('tt_tables').update(fields).eq('id', id); loadAll(); }
  async function delTable(id: string) { if (!confirm('למחוק את תורם השולחן?')) return; await supabase.from('tt_tables').delete().eq('id', id); loadAll(); }
  async function saveEdit() {
    if (!edit) return;
    await supabase.from('tt_participants').update({
      full_name: edit.full_name, gender: edit.gender, age: edit.age,
      phone: edit.phone || null, has_table: edit.has_table,
      table_status: edit.has_table ? (edit.table_status || 'pending') : null,
      category_id: edit.category_id || null,
    }).eq('id', edit.id);
    setEdit(null); loadAll();
  }

  async function saveSuggested() {
    if (!suggested) return;
    await supabase.from('tt_categories').insert(suggested);
    setSuggested(null); loadAll();
  }
  async function autoAssign() {
    for (const p of participants) {
      const cat = categories.find(c => (c.gender === p.gender || c.gender === 'mixed') && p.age >= c.min_age && p.age <= c.max_age);
      if (cat && p.category_id !== cat.id) await supabase.from('tt_participants').update({ category_id: cat.id }).eq('id', p.id);
    }
    loadAll();
  }
  async function addCategory() {
    await supabase.from('tt_categories').insert({ name: 'קטגוריה חדשה', gender: 'male', min_age: 0, max_age: 120, sort: categories.length });
    loadAll();
  }
  async function patchCat(id: string, fields: Partial<TTCategory>) {
    await supabase.from('tt_categories').update(fields).eq('id', id); loadAll();
  }
  async function delCat(id: string) {
    if (!confirm('למחוק את הקטגוריה? המשתתפים בה יישארו ללא קטגוריה.')) return;
    await supabase.from('tt_categories').delete().eq('id', id); loadAll();
  }
  async function saveSettings(fields: Partial<TTSettings>) {
    await supabase.from('tt_settings').update(fields).eq('id', 1);
    setSettings(s => s ? { ...s, ...fields } as TTSettings : s);
  }

  return (
    <div style={ppPage}>
      <div style={{ ...ppWrap, maxWidth: 940 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 }}>
          <h1 style={{ fontSize: 22, fontWeight: 900 }}>🏓 ניהול הטורניר</h1>
          <button onClick={() => { setAdmin(false); setAuthed(false); }} style={btn('rgba(255,255,255,0.1)')}>יציאה</button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '14px 0 16px', paddingBottom: 4 }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ ...btn(tab === t ? 'linear-gradient(135deg,#ff7a18,#d6002a)' : 'rgba(255,255,255,0.07)'), whiteSpace: 'nowrap' }}>{t}</button>
          ))}
        </div>

        {/* ---- Dashboard ---- */}
        {tab === 'לוח בקרה' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 12, marginBottom: 16 }}>
              {[
                { icon: '👥', label: 'סה"כ נרשמים', val: participants.length, c: PP.orange },
                { icon: '👨', label: 'גברים', val: males, c: PP.blue },
                { icon: '👩', label: 'נשים', val: females, c: '#db2777' },
                { icon: '🏓', label: 'מספקי שולחן', val: tables, c: PP.green },
                { icon: '🎮', label: 'משחקים', val: 0, c: '#a855f7' },
                { icon: '🏆', label: 'סטטוס', val: settings?.status === 'registration' ? 'הרשמה' : settings?.status === 'groups' ? 'בתים' : settings?.status === 'knockout' ? 'נוקאאוט' : 'הסתיים', c: '#eab308', small: true },
              ].map(k => (
                <div key={k.label} style={{ ...ppCard, padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: 22 }}>{k.icon}</div>
                  <div style={{ fontSize: k.small ? 18 : 28, fontWeight: 900, color: k.c, marginTop: 2 }}>{k.val}</div>
                  <div style={{ fontSize: 12, color: PP.dim, fontWeight: 700 }}>{k.label}</div>
                </div>
              ))}
            </div>
            <div style={{ ...ppCard, color: PP.dim, fontSize: 13, lineHeight: 1.7 }}>
              <b style={{ color: PP.text }}>השלב הבא:</b> לאחר שההרשמה נסגרת — בלשונית <b style={{ color: PP.text }}>קטגוריות</b> אפשר לקבל חלוקה מומלצת לקטגוריות לפי מין וגיל, ולשבץ את המשתתפים.
              מנוע הבתים, המשחקים וה-Bracket יתווסף בשלב הבא. 🏓
            </div>
          </>
        )}

        {/* ---- Participants ---- */}
        {tab === 'משתתפים' && (() => {
          const chip = (key: string, label: string): React.CSSProperties => ({
            border: `1.5px solid ${pFilter === key ? PP.orange : PP.line}`,
            background: pFilter === key ? 'rgba(255,122,24,0.18)' : '#0e1626',
            color: pFilter === key ? PP.orange : PP.text, borderRadius: 999,
            padding: '6px 14px', fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
          });
          const q = pSearch.trim().toLowerCase();
          const sortVal = (p: TTParticipant): any =>
            pSort.key === 'full_name' ? p.full_name
            : pSort.key === 'gender' ? p.gender
            : pSort.key === 'age' ? p.age
            : pSort.key === 'phone' ? (p.phone || '')
            : pSort.key === 'has_table' ? (p.has_table ? 1 : 0)
            : pSort.key === 'category' ? (catName(p.category_id))
            : 0;
          const shown = participants
            .filter(p =>
              (!pFilter ? true
                : pFilter === 'male' ? p.gender === 'male'
                : pFilter === 'female' ? p.gender === 'female'
                : pFilter === 'table' ? p.has_table
                : p.category_id === pFilter)
              && (!q || p.full_name.toLowerCase().includes(q) || (p.phone || '').includes(q)))
            .sort((a, b) => {
              if (!pSort.key) return 0;
              const va = sortVal(a), vb = sortVal(b);
              const c = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'he');
              return c * pSort.dir;
            });
          const sortBy = (key: string) => setPSort(s => ({ key, dir: s.key === key ? -s.dir : 1 }));
          const arrow = (key: string) => pSort.key === key ? (pSort.dir === 1 ? ' ▲' : ' ▼') : '';
          const hcol = [['שם', 'full_name'], ['מין', 'gender'], ['גיל', 'age'], ['טלפון', 'phone'], ['שולחן', 'has_table'], ['קטגוריה', 'category'], ['', '']] as const;
          return (
          <>
            {/* Filter bar — click a word to filter */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10, alignItems: 'center' }}>
              <span style={chip('', `הכל (${participants.length})`)} onClick={() => setPFilter('')}>הכל ({participants.length})</span>
              <span style={chip('male', '')} onClick={() => setPFilter('male')}>זכר ({males})</span>
              <span style={chip('female', '')} onClick={() => setPFilter('female')}>נקבה ({females})</span>
              <span style={chip('table', '')} onClick={() => setPFilter('table')}>🏓 מספק שולחן ({tables})</span>
              {categories.map(c => <span key={c.id} style={chip(c.id, '')} onClick={() => setPFilter(c.id)}>{c.name}</span>)}
              <button onClick={() => setAddForm({ full_name: '', gender: 'male', age: '', phone: '', has_table: false })} style={{ ...btn(PP.green), marginRight: 'auto' }}>➕ הוספת משתתף</button>
            </div>
            <input value={pSearch} onChange={e => setPSearch(e.target.value)} placeholder="🔍 חיפוש שם / טלפון" style={{ ...sel, width: '100%', boxSizing: 'border-box', padding: '9px 12px', marginBottom: 10 }} />
            <div style={{ ...ppCard, padding: 0, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
                <thead><tr>
                  {hcol.map(([label, key]) => <th key={label} style={{ ...th, cursor: key ? 'pointer' : 'default', userSelect: 'none' }} onClick={() => key && sortBy(key)}>{label}{key && arrow(key)}</th>)}
                </tr></thead>
                <tbody>
                  {shown.map(p => (
                    <tr key={p.id}>
                      <td style={{ ...td, fontWeight: 700 }}>{p.full_name}</td>
                      <td style={td}>{p.gender === 'male' ? 'זכר' : 'נקבה'}</td>
                      <td style={td}>{p.age}</td>
                      <td style={{ ...td, direction: 'ltr', textAlign: 'right', fontFamily: 'monospace' }}>{p.phone || '—'}</td>
                      <td style={td}>{p.has_table ? '✅' : '—'}</td>
                      <td style={td}>
                        <select style={sel} value={p.category_id || ''} onChange={e => patch(p.id, { category_id: e.target.value || null })}>
                          <option value="">—</option>
                          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </td>
                      <td style={td}>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button onClick={() => setEdit(p)} style={btn('rgba(255,255,255,0.1)')}>✏️</button>
                          <button onClick={() => del(p.id)} style={btn('#7f1d1d')}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {shown.length === 0 && <tr><td colSpan={7} style={{ ...td, textAlign: 'center', color: PP.dim, padding: 30 }}>{participants.length === 0 ? 'עדיין אין נרשמים 🏓' : 'אין תוצאות לסינון הזה'}</td></tr>}
                </tbody>
              </table>
            </div>
          </>
          );
        })()}

        {/* ---- Categories ---- */}
        {tab === 'קטגוריות' && (
          <>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <button onClick={() => setSuggested(suggestCategories(participants))} style={btn('linear-gradient(135deg,#ff7a18,#d6002a)')}>✨ הצע חלוקה לקטגוריות</button>
              <button onClick={autoAssign} style={btn(PP.blue)} disabled={categories.length === 0}>🎯 שבץ משתתפים אוטומטית</button>
              <button onClick={addCategory} style={btn('rgba(255,255,255,0.1)')}>➕ קטגוריה ידנית</button>
            </div>

            {suggested && (
              <div style={{ ...ppCard, marginBottom: 14, borderColor: PP.orange }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>הצעת חלוקה ({suggested.length} קטגוריות):</div>
                {suggested.map((c, i) => <div key={i} style={{ fontSize: 14, color: PP.dim, padding: '2px 0' }}>• {c.name} <span style={{ opacity: 0.6 }}>(גיל {c.min_age}–{c.max_age === 120 ? '∞' : c.max_age})</span></div>)}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <button onClick={saveSuggested} style={btn(PP.green)}>✅ אשר ושמור</button>
                  <button onClick={() => setSuggested(null)} style={btn('rgba(255,255,255,0.1)')}>ביטול</button>
                </div>
              </div>
            )}

            <div style={{ display: 'grid', gap: 10 }}>
              {categories.map(c => {
                const n = participants.filter(p => p.category_id === c.id).length;
                return (
                  <div key={c.id} style={{ ...ppCard, padding: 12 }}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                      <input style={{ ...ppInput, margin: 0, flex: '2 1 150px', padding: '8px 10px' }} value={c.name} onChange={e => setCategories(cs => cs.map(x => x.id === c.id ? { ...x, name: e.target.value } : x))} onBlur={e => patchCat(c.id, { name: e.target.value })} />
                      <select style={sel} value={c.gender} onChange={e => patchCat(c.id, { gender: e.target.value as any })}>
                        <option value="male">גברים</option><option value="female">נשים</option><option value="mixed">מעורב</option>
                      </select>
                      <input style={{ ...sel, width: 52 }} type="number" value={c.min_age} onChange={e => patchCat(c.id, { min_age: parseInt(e.target.value) || 0 })} title="גיל מינימום" />
                      <span style={{ color: PP.dim }}>–</span>
                      <input style={{ ...sel, width: 52 }} type="number" value={c.max_age} onChange={e => patchCat(c.id, { max_age: parseInt(e.target.value) || 120 })} title="גיל מקסימום" />
                      <span style={{ fontSize: 12, color: PP.orange, fontWeight: 800 }}>{n} 👤</span>
                      <button onClick={() => delCat(c.id)} style={{ ...btn('#7f1d1d'), marginRight: 'auto' }}>🗑️</button>
                    </div>
                  </div>
                );
              })}
              {categories.length === 0 && <div style={{ ...ppCard, textAlign: 'center', color: PP.dim }}>אין קטגוריות עדיין. לחצו "הצע חלוקה" או הוסיפו ידנית.</div>}
            </div>
          </>
        )}

        {/* ---- Tournament (groups, matches, bracket) ---- */}
        {tab === 'טורניר' && <PPTournamentAdmin />}

        {/* ---- Tables ---- */}
        {tab === 'שולחנות' && (() => {
          const statusSel = (val: string, on: (v: string) => void) => (
            <select style={sel} value={val || 'pending'} onChange={e => on(e.target.value)}>
              <option value="pending">טרם תואם</option>
              <option value="matched">תואם</option>
              <option value="collected">נאסף</option>
              <option value="arrived">הגיע לבית העם</option>
              <option value="returned">הוחזר</option>
            </select>
          );
          const total = participants.filter(p => p.has_table).length + ttTables.length;
          return (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 14, fontWeight: 800, color: PP.green }}>🏓 סה"כ שולחנות: {total}</span>
              <button onClick={() => setNewTable({ owner_name: '', phone: '' })} style={{ ...btn(PP.green), marginRight: 'auto' }}>➕ הוסף תורם שולחן</button>
            </div>
            <div style={{ ...ppCard, padding: 0, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 540 }}>
                <thead><tr>{['שם', 'טלפון', 'מקור', 'סטטוס שולחן', ''].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {participants.filter(p => p.has_table).map(p => (
                    <tr key={p.id}>
                      <td style={{ ...td, fontWeight: 700 }}>{p.full_name}</td>
                      <td style={{ ...td, direction: 'ltr', textAlign: 'right', fontFamily: 'monospace' }}>{p.phone || '—'}</td>
                      <td style={{ ...td, color: PP.dim, fontSize: 12 }}>משתתף</td>
                      <td style={td}>{statusSel(p.table_status || 'pending', v => patch(p.id, { table_status: v as any }))}</td>
                      <td style={td}></td>
                    </tr>
                  ))}
                  {ttTables.map(t => (
                    <tr key={t.id}>
                      <td style={{ ...td, fontWeight: 700 }}>{t.owner_name}</td>
                      <td style={{ ...td, direction: 'ltr', textAlign: 'right', fontFamily: 'monospace' }}>{t.phone || '—'}</td>
                      <td style={{ ...td, color: '#a855f7', fontSize: 12 }}>תורם</td>
                      <td style={td}>{statusSel(t.status || 'pending', v => patchTable(t.id, { status: v }))}</td>
                      <td style={td}><button onClick={() => delTable(t.id)} style={btn('#7f1d1d')}>🗑️</button></td>
                    </tr>
                  ))}
                  {total === 0 && <tr><td colSpan={5} style={{ ...td, textAlign: 'center', color: PP.dim, padding: 30 }}>אין שולחנות עדיין 🏓</td></tr>}
                </tbody>
              </table>
            </div>
          </>
          );
        })()}

        {/* ---- Settings ---- */}
        {tab === 'הגדרות' && settings && (
          <div style={{ display: 'grid', gap: 14 }}>
            <div style={ppCard}>
              <label style={ppLabel}>שם הטורניר</label>
              <input style={ppInput} value={settings.tournament_name} onChange={e => setSettings({ ...settings, tournament_name: e.target.value })} onBlur={e => saveSettings({ tournament_name: e.target.value })} />
              <label style={ppLabel}>תאריך האירוע</label>
              <input style={ppInput} type="date" value={settings.event_date} onChange={e => saveSettings({ event_date: e.target.value })} />
              <label style={ppLabel}>מיקום</label>
              <input style={ppInput} value={settings.location} onChange={e => setSettings({ ...settings, location: e.target.value })} onBlur={e => saveSettings({ location: e.target.value })} />
              <label style={ppLabel}>טקסט פתיחה באתר</label>
              <textarea style={{ ...ppInput, minHeight: 80 }} value={settings.intro_text} onChange={e => setSettings({ ...settings, intro_text: e.target.value })} onBlur={e => saveSettings({ intro_text: e.target.value })} />
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 4 }}>
                <input type="checkbox" checked={settings.registration_open} onChange={e => saveSettings({ registration_open: e.target.checked })} />
                <span>ההרשמה פתוחה</span>
              </label>
            </div>
            <ChangeCode />
          </div>
        )}
      </div>

      {/* ---- Edit participant modal ---- */}
      {edit && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 16, overflowY: 'auto', zIndex: 50, direction: 'rtl' }}>
          <div style={{ ...ppCard, width: '100%', maxWidth: 440, marginTop: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <b style={{ fontSize: 17 }}>עריכת משתתף</b>
              <button onClick={() => setEdit(null)} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <label style={ppLabel}>שם מלא</label>
            <input style={ppInput} value={edit.full_name} onChange={e => setEdit({ ...edit, full_name: e.target.value })} />
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <label style={ppLabel}>מין</label>
                <select style={{ ...ppInput, padding: '12px' }} value={edit.gender} onChange={e => setEdit({ ...edit, gender: e.target.value as any })}>
                  <option value="male">זכר</option><option value="female">נקבה</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={ppLabel}>גיל</label>
                <input style={ppInput} type="number" value={edit.age} onChange={e => setEdit({ ...edit, age: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <label style={ppLabel}>טלפון</label>
            <input style={ppInput} value={edit.phone || ''} onChange={e => setEdit({ ...edit, phone: e.target.value })} />
            <label style={ppLabel}>קטגוריה</label>
            <select style={{ ...ppInput, padding: '12px' }} value={edit.category_id || ''} onChange={e => setEdit({ ...edit, category_id: e.target.value || null })}>
              <option value="">— ללא —</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name} ({genderHe(c.gender)})</option>)}
            </select>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', margin: '4px 0 10px' }}>
              <input type="checkbox" checked={edit.has_table} onChange={e => setEdit({ ...edit, has_table: e.target.checked, table_status: e.target.checked ? (edit.table_status || 'pending') : null })} />
              <span>מספק שולחן לטורניר</span>
            </label>
            {edit.has_table && (
              <>
                <label style={ppLabel}>סטטוס השולחן</label>
                <select style={{ ...ppInput, padding: '12px' }} value={edit.table_status || 'pending'} onChange={e => setEdit({ ...edit, table_status: e.target.value as any })}>
                  <option value="pending">טרם תואם</option>
                  <option value="matched">תואם</option>
                  <option value="collected">נאסף</option>
                  <option value="arrived">הגיע לבית העם</option>
                  <option value="returned">הוחזר</option>
                </select>
              </>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={saveEdit} style={{ ...btn('linear-gradient(135deg,#ff7a18,#d6002a)'), flex: 1, padding: '12px' }}>שמירה</button>
              <button onClick={() => setEdit(null)} style={{ ...btn('rgba(255,255,255,0.1)'), flex: 1, padding: '12px' }}>ביטול</button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Add participant modal ---- */}
      {addForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 16, overflowY: 'auto', zIndex: 50, direction: 'rtl' }}>
          <div style={{ ...ppCard, width: '100%', maxWidth: 440, marginTop: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <b style={{ fontSize: 17 }}>➕ הוספת משתתף</b>
              <button onClick={() => setAddForm(null)} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <label style={ppLabel}>שם מלא</label>
            <input style={ppInput} value={addForm.full_name} onChange={e => setAddForm({ ...addForm, full_name: e.target.value })} />
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <label style={ppLabel}>מין</label>
                <select style={{ ...ppInput, padding: '12px' }} value={addForm.gender} onChange={e => setAddForm({ ...addForm, gender: e.target.value })}>
                  <option value="male">זכר</option><option value="female">נקבה</option>
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label style={ppLabel}>גיל</label>
                <input style={ppInput} type="number" value={addForm.age} onChange={e => setAddForm({ ...addForm, age: e.target.value })} />
              </div>
            </div>
            <label style={ppLabel}>טלפון (לא חובה)</label>
            <input style={ppInput} value={addForm.phone} onChange={e => setAddForm({ ...addForm, phone: e.target.value })} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', margin: '4px 0 14px' }}>
              <input type="checkbox" checked={addForm.has_table} onChange={e => setAddForm({ ...addForm, has_table: e.target.checked })} />
              <span>מספק שולחן לטורניר</span>
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={addParticipant} style={{ ...btn(PP.green), flex: 1, padding: '12px' }}>הוספה</button>
              <button onClick={() => setAddForm(null)} style={{ ...btn('rgba(255,255,255,0.1)'), flex: 1, padding: '12px' }}>ביטול</button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Add table donor modal ---- */}
      {newTable && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: 16, overflowY: 'auto', zIndex: 50, direction: 'rtl' }}>
          <div style={{ ...ppCard, width: '100%', maxWidth: 420, marginTop: 40 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <b style={{ fontSize: 17 }}>➕ תורם שולחן</b>
              <button onClick={() => setNewTable(null)} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 20 }}>✕</button>
            </div>
            <label style={ppLabel}>שם התורם</label>
            <input style={ppInput} value={newTable.owner_name} onChange={e => setNewTable({ ...newTable, owner_name: e.target.value })} />
            <label style={ppLabel}>טלפון (לא חובה)</label>
            <input style={ppInput} value={newTable.phone} onChange={e => setNewTable({ ...newTable, phone: e.target.value })} />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={addTable} style={{ ...btn(PP.green), flex: 1, padding: '12px' }}>הוספה</button>
              <button onClick={() => setNewTable(null)} style={{ ...btn('rgba(255,255,255,0.1)'), flex: 1, padding: '12px' }}>ביטול</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChangeCode() {
  const [old, setOld] = useState('');
  const [nw, setNw] = useState('');
  const [msg, setMsg] = useState('');
  async function change() {
    setMsg('');
    if (!old || !nw) { setMsg('נא למלא קוד נוכחי וחדש'); return; }
    const { data, error } = await supabase.rpc('tt_set_admin_code', { p_old: old.trim(), p_new: nw.trim() });
    if (error) { setMsg(error.message); return; }
    if (data === true) { setMsg('✅ הקוד עודכן'); setOld(''); setNw(''); } else setMsg('הקוד הנוכחי שגוי');
  }
  return (
    <div style={ppCard}>
      <b style={{ fontSize: 15 }}>שינוי קוד מנהל</b>
      <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        <input style={{ ...ppInput, margin: 0, flex: '1 1 120px' }} type="password" placeholder="קוד נוכחי" value={old} onChange={e => setOld(e.target.value)} />
        <input style={{ ...ppInput, margin: 0, flex: '1 1 120px' }} type="password" placeholder="קוד חדש" value={nw} onChange={e => setNw(e.target.value)} />
        <button onClick={change} style={btn(PP.blue)}>עדכון</button>
      </div>
      {msg && <div style={{ fontSize: 13, color: msg.startsWith('✅') ? '#86efac' : '#fca5a5', marginTop: 8 }}>{msg}</div>}
    </div>
  );
}
