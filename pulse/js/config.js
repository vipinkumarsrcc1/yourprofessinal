// ============================================================
// PULSE — Supabase Configuration
// Replace these with your actual Supabase project values:
// Dashboard → Settings → API
// ============================================================
const SUPABASE_URL = 'https://alwbcbndywemghwxmtdr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFsd2JjYm5keXdlbWdod3htdGRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIyMTQ1OTQsImV4cCI6MjA4Nzc5MDU5NH0.xiSSB1FoFJHHrHYh--Q5XwWelRNKm-WubMJ3HhblbR0';

// App routes
const ROUTES = {
  landing: '../index.html',
  onboarding: '../onboarding.html',
  discover: '../discover.html',
  matches: '../matches.html',
  chat: '../chat.html',
  profile: '../profile.html',
};

// Interest options
const INTERESTS = [
  '📚 Deep Reads', '🎵 Live Music', '✈️ Slow Travel', '🎙️ Podcasts',
  '🏔️ Outdoors', '🎬 Cinema', '🧘 Mindfulness', '🍳 Cooking',
  '💻 Side Projects', '🏃 Running', '🎭 Theatre', '🖼️ Art',
  '🌏 World Affairs', '🎯 Strategy Games', '🎸 Music Production', '🌊 Water Sports',
  '📷 Photography', '✍️ Writing', '🧠 Philosophy', '🎪 Comedy',
];

// Industry options
const INDUSTRIES = [
  'Technology', 'Finance', 'Law', 'Medicine', 'Design',
  'Consulting', 'Marketing', 'Real Estate', 'Education', 'Media',
  'Startups', 'Research', 'Government', 'Non-profit', 'Other'
];

// Codename generation
const CN_ADJECTIVES = [
  'Cosmic', 'Quantum', 'Mystic', 'Cipher', 'Silent', 'Neon', 'Lunar', 'Shadow',
  'Crystal', 'Sonic', 'Stellar', 'Arcane', 'Binary', 'Cobalt', 'Ember', 'Flux',
  'Ghost', 'Halo', 'Iris', 'Jade', 'Kinetic', 'Lumen', 'Nova', 'Onyx', 'Prism',
  'Radiant', 'Sage', 'Titan', 'Vivid', 'Xeno', 'Zenith', 'Dusk', 'Elusive', 'Feral'
];
const CN_NOUNS = [
  'Falcon', 'Phoenix', 'Cipher', 'Architect', 'Nomad', 'Oracle', 'Ranger',
  'Seeker', 'Voyager', 'Wanderer', 'Pioneer', 'Catalyst', 'Scholar', 'Maestro',
  'Analyst', 'Founder', 'Builder', 'Creator', 'Thinker', 'Writer', 'Coder',
  'Trader', 'Lawyer', 'Medic', 'Designer', 'Strategist', 'Pilot', 'Curator'
];

function generateCodename() {
  const adj = CN_ADJECTIVES[Math.floor(Math.random() * CN_ADJECTIVES.length)];
  const noun = CN_NOUNS[Math.floor(Math.random() * CN_NOUNS.length)];
  return `${adj}_${noun}`;
}

// Compatibility score (0–100)
function computeCompatibility(myProfile, theirProfile) {
  let score = 0;
  const myInterests = myProfile.interests || [];
  const theirInterests = theirProfile.interests || [];
  const shared = myInterests.filter(i => theirInterests.includes(i));
  score += Math.min(shared.length * 10, 50);  // up to 50 pts
  if (myProfile.industry === theirProfile.industry) score += 15;
  const expMap = { '1-3': 1, '4-7': 2, '8-12': 3, '12+': 4 };
  const myExp = expMap[myProfile.experience] || 1;
  const theirExp = expMap[theirProfile.experience] || 1;
  if (Math.abs(myExp - theirExp) <= 1) score += 10;
  const targetMatch = (myProfile.target_industries || []).includes(theirProfile.industry);
  if (targetMatch) score += 15;
  return Math.min(score, 99);
}

// Get initials from codename
function getInitials(codename = '') {
  const parts = codename.split('_');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return codename.substring(0, 2).toUpperCase();
}

// Match ID (deterministic, sorted)
function getMatchId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

// Industry avatar color class
function getAvatarClass(industry = '') {
  const map = {
    'Technology': 'avatar-tech', 'Finance': 'avatar-finance',
    'Law': 'avatar-law', 'Medicine': 'avatar-medicine',
    'Design': 'avatar-design', 'Consulting': 'avatar-consulting',
  };
  return map[industry] || 'avatar-tech';
}

// Format time ago
function timeAgo(dateStr) {
  const now = new Date();
  const d = new Date(dateStr);
  const secs = Math.floor((now - d) / 1000);
  if (secs < 60) return 'just now';
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}
