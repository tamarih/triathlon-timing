import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { NAV } from '../../lib/nav';
import { PP, ppPage, ppWrap, ppCard, ppInput, ppLabel, ppBtn } from '../pingpong/theme';

export default function NavRegister() {
  const navigate = useNavigate();
  const [f, setF] = useState({ family_name: '', contact_name: '', phone: '', email: '', adults: '', kids: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [wa, setWa] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!f.family_name.trim()) { setErr('נא למלא שם משפחה'); return; }
    if (!f.phone.trim()) { setErr('נא למלא טלפון'); return; }
    setSaving(true);
    const { error } = await supabase.from('nav_families').insert({
      family_name: f.family_name.trim(), contact_name: f.contact_name.trim() || null,
      phone: f.phone.trim(), email: f.email.trim() || null,
      adults: parseInt(f.adults) || 0, kids: parseInt(f.kids) || 0, notes: f.notes.trim() || null,
    });
    if (error) { setErr(error.message); setSaving(false); return; }
    const { data: s } = await supabase.from('nav_settings').select('whatsapp_link').eq('id', 1).single();
    setWa((s?.whatsapp_link as string) || '');
    setSaving(false); setDone(true);
  }

  if (done) {
    return (
      <div style={ppPage}>
        <div style={{ ...ppWrap, textAlign: 'center', paddingTop: 60 }}>
          <div style={{ fontSize: 68 }}>🎉</div>
          <h1 style={{ fontSize: 26, fontWeight: 900, margin: '10px 0' }}>נרשמתם בהצלחה למשימתון!</h1>
          <p style={{ fontSize: 17, color: PP.dim }}>נתראה בשטח 🧭</p>
          {wa && (
            <div style={{ ...ppCard, marginTop: 18, textAlign: 'right', borderColor: 'rgba(22,163,74,0.5)' }}>
              <div style={{ fontWeight: 800, marginBottom: 6 }}>חשוב — הצטרפו לקבוצת הווטסאפ 💬</div>
              <div style={{ color: PP.dim, fontSize: 14, marginBottom: 10 }}>שם נפרסם עדכונים, נקודות ציון ורמזים במהלך המשימתון.</div>
              <a href={wa} target="_blank" rel="noopener noreferrer" style={ppBtn('#1faf54')}>💬 להצטרפות לקבוצה</a>
            </div>
          )}
          <div style={{ marginTop: 20 }}>
            <Link to="/nav" style={ppBtn(`linear-gradient(135deg,${NAV.lime},${NAV.green})`)}>חזרה לדף המשימתון</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={ppPage}>
      <div style={ppWrap}>
        <button onClick={() => navigate('/nav')} style={{ background: 'none', border: 'none', color: PP.dim, cursor: 'pointer', fontSize: 14, padding: '8px 0' }}>← חזרה</button>
        <h1 style={{ fontSize: 26, fontWeight: 900, margin: '4px 0 18px' }}>🧭 הרשמה למשימתון</h1>
        <form onSubmit={submit} style={ppCard}>
          <label style={ppLabel}>שם המשפחה *</label>
          <input style={ppInput} value={f.family_name} onChange={e => setF({ ...f, family_name: e.target.value })} placeholder="לדוגמה: משפחת כהן" />
          <label style={ppLabel}>איש קשר</label>
          <input style={ppInput} value={f.contact_name} onChange={e => setF({ ...f, contact_name: e.target.value })} placeholder="שם ההורה/אחראי" />
          <label style={ppLabel}>טלפון *</label>
          <input style={ppInput} value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder="05X-XXXXXXX" />
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <label style={ppLabel}>מבוגרים</label>
              <input style={ppInput} type="number" min={0} value={f.adults} onChange={e => setF({ ...f, adults: e.target.value })} placeholder="0" />
            </div>
            <div style={{ flex: 1 }}>
              <label style={ppLabel}>ילדים</label>
              <input style={ppInput} type="number" min={0} value={f.kids} onChange={e => setF({ ...f, kids: e.target.value })} placeholder="0" />
            </div>
          </div>
          <label style={ppLabel}>מייל (לא חובה)</label>
          <input style={ppInput} value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
          <label style={ppLabel}>הערות (לא חובה)</label>
          <input style={ppInput} value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} />
          {err && <div style={{ color: '#fca5a5', fontSize: 14, fontWeight: 700, margin: '4px 0 10px' }}>{err}</div>}
          <button type="submit" disabled={saving} style={{ ...ppBtn(`linear-gradient(135deg,${NAV.lime},${NAV.green})`), marginTop: 6, opacity: saving ? 0.6 : 1 }}>
            {saving ? 'שומר...' : '🎉 סיום הרשמה'}
          </button>
        </form>
      </div>
    </div>
  );
}
