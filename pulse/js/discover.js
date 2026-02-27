// ============================================================
// PULSE — Discover Page Logic
// ============================================================
let myProfile = null;
let profiles = [];
let currentIdx = 0;
let isSwiping = false;

document.addEventListener('DOMContentLoaded', async () => {
    const ctx = await requireProfile();
    if (!ctx) return;
    myProfile = ctx.profile;

    await loadProfiles(ctx.session.user.id);
});

async function loadProfiles(myId) {
    const { data, error } = await fetchDiscoverProfiles(myId);
    if (error) { showToast('Error loading profiles.', 'error'); return; }

    // Sort by compatibility descending
    profiles = (data || [])
        .map(p => ({ ...p, _score: computeCompatibility(myProfile, p) }))
        .sort((a, b) => b._score - a._score);

    document.getElementById('discover-loader').classList.add('hidden');

    if (profiles.length === 0) {
        document.getElementById('discover-empty').classList.remove('hidden');
        return;
    }
    document.getElementById('card-wrap').classList.remove('hidden');
    renderCard(0);
    renderQueueDots();
}

function renderCard(idx) {
    if (idx >= profiles.length) {
        document.getElementById('card-wrap').classList.add('hidden');
        document.getElementById('discover-empty').classList.remove('hidden');
        return;
    }
    const p = profiles[idx];
    const score = p._score;
    const initials = getInitials(p.codename);
    const avatarClass = getAvatarClass(p.industry);

    // Avatar
    const av = document.getElementById('card-avatar');
    av.className = `avatar avatar-xl ${avatarClass}`;
    av.textContent = initials;

    // Industry chip
    document.getElementById('card-chip').innerHTML = `<span class="chip">⚡ ${p.industry}</span>`;

    // Name & meta
    document.getElementById('card-name').textContent = p.codename;
    document.getElementById('card-meta').textContent = `${p.role} · ${p.experience} yrs exp`;

    // Compatibility
    document.getElementById('card-compat-score').textContent = `${score}%`;
    document.getElementById('card-compat-bar').style.width = `${score}%`;

    // Shared interests
    const myInts = myProfile.interests || [];
    const theirInts = p.interests || [];
    const shared = myInts.filter(i => theirInts.includes(i));
    document.getElementById('card-shared-interests').textContent =
        shared.length ? `${shared.length} shared interest${shared.length > 1 ? 's' : ''}` : 'No shared interests yet';

    // About / Looking for
    document.getElementById('card-about').textContent = p.about || '—';
    document.getElementById('card-looking').textContent = p.looking_for || '—';

    // Interest chips (show shared ones highlighted, then others)
    const intRow = document.getElementById('card-interests');
    intRow.innerHTML = '';
    const sharedSet = new Set(shared);
    theirInts.slice(0, 8).forEach(interest => {
        const chip = document.createElement('span');
        chip.className = sharedSet.has(interest) ? 'chip' : 'chip chip-subtle';
        chip.textContent = interest;
        intRow.appendChild(chip);
    });

    // Reset card animation
    const card = document.getElementById('profile-card');
    card.className = 'profile-card animate-scale-in';
    void card.offsetWidth; // reflow
}

function renderQueueDots() {
    const wrap = document.getElementById('queue-dots');
    wrap.innerHTML = '';
    const visible = Math.min(profiles.length - currentIdx, 5);
    for (let i = 0; i < visible; i++) {
        const d = document.createElement('div');
        d.className = 'queue-dot' + (i === 0 ? ' active' : '');
        wrap.appendChild(d);
    }
}

async function handleSwipe(direction) {
    if (isSwiping || currentIdx >= profiles.length) return;
    isSwiping = true;

    const p = profiles[currentIdx];
    const card = document.getElementById('profile-card');

    // Animate card exit
    card.classList.add(direction === 'connect' ? 'card-swipe-right' : 'card-swipe-left');

    // Record in DB
    const session = await getSession();
    await recordSwipe(session.user.id, p.id, direction);

    // Check for mutual match
    if (direction === 'connect') {
        const isMatch = await checkMutualMatch(session.user.id, p.id);
        if (isMatch) {
            setTimeout(() => showMatchModal(session.user.id, p), 350);
            isSwiping = false;
            currentIdx++;
            renderQueueDots();
            return;
        }
    }

    setTimeout(() => {
        currentIdx++;
        if (currentIdx < profiles.length) renderCard(currentIdx);
        else {
            document.getElementById('card-wrap').classList.add('hidden');
            document.getElementById('discover-empty').classList.remove('hidden');
        }
        renderQueueDots();
        isSwiping = false;
    }, 380);
}

function showMatchModal(myId, theirProfile) {
    const myInit = getInitials(myProfile.codename);
    const theirInit = getInitials(theirProfile.codename);
    const myClass = getAvatarClass(myProfile.industry);
    const theirClass = getAvatarClass(theirProfile.industry);

    document.getElementById('match-my-avatar').className = `avatar avatar-md ${myClass}`;
    document.getElementById('match-my-avatar').textContent = myInit;
    document.getElementById('match-their-avatar').className = `avatar avatar-md ${theirClass}`;
    document.getElementById('match-their-avatar').textContent = theirInit;
    document.getElementById('match-their-name').textContent = theirProfile.codename;

    const score = theirProfile._score;
    const shared = (myProfile.interests || []).filter(i => (theirProfile.interests || []).includes(i));
    document.getElementById('match-shared-count').textContent = shared.length;
    document.getElementById('match-compat').textContent = score;

    document.getElementById('match-chat-btn').onclick = () => {
        window.location.href = `chat.html?with=${theirProfile.id}`;
    };

    document.getElementById('match-modal').classList.remove('hidden');
}

function closeMatchModal() {
    document.getElementById('match-modal').classList.add('hidden');
    if (currentIdx < profiles.length) renderCard(currentIdx);
    else {
        document.getElementById('card-wrap').classList.add('hidden');
        document.getElementById('discover-empty').classList.remove('hidden');
    }
    renderQueueDots();
}
