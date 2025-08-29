
self.addEventListener('install',e=>{e.waitUntil(caches.open('noobs-v6').then(c=>c.addAll([
  './','./index.html','./styles.css','./app.js','./logo.png','./favicon.png','./manifest.json'
])))});
self.addEventListener('fetch',e=>{e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
