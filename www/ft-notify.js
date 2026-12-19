// BT Fit Track: Android system notifications via @capacitor/local-notifications (Capacitor 6).
// Falls back cleanly to existing browser notifications / in-app toast when not running in the native Android app.
(function () {
  'use strict';
  var CH_ALERT = 'bt_fit_track_alerts';
  var CH_QUIET = 'bt_fit_track_quiet';
  var cap = window.Capacitor;
  var native = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  var LN = native && cap.Plugins && cap.Plugins.LocalNotifications ? cap.Plugins.LocalNotifications : null;
  var ready = false, permGranted = false, seq = 0, initPromise = null;

  function nextId() {
    seq = (seq + 1) % 1000;
    return ((Math.floor(Date.now() / 1000) % 2000000) * 1000 + seq) || 1;
  }

  function enabled() { return !!LN; }

  async function ensureChannels() {
    if (!LN || !cap.getPlatform || cap.getPlatform() !== 'android') return;
    try {
      await LN.createChannel({
        id: CH_ALERT,
        name: 'BT Fit Track Alerts',
        description: 'Workout, check-in, and trainer notifications',
        importance: 5,
        visibility: 1,
        vibration: true
      });
    } catch (e) { }
    try {
      await LN.createChannel({
        id: CH_QUIET,
        name: 'BT Fit Track Quiet Alerts',
        description: 'Silent system notifications',
        importance: 4,
        visibility: 1,
        vibration: false
      });
    } catch (e) { }
  }

  async function checkPerm() {
    if (!LN) return false;
    try {
      var p = await LN.checkPermissions();
      permGranted = !!(p && p.display === 'granted');
      return permGranted;
    } catch (e) { return false; }
  }

  async function requestPermission() {
    if (!LN) return false;
    try {
      var p = await LN.checkPermissions();
      if (p && p.display === 'granted') { permGranted = true; return true; }
      var r = await LN.requestPermissions();
      permGranted = !!(r && r.display === 'granted');
      return permGranted;
    } catch (e) { return false; }
  }

  function init() {
    if (!LN) return Promise.resolve(false);
    if (initPromise) return initPromise;
    initPromise = (async function () {
      await ensureChannels();
      try {
        await LN.addListener('localNotificationActionPerformed', function () {
          try { if (window.tOpenNotifList) window.tOpenNotifList(); } catch (e) { }
        });
      } catch (e) { }
      var ok = await checkPerm();
      if (!ok) {
        try {
          var p = await LN.checkPermissions();
          if (p && (p.display === 'prompt' || p.display === 'prompt-with-rationale')) {
            ok = await requestPermission();
          }
        } catch (e) { }
      }
      ready = true;
      return ok;
    })();
    return initPromise;
  }

  async function send(title, body, opts) {
    if (!LN) return false;
    try {
      if (!ready) await init();
      if (!permGranted && !(await checkPerm())) return false;
      var quiet = !!(opts && opts.quiet);
      await LN.schedule({
        notifications: [{
          id: nextId(),
          title: String(title || 'BT Fit Track').slice(0, 120),
          body: String(body || '').slice(0, 500),
          channelId: quiet ? CH_QUIET : CH_ALERT,
          autoCancel: true,
          schedule: { at: new Date(Date.now() + 250) },
          extra: (opts && opts.extra) || null
        }]
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  window.FT_NOTIFY = {
    isNative: enabled,
    hasPermission: function () { return permGranted; },
    requestPermission: requestPermission,
    init: init,
    send: send
  };

  if (LN) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})();
