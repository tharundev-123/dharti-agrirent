(function () {
  const SYNC_KEY = 'dharti_pending_sync_count';
  const CONFLICT_KEY = 'dharti_conflict_resolved';
  const LANG_KEY = 'dharti_lang';
  const PAID_KEY = 'dharti_inv_0842_paid';
  const BOOKINGS_KEY = 'dharti_added_bookings';
  const USER_KEY = 'dharti_user';
  const USERS_KEY = 'dharti_registered_users';

  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (e) { return null; }
  }

  function applyUserProfile() {
    const user = getUser();
    const lang = getLang();
    if (!user) return;
    document.querySelectorAll('[data-user-initials]').forEach(el => {
      el.textContent = user.initials || 'U';
    });
    document.querySelectorAll('[data-user-name]').forEach(el => {
      el.textContent = user.name || 'DHARTI User';
    });
    document.querySelectorAll('[data-user-role]').forEach(el => {
      const en = user.roleEn || 'Member';
      const hi = user.roleHi || en;
      el.setAttribute('data-en', en);
      el.setAttribute('data-hi', hi);
      el.textContent = lang === 'hi' ? hi : en;
    });
    // On landing page, update Login button to reflect signed-in session
    const loginLink = document.querySelector('header a[href="../auth/code.html?mode=login"]');
    if (loginLink) {
      loginLink.href = '../admin_dashboard/code.html';
      loginLink.setAttribute('data-en', user.name);
      loginLink.setAttribute('data-hi', user.name);
      loginLink.textContent = user.name;
    }
  }

  function getLang() {
    try { return localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en'; } catch (e) { return 'en'; }
  }

  function getPendingCount() {
    try {
      const val = localStorage.getItem(SYNC_KEY);
      return val === null ? 5 : parseInt(val, 10);
    } catch (e) { return 5; }
  }

  function applyGlobalSyncBadges() {
    const count = getPendingCount();
    const lang = getLang();

    // Update sidebar offline badges
    document.querySelectorAll('a[href$="offline_first_sync_center/code.html"] span').forEach(el => {
      if (/^\d+$/.test(el.textContent.trim())) {
        el.textContent = String(count);
        if (count === 0) {
          el.className = 'px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm tabular-nums';
        }
      }
      if (/^Sync \(\d+\)$|^सिंक \(\d+\)$/.test(el.textContent.trim())) {
        el.setAttribute('data-en', 'Sync (' + count + ')');
        el.setAttribute('data-hi', 'सिंक (' + count + ')');
        el.textContent = lang === 'hi' ? 'सिंक (' + count + ')' : 'Sync (' + count + ')';
      }
    });

    // Update Sync Now button if on sync center
    const syncBtn = document.getElementById('sync-now-btn');
    if (syncBtn) {
      const enText = count === 0 ? 'All Synced' : 'Sync Now (' + count + ')';
      const hiText = count === 0 ? 'सभी सिंक' : 'अभी सिंक करें (' + count + ')';
      syncBtn.setAttribute('data-en', enText);
      syncBtn.setAttribute('data-hi', hiText);
      syncBtn.textContent = lang === 'hi' ? hiText : enText;
      if (count === 0) {
        syncBtn.disabled = true;
        syncBtn.classList.add('opacity-70', 'cursor-default');
      }
    }

    // Update header sync pills on ERP screens (keep clean synced state if count === 0)
    document.querySelectorAll('[data-sync-link]').forEach(pill => {
      if (count === 0 && pill.getAttribute('data-sync-type') !== 'operator') {
        pill.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-success-container text-on-success-container font-label text-label-sm hover:opacity-90 transition-opacity';
        const dot = pill.querySelector('[data-sync-dot], span:first-child');
        if (dot) dot.className = 'w-2 h-2 rounded-full bg-success';
        const label = pill.querySelector('[data-en][data-hi]');
        if (label) {
          label.setAttribute('data-en', 'Online — Synced');
          label.setAttribute('data-hi', 'ऑनलाइन — सिंक');
          label.textContent = lang === 'hi' ? 'ऑनलाइन — सिंक' : 'Online — Synced';
        }
      }
    });
  }

  function showToast(msgEn, msgHi, tone) {
    let box = document.getElementById('dharti-global-toast');
    if (!box) {
      box = document.createElement('div');
      box.id = 'dharti-global-toast';
      box.className = 'fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border shadow-md font-label text-label-sm transition-opacity';
      document.body.appendChild(box);
    }
    const lang = getLang();
    if (tone === 'warn') {
      box.className = 'fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border border-warning bg-warning-container text-on-warning-container shadow-md font-label text-label-sm';
    } else if (tone === 'offline') {
      box.className = 'fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border border-offline bg-offline-container text-on-offline-container shadow-md font-label text-label-sm';
    } else {
      box.className = 'fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border border-success bg-success-container text-on-success-container shadow-md font-label text-label-sm';
    }
    box.textContent = lang === 'hi' ? msgHi : msgEn;
    box.hidden = false;
    clearTimeout(window.__dhartiToastTimer);
    window.__dhartiToastTimer = setTimeout(() => { box.hidden = true; }, 3600);
  }

  window.DHARTI = {
    SYNC_KEY,
    CONFLICT_KEY,
    LANG_KEY,
    PAID_KEY,
    BOOKINGS_KEY,
    getLang,
    getPendingCount,
    setPendingCount(n) {
      try { localStorage.setItem(SYNC_KEY, String(n)); } catch (e) {}
      applyGlobalSyncBadges();
    },
    isConflictResolved() {
      try { return localStorage.getItem(CONFLICT_KEY) === '1'; } catch (e) { return false; }
    },
    setConflictResolved() {
      try { localStorage.setItem(CONFLICT_KEY, '1'); } catch (e) {}
    },
    getPaidState() {
      try { return localStorage.getItem(PAID_KEY) || ''; } catch (e) { return ''; }
    },
    setPaidState(method) {
      try { localStorage.setItem(PAID_KEY, method); } catch (e) {}
    },
    getAddedBookings() {
      try { return JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]'); } catch (e) { return []; }
    },
    addBooking(b) {
      const list = this.getAddedBookings();
      list.unshift(b);
      try { localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list.slice(0, 10))); } catch (e) {}
    },
    getUser,
    setUser(user) {
      try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (e) {}
      applyUserProfile();
    },
    signOut() {
      try { localStorage.removeItem(USER_KEY); } catch (e) {}
    },
    getRegisteredUsers() {
      try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch (e) { return []; }
    },
    saveRegisteredUser(user) {
      const list = this.getRegisteredUsers().filter(u => u.email.toLowerCase() !== user.email.toLowerCase());
      list.unshift(user);
      try { localStorage.setItem(USERS_KEY, JSON.stringify(list.slice(0, 20))); } catch (e) {}
    },
    applyUserProfile,
    applyGlobalSyncBadges,
    showToast
  };

  document.addEventListener('DOMContentLoaded', () => {
    applyGlobalSyncBadges();
    applyUserProfile();
  });
})();
