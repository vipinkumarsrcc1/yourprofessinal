// ============================================================
// PULSE — Supabase Client & Auth Helpers
// ============================================================
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---- Auth ----
async function getSession() {
    const { data: { session } } = await db.auth.getSession();
    return session;
}

async function getUser() {
    const { data: { user } } = await db.auth.getUser();
    return user;
}

async function signOut() {
    await db.auth.signOut();
    window.location.href = ROUTES.landing;
}

async function sendMagicLink(email) {
    const { error } = await db.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: window.location.origin + '/pulse/onboarding.html' }
    });
    return error;
}

// ---- Profile ----
async function getProfile(userId) {
    const { data, error } = await db
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
    return { data, error };
}

async function upsertProfile(profile) {
    const { data, error } = await db
        .from('profiles')
        .upsert(profile)
        .select()
        .single();
    return { data, error };
}

// Require auth: redirect to landing if no session
async function requireAuth() {
    const session = await getSession();
    if (!session) { window.location.href = ROUTES.landing; return null; }
    return session;
}

// Require profile: redirect to onboarding if no complete profile
async function requireProfile() {
    const session = await requireAuth();
    if (!session) return null;
    const { data: profile } = await getProfile(session.user.id);
    if (!profile || !profile.onboarding_complete) {
        window.location.href = ROUTES.onboarding;
        return null;
    }
    return { session, profile };
}

// ---- Discover ----
async function fetchDiscoverProfiles(myId) {
    // Get my swipe history
    const { data: swiped } = await db
        .from('swipes')
        .select('swiped_id')
        .eq('swiper_id', myId);
    const swipedIds = (swiped || []).map(s => s.swiped_id);
    swipedIds.push(myId); // exclude self

    // Fetch profiles not yet swiped
    const { data, error } = await db
        .from('profiles')
        .select('*')
        .eq('onboarding_complete', true)
        .not('id', 'in', `(${swipedIds.map(id => `"${id}"`).join(',')})`);
    return { data: data || [], error };
}

async function recordSwipe(swiperId, swipedId, direction) {
    const { error } = await db.from('swipes').upsert({
        swiper_id: swiperId,
        swiped_id: swipedId,
        direction
    });
    return error;
}

async function checkMutualMatch(myId, theirId) {
    const { data } = await db
        .from('swipes')
        .select('id')
        .eq('swiper_id', theirId)
        .eq('swiped_id', myId)
        .eq('direction', 'connect')
        .single();
    return !!data;
}

// ---- Matches ----
async function fetchMatches(myId) {
    const { data, error } = await db
        .from('matches')
        .select('*')
        .or(`user1_id.eq.${myId},user2_id.eq.${myId}`);
    return { data: data || [], error };
}

// ---- Messages ----
async function fetchMessages(user1Id, user2Id) {
    const [u1, u2] = [user1Id, user2Id].sort();
    const { data, error } = await db
        .from('messages')
        .select('*')
        .eq('match_user1_id', u1)
        .eq('match_user2_id', u2)
        .order('created_at', { ascending: true });
    return { data: data || [], error };
}

async function sendMessage(senderId, otherUserId, content) {
    const [u1, u2] = [senderId, otherUserId].sort();
    const { data, error } = await db.from('messages').insert({
        match_user1_id: u1,
        match_user2_id: u2,
        sender_id: senderId,
        content: content.trim()
    }).select().single();
    return { data, error };
}

function subscribeToMessages(user1Id, user2Id, callback) {
    const [u1, u2] = [user1Id, user2Id].sort();
    return db.channel(`messages:${u1}_${u2}`)
        .on('postgres_changes', {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `match_user1_id=eq.${u1}`
        }, callback)
        .subscribe();
}

// ---- Toast ----
function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    const icons = { success: '✅', error: '❌', info: '💜', match: '⚡' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type] || '💜'}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}
