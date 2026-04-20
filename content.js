(function initSelectionBridge() {
  if (window.__kortexInjected) return;
  window.__kortexInjected = true;

  const LEGACY_WIDGET_SELECTORS = [
    '#kortex-quick-capture',
    '.kortex-quick-capture',
    '[data-kortex-widget="quick-capture"]',
    '[data-kortex-widget="signal-desk"]'
  ];

  function removeLegacyWidgets() {
    for (const selector of LEGACY_WIDGET_SELECTORS) {
      document.querySelectorAll(selector).forEach((el) => el.remove());
    }
  }

  // 防止历史版本注入的悬浮条长期遮挡页面。
  removeLegacyWidgets();

  const observer = new MutationObserver(() => {
    removeLegacyWidgets();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  document.addEventListener('mouseup', async () => {
    const selected = window.getSelection()?.toString().trim();
    if (!selected || selected.length < 30) return;
    await chrome.storage.local.set({ kortexSelection: selected.slice(0, 5000) });
  });
})();
