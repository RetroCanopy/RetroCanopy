(function () {
  const APEX_EDGE_URL = 'https://axavvrqyzpwsczpiwmua.supabase.co/functions/v1/apex-wreckers-analytics';

  let dashboardData = null;
  let includeTestUsers = false;
  let userFilter = 'all';
  let userSearch = '';
  let activeSubView = 'users'; // 'users' | 'orders'
  let syncInFlight = false;
  let hasSyncedOnce = false;

  // 2027 Revenue Projection State
  const PROJ_PRESETS = {
    conservative: { label: 'Conservative', monthlyGrowthPct: 15, adsPerDau: 2.2, ecpmUsd: 12.0, iapConvPct: 2.0, avgIapUsd: 4.99, dauMauRatio: 0.32 },
    base:         { label: 'Realistic Growth', monthlyGrowthPct: 30, adsPerDau: 3.0, ecpmUsd: 14.0, iapConvPct: 3.5, avgIapUsd: 6.99, dauMauRatio: 0.38 },
    viral:        { label: 'Breakout / Viral', monthlyGrowthPct: 55, adsPerDau: 4.0, ecpmUsd: 16.5, iapConvPct: 5.0, avgIapUsd: 9.99, dauMauRatio: 0.45 },
  };
  let projScenario = 'base';
  let projParams = {
    startMau: 25,
    monthlyGrowthPct: 30,
    adsPerDau: 3.0,
    ecpmUsd: 14.0,
    iapConvPct: 3.5,
    avgIapUsd: 6.99,
    dauMauRatio: 0.38,
    userEditedStartMau: false,
    userEditedEcpm: false,
  };

  function escHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(n, decimals = 2) {
    const val = Number(n) || 0;
    return '$' + val.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function fmtCompactMoney(n) {
    const val = Number(n) || 0;
    if (val >= 1_000_000) return '$' + (val / 1_000_000).toFixed(2) + 'M';
    if (val >= 10_000) return '$' + (val / 1_000).toFixed(1) + 'K';
    return fmtMoney(val, val >= 1000 ? 0 : 2);
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  function fmtRelativeTime(iso) {
    if (!iso) return 'Never';
    const ms = new Date(iso).getTime();
    if (!Number.isFinite(ms) || ms <= 0) return '—';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    const days = Math.floor(diffSec / 86400);
    if (days < 30) return `${days}d ago`;
    return `${Math.floor(days / 30)}mo ago`;
  }

  function fmtShortDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return String(iso);
    }
  }

  function fmtDateTime(iso) {
    if (!iso) return 'Never synced';
    try {
      return new Date(iso).toLocaleString('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
      });
    } catch (_) {
      return String(iso);
    }
  }

  function getOwnerCreds() {
    try {
      const isAdmin = localStorage.getItem('rc_is_admin_v1') === 'true';
      const email = (localStorage.getItem('rc_current_admin_email_v1') || '').trim().toLowerCase();
      const db = JSON.parse(localStorage.getItem('rc_admin_accounts_v2') || '{}') || {};
      const acct = db[email];
      if (!isAdmin || !email || !acct || !acct.password) return null;
      return { ownerEmail: email, ownerSecret: String(acct.password) };
    } catch (_) {
      return null;
    }
  }

  function setStatusBanner(msg, tone) {
    const el = document.getElementById('apexHubStatusBanner');
    if (!el) return;
    if (!msg) {
      el.style.display = 'none';
      el.textContent = '';
      return;
    }
    el.style.display = 'block';
    el.style.borderColor = tone === 'error'
      ? 'rgba(248,113,113,0.45)'
      : tone === 'success'
      ? 'rgba(52,211,153,0.45)'
      : 'rgba(245,200,90,0.38)';
    el.style.color = tone === 'error'
      ? '#fda4af'
      : tone === 'success'
      ? '#6ee7b7'
      : '#fde68a';
    el.textContent = msg;
  }

  async function callApexApi(payload) {
    const creds = getOwnerCreds();
    if (!creds) throw new Error('Sign in as Owner to access Apex Wreckers Analytics.');
    const res = await fetch(APEX_EDGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, ...creds }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Apex Analytics error (${res.status})`);
    }
    return data;
  }

  function compute2027Projection() {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    const startMau = Math.max(1, Number(projParams.startMau) || 1);
    const growth = Math.max(0, Number(projParams.monthlyGrowthPct) || 0) / 100;
    const adsPerDau = Math.max(0, Number(projParams.adsPerDau) || 0);
    const ecpm = Math.max(0, Number(projParams.ecpmUsd) || 0);
    const iapConv = Math.max(0, Number(projParams.iapConvPct) || 0) / 100;
    const avgIap = Math.max(0, Number(projParams.avgIapUsd) || 0);
    const dauRatio = Math.min(1, Math.max(0.1, Number(projParams.dauMauRatio) || 0.38));

    let totalAdMob = 0;
    let totalIapGross = 0;
    let totalIapNet = 0;
    let totalDauDays = 0;
    const series = [];

    for (let i = 0; i < 12; i++) {
      // Month 0 = Jan 2027 (1 month compounding from Dec 2026 baseline)
      const mau = Math.round(startMau * Math.pow(1 + growth, i + 1));
      const dau = Math.max(1, mau * dauRatio);
      const days = daysInMonth[i];
      const monthlyImpressions = dau * adsPerDau * days;
      const admobUsd = (monthlyImpressions / 1000) * ecpm;
      const iapGrossUsd = mau * iapConv * avgIap;
      const iapNetUsd = iapGrossUsd * 0.85; // Google Play 15% Small Developer fee
      const totalNetUsd = admobUsd + iapNetUsd;
      const totalGrossUsd = admobUsd + iapGrossUsd;

      totalAdMob += admobUsd;
      totalIapGross += iapGrossUsd;
      totalIapNet += iapNetUsd;
      totalDauDays += dau * days;

      series.push({
        month: months[i],
        mau,
        dau: Math.round(dau),
        admobUsd,
        iapGrossUsd,
        iapNetUsd,
        totalNetUsd,
        totalGrossUsd,
      });
    }

    const totalNet = totalAdMob + totalIapNet;
    const totalGross = totalAdMob + totalIapGross;
    const decMau = series[11] ? series[11].mau : startMau;
    const arpdau = totalDauDays > 0 ? totalNet / totalDauDays : 0;

    return {
      series,
      totalAdMob,
      totalIapGross,
      totalIapNet,
      totalNet,
      totalGross,
      decMau,
      arpdau,
    };
  }

  function render2027ProjectionSection() {
    const proj = compute2027Projection();

    const kpi2027 = document.getElementById('apexKpiProj2027');
    const kpi2027Sub = document.getElementById('apexKpiProj2027Sub');
    if (kpi2027) kpi2027.textContent = fmtCompactMoney(proj.totalNet);
    if (kpi2027Sub) {
      kpi2027Sub.textContent = `Gross ${fmtCompactMoney(proj.totalGross)} • Dec '27: ${fmtInt(proj.decMau)} MAU`;
    }

    const elAd = document.getElementById('apexProjSumAdMob');
    const elIap = document.getElementById('apexProjSumIap');
    const elTot = document.getElementById('apexProjSumTotal');
    const elMau = document.getElementById('apexProjSumDecMau');
    const elArp = document.getElementById('apexProjSumArpdau');
    if (elAd) elAd.textContent = fmtCompactMoney(proj.totalAdMob);
    if (elIap) elIap.textContent = fmtCompactMoney(proj.totalIapNet);
    if (elTot) elTot.textContent = fmtCompactMoney(proj.totalNet);
    if (elMau) elMau.textContent = fmtInt(proj.decMau);
    if (elArp) elArp.textContent = '$' + proj.arpdau.toFixed(3);

    // Sync scenario pills
    document.querySelectorAll('[data-apex-scenario]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-apex-scenario') === projScenario);
    });

    // Render crisp SVG Stacked Bar Chart + MAU Line
    const chartWrap = document.getElementById('apexProj2027Chart');
    if (!chartWrap) return;

    const W = 760;
    const H = 230;
    const padL = 56;
    const padR = 52;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxRev = Math.max(10, ...proj.series.map((s) => s.totalNetUsd)) * 1.15;
    const maxMau = Math.max(10, ...proj.series.map((s) => s.mau)) * 1.12;
    const stepX = plotW / 12;
    const barW = Math.min(34, stepX * 0.56);

    let gridLines = '';
    for (let g = 0; g <= 4; g++) {
      const y = padT + plotH - (plotH * g) / 4;
      const revTick = (maxRev * g) / 4;
      gridLines += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.08)" stroke-dasharray="3,4" />`;
      gridLines += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="rgba(226,232,240,0.58)" font-size="10" font-family="Inter,sans-serif">${escHtml(fmtCompactMoney(revTick))}</text>`;
    }

    let barsSvg = '';
    const linePts = [];
    proj.series.forEach((s, idx) => {
      const cx = padL + stepX * idx + stepX / 2;
      const x = cx - barW / 2;

      const adH = (s.admobUsd / maxRev) * plotH;
      const iapH = (s.iapNetUsd / maxRev) * plotH;
      const adY = padT + plotH - adH;
      const iapY = adY - iapH;

      const mauY = padT + plotH - (s.mau / maxMau) * plotH;
      linePts.push(`${cx.toFixed(1)},${mauY.toFixed(1)}`);

      const tip = `${s.month} 2027 | Net: ${fmtMoney(s.totalNetUsd)} (AdMob ${fmtMoney(s.admobUsd)} + Play IAP Net ${fmtMoney(s.iapNetUsd)}) | Est. ${fmtInt(s.mau)} MAU`;
      barsSvg += `
        <g class="apex-chart-bar-group">
          <title>${escHtml(tip)}</title>
          <rect x="${x.toFixed(1)}" y="${adY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, adH).toFixed(1)}" rx="3" fill="url(#apexGradAdMob)" />
          <rect x="${x.toFixed(1)}" y="${iapY.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, iapH).toFixed(1)}" rx="3" fill="url(#apexGradGold)" />
          <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="rgba(226,232,240,0.72)" font-size="10.5" font-weight="600" font-family="Inter,sans-serif">${s.month}</text>
        </g>
      `;
    });

    const dotsSvg = proj.series.map((s, idx) => {
      const cx = padL + stepX * idx + stepX / 2;
      const mauY = padT + plotH - (s.mau / maxMau) * plotH;
      return `<circle cx="${cx.toFixed(1)}" cy="${mauY.toFixed(1)}" r="3.4" fill="#38bdf8" stroke="#080d18" stroke-width="1.5"><title>${s.month} 2027: ${fmtInt(s.mau)} MAU</title></circle>`;
    }).join('');

    chartWrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="230" style="display:block;overflow:visible;" role="img" aria-label="Projected 2027 Monthly Revenue and MAU Chart">
        <defs>
          <linearGradient id="apexGradAdMob" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399" stop-opacity="0.95" />
            <stop offset="100%" stop-color="#059669" stop-opacity="0.72" />
          </linearGradient>
          <linearGradient id="apexGradGold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.98" />
            <stop offset="100%" stop-color="#d97706" stop-opacity="0.82" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${barsSvg}
        <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${linePts.join(' ')}" />
        ${dotsSvg}
        <text x="${W - padR + 8}" y="${padT + 8}" fill="#38bdf8" font-size="9.5" font-weight="700" font-family="Inter,sans-serif">${escHtml(fmtInt(maxMau))} MAU</text>
        <text x="${W - padR + 8}" y="${padT + plotH}" fill="rgba(56,189,248,0.6)" font-size="9.5" font-family="Inter,sans-serif">0 MAU</text>
      </svg>
    `;
  }

  function renderWeeklyGrowthChart() {
    const wrap = document.getElementById('apexWeeklyGrowthChart');
    if (!wrap || !dashboardData) return;
    const weeks = dashboardData.weeklyGrowth || [];
    if (weeks.length === 0) {
      wrap.innerHTML = '<div class="empty-state" style="padding:18px;">No weekly signup cohorts recorded yet.</div>';
      return;
    }

    const recent = weeks.slice(-10);
    const W = 720;
    const H = 138;
    const padL = 36;
    const padR = 24;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const vals = recent.map((w) => (includeTestUsers ? w.newAll : w.newReal));
    const cums = recent.map((w) => (includeTestUsers ? w.cumulativeAll : w.cumulativeReal));
    const maxNew = Math.max(5, ...vals) * 1.25;
    const maxCum = Math.max(5, ...cums) * 1.15;
    const stepX = plotW / Math.max(1, recent.length);
    const barW = Math.min(34, stepX * 0.48);

    const pts = [];
    let bars = '';
    recent.forEach((w, i) => {
      const v = vals[i];
      const c = cums[i];
      const cx = padL + stepX * i + stepX / 2;
      const bh = (v / maxNew) * plotH;
      const by = padT + plotH - bh;
      const cy = padT + plotH - (c / maxCum) * plotH;
      pts.push(`${cx.toFixed(1)},${cy.toFixed(1)}`);
      const lbl = w.weekStart.slice(5);
      bars += `
        <g>
          <title>Week of ${w.weekStart}: +${v} new (${c} cumulative)</title>
          <rect x="${(cx - barW / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="3" fill="rgba(245,196,81,0.72)" />
          <text x="${cx.toFixed(1)}" y="${(by - 4).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="9.5" font-weight="700">+${v}</text>
          <text x="${cx.toFixed(1)}" y="${H - 9}" text-anchor="middle" fill="rgba(226,232,240,0.65)" font-size="9.5">${lbl}</text>
        </g>
      `;
    });

    wrap.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="138" style="display:block;">
        <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="rgba(255,255,255,0.12)" />
        ${bars}
        <polyline fill="none" stroke="#34d399" stroke-width="2" points="${pts.join(' ')}" />
        ${pts.map((pt, i) => {
          const [px, py] = pt.split(',');
          return `<circle cx="${px}" cy="${py}" r="3" fill="#34d399" stroke="#080d18" stroke-width="1.2"><title>Total: ${cums[i]} users</title></circle>`;
        }).join('')}
      </svg>
    `;
  }

  function renderPlayConsoleCard() {
    if (!dashboardData) return;
    const pc = dashboardData.playConsole || {};
    const m = pc.metrics || {};
    const rev = dashboardData.revenue || {};

    const badge = document.getElementById('apexPlayStatusBadge');
    if (badge) {
      if (pc.mode === 'live_api') {
        badge.className = 'apex-status-pill live';
        badge.textContent = 'LIVE GOOGLE PLAY API';
      } else if (pc.mode === 'owner_snapshot') {
        badge.className = 'apex-status-pill snapshot';
        badge.textContent = 'OWNER SNAPSHOT';
      } else if (pc.configured) {
        badge.className = 'apex-status-pill snapshot';
        badge.textContent = 'KEY READY — CLICK SYNC';
      } else {
        badge.className = 'apex-status-pill setup';
        badge.textContent = 'CONNECT PLAY API';
      }
    }

    const syncLbl = document.getElementById('apexPlaySyncTime');
    if (syncLbl) {
      syncLbl.textContent = pc.syncedAt ? `Synced ${fmtDateTime(pc.syncedAt)}` : 'Not synced yet — add Service Account or log Snapshot';
    }

    const kpiConsole = document.getElementById('apexKpiConsole');
    const kpiConsoleSub = document.getElementById('apexKpiConsoleSub');
    const activeDev = m.activeDevices ?? m.reportingActiveUsers28d;
    const crashFree = m.crashFreeUsersPct;
    if (kpiConsole) {
      if (activeDev != null && Number(activeDev) > 0) {
        kpiConsole.textContent = fmtInt(activeDev);
      } else if (crashFree != null) {
        kpiConsole.textContent = `${crashFree}% OK`;
      } else {
        kpiConsole.textContent = pc.configured ? 'READY' : 'SETUP';
      }
    }
    if (kpiConsoleSub) {
      const trackTxt = m.activeTrack || (Array.isArray(m.tracks) && m.tracks[0] ? `${m.tracks[0].track}` : 'Play Console');
      kpiConsoleSub.textContent = activeDev != null && Number(activeDev) > 0
        ? `Active Devices • ${trackTxt}${crashFree != null ? ` • ${crashFree}% Crash-Free` : ''}`
        : `${fmtMoney(rev.playIapGrossUsd)} Play IAP • ${pc.configured ? 'Click Sync Live' : 'Connect Service Acct'}`;
    }

    const grid = document.getElementById('apexPlayMetricsGrid');
    if (grid) {
      const tracksSummary = Array.isArray(m.tracks) && m.tracks.length
        ? m.tracks.map((t) => `${String(t.track || '').toUpperCase()}: ${t.status || '—'}${t.versionCodes && t.versionCodes.length ? ` (v${t.versionCodes[0]})` : ''}`).join(' • ')
        : (m.activeTrack ? `${m.activeTrack}${m.activeVersion ? ` (${m.activeVersion})` : ''}` : 'Not synced yet');

      grid.innerHTML = `
        <div class="apex-mini-tile">
          <div class="apex-mini-label">ACTIVE DEVICES / 28D</div>
          <div class="apex-mini-val">${activeDev != null ? fmtInt(activeDev) : '—'}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">TOTAL INSTALLS</div>
          <div class="apex-mini-val">${m.totalInstalls != null ? fmtInt(m.totalInstalls) : '—'}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">CRASH-FREE USERS</div>
          <div class="apex-mini-val" style="color:#34d399;">${crashFree != null ? crashFree + '%' : '—'}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">ANR-FREE USERS</div>
          <div class="apex-mini-val" style="color:#38bdf8;">${m.anrFreeUsersPct != null ? m.anrFreeUsersPct + '%' : '—'}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">STORE RATING</div>
          <div class="apex-mini-val" style="color:#fde68a;">${m.averageRating != null ? `★ ${m.averageRating}` : '—'}${m.reviewsCount ? ` (${m.reviewsCount})` : ''}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">PLAY IAP GROSS / NET</div>
          <div class="apex-mini-val">${fmtMoney(rev.playIapGrossUsd)} <span style="font-size:11px;color:#34d399;">(${fmtMoney(rev.playIapNetUsd)} net)</span></div>
        </div>
        <div class="apex-mini-tile" style="grid-column:1 / -1;">
          <div class="apex-mini-label">RELEASE TRACKS &amp; BUILD STATUS</div>
          <div class="apex-mini-val" style="font-size:12px;font-weight:600;color:rgba(226,232,240,0.9);">${escHtml(tracksSummary)}</div>
        </div>
      `;
    }

    const errEl = document.getElementById('apexPlayErrorNote');
    if (errEl) {
      if (pc.lastError) {
        errEl.style.display = 'block';
        errEl.textContent = `Note: ${pc.lastError}`;
      } else {
        errEl.style.display = 'none';
      }
    }
  }

  function renderAdMobCard() {
    if (!dashboardData) return;
    const am = dashboardData.admob || {};
    const m = am.metrics || {};
    const tel = dashboardData.admobTelemetry || {};
    const rev = dashboardData.revenue || {};

    const badge = document.getElementById('apexAdMobStatusBadge');
    if (badge) {
      if (am.mode === 'live_api') {
        badge.className = 'apex-status-pill live';
        badge.textContent = 'LIVE ADMOB API';
      } else if (am.mode === 'owner_snapshot') {
        badge.className = 'apex-status-pill snapshot';
        badge.textContent = 'OWNER SNAPSHOT + TELEMETRY';
      } else {
        badge.className = 'apex-status-pill setup';
        badge.textContent = 'IN-APP TELEMETRY • CONNECT OAUTH';
      }
    }

    const syncLbl = document.getElementById('apexAdMobSyncTime');
    if (syncLbl) {
      syncLbl.textContent = am.syncedAt
        ? `Synced ${fmtDateTime(am.syncedAt)} • Unit 5521278118`
        : `Live in-app tracker active (${fmtInt(tel.impressionsAllTime)} rewarded ads) • Connect AdMob OAuth for Google revenue sync`;
    }

    const kpiAdMob = document.getElementById('apexKpiAdMob');
    const kpiAdMobSub = document.getElementById('apexKpiAdMobSub');
    const effAdRev = rev.effectiveAdMobUsd || 0;
    const imps30 = m.impressions30d != null ? m.impressions30d : (tel.impressions30d || 0);
    const ecpmVal = m.observedEcpmUsd ? m.observedEcpmUsd : (tel.defaultEcpmUsd || 14.0);
    if (kpiAdMob) kpiAdMob.textContent = fmtMoney(effAdRev);
    if (kpiAdMobSub) {
      kpiAdMobSub.textContent = `${fmtInt(imps30)} imps (30d) • $${Number(ecpmVal).toFixed(2)} eCPM`;
    }

    const grid = document.getElementById('apexAdMobMetricsGrid');
    if (grid) {
      const hasApiOrSnap = am.mode === 'live_api' || am.mode === 'owner_snapshot';
      const placements = tel.placements || {};
      const placementEntries = Object.entries(placements);
      const placementStr = placementEntries.length
        ? placementEntries.map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`).join(' • ')
        : 'Listening live for Rewarded Video grants (Comeback, 2× Victory, Daily 3×, Vault +250)';

      grid.innerHTML = `
        <div class="apex-mini-tile">
          <div class="apex-mini-label">TODAY EARNINGS</div>
          <div class="apex-mini-val" style="color:#34d399;">${hasApiOrSnap ? fmtMoney(m.todayEarningsUsd) : fmtMoney((tel.impressionsToday || 0) * ecpmVal / 1000)}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">7-DAY EARNINGS</div>
          <div class="apex-mini-val" style="color:#34d399;">${hasApiOrSnap ? fmtMoney(m.last7dEarningsUsd) : fmtMoney((tel.impressions7d || 0) * ecpmVal / 1000)}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">30-DAY EARNINGS</div>
          <div class="apex-mini-val" style="color:#fde68a;">${hasApiOrSnap ? fmtMoney(m.last30dEarningsUsd) : fmtMoney((tel.impressions30d || 0) * ecpmVal / 1000)}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">ALL-TIME EARNINGS</div>
          <div class="apex-mini-val" style="color:#fde68a;">${fmtMoney(effAdRev)}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">IMPRESSIONS (30D / ALL)</div>
          <div class="apex-mini-val">${fmtInt(imps30)} <span style="font-size:11px;color:rgba(226,232,240,0.6);">/ ${fmtInt(m.impressionsAllTime ?? tel.impressionsAllTime ?? 0)}</span></div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">OBSERVED eCPM</div>
          <div class="apex-mini-val" style="color:#38bdf8;">$${Number(ecpmVal).toFixed(2)}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">MATCH RATE</div>
          <div class="apex-mini-val">${m.matchRatePct != null ? m.matchRatePct + '%' : '—'}</div>
        </div>
        <div class="apex-mini-tile">
          <div class="apex-mini-label">SHOW RATE</div>
          <div class="apex-mini-val">${m.showRatePct != null ? m.showRatePct + '%' : '—'}</div>
        </div>
        <div class="apex-mini-tile" style="grid-column:1 / -1;">
          <div class="apex-mini-label">LIVE REWARDED PLACEMENTS (IN-APP TELEMETRY)</div>
          <div class="apex-mini-val" style="font-size:11.5px;font-weight:600;color:rgba(226,232,240,0.86);">${escHtml(placementStr)}</div>
        </div>
      `;
    }

    const errEl = document.getElementById('apexAdMobErrorNote');
    if (errEl) {
      if (am.lastError) {
        errEl.style.display = 'block';
        errEl.textContent = `Note: ${am.lastError}`;
      } else {
        errEl.style.display = 'none';
      }
    }
  }

  function getFilteredUsers() {
    if (!dashboardData) return [];
    const q = userSearch.trim().toLowerCase();
    return (dashboardData.users || []).filter((u) => {
      if (!includeTestUsers && u.isTestAccount) return false;
      if (userFilter === 'online' && u.statusBucket !== 'online') return false;
      if (userFilter === 'today' && !['online', 'today'].includes(u.statusBucket)) return false;
      if (userFilter === '7d' && !['online', 'today', '7d'].includes(u.statusBucket)) return false;
      if (userFilter === '30d' && !['online', 'today', '7d', '30d'].includes(u.statusBucket)) return false;
      if (userFilter === 'payers' && !(u.realSpentUsd > 0 || (includeTestUsers && u.testSpentUsd > 0))) return false;
      if (q) {
        const hay = `${u.callsign} ${u.username} ${u.usernameKey} ${u.email}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderUsersOrOrdersTable() {
    const usersWrap = document.getElementById('apexUsersListContainer');
    const ordersWrap = document.getElementById('apexOrdersListContainer');
    if (!usersWrap || !ordersWrap || !dashboardData) return;

    usersWrap.style.display = activeSubView === 'users' ? 'block' : 'none';
    ordersWrap.style.display = activeSubView === 'orders' ? 'block' : 'none';

    const tabUsers = document.getElementById('apexSubTabUsers');
    const tabOrders = document.getElementById('apexSubTabOrders');
    const baseUsers = (dashboardData.users || []).filter((u) => includeTestUsers || !u.isTestAccount);
    const allOrders = dashboardData.orders || [];
    const realOrders = allOrders.filter((o) => !o.isTestOrder);
    if (tabUsers) {
      tabUsers.classList.toggle('active', activeSubView === 'users');
      tabUsers.textContent = `ACTIVE USERS ROSTER (${baseUsers.length})`;
    }
    if (tabOrders) {
      tabOrders.classList.toggle('active', activeSubView === 'orders');
      tabOrders.textContent = `IAP ORDERS (${realOrders.length} REAL • ${allOrders.length - realOrders.length} TEST)`;
    }

    if (activeSubView === 'users') {
      const list = getFilteredUsers();
      const tbody = document.getElementById('apexUsersTableBody');
      if (!tbody) return;
      if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:24px;color:rgba(226,232,240,0.6);">No users match this filter yet.</td></tr>`;
        return;
      }
      tbody.innerHTML = list.map((u) => {
        const statusCfg = u.statusBucket === 'online'
          ? { cls: 'live', text: 'LIVE NOW' }
          : u.statusBucket === 'today'
          ? { cls: 'today', text: 'TODAY' }
          : u.statusBucket === '7d'
          ? { cls: 'week', text: '7D ACTIVE' }
          : u.statusBucket === '30d'
          ? { cls: 'month', text: '30D ACTIVE' }
          : { cls: 'idle', text: 'IDLE' };

        const spendCell = u.realSpentUsd > 0
          ? `<span style="color:#34d399;font-weight:800;">${fmtMoney(u.realSpentUsd)}</span>`
          : (u.testSpentUsd > 0 && includeTestUsers
            ? `<span style="color:#fbbf24;font-size:11px;">${fmtMoney(u.testSpentUsd)} (test)</span>`
            : `<span style="color:rgba(226,232,240,0.45);">$0.00</span>`);

        return `
          <tr>
            <td>
              <span class="apex-user-dot ${statusCfg.cls}">${statusCfg.text}</span>
              ${u.isTestAccount ? '<span class="apex-qa-tag">QA/TEST</span>' : ''}
            </td>
            <td>
              <div style="font-weight:800;color:#fff;">${escHtml(u.callsign)}</div>
              <div style="font-size:11px;color:rgba(226,232,240,0.62);">${escHtml(u.username)}</div>
            </td>
            <td style="font-size:11.5px;color:rgba(226,232,240,0.8);word-break:break-all;">${escHtml(u.email || '—')}</td>
            <td>
              <div style="font-weight:700;color:#fde68a;">${escHtml(fmtRelativeTime(u.lastActiveAt))}</div>
              <div style="font-size:10.5px;color:rgba(226,232,240,0.55);">${escHtml(fmtShortDate(u.lastActiveAt))}</div>
            </td>
            <td style="font-size:11.5px;color:rgba(226,232,240,0.75);">${escHtml(fmtShortDate(u.createdAt))}</td>
            <td>
              <div style="font-weight:700;color:#38bdf8;">Lv.${u.botLevel} • ${u.elo} ELO</div>
              <div style="font-size:10.5px;color:rgba(226,232,240,0.62);">${u.pvpWins}W-${u.pvpLosses}L • 💎 ${fmtInt(u.scrap)} • 🎬 ${fmtInt(u.adsWatched)}</div>
            </td>
            <td style="text-align:right;">${spendCell}</td>
          </tr>
        `;
      }).join('');
    } else {
      const tbody = document.getElementById('apexOrdersTableBody');
      if (!tbody) return;
      const filteredOrders = includeTestUsers ? allOrders : realOrders;
      if (filteredOrders.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:24px;color:rgba(226,232,240,0.6);">No verified live IAP orders yet. Toggle "Include Test/QA" above to inspect the ${allOrders.length} sandbox/test orders.</td></tr>`;
        return;
      }
      tbody.innerHTML = filteredOrders.map((o) => `
        <tr>
          <td style="font-weight:700;color:#fff;">#${escHtml(o.order_id)}</td>
          <td>
            <div style="font-weight:700;color:#fde68a;">${escHtml(o.pilot_callsign || o.pilot_user_key)}</div>
            <div style="font-size:10.5px;color:rgba(226,232,240,0.58);">${escHtml(o.pilot_email || '')}</div>
          </td>
          <td>${escHtml(o.pack_name || o.pack_id)} <span style="color:#38bdf8;font-size:11px;">(+${fmtInt(o.diamonds_credited)} 💎)</span></td>
          <td>
            <span class="apex-user-dot ${o.isTestOrder ? 'idle' : 'live'}">${o.isTestOrder ? 'SANDBOX' : 'VERIFIED'}</span>
            <span style="font-size:11px;color:rgba(226,232,240,0.72);margin-left:4px;">${escHtml(o.platform || 'Unknown')}</span>
          </td>
          <td style="font-size:11.5px;color:rgba(226,232,240,0.72);">${escHtml(fmtDateTime(o.created_at))}</td>
          <td style="text-align:right;font-weight:800;color:${o.isTestOrder ? '#fbbf24' : '#34d399'};">${fmtMoney(o.amount_usd)}</td>
        </tr>
      `).join('');
    }
  }

  function renderDashboard() {
    if (!dashboardData) return;
    const sum = includeTestUsers ? dashboardData.summary.all : dashboardData.summary.real;
    const rev = dashboardData.revenue || {};

    // Top Active Users KPI
    const kpiActive = document.getElementById('apexKpiActiveUsers');
    const kpiActiveSub = document.getElementById('apexKpiActiveUsersSub');
    if (kpiActive) kpiActive.textContent = fmtInt(sum.mau30d);
    if (kpiActiveSub) {
      kpiActiveSub.textContent = `Live: ${sum.onlineNow} • 24h: ${sum.dau24h} • 7d: ${sum.wau7d} • Total: ${sum.total}`;
    }

    // Update Sidebar Badge (30d Active Real Users)
    const navBadge = document.getElementById('apexNavActiveBadge');
    const sideBadge = document.getElementById('sideApexUsersBadge');
    const badgeVal = String(dashboardData.summary.real.mau30d || 0);
    if (navBadge) navBadge.textContent = badgeVal;
    if (sideBadge) sideBadge.textContent = badgeVal;

    // Top Revenue Made KPI
    const kpiRev = document.getElementById('apexKpiRevMade');
    const kpiRevSub = document.getElementById('apexKpiRevMadeSub');
    if (kpiRev) kpiRev.textContent = fmtMoney(rev.totalVerifiedGrossUsd);
    if (kpiRevSub) {
      kpiRevSub.textContent = `Net ${fmtMoney(rev.totalVerifiedNetUsd)} (Play ${fmtMoney(rev.playIapGrossUsd)} + AdMob ${fmtMoney(rev.effectiveAdMobUsd)}) • Test: ${fmtMoney(rev.sandboxTestOrdersUsd)}`;
    }

    // Auto-seed 2027 projection baseline from live metrics unless owner manually edited
    const livePlayActive = Number(dashboardData.playConsole?.metrics?.activeDevices || dashboardData.playConsole?.metrics?.reportingActiveUsers28d || 0);
    const liveBaselineMau = Math.max(dashboardData.summary.real.mau30d || 0, livePlayActive, 10);
    if (!projParams.userEditedStartMau) {
      projParams.startMau = liveBaselineMau;
      const inp = document.getElementById('apexProjStartMau');
      if (inp) inp.value = String(liveBaselineMau);
    }
    const liveEcpm = Number(dashboardData.admob?.metrics?.observedEcpmUsd || 0);
    if (!projParams.userEditedEcpm && liveEcpm > 0) {
      projParams.ecpmUsd = liveEcpm;
      const inp = document.getElementById('apexProjEcpm');
      if (inp) inp.value = String(liveEcpm.toFixed(2));
    }

    renderPlayConsoleCard();
    renderAdMobCard();
    render2027ProjectionSection();
    renderWeeklyGrowthChart();
    renderUsersOrOrdersTable();

    // Update API Setup Modal status badges
    const cfg = dashboardData.config || {};
    const pcStatus = document.getElementById('apexModalPlayConnState');
    const amStatus = document.getElementById('apexModalAdMobConnState');
    if (pcStatus) {
      pcStatus.textContent = cfg.playConsoleConfigured ? '✅ CONNECTED (Service Account Key Saved)' : '⚪ NOT CONNECTED YET';
      pcStatus.style.color = cfg.playConsoleConfigured ? '#34d399' : '#fcd34d';
    }
    if (amStatus) {
      amStatus.textContent = cfg.admobApiConfigured ? '✅ CONNECTED (AdMob OAuth Secrets Saved)' : '⚪ NOT CONNECTED YET';
      amStatus.style.color = cfg.admobApiConfigured ? '#34d399' : '#fcd34d';
    }

    // Populate snapshot forms with latest saved values
    prefillSnapshotForms();
  }

  function prefillSnapshotForms() {
    if (!dashboardData) return;
    const pm = dashboardData.playConsole?.metrics || {};
    const am = dashboardData.admob?.metrics || {};
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && v != null && v !== '') el.value = String(v);
    };
    setVal('snapPlayInstalls', pm.totalInstalls);
    setVal('snapPlayActiveDevices', pm.activeDevices ?? pm.reportingActiveUsers28d);
    setVal('snapPlayRating', pm.averageRating);
    setVal('snapPlayReviews', pm.reviewsCount);
    setVal('snapPlayCrashFree', pm.crashFreeUsersPct);
    setVal('snapPlayAnrFree', pm.anrFreeUsersPct);
    setVal('snapPlayTrack', pm.activeTrack || 'Production');
    setVal('snapPlayVersion', pm.activeVersion);
    setVal('snapPlayRev', pm.manualPlayGrossRevenueUsd);

    setVal('snapAdToday', am.todayEarningsUsd);
    setVal('snapAd7d', am.last7dEarningsUsd);
    setVal('snapAd30d', am.last30dEarningsUsd);
    setVal('snapAdAll', am.allTimeEarningsUsd);
    setVal('snapAdImps30', am.impressions30d);
    setVal('snapAdImpsAll', am.impressionsAllTime);
    setVal('snapAdEcpm', am.observedEcpmUsd);
    setVal('snapAdMatch', am.matchRatePct);
    setVal('snapAdShow', am.showRatePct);
  }

  async function syncDashboard(force) {
    if (syncInFlight) return;
    if (hasSyncedOnce && !force) return;
    syncInFlight = true;
    const btn = document.getElementById('apexRefreshBtn');
    if (btn) btn.textContent = 'SYNCING...';
    try {
      dashboardData = await callApexApi({ action: 'owner_dashboard' });
      hasSyncedOnce = true;
      setStatusBanner('', 'info');
      renderDashboard();
    } catch (err) {
      setStatusBanner(err.message || 'Could not load Apex Wreckers analytics.', 'error');
    } finally {
      syncInFlight = false;
      if (btn) btn.textContent = 'REFRESH TELEMETRY';
    }
  }

  async function syncLiveGoogleApis(target) {
    if (syncInFlight) return;
    syncInFlight = true;
    setStatusBanner(`Querying live Google ${target === 'both' ? 'Play Console & AdMob' : target === 'play_console' ? 'Play Console' : 'AdMob'} APIs...`, 'info');
    try {
      const res = await callApexApi({ action: 'owner_sync_live', target: target || 'both' });
      dashboardData = res;
      hasSyncedOnce = true;
      renderDashboard();
      const sr = res.syncResults || {};
      const msgs = [];
      if (sr.play_console) {
        msgs.push(sr.play_console.ok
          ? 'Play Console synced live!'
          : `Play Console: ${sr.play_console.error}`);
      }
      if (sr.admob) {
        msgs.push(sr.admob.ok
          ? 'AdMob synced live!'
          : `AdMob: ${sr.admob.error}`);
      }
      const anyOk = (sr.play_console && sr.play_console.ok) || (sr.admob && sr.admob.ok);
      setStatusBanner(msgs.join(' • '), anyOk ? 'success' : 'info');
    } catch (err) {
      setStatusBanner(err.message || 'Live API sync failed.', 'error');
    } finally {
      syncInFlight = false;
    }
  }

  async function saveSnapshot(source) {
    const val = (id) => {
      const el = document.getElementById(id);
      return el ? el.value.trim() : '';
    };
    const metrics = source === 'play_console'
      ? {
          totalInstalls: val('snapPlayInstalls'),
          activeDevices: val('snapPlayActiveDevices'),
          averageRating: val('snapPlayRating'),
          reviewsCount: val('snapPlayReviews'),
          crashFreeUsersPct: val('snapPlayCrashFree'),
          anrFreeUsersPct: val('snapPlayAnrFree'),
          activeTrack: val('snapPlayTrack'),
          activeVersion: val('snapPlayVersion'),
          manualPlayGrossRevenueUsd: val('snapPlayRev'),
        }
      : {
          todayEarningsUsd: val('snapAdToday'),
          last7dEarningsUsd: val('snapAd7d'),
          last30dEarningsUsd: val('snapAd30d'),
          allTimeEarningsUsd: val('snapAdAll'),
          impressions30d: val('snapAdImps30'),
          impressionsAllTime: val('snapAdImpsAll'),
          observedEcpmUsd: val('snapAdEcpm'),
          matchRatePct: val('snapAdMatch'),
          showRatePct: val('snapAdShow'),
        };

    setStatusBanner(`Saving ${source === 'play_console' ? 'Google Play Console' : 'AdMob'} snapshot to Supabase...`, 'info');
    try {
      dashboardData = await callApexApi({ action: 'owner_save_snapshot', source, metrics });
      hasSyncedOnce = true;
      renderDashboard();
      setStatusBanner(`${source === 'play_console' ? 'Google Play Console' : 'Google AdMob'} snapshot saved & live on dashboard!`, 'success');
      closeConnectModal();
    } catch (err) {
      setStatusBanner(err.message || 'Failed to save snapshot.', 'error');
    }
  }

  function openConnectModal(initialTab) {
    const modal = document.getElementById('apexConnectModal');
    if (!modal) return;
    modal.classList.add('open');
    switchModalTab(initialTab || 'api');
  }

  function closeConnectModal() {
    const modal = document.getElementById('apexConnectModal');
    if (modal) modal.classList.remove('open');
  }

  function switchModalTab(tab) {
    document.querySelectorAll('[data-apex-modal-tab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-apex-modal-tab') === tab);
    });
    document.querySelectorAll('[data-apex-modal-pane]').forEach((p) => {
      p.style.display = p.getAttribute('data-apex-modal-pane') === tab ? 'block' : 'none';
    });
  }

  function exportUsersCsv() {
    const list = getFilteredUsers();
    const header = ['Status', 'Callsign', 'Username', 'Email', 'AccountType', 'LastActive', 'Joined', 'BotLevel', 'ELO', 'Wins', 'Losses', 'Diamonds', 'AdsWatched', 'RealSpentUSD'];
    const rows = list.map((u) => [
      u.statusBucket,
      u.callsign,
      u.username,
      u.email,
      u.isTestAccount ? 'QA/Test' : 'Real',
      u.lastActiveAt || '',
      u.createdAt || '',
      u.botLevel,
      u.elo,
      u.pvpWins,
      u.pvpLosses,
      u.scrap,
      u.adsWatched,
      u.realSpentUsd.toFixed(2),
    ].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex_wreckers_active_users_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindEvents() {
    const on = (id, ev, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener(ev, fn);
    };

    on('apexRefreshBtn', 'click', () => syncDashboard(true));
    on('apexSyncAllApisBtn', 'click', () => syncLiveGoogleApis('both'));
    on('apexOpenConnectModalBtn', 'click', () => openConnectModal('api'));
    on('apexSyncPlayBtn', 'click', () => syncLiveGoogleApis('play_console'));
    on('apexSnapPlayBtn', 'click', () => openConnectModal('play_snap'));
    on('apexSyncAdMobBtn', 'click', () => syncLiveGoogleApis('admob'));
    on('apexSnapAdMobBtn', 'click', () => openConnectModal('admob_snap'));
    on('apexConnectModalCloseBtn', 'click', closeConnectModal);
    on('apexSavePlaySnapBtn', 'click', () => saveSnapshot('play_console'));
    on('apexSaveAdMobSnapBtn', 'click', () => saveSnapshot('admob'));
    on('apexExportUsersCsvBtn', 'click', exportUsersCsv);

    const modalBackdrop = document.getElementById('apexConnectModal');
    if (modalBackdrop) {
      modalBackdrop.addEventListener('click', (e) => {
        if (e.target === modalBackdrop) closeConnectModal();
      });
    }

    document.querySelectorAll('[data-apex-modal-tab]').forEach((b) => {
      b.addEventListener('click', () => switchModalTab(b.getAttribute('data-apex-modal-tab')));
    });

    const toggleTestBtn = document.getElementById('apexIncludeTestToggle');
    if (toggleTestBtn) {
      toggleTestBtn.addEventListener('change', () => {
        includeTestUsers = Boolean(toggleTestBtn.checked);
        renderDashboard();
      });
    }

    // 2027 Scenario Presets
    document.querySelectorAll('[data-apex-scenario]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-apex-scenario');
        const preset = PROJ_PRESETS[key];
        if (!preset) return;
        projScenario = key;
        projParams.monthlyGrowthPct = preset.monthlyGrowthPct;
        projParams.adsPerDau = preset.adsPerDau;
        projParams.ecpmUsd = preset.ecpmUsd;
        projParams.iapConvPct = preset.iapConvPct;
        projParams.avgIapUsd = preset.avgIapUsd;
        projParams.dauMauRatio = preset.dauMauRatio;

        const setIn = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
        setIn('apexProjGrowthPct', preset.monthlyGrowthPct);
        setIn('apexProjAdsPerDau', preset.adsPerDau);
        setIn('apexProjEcpm', preset.ecpmUsd);
        setIn('apexProjIapConv', preset.iapConvPct);
        setIn('apexProjAvgIap', preset.avgIapUsd);
        render2027ProjectionSection();
      });
    });

    // Projection live inputs
    const bindProjInput = (id, prop, flagProp) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        projParams[prop] = Math.max(0, Number(el.value) || 0);
        if (flagProp) projParams[flagProp] = true;
        projScenario = 'custom';
        render2027ProjectionSection();
      });
    };
    bindProjInput('apexProjStartMau', 'startMau', 'userEditedStartMau');
    bindProjInput('apexProjGrowthPct', 'monthlyGrowthPct');
    bindProjInput('apexProjAdsPerDau', 'adsPerDau');
    bindProjInput('apexProjEcpm', 'ecpmUsd', 'userEditedEcpm');
    bindProjInput('apexProjIapConv', 'iapConvPct');
    bindProjInput('apexProjAvgIap', 'avgIapUsd');

    // User filters & search
    document.querySelectorAll('[data-apex-user-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        userFilter = btn.getAttribute('data-apex-user-filter') || 'all';
        document.querySelectorAll('[data-apex-user-filter]').forEach((b) =>
          b.classList.toggle('active', b.getAttribute('data-apex-user-filter') === userFilter)
        );
        renderUsersOrOrdersTable();
      });
    });

    const searchInp = document.getElementById('apexUserSearchInput');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        userSearch = searchInp.value || '';
        renderUsersOrOrdersTable();
      });
    }

    on('apexSubTabUsers', 'click', () => {
      activeSubView = 'users';
      renderUsersOrOrdersTable();
    });
    on('apexSubTabOrders', 'click', () => {
      activeSubView = 'orders';
      renderUsersOrOrdersTable();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    render2027ProjectionSection();
    // Lightweight initial fetch after owner session check so sidebar badge populates automatically
    setTimeout(() => {
      if (getOwnerCreds()) syncDashboard(false);
    }, 650);
  });

  window.RetroApexHub = {
    sync: syncDashboard,
    syncLiveApis: syncLiveGoogleApis,
    openConnectModal,
  };
})();
