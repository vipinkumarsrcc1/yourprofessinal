// ============================================================
// PULSE — Matches Page Logic
// ============================================================
let myProfile = null;

document.addEventListener('DOMContentLoaded', async () => {
    const ctx = await requireProfile();
    if (!ctx) return;
    myProfile = ctx.profile;
    await loadMatches(ctx.session.user.id);
});

async function loadMatches(myId) {
    const { data: matchRows, error } = await fetchMatches(myId);
    document.getElementById('matches-loader').classList.add('hidden');
    document.getElementById('matches-content').classList.remove('hidden');

    if (error || !matchRows.length) {
        document.getElementById('no-matches').classList.remove('hidden');
        return;
    }

    // Fetch partner profiles
    const partnerIds = matchRows.map(m => (m.user1_id === myId ? m.user2_id : m.user1_id));
    const { data: profiles } = await db.from('profiles').select('*').in('id', partnerIds);
    const profileMap = Object.fromEntries((profiles || []).map(p => [p.id, p]));

    // Get last messages for each match
    const newMatches = [];
    const olderMatches = [];
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

    for (const match of matchRows) {
        const partnerId = match.user1_id === myId ? match.user2_id : match.user1_id;
        const partner = profileMap[partnerId];
        if (!partner) continue;

        // Fetch last message
        const { data: msgs } = await fetchMessages(myId, partnerId);
        const lastMsg = msgs?.length ? msgs[msgs.length - 1] : null;

        const entry = { match, partner, lastMsg, score: computeCompatibility(myProfile, partner) };

        if (new Date(match.matched_at).getTime() > oneDayAgo && !lastMsg) {
            newMatches.push(entry);
        } else {
            olderMatches.push(entry);
        }
    }

    const total = newMatches.length + olderMatches.length;
    document.getElementById('match-count-label').textContent =
        `${total} connection${total !== 1 ? 's' : ''}${newMatches.length ? ` · ${newMatches.length} new` : ''}`;

    // Render new
    if (newMatches.length) {
        document.getElementById('new-section').classList.remove('hidden');
        const container = document.getElementById('new-matches');
        newMatches.forEach(e => container.appendChild(buildMatchCard(e, true, myId)));
    }

    // Render older
    if (olderMatches.length) {
        document.getElementById('older-section').classList.remove('hidden');
        const container = document.getElementById('older-matches');
        olderMatches.forEach(e => container.appendChild(buildMatchCard(e, false, myId)));
    }

    if (!total) document.getElementById('no-matches').classList.remove('hidden');
}

function buildMatchCard(entry, isNew, myId) {
    const { partner, lastMsg, score, match } = entry;
    const initials = getInitials(partner.codename);
    const avatarClass = getAvatarClass(partner.industry);
    const preview = lastMsg
        ? (lastMsg.sender_id === myId ? 'You: ' : '') + lastMsg.content
        : '⚡ New match! Say hello.';
    const time = timeAgo(lastMsg ? lastMsg.created_at : match.matched_at);

    const div = document.createElement('div');
    div.className = 'match-card' + (isNew ? ' match-card-new' : '');
    div.innerHTML = `
    <div class="avatar avatar-md ${avatarClass}">${initials}</div>
    <div class="match-card-info">
      <div class="match-card-name">${escHtml(partner.codename)}</div>
      <div class="match-card-role">${escHtml(partner.role)} · ${escHtml(partner.industry)}</div>
      <div class="match-card-preview">${escHtml(preview)}</div>
    </div>
    <div class="match-card-meta">
      <span class="chip chip-rose" style="font-size:11px;padding:4px 10px;">${score}%</span>
      <span class="text-xs text-muted">${time}</span>
      ${!lastMsg ? '<div class="unread-dot"></div>' : ''}
    </div>
  `;
    div.onclick = () => { window.location.href = `chat.html?with=${partner.id}`; };
    return div;
}

function escHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
