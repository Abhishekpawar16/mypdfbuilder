import { adSettings } from './ad-settings.js';

let scriptPromise;

function loadPublisherScript() {
  if (document.querySelector('script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]')) {
    return Promise.resolve();
  }
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(adSettings.publisher);
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

async function showEligiblePlacements() {
  if (!adSettings.enabled || window.myPdfBuilderAdsConsent !== true) return;
  const page = document.body.dataset.adPage;
  const allowed = adSettings.pages[page] || [];
  const placements = Array.from(document.querySelectorAll('[data-ad-placement]')).filter((node) => {
    const name = node.dataset.adPlacement;
    const config = adSettings.placements[name];
    return allowed.includes(name) && config?.enabled && config.slot && !node.dataset.adStarted;
  });
  if (!placements.length) return;
  try {
    await loadPublisherScript();
    if (window.myPdfBuilderAdsConsent !== true) return;
    for (const node of placements) {
      if (node.dataset.adStarted) continue;
      const config = adSettings.placements[node.dataset.adPlacement];
      const unit = document.createElement('ins');
      unit.className = 'adsbygoogle';
      unit.style.display = 'block';
      unit.dataset.adClient = adSettings.publisher;
      unit.dataset.adSlot = config.slot;
      unit.dataset.adFormat = 'auto';
      unit.dataset.fullWidthResponsive = 'true';
      node.dataset.adStarted = 'true';
      node.appendChild(unit);
      node.hidden = false;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    }
  } catch {
    // Leave the placement empty if the provider cannot load.
  }
}

window.addEventListener('mypdfbuilder:ads-consent', showEligiblePlacements);
showEligiblePlacements();
