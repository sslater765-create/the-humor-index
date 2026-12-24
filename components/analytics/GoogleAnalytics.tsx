import Script from 'next/script';

const GA_ID = 'G-5Z6ZJKMCGM';

export default function GoogleAnalytics() {
  // Only load GA in production
  if (process.env.NODE_ENV !== 'production') return null;

  return (
    <>
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
      />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          // Owner opt-out. Open any page with ?notrack=1 once per browser to stop
          // GA there; ?notrack=0 turns it back on. Saved in localStorage.
          var optedOut = false;
          try {
            var nt = new URLSearchParams(window.location.search).get('notrack');
            if (nt === '1') window.localStorage.setItem('humor_index_no_ga', '1');
            if (nt === '0') window.localStorage.removeItem('humor_index_no_ga');
            optedOut = window.localStorage.getItem('humor_index_no_ga') === '1';
            if (nt === '1') window.alert('Google Analytics is now off in this browser.');
            if (nt === '0') window.alert('Google Analytics is back on in this browser.');
          } catch (e) {}
          if (optedOut) window['ga-disable-${GA_ID}'] = true;
          // Automated browsers (navigator.webdriver, HeadlessChrome) get no gtag,
          // so crawler page views and events never reach GA.
          if (!optedOut && !navigator.webdriver && !/HeadlessChrome|PhantomJS|Puppeteer|Playwright/i.test(navigator.userAgent)) {
          window.dataLayer = window.dataLayer || [];
          window.gtag = function(){window.dataLayer.push(arguments);};
          gtag('js', new Date());
          gtag('config', '${GA_ID}', {
            anonymize_ip: true,
            page_path: window.location.pathname,
          });
          }
        `}
      </Script>
    </>
  );
}
