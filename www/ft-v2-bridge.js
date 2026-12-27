// BT FitTrack v2.2 Bridge: reuses the existing FT_CLOUD Supabase project and login session
// so Nutrition Sync, Achievements, Points, Challenges, Rewards & Leaderboards work seamlessly
// without requiring a second sign-in or pasting Supabase keys.
(function () {
  'use strict';
  var C = window.FT_CLOUD || {};
  var url = String(C.url || '').trim().replace(/\/+$/, '');
  var key = String(C.anonKey || '').trim();
  if (/^https:\/\//.test(url) || /^http:\/\/(localhost|127\.0\.0\.1)[:\/]/.test(url + '/')) {
    if (key.length > 20 && !/YOUR-/.test(url + key)) {
      window.BT_SYNC_CONFIG = { url: url, key: key };
    }
  }

  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }

  function mirrorAuth() {
    var s = jget('fit_session');
    var a = jget('ft_cloud_auth');
    if (!s || !s.email || !a || !a.access || !a.uid) return;
    var em = String(s.email).trim().toLowerCase();
    var all = jget('fit_sync_auth') || {};
    var cur = all[em];
    if (!cur || cur.a !== a.access || cur.uid !== a.uid) {
      all[em] = { a: a.access, r: a.refresh, x: a.exp || (Date.now() + 3600000), uid: a.uid, mail: em };
      jset('fit_sync_auth', all);
    }
    var stAll = jget('fit_sync_st') || {};
    if (!stAll[em]) {
      stAll[em] = { recs: {}, rc: {}, rej: {}, prof: 1 };
      jset('fit_sync_st', stAll);
    }
  }

  // Clear mirrored v2.2 auth token on logout so accounts stay cleanly separated.
  var origRm = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (k) {
    if (k === 'fit_session' && this === window.localStorage) {
      try {
        var s = jget('fit_session');
        if (s && s.email) {
          var all = jget('fit_sync_auth') || {};
          delete all[String(s.email).trim().toLowerCase()];
          jset('fit_sync_auth', all);
        }
      } catch (e) { }
    }
    return origRm.apply(this, arguments);
  };

  // Keep fit_sync_auth synced whenever FT_CLOUD refreshes or signs in.
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) {
    var res = origSet.apply(this, arguments);
    if ((k === 'ft_cloud_auth' || k === 'fit_session') && this === window.localStorage) {
      try { mirrorAuth(); } catch (e) { }
    }
    return res;
  };

  mirrorAuth();
})();
