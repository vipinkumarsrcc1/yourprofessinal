// ============================================================
// PULSE — Firebase Google Auth Module (ES Module)
// Handles Google Sign-In and bridges to Supabase session
// ============================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';

// Initialize Firebase using config from firebase-config.js (loaded as regular script before this module)
const firebaseApp = initializeApp(FIREBASE_CONFIG);
const firebaseAuth = getAuth(firebaseApp);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// ---- Called from onboarding.html onclick ----
window.handleGoogleSignIn = async function () {
    const btn = document.getElementById('google-btn');
    btn.disabled = true;
    btn.textContent = 'Signing in…';

    try {
        // 1. Firebase Google popup
        const result = await signInWithPopup(firebaseAuth, googleProvider);
        const credential = GoogleAuthProvider.credentialFromResult(result);
        const idToken = await result.user.getIdToken();          // Firebase ID token
        const googleToken = credential.idToken;                     // Google OAuth ID token

        // 2. Sign into Supabase using the Google ID token
        //    This creates (or retrieves) a Supabase auth user tied to this Google account
        const { data, error } = await db.auth.signInWithIdToken({
            provider: 'google',
            token: googleToken,
        });

        if (error) {
            throw new Error('Supabase config error: ' + error.message);
        }

        // 3. Session established — check profile and continue
        const userId = data.user.id;
        const { data: profile } = await getProfile(userId);
        if (profile?.onboarding_complete) {
            window.location.href = 'discover.html';
            return;
        }
        // Set global currentUser for onboarding wizard
        window.currentUser = data.user;
        if (typeof showStep === 'function') showStep(1);

    } catch (err) {
        console.error('Google sign-in error:', err);
        showToast(err.message || 'Google sign-in failed. Try again.', 'error');
        btn.disabled = false;
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
      <path d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332Z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 6.294C4.672 4.169 6.656 3.58 9 3.58Z" fill="#EA4335"/>
    </svg> Continue with Google`;
    }
};
