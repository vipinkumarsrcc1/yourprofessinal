// ============================================================
// PULSE — Chat Page Logic (Supabase Realtime)
// ============================================================
let myProfile = null;
let partnerProfile = null;
let myId = null;
let partnerId = null;
let realtimeSub = null;

document.addEventListener('DOMContentLoaded', async () => {
    const ctx = await requireProfile();
    if (!ctx) return;
    myProfile = ctx.profile;
    myId = ctx.session.user.id;

    // Get partner ID from URL
    const params = new URLSearchParams(window.location.search);
    partnerId = params.get('with');
    if (!partnerId) { window.location.href = 'matches.html'; return; }

    // Load partner profile
    const { data: partner } = await getProfile(partnerId);
    if (!partner) { showToast('Match not found.', 'error'); return; }
    partnerProfile = partner;

    // Render header
    const initials = getInitials(partner.codename);
    const avatarClass = getAvatarClass(partner.industry);
    const av = document.getElementById('chat-avatar');
    av.className = `avatar avatar-sm ${avatarClass}`;
    av.textContent = initials;
    document.getElementById('chat-partner-name').textContent = partner.codename;
    document.title = `Pulse — Chat with ${partner.codename}`;

    // Render info panel
    const shared = (myProfile.interests || []).filter(i => (partner.interests || []).includes(i));
    document.getElementById('info-content').innerHTML = `
    <div><strong>Industry:</strong> ${escHtml(partner.industry)}</div>
    <div><strong>Role:</strong> ${escHtml(partner.role)}</div>
    <div><strong>Experience:</strong> ${escHtml(partner.experience)} yrs</div>
    <div><strong>Compatibility:</strong> ${computeCompatibility(myProfile, partner)}%</div>
    <div><strong>Shared Interests:</strong> ${shared.length ? shared.join(', ') : 'None yet'}</div>
  `;

    // Load message history
    await loadMessages();

    // Subscribe to real-time new messages
    realtimeSub = subscribeToMessages(myId, partnerId, (payload) => {
        const msg = payload.new;
        // Avoid duplicate if we just sent it
        if (document.querySelector(`[data-msg-id="${msg.id}"]`)) return;
        appendMessage(msg);
        scrollToBottom();
    });

    // Enter key to send
    document.getElementById('chat-text').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); }
    });
});

async function loadMessages() {
    const { data: msgs } = await fetchMessages(myId, partnerId);
    const container = document.getElementById('chat-messages');
    container.innerHTML = '';

    if (!msgs.length) {
        container.innerHTML = `
      <div class="empty-state" style="padding:32px 20px;">
        <div class="empty-icon">💬</div>
        <div class="empty-title" style="font-size:18px;">Start the conversation</div>
        <p class="empty-desc" style="font-size:13px;">You matched with ${escHtml(partnerProfile.codename)}. What would you like to know?</p>
      </div>`;
        return;
    }

    let lastDate = '';
    msgs.forEach(msg => {
        const dateStr = new Date(msg.created_at).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
        if (dateStr !== lastDate) {
            const sep = document.createElement('div');
            sep.className = 'chat-date-sep';
            sep.textContent = dateStr;
            container.appendChild(sep);
            lastDate = dateStr;
        }
        appendMessage(msg, false);
    });
    scrollToBottom();
}

function appendMessage(msg, animate = true) {
    const isMine = msg.sender_id === myId;
    const container = document.getElementById('chat-messages');

    // Remove empty state if present
    const emptyState = container.querySelector('.empty-state');
    if (emptyState) emptyState.remove();

    const wrap = document.createElement('div');
    wrap.className = `msg ${isMine ? 'msg-sent' : 'msg-recv'}${animate ? ' animate-slide-up' : ''}`;
    wrap.dataset.msgId = msg.id;

    const time = new Date(msg.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    wrap.innerHTML = `
    <div class="msg-bubble">${escHtml(msg.content)}</div>
    <div class="msg-time">${time}</div>
  `;
    container.appendChild(wrap);
}

async function sendMsg() {
    const input = document.getElementById('chat-text');
    const content = input.value.trim();
    if (!content) return;

    const btn = document.getElementById('send-btn');
    btn.disabled = true;
    input.value = '';

    const { data: msg, error } = await sendMessage(myId, partnerId, content);
    btn.disabled = false;

    if (error) {
        showToast('Failed to send message.', 'error');
        input.value = content;
        return;
    }
    // Append locally for instant feel (realtime will skip duplicate)
    appendMessage(msg);
    scrollToBottom();
}

function scrollToBottom() {
    const container = document.getElementById('chat-messages');
    container.scrollTop = container.scrollHeight;
}

function toggleInfo() {
    const panel = document.getElementById('info-panel');
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function escHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Cleanup realtime on page unload
window.addEventListener('beforeunload', () => {
    if (realtimeSub) db.removeChannel(realtimeSub);
});
