// Inline script that applies the saved theme before paint to avoid a flash.
// Stored as a single string so React doesn't try to evaluate it.
const script = `
(function() {
  try {
    var saved = localStorage.getItem('theme');
    var preferDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = saved ? saved === 'dark' : preferDark;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`.trim();

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
