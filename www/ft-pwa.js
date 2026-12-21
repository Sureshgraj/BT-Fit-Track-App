// BT FitTrack Web/PWA bootstrap. Strictly no-ops inside the native Android Capacitor APK.
(function () {
  'use strict';
  var cap = window.Capacitor;
  var isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  if (isNative) return;
  if (!/^https?:$/.test(location.protocol)) return;

  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    window.FT_PWA_CAN_INSTALL = true;
  });

  window.FT_PWA_INSTALL = async function () {
    if (!deferredPrompt) return false;
    try {
      deferredPrompt.prompt();
      var res = await deferredPrompt.userChoice;
      deferredPrompt = null;
      window.FT_PWA_CAN_INSTALL = false;
      return !!(res && res.outcome === 'accepted');
    } catch (e) {
      return false;
    }
  };

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    window.FT_PWA_CAN_INSTALL = false;
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () { });
    }, { once: true });
  }
})();
