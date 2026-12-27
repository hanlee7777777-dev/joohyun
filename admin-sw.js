// 제이주현 관리자 알림 (관리자 페이지 전용)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  /* 받은 시간과 화면에 띄운 결과를 남기고 관리자 화면에 알려 줌 (설정 > 알림 확인용) */
  function note(err) {
    var r = { at: Date.now(), title: d.title || '', err: err ? String(err.message || err) : '' };
    return Promise.all([
      caches.open('jh-push').then(function (c) { return c.put('/admin-last-push', new Response(JSON.stringify(r))); }).catch(function () {}),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) { l.forEach(function (c) { c.postMessage({ jhPush: r }); }); }).catch(function () {})
    ]);
  }
  e.waitUntil(self.registration.showNotification(d.title || '제이주현 관리자', {
    body: d.body || '', icon: '/apple-touch-icon.png', badge: '/apple-touch-icon.png', tag: d.tag, renotify: !!d.tag, data: { url: d.url || '/admin' }
  }).then(function () { return note(); }, note));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/admin';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if (list[i].url.indexOf('/admin') >= 0 && 'focus' in list[i]) { if ('navigate' in list[i]) list[i].navigate(url); return list[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
