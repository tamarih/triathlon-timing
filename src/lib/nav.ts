import { supabase } from './supabase';

export interface NavSettings {
  id: number;
  title: string;
  event_date: string | null;
  location: string;
  intro: string;
  whatsapp_link: string;
  registration_open: boolean;
}

export interface NavFamily {
  id: string;
  family_name: string;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  adults: number;
  kids: number;
  notes?: string | null;
  created_at?: string;
}

export interface NavPoint {
  id: string;
  name: string;
  hint?: string | null;
  riddle?: string | null;
  task?: string | null;
  points: number;
  sort: number;
}

export interface NavScore {
  id: string;
  family_id: string;
  point_id: string;
  points: number;
}

export async function loadNavSettings(): Promise<NavSettings | null> {
  const { data } = await supabase.from('nav_settings').select('*').eq('id', 1).single();
  return (data as NavSettings) || null;
}

// Navigation theme accents (green / outdoors).
export const NAV = { green: '#16a34a', teal: '#0d9488', lime: '#65a30d' };
