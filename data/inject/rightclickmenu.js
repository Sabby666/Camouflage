(function() {
"use strict";

chrome.storage.local.get({ bypassRightClick: true }, prefs => {
  if (prefs.bypassRightClick !== false && !window.__ENABLE_RIGHT_CLICK_SETUP) {
    window.document.addEventListener('contextmenu', (event) => {
      event.stopPropagation();
    }, true);
  }
  window.__ENABLE_RIGHT_CLICK_SETUP = true;
});

})();
