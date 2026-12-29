// Basic consent mode. No Google script request until the visitor opts in.
const container = 'GTM-NWRBHC9V';
const disable = 'ga-disable-G-B56VN7CQW2';
let loaded = false;

function command(..._args: unknown[]) {
  (window.dataLayer ??= []).push(arguments);
}

export function setAnalytics(granted: boolean) {
  if (location.hostname !== 'paid-ad-ops-ashy.vercel.app') return;
  const flags = window as Window & { [disable]?: boolean };
  flags[disable] = !granted;
  if (!loaded && !granted) return;

  const denied = {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied',
  };
  if (!loaded) {
    command('consent', 'default', denied);
    command('set', {
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals: false, allow_ad_personalization_signals: false,
      ...(new URLSearchParams(location.search).get('lab_debug') === '1' ? {debug_mode:true} : {}),
    });
  }
  command('consent', 'update', {...denied, analytics_storage: granted ? 'granted' : 'denied'});
  if (loaded) return;
  loaded = true;
  window.dataLayer!.push({'gtm.start':Date.now(),event:'gtm.js'});
  const script = document.createElement('script');
  script.async = true;
  script.referrerPolicy = 'origin';
  script.src = 'https://www.googletagmanager.com/gtm.js?id=' + container;
  document.head.appendChild(script);
}
