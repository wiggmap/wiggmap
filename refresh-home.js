// Register even when the previous WiggMap worker already controls this tab.
// The browser compares the new script without consulting its HTTP cache.
if ('serviceWorker' in navigator) {
  const check = () => navigator.serviceWorker.register('/sw.js', {
    scope: '/', updateViaCache: 'none'
  }).catch(() => { /* browsing still works without a worker */ })
  check()
  window.addEventListener('online', check)
}
