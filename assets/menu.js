/* SKM GROUP — side menu (hamburger drawer) shared by every page */
(function () {
  var links = [
    ['/', 'Home', 'Back to the start'],
    ['/trips/', 'Trips', 'Ready-made routes'],
    ['/planner/', 'Trip Planner', 'Build and download your own trip'],
    ['/hotels/', 'Hotel Planner', 'Stays near any place, with booking links'],
    ['/restaurants/', 'Restaurants', 'Veg and non-veg food nearby'],
    ['/petrol/', 'Petrol Prices', 'Today\'s price in every state'],
    ['/fuel/', 'Fuel Calculator', 'Range, mileage, time and cost'],
    ['/map/', 'Map', 'Places on the India map'],
    ['/states/', 'States', 'Explore state by state'],
    ['/permits/', 'Permits & Documents', 'Permits for each state and what to carry'],
    ['/blogs/', 'Blogs', 'Route guides and stories'],
    ['/about/', 'About Us', 'Who we are'],
    ['/contact/', 'Contact Us', 'Send us your details']
  ];
  var css = ''
    + '.sm-btn{display:inline-flex;flex-direction:column;justify-content:center;gap:5px;width:42px;height:42px;padding:10px;margin-right:6px;'
    + 'background:rgba(255,255,255,.06);border:1px solid #2c3242;border-radius:10px;cursor:pointer;flex:none}'
    + '.sm-btn span{display:block;height:2px;background:#f4f1ea;border-radius:2px}'
    + '.sm-btn:hover{border-color:#e0293f}'
    + '.sm-left{display:flex;align-items:center;gap:6px;min-width:0}'
    + '.sm-shade{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:998;opacity:0;pointer-events:none;transition:opacity .25s}'
    + '.sm-drawer{position:fixed;top:0;left:0;bottom:0;width:min(300px,84vw);background:#0f121a;border-right:1px solid #232835;z-index:999;'
    + 'transform:translateX(-102%);transition:transform .28s ease;display:flex;flex-direction:column;padding:18px 16px;overflow-y:auto;font-family:Inter,system-ui,sans-serif}'
    + 'body.sm-open .sm-shade{opacity:1;pointer-events:auto}body.sm-open .sm-drawer{transform:none}body.sm-open{overflow:hidden}'
    + '.sm-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}'
    + '.sm-head b{font-family:"Barlow Condensed",Impact,sans-serif;font-weight:800;font-size:24px;letter-spacing:.04em;color:#f4f1ea}'
    + '.sm-x{background:none;border:0;color:#f4f1ea;font-size:28px;line-height:1;cursor:pointer;padding:4px 8px}'
    + '.sm-drawer a{display:block;padding:12px 14px;border-radius:10px;text-decoration:none;color:#f4f1ea;border-left:3px solid transparent}'
    + '.sm-drawer a strong{display:block;font-family:"Barlow Condensed",Impact,sans-serif;font-size:21px;letter-spacing:.06em;text-transform:uppercase;font-weight:700}'
    + '.sm-drawer a small{display:block;color:#9aa3b2;font-size:12.5px}'
    + '.sm-drawer a:hover{background:#171c27}.sm-drawer a.on{background:#171c27;border-left-color:#e0293f}'
    + '.sm-foot{margin-top:auto;padding-top:18px;color:#5c6473;font-size:12px}'
    + '@media (max-width:640px){.nav ul li:not(.keep){display:none!important}}'
    // phones: keep text at the size we set (no auto-enlarging in landscape), let long headings wrap instead of
    // running off-screen, and use 16px text in form boxes so iPhones don't zoom in when one is tapped
    + 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}h1,h2,h3{overflow-wrap:break-word}'
    + '@media (max-width:640px),(pointer:coarse){input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea{font-size:16px!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var path = location.pathname.replace(/index\.html$/, '');
  var drawer = document.createElement('aside');
  drawer.className = 'sm-drawer'; drawer.id = 'sideMenu'; drawer.setAttribute('aria-label', 'Site menu'); drawer.setAttribute('aria-hidden', 'true');
  function fill(list) {
    drawer.innerHTML = '<div class="sm-head"><b>SKM GROUP</b><button class="sm-x" type="button" aria-label="Close menu">&times;</button></div>'
      + list.map(function (l) {
          var on = l[0].indexOf('#') < 0 && path === l[0];
          return '<a href="' + l[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '><strong>' + l[1] + '</strong><small>' + l[2] + '</small></a>';
        }).join('')
      + '<div class="sm-foot">skmgroup.dpdns.org</div>';
    drawer.querySelector('.sm-x').addEventListener('click', function () { set(false); btn.focus(); });
  }
  fill(links);
  // the menu list lives in /assets/menu-links.json, always fetched fresh so new pages show up straight away
  fetch('/assets/menu-links.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
    .then(function (list) { if (list && list.length && JSON.stringify(list) !== JSON.stringify(links)) fill(list); }).catch(function () {});
  var shade = document.createElement('div'); shade.className = 'sm-shade';
  document.body.appendChild(shade); document.body.appendChild(drawer);

  var btn = document.createElement('button');
  btn.className = 'sm-btn'; btn.type = 'button'; btn.setAttribute('aria-label', 'Open menu');
  btn.setAttribute('aria-controls', 'sideMenu'); btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = '<span></span><span></span><span></span>';
  var nav = document.querySelector('.nav'), logo = nav && nav.querySelector('.logo');
  if (logo) { var wrap = document.createElement('div'); wrap.className = 'sm-left'; logo.parentNode.insertBefore(wrap, logo); wrap.appendChild(btn); wrap.appendChild(logo); }
  else document.body.insertBefore(btn, document.body.firstChild);

  function set(open) {
    document.body.classList.toggle('sm-open', open);
    btn.setAttribute('aria-expanded', open); drawer.setAttribute('aria-hidden', !open);
    if (open) drawer.querySelector('a').focus();
  }
  btn.addEventListener('click', function () { set(true); });
  shade.addEventListener('click', function () { set(false); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
})();
