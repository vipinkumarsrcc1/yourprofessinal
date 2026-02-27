// ============================================================
// PULSE — Onboarding Logic
// ============================================================
let currentStep = 0; // 0 = auth, 1-4 = onboarding
let formData = {
    codename: generateCodename(),
    industry: '',
    role: '',
    experience: '1-3',
    interests: [],
    hidden_talent: '',
    about: '',
    looking_for: '',
    target_industries: [],
};
let currentUser = null;

// ---- Bootstrap ----
document.addEventListener('DOMContentLoaded', async () => {
    // Populate industries
    const industrySel = document.getElementById('industry-sel');
    INDUSTRIES.forEach(ind => {
        const opt = document.createElement('option');
        opt.value = ind; opt.textContent = ind;
        industrySel.appendChild(opt);
    });

    // Populate interests grid
    renderInterestsGrid();

    // Populate target industries grid
    renderTargetIndustriesGrid();

    // Init segmented experience selector
    document.querySelectorAll('#exp-seg .seg-opt').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('#exp-seg .seg-opt').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            formData.experience = btn.dataset.val;
        });
    });

    // Char counters
    document.getElementById('about-input').addEventListener('input', function () {
        document.getElementById('about-count').textContent = this.value.length;
        formData.about = this.value;
    });
    document.getElementById('looking-input').addEventListener('input', function () {
        document.getElementById('looking-count').textContent = this.value.length;
        formData.looking_for = this.value;
    });

    // Set codename
    document.getElementById('codename-display').textContent = formData.codename;

    // Check auth state — also handles magic link sessions
    const session = await getSession();
    if (session) {
        currentUser = session.user;
        const { data: profile } = await getProfile(currentUser.id);
        if (profile?.onboarding_complete) {
            window.location.href = 'discover.html';
            return;
        }
        // Pre-fill if partially done
        if (profile) {
            if (profile.codename) { formData.codename = profile.codename; document.getElementById('codename-display').textContent = profile.codename; }
            if (profile.industry) { formData.industry = profile.industry; document.getElementById('industry-sel').value = profile.industry; }
            if (profile.role) { formData.role = profile.role; document.getElementById('role-input').value = profile.role; }
            if (profile.experience) { formData.experience = profile.experience; document.querySelectorAll('#exp-seg .seg-opt').forEach(b => { b.classList.toggle('active', b.dataset.val === profile.experience); }); }
            if (profile.interests?.length) { formData.interests = profile.interests; renderInterestsGrid(); }
            if (profile.about) { formData.about = profile.about; document.getElementById('about-input').value = profile.about; document.getElementById('about-count').textContent = profile.about.length; }
            if (profile.looking_for) { formData.looking_for = profile.looking_for; document.getElementById('looking-input').value = profile.looking_for; document.getElementById('looking-count').textContent = profile.looking_for.length; }
        }
        showStep(1);
    } else {
        showStep(0);
    }
    renderDots();
});



function renderInterestsGrid() {
    const grid = document.getElementById('interests-grid');
    grid.innerHTML = '';
    INTERESTS.forEach(interest => {
        const chip = document.createElement('button');
        chip.className = 'chip chip-interest' + (formData.interests.includes(interest) ? ' selected' : '');
        chip.textContent = interest;
        chip.addEventListener('click', () => toggleInterest(interest, chip));
        grid.appendChild(chip);
    });
}

function renderTargetIndustriesGrid() {
    const grid = document.getElementById('target-industries-grid');
    grid.innerHTML = '';
    INDUSTRIES.forEach(ind => {
        const chip = document.createElement('button');
        chip.className = 'chip chip-interest' + (formData.target_industries.includes(ind) ? ' selected' : '');
        chip.textContent = ind;
        chip.addEventListener('click', () => {
            const idx = formData.target_industries.indexOf(ind);
            if (idx >= 0) { formData.target_industries.splice(idx, 1); chip.classList.remove('selected'); }
            else { formData.target_industries.push(ind); chip.classList.add('selected'); }
        });
        grid.appendChild(chip);
    });
}

function toggleInterest(interest, chip) {
    const idx = formData.interests.indexOf(interest);
    if (idx >= 0) {
        formData.interests.splice(idx, 1);
        chip.classList.remove('selected');
    } else {
        if (formData.interests.length >= 8) { showToast('Max 8 interests!', 'error'); return; }
        formData.interests.push(interest);
        chip.classList.add('selected');
    }
}

function refreshCodename() {
    formData.codename = generateCodename();
    document.getElementById('codename-display').textContent = formData.codename;
}

function showStep(step) {
    currentStep = step;
    document.getElementById('step-auth').style.display = step === 0 ? 'flex' : 'none';
    document.getElementById('steps-wrap').classList.toggle('hidden', step === 0);
    for (let i = 1; i <= 4; i++) {
        document.getElementById(`step-${i}`)?.classList.toggle('hidden', i !== step);
    }
    if (step > 0) {
        const pct = (step / 4) * 100;
        document.getElementById('progress-fill').style.width = pct + '%';
        document.getElementById('progress-label').textContent = `${step} of 4`;
        document.getElementById('back-btn').style.visibility = step === 1 ? 'hidden' : 'visible';
        renderDots();
        // Update next button text
        document.getElementById('next-btn').textContent = step === 4 ? '🚀 Launch My Profile' : 'Continue →';
    }
}

function renderDots() {
    const dots = document.getElementById('step-dots');
    if (!dots) return;
    dots.innerHTML = '';
    for (let i = 1; i <= 4; i++) {
        const dot = document.createElement('div');
        dot.className = 'step-dot' + (i < currentStep ? ' done' : '') + (i === currentStep ? ' active' : '');
        dots.appendChild(dot);
    }
}

let otpEmail = '';

async function handleSendOtp() {
    const email = document.getElementById('auth-email').value.trim();
    if (!email || !email.includes('@')) { showToast('Please enter a valid email.', 'error'); return; }
    const btn = document.getElementById('auth-send-btn');
    btn.disabled = true; btn.textContent = 'Sending…';

    const { error } = await db.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true }
    });

    if (error) {
        showToast(error.message || 'Something went wrong.', 'error');
        btn.disabled = false; btn.textContent = 'Send Code →';
    } else {
        otpEmail = email;
        document.getElementById('auth-otp-hint').textContent = `Enter the 6-digit code sent to ${email}`;
        document.getElementById('auth-stage-email').classList.add('hidden');
        document.getElementById('auth-stage-otp').classList.remove('hidden');
        document.getElementById('auth-otp').focus();
        showToast('Code sent! Check your email.', 'success');
    }
}

async function handleVerifyOtp() {
    const token = document.getElementById('auth-otp').value.trim();
    if (token.length !== 6 || !/^\d+$/.test(token)) {
        showToast('Enter the 6-digit code from your email.', 'error'); return;
    }
    const btn = document.getElementById('auth-verify-btn');
    btn.disabled = true; btn.textContent = 'Verifying…';

    const { data, error } = await db.auth.verifyOtp({
        email: otpEmail,
        token,
        type: 'email'
    });

    if (error) {
        showToast(error.message || 'Invalid code. Please try again.', 'error');
        btn.disabled = false; btn.textContent = 'Verify & Continue →';
        return;
    }
    // Verified — session is now active, no token in URL
    currentUser = data.user;
    const { data: profile } = await getProfile(currentUser.id);
    if (profile?.onboarding_complete) { window.location.href = 'discover.html'; return; }
    showStep(1);
}

function resetToEmail() {
    otpEmail = '';
    document.getElementById('auth-otp').value = '';
    document.getElementById('auth-stage-otp').classList.add('hidden');
    document.getElementById('auth-stage-email').classList.remove('hidden');
    document.getElementById('auth-send-btn').disabled = false;
    document.getElementById('auth-send-btn').textContent = 'Send Code →';
}


async function nextStep() {
    if (currentStep === 0) return;

    // Validation
    if (currentStep === 1) {
        formData.industry = document.getElementById('industry-sel').value;
        formData.role = document.getElementById('role-input').value.trim();
        if (!formData.industry) { showToast('Please select an industry.', 'error'); return; }
        if (!formData.role) { showToast('Please enter your role.', 'error'); return; }
    }
    if (currentStep === 2 && formData.interests.length < 2) {
        showToast('Pick at least 2 interests.', 'error'); return;
    }
    if (currentStep === 3) {
        formData.about = document.getElementById('about-input').value.trim();
        formData.looking_for = document.getElementById('looking-input').value.trim();
        formData.hidden_talent = document.getElementById('hidden-talent')?.value.trim() || '';
        if (!formData.about) { showToast('Tell us a little about yourself.', 'error'); return; }
    }

    if (currentStep < 4) {
        // Auto-save progress
        if (currentUser) {
            await upsertProfile({ id: currentUser.id, ...formData, onboarding_complete: false });
        }
        showStep(currentStep + 1);
        return;
    }

    // Step 4 → submit
    await submitProfile();
}

function prevStep() {
    if (currentStep > 1) showStep(currentStep - 1);
}

async function submitProfile() {
    const btn = document.getElementById('next-btn');
    btn.disabled = true; btn.textContent = 'Creating your identity…';
    const { error } = await upsertProfile({
        id: currentUser.id,
        ...formData,
        onboarding_complete: true,
    });
    if (error) {
        showToast(error.message || 'Error saving profile.', 'error');
        btn.disabled = false; btn.textContent = '🚀 Launch My Profile';
    } else {
        showToast('Profile created! Welcome to Pulse. ⚡', 'success');
        setTimeout(() => { window.location.href = 'discover.html'; }, 1200);
    }
}
