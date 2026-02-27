// ============================================================
// PULSE — Profile Page Logic
// ============================================================
let myProfile = null;
let myId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const ctx = await requireProfile();
    if (!ctx) return;
    myProfile = ctx.profile;
    myId = ctx.session.user.id;

    renderProfile();
    await loadStats();
});

function renderProfile() {
    const p = myProfile;
    const initials = getInitials(p.codename);
    const avatarClass = getAvatarClass(p.industry);

    // Avatar
    const av = document.getElementById('my-avatar');
    av.className = `avatar avatar-xl ${avatarClass}`;
    av.textContent = initials;

    // Name & role
    document.getElementById('my-codename').textContent = p.codename;
    document.getElementById('my-role-industry').textContent = `${p.role} · ${p.industry}`;

    // Stat: interests, exp
    document.getElementById('stat-interests').textContent = (p.interests || []).length;
    document.getElementById('stat-exp').textContent = p.experience;

    // About / Looking for editable fields
    const aboutField = document.getElementById('edit-about');
    aboutField.value = p.about || '';
    document.getElementById('about-count').textContent = (p.about || '').length;
    aboutField.addEventListener('input', () => {
        document.getElementById('about-count').textContent = aboutField.value.length;
    });

    const lookingField = document.getElementById('edit-looking');
    lookingField.value = p.looking_for || '';
    document.getElementById('looking-count').textContent = (p.looking_for || '').length;
    lookingField.addEventListener('input', () => {
        document.getElementById('looking-count').textContent = lookingField.value.length;
    });

    // Interests chips
    const interestWrap = document.getElementById('my-interests');
    interestWrap.innerHTML = '';
    (p.interests || []).forEach(interest => {
        const chip = document.createElement('span');
        chip.className = 'chip';
        chip.textContent = interest;
        interestWrap.appendChild(chip);
    });
    if (!p.interests?.length) {
        interestWrap.innerHTML = '<span class="text-muted text-sm">No interests added yet.</span>';
    }

    // Show edit panel
    document.getElementById('profile-loader').classList.add('hidden');
    document.getElementById('profile-edit').classList.remove('hidden');
    document.getElementById('profile-edit').style.display = 'flex';
}

async function loadStats() {
    // Count matches
    const { data: matchRows } = await fetchMatches(myId);
    document.getElementById('stat-matches').textContent = matchRows?.length || 0;
}

async function saveProfile() {
    const btn = document.getElementById('save-btn');
    btn.disabled = true; btn.textContent = 'Saving…';

    const about = document.getElementById('edit-about').value.trim();
    const looking_for = document.getElementById('edit-looking').value.trim();

    const { error } = await upsertProfile({
        id: myId,
        ...myProfile,
        about,
        looking_for,
    });

    btn.disabled = false; btn.textContent = 'Save Changes';

    if (error) { showToast('Error saving profile.', 'error'); }
    else {
        myProfile.about = about;
        myProfile.looking_for = looking_for;
        showToast('Profile updated! ⚡', 'success');
    }
}
