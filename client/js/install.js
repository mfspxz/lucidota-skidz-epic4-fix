// Install prompt: capture beforeinstallprompt, show a real INSTALL
// button; iOS gets Add-to-Home-Screen instructions (no prompt API).
let deferred = null;
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function btn(label, fn) {
  const b = document.createElement('button');
  b.textContent = label; b.id = 'skidz-install';
  b.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:60;background:#ff2e9a;color:#14101f;border:2px solid #e8e4da;font:bold 14px monospace;padding:12px 16px;cursor:pointer;box-shadow:4px 4px 0 rgba(0,0,0,.5)';
  b.onclick = fn; document.body.appendChild(b); return b;
}
if (!standalone) {
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferred = e;
    btn('⬇ INSTALL SKIDZ', async () => {
      deferred.prompt(); await deferred.userChoice; deferred = null;
      document.getElementById('skidz-install')?.remove();
    });
  });
  if (/iphone|ipad/i.test(navigator.userAgent)) {
    btn('⬇ INSTALL: Share → Add to Home Screen', e => e.target.remove());
  }
}
addEventListener('appinstalled', () => document.getElementById('skidz-install')?.remove());
