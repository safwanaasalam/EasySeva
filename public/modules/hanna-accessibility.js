/**
 * MODULE 5 — Hanna (Feature Module 3)
 * ------------------------------------------------------------
 * Edit ONLY this file for your module.
 * Mount containers ready in index.html:
 *   - #module-accessibility-bar (top bar, e.g. font size / contrast / controls)
 *   - #module-help-hub (section before About, e.g. FAQ, District Help, Status Tracking)
 *
 * Useful helpers already available on window.EasySeva:
 *   EasySeva.officialHelplines
 *   EasySeva.getLang() -> 'en' or 'ml'
 *   EasySeva.esc(text)
 *   EasySeva.onDetailRender((service, detailContainer) => { ... })
 *   EasySeva.onLanguageChange((lang) => { ... })
 *   EasySeva.addStyles('hanna-styles', `...your CSS...`)
 */
(function () {
  if (!window.EasySeva) return;

  const barMount = document.getElementById('module-accessibility-bar');
  const helpMount = document.getElementById('module-help-hub');
  if (!barMount && !helpMount) return;

  // Render your feature HTML inside `barMount` / `helpMount` and attach event listeners here.
})();
