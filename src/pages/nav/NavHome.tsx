import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { loadNavSettings, NAV, type NavSettings } from '../../lib/nav';
import { PP, ppPage, ppWrap, ppCard, ppBtn, ppFormatDate } from '../pingpong/theme';

export default function NavHome() {
  const [s, setS] = useState<NavSettings | null>(null);
  const [count, setCount] = useState(0);
  useEffect(() => {
    loadNavSettings().then(setS);
    supabase.from('nav_families').select('id', { count: 'exact', head: true }).then(({ count }) => setCount(count || 0));
  }, []);

  const title = s?.title || 'ניווט משפחות';
  const intro = s?.intro || 'יוצאים לניווט משפחתי! מגלים נקודות ציון, פותרים חידות ומבצעים משימות ברחבי המושבה — ואוספים נקודות. 🧭';
  const location = s?.location || 'יקנעם מושבה';
  const wa = s?.whatsapp_link || '';
  const regOpen = s?.registration_open !== false;

  return (
    <div style={ppPage}>
      <div style={ppWrap}>
        <div style={{ textAlign: 'center', paddingTop: 24 }}>
          <img src="/pp-logo.png" alt="יקנעם מושבה" style={{ width: 110, height: 'auto', margin: '0 auto 10px', display: 'block' }} />
          <div style={{ fontSize: 56, lineHeight: 1 }}>🧭</div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: '10px 0 6px' }}>{title}</h1>
          <div style={{ display: 'inline-flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0' }}>
            {s?.event_date && <span style={{ background: `linear-gradient(135deg,${NAV.lime},${NAV.green})`, borderRadius: 999, padding: '7px 16px', fontWeight: 800, fontSize: 15 }}>📅 {ppFormatDate(s.event_date)}</span>}
            <span style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${PP.line}`, borderRadius: 999, padding: '7px 16px', fontWeight: 700, fontSize: 15 }}>📍 {location}</span>
          </div>
          <p style={{ color: PP.dim, fontSize: 16, lineHeight: 1.6, margin: '12px 6px 0' }}>{intro}</p>
        </div>

        <div style={{ margin: '22px 0 12px' }}>
          {regOpen
            ? <Link to="/nav/register" style={ppBtn(`linear-gradient(135deg,${NAV.lime},${NAV.green})`)}>🧭 הרשמה לניווט משפחות</Link>
            : <div style={{ ...ppBtn('#374151'), cursor: 'default', boxShadow: 'none' }}>ההרשמה סגורה</div>}
        </div>

        <Link to="/nav/points" style={{ ...ppBtn('rgba(255,255,255,0.06)'), border: `1px solid ${PP.line}`, boxShadow: 'none', marginBottom: 12 }}>🧭 נקודות הניווט — רמזים ומשימות</Link>

        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" style={{ ...ppBtn('#1faf54'), boxShadow: 'none', marginBottom: 12 }}>💬 הצטרפו לקבוצת הווטסאפ</a>
        )}

        <div style={{ ...ppCard, textAlign: 'center', padding: 16 }}>
          <div style={{ fontSize: 30, fontWeight: 900, color: NAV.green }}>{count}</div>
          <div style={{ fontSize: 13, color: PP.dim, fontWeight: 700 }}>משפחות נרשמו 🙌</div>
        </div>

        <Link to="/nav/results" style={{ display: 'block', textAlign: 'center', color: NAV.green, textDecoration: 'none', fontSize: 14, fontWeight: 700, marginTop: 12 }}>
          🏆 לטבלת הניקוד והמשפחה המובילה
        </Link>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22, fontSize: 13 }}>
          <Link to="/" style={{ color: PP.dim, textDecoration: 'none' }}>← חזרה לבחירת אירוע</Link>
          <Link to="/nav/admin" style={{ color: PP.dim, textDecoration: 'none', opacity: 0.6 }}>כניסת מנהל</Link>
        </div>
      </div>
    </div>
  );
}
