// The address decides the language: /ar is Arabic, everything else is English, whatever the browser prefers.
(function () {
  var root = document.documentElement;
  var arabic = /^\/ar(\/|$)/.test(location.pathname);
  root.lang = arabic ? 'ar' : 'en';
  root.dir = arabic ? 'rtl' : 'ltr';
  var theme = null;
  try {
    theme = localStorage.getItem('masroof.theme');
  } catch (error) {
    // Storage can be switched off. Then the theme of the device is used.
  }
  var dark = theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.classList.toggle('dark', dark);
  // The bar of the browser on a phone continues the counter at the top of every page.
  document.querySelector('meta[name=theme-color]').content = dark ? '#4a1f2b' : '#ff7f93';
  if (arabic) document.querySelector('link[rel=manifest]').href = '/ar.webmanifest';
})();
