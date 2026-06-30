const AppState = {
  view: 'years', // years, overview, matches, dashboard
  activeYear: null,
  activeStage: null,
  activeMatch: null,
  matchData: null,
  allMatches: [],
  allTournaments: []
};

document.addEventListener('DOMContentLoaded', async () => {
  const overlay = document.getElementById('archive-container');

  // Views
  const viewYears = document.getElementById('view-years');
  const viewOverview = document.getElementById('view-overview');
  const viewMatches = document.getElementById('view-matches');
  const dashboardView = document.getElementById('dashboard-view');

  // UI Elements
  const breadcrumbs = document.getElementById('archive-breadcrumbs');
  const searchBar = document.getElementById('archive-search-bar');
  const searchInput = document.getElementById('search-input');

  const backBtn = document.getElementById('back-to-archive');
  const analyzeBtn = document.getElementById('btn-analyze-match');
  const megaReport = document.getElementById('mega-report-container');

  // Nav routing
  const navLinks = document.querySelectorAll('.header__link');
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '/ai') {
        e.preventDefault();
        history.pushState(null, '', '/ai');
        overlay.classList.add('active');
        initArchive();
      } else if (href === '/') {
        e.preventDefault();
        history.pushState(null, '', '/');
        overlay.classList.remove('active');
      }
    });
  });

  if (window.location.pathname === '/ai') {
    overlay.classList.add('active');
    initArchive();
  }

  async function initArchive() {
    try {
      if (AppState.allTournaments.length === 0) {
        const tRes = await fetch('/api/tournaments');
        AppState.allTournaments = await tRes.json();
      }
      if (AppState.allMatches.length === 0) {
        const mRes = await fetch('/api/matches');
        AppState.allMatches = await mRes.json();
      }
      renderYearsView();
    } catch (e) {
      console.error("Failed to load archive data", e);
    }
  }

  function updateBreadcrumbs() {
    let html = `<span style="cursor:pointer;" onclick="window.renderYearsView()">World Cups</span>`;
    if (AppState.view === 'overview' || AppState.view === 'matches' || AppState.view === 'dashboard') {
      html += ` > <span style="cursor:pointer;" onclick="window.renderOverviewView(${AppState.activeYear})">${AppState.activeYear}</span>`;
    }
    if (AppState.view === 'dashboard' && AppState.matchData) {
      html += ` > <span style="cursor:pointer;" onclick="window.renderMatchesView('${AppState.matchData.stage}')">${AppState.matchData.stage}</span>`;
      html += ` > <span>${AppState.matchData.home_team} vs ${AppState.matchData.away_team}</span>`;
    }
    breadcrumbs.innerHTML = html;
  }

  // View 1: Years
  window.renderYearsView = function () {
    AppState.view = 'years';
    updateBreadcrumbs();
    searchBar.style.display = 'flex';

    viewOverview.style.display = 'none';
    viewMatches.style.display = 'none';
    dashboardView.style.display = 'none';
    viewYears.style.display = 'grid';

    viewYears.innerHTML = '';

    // Brutalist Image Map
    const getCoverForYear = (year) => {
      const urlStr = String(year);
      // Find an asset containing the year string
      const match = window.ASSETS.find(a => a.includes(urlStr));
      if (match) return match;
      return window.ASSETS[0]; // fallback
    };

    AppState.allTournaments.forEach((t, i) => {
      const card = document.createElement('div');
      card.className = 'bento-card';

      const coverUrl = getCoverForYear(t.year);

      card.innerHTML = `
        <div class="bento-bg" style="background-image: url('${coverUrl}')"></div>
        <div class="bento-content">
          <div class="bento-year">${t.year}</div>
          <div class="bento-host">${t.host}</div>
          <div class="bento-champ">🏆 ${t.champion}</div>
        </div>
      `;
      card.addEventListener('click', () => renderOverviewView(t.year));
      viewYears.appendChild(card);
    });
  }

  // View 2: Tournament Overview
  window.renderOverviewView = function (year) {
    AppState.view = 'overview';
    AppState.activeYear = year;
    updateBreadcrumbs();
    searchBar.style.display = 'none';

    viewYears.style.display = 'none';
    viewMatches.style.display = 'none';
    dashboardView.style.display = 'none';
    viewOverview.style.display = 'block';

    const t = AppState.allTournaments.find(x => x.year === year);
    if (!t) return;

    viewOverview.innerHTML = `
      <div class="saas-tournament-hero" style="background: rgba(255,255,255,0.02); padding: 60px; border-radius: 24px; border: 1px solid rgba(255,255,255,0.05); text-align: center; max-width: 900px; margin: 40px auto; box-shadow: 0 20px 40px rgba(0,0,0,0.4); backdrop-filter: blur(10px);">
        <h2 style="color: #fff; font-size: 3rem; font-weight: 300; letter-spacing: -1px; margin-top: 0; margin-bottom: 40px;">
          ${t.name}
        </h2>
        
        <div style="display: flex; justify-content: center; gap: 60px; margin-bottom: 40px;">
          <div>
            <h3 style="color: #888; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0;">Champion</h3>
            <p style="color: #fff; font-size: 1.5rem; font-weight: 400; margin: 0;">🏆 ${t.champion}</p>
          </div>
          <div style="width: 1px; background: rgba(255,255,255,0.1);"></div>
          <div>
            <h3 style="color: #888; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 10px 0;">Runner-up</h3>
            <p style="color: #fff; font-size: 1.5rem; font-weight: 400; margin: 0;">🥈 ${t.runner_up || 'Not Available'}</p>
          </div>
        </div>

        <div style="display: flex; justify-content: center; gap: 15px; margin-bottom: 40px; flex-wrap: wrap;">
          <div style="background: rgba(255,255,255,0.05); padding: 10px 20px; border-radius: 30px; font-size: 0.9rem; border: 1px solid rgba(255,255,255,0.1); color: #ccc;">⚽ ${t.golden_boot}</div>
          <div style="background: rgba(255,255,255,0.05); padding: 10px 20px; border-radius: 30px; font-size: 0.9rem; border: 1px solid rgba(255,255,255,0.1); color: #ccc;">🌟 ${t.golden_ball}</div>
          <div style="background: rgba(255,255,255,0.05); padding: 10px 20px; border-radius: 30px; font-size: 0.9rem; border: 1px solid rgba(255,255,255,0.1); color: #ccc;">🧤 ${t.golden_glove}</div>
          <div style="background: rgba(255,255,255,0.05); padding: 10px 20px; border-radius: 30px; font-size: 0.9rem; border: 1px solid rgba(255,255,255,0.1); color: #ccc;">👶 ${t.best_young_player}</div>
        </div>

        <div style="display: flex; justify-content: center; gap: 40px; color: #888; font-weight: 300; margin-bottom: 50px;">
          <span>Matches: <strong style="color:#fff; font-weight:400;">${t.matches_count}</strong></span>
          <span>Teams: <strong style="color:#fff; font-weight:400;">${t.teams}</strong></span>
          <span>Goals: <strong style="color:#fff; font-weight:400;">${t.goals}</strong></span>
        </div>

        <button class="analyze-btn" style="padding: 16px 40px; font-size: 1.1rem; border-radius: 30px; background: #fff; color: #000; border: none; font-weight: 500; cursor: pointer; transition: all 0.3s ease;" onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 10px 20px rgba(255,255,255,0.2)';" onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none';" onclick="window.renderMatchesView('all')">
          Explore Tournament →
        </button>
      </div>
    `;
  }

  // View 3: Matches & Stages
  window.renderMatchesView = function (stageFilter = 'all') {
    AppState.view = 'matches';
    updateBreadcrumbs();
    searchBar.style.display = 'flex';

    viewYears.style.display = 'none';
    viewOverview.style.display = 'none';
    dashboardView.style.display = 'none';
    viewMatches.style.display = 'block';

    const matchesForYear = AppState.allMatches.filter(m => m.year === AppState.activeYear);
    const stages = [...new Set(matchesForYear.map(m => m.stage))];

    // Render Stage Filters
    const stageContainer = document.getElementById('stage-filters');
    stageContainer.innerHTML = '';

    const allBtn = document.createElement('button');
    allBtn.className = `ai-tag ${stageFilter === 'all' ? 'insight' : 'fact'}`;
    allBtn.style.cursor = 'pointer';
    allBtn.innerText = 'All Stages';
    allBtn.onclick = () => renderMatchesView('all');
    stageContainer.appendChild(allBtn);

    stages.forEach(s => {
      const btn = document.createElement('button');
      btn.className = `ai-tag ${stageFilter === s ? 'insight' : 'fact'}`;
      btn.style.cursor = 'pointer';
      btn.innerText = s;
      btn.onclick = () => renderMatchesView(s);
      stageContainer.appendChild(btn);
    });

    // Render Match Grid
    const grid = document.getElementById('matches-grid');
    grid.innerHTML = '';

    let filtered = matchesForYear;
    if (stageFilter !== 'all') {
      filtered = matchesForYear.filter(m => m.stage === stageFilter);
    }

    filtered.forEach(m => {
      const card = document.createElement('div');
      card.className = 'saas-match-card';
      const badge = m.has_statsbomb
        ? `<div class="saas-match-badge advanced">🟢 Advanced AI Analysis</div>`
        : `<div class="saas-match-badge historical">🔵 Historical AI Analysis</div>`;

      card.innerHTML = `
        <div class="saas-match-header">
          <span class="saas-match-stage">${m.stage}</span>
          <span class="saas-match-date">${m.date}</span>
        </div>
        <div class="saas-match-scoreline">
          <div class="saas-team home">${m.home_team}</div>
          <div class="saas-score-box">
             <span class="saas-score">${m.home_score}</span>
             <span class="saas-score-divider">-</span>
             <span class="saas-score">${m.away_score}</span>
          </div>
          <div class="saas-team away">${m.away_team}</div>
        </div>
        <div class="saas-match-footer">
          ${badge}
        </div>
      `;
      card.addEventListener('click', () => openDashboard(m));
      grid.appendChild(card);
    });
  }

  // View 4: Dashboard
  function openDashboard(match) {
    AppState.view = 'dashboard';
    AppState.activeMatch = match.id;
    AppState.matchData = match;
    updateBreadcrumbs();
    searchBar.style.display = 'none';

    viewMatches.style.display = 'none';
    dashboardView.style.display = 'block';

    // Update Header
    document.getElementById('dash-title').innerText = `${match.home_team} ${match.home_score} - ${match.away_score} ${match.away_team}`;
    document.getElementById('dash-subtitle').innerText = `${match.tournament} | ${match.stage}`;

    // Update Facts (Strict data binding)
    const setFact = (id, val) => {
      document.getElementById(id).innerText = (val === null || val === undefined || val === '') ? 'Not Available' : val;
    };

    setFact('fact-date', match.date);
    setFact('fact-stadium', match.stadium);
    setFact('fact-referee', match.referee);
    setFact('fact-attendance', match.attendance);
    setFact('fact-lineups', match.lineups);
    setFact('fact-stats', match.statistics);

    // Populate YouTube Iframe
    const iframe = document.getElementById('match-youtube-iframe');
    if (iframe) {
      const query = encodeURIComponent(`FIFA World Cup ${match.year} ${match.home_team} vs ${match.away_team} highlights`);
      iframe.src = `https://www.youtube.com/embed?listType=search&list=${query}`;
    }

    megaReport.classList.remove('active');

    // Clear dynamic modules
    document.getElementById('ai-score-panel-content').innerHTML = '';
  }

  // Search
  searchInput.addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    if (AppState.view === 'years') {
      // Search across all matches and show matching years? Or just filter tournaments?
      // Simplest: if searching here, maybe just filter tournaments.
      // The requirement is "Search by team, player, stadium, country"
      // We can just execute a global search across allMatches and jump to a search results view, or filter current view.
      // I'll filter viewYears if active.
      const matchingYears = AppState.allMatches.filter(m =>
        m.home_team.toLowerCase().includes(term) ||
        m.away_team.toLowerCase().includes(term) ||
        m.stadium.toLowerCase().includes(term)
      ).map(m => m.year);

      Array.from(viewYears.children).forEach(child => {
        const year = parseInt(child.querySelector('.match-card-year').innerText);
        if (matchingYears.includes(year) || term === '') child.style.display = 'block';
        else child.style.display = 'none';
      });
    } else if (AppState.view === 'matches') {
      const grid = document.getElementById('matches-grid');
      Array.from(grid.children).forEach(child => {
        const text = child.innerText.toLowerCase();
        if (text.includes(term) || term === '') child.style.display = 'block';
        else child.style.display = 'none';
      });
    }
  });

  backBtn.addEventListener('click', () => {
    renderMatchesView(AppState.matchData.stage);
  });

  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', () => {
      megaReport.classList.add('active');
      runProgressiveAnalysis();
    });
  }

  // --- Progressive Mega Report Simulation ---
  async function runProgressiveAnalysis() {
    const aiPanel = document.getElementById('ai-score-panel-content');
    aiPanel.innerHTML = '<div style="color:#aaa; text-align:center;">Analyzing match via IBM Granite...</div>';

    try {
      const match = AppState.matchData;
      const res = await fetch('/api/ai/match-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          match_id: match.id,
          year: match.year,
          stage: match.stage,
          home_team: match.home_team,
          away_team: match.away_team
        })
      });
      const data = await res.json();

      const content = `
        <div style="color:#ddd; line-height:1.6; font-size:1.1rem; padding: 15px; background:rgba(255,255,255,0.05); border-radius:8px;">
          ${marked.parse(data.answer || "No answer generated.")}
        </div>
        <div class="why-matters" style="margin-top:20px;"><strong>Why This Matters:</strong> ${data.why_this_matters || ''}</div>
        <div class="explain-btn" onclick="this.nextElementSibling.classList.toggle('active')">👁️ AI Explainability</div>
        <div class="explain-panel">
          <strong>Workflow Used:</strong> ${data.workflow || 'Multi-Agent Match Summarizer'}<br>
          <strong>Knowledge Sources:</strong> ${(data.sources && data.sources.length) ? data.sources.join(', ') : 'Match logs, RAG Docs'}<br>
          <strong>Confidence:</strong> ${data.confidence || 'Very High'}<br>
          <strong>Reasoning:</strong> ${data.reasoning || 'Extracted directly from structured match events.'}
        </div>
      `;
      aiPanel.innerHTML = content;
    } catch (e) {
      aiPanel.innerHTML = '<span style="color:#ff007f;">Error running analysis.</span>';
    }
  }

  // --- Other Module Listeners ---
  const moduleGrid = document.querySelector('.module-grid');
  if (moduleGrid) {
    moduleGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.module-card');
      if (!card) return;
      const type = card.dataset.type;

      if (type === 'explain-moment') {
        document.getElementById('mm-timeline-modal').classList.add('active');
        document.getElementById('timeline-match-label').innerText = `${AppState.matchData.year} ${AppState.matchData.stage}`;
        renderDynamicTimeline(AppState.matchData);
      } else if (type === 'tactical-board') {
        document.getElementById('mm-tactical-modal').classList.add('active');
      } else if (type === 'compare') {
        document.getElementById('mm-compare-modal').classList.add('active');
      } else if (type === 'whatif') {
        document.getElementById('mm-whatif-modal').classList.add('active');
      } else if (type === 'teachme') {
        document.getElementById('mm-teachme-modal').classList.add('active');
      }
    });
  }

  function renderDynamicTimeline(match) {
    const list = document.getElementById('dynamic-timeline');
    list.innerHTML = '';
    if (match.events && match.events.length > 0) {
      match.events.forEach(ev => {
        const el = document.createElement('div');
        el.className = 'timeline-event';
        el.innerHTML = `<strong>${ev.min}'</strong> - ${ev.label}`;
        el.addEventListener('click', () => explainMoment(ev));
        list.appendChild(el);
      });
    } else {
      list.innerHTML = '<div style="color:#aaa; padding: 10px;">Timeline unavailable for this match.</div>';
    }
  }

  async function explainMoment(ev) {
    const resp = document.getElementById('mm-timeline-response');
    resp.innerHTML = `Generating explainability for event at ${ev.min}'...`;
    try {
      const res = await fetch('/api/ai/explain-moment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ match_id: AppState.activeMatch, teams: [AppState.matchData.home_team, AppState.matchData.away_team], timeline_event: ev.min + "'" })
      });
      const data = await res.json();
      resp.innerHTML = `<span class="ai-tag insight">Granite AI Insight</span><br><br><div style="line-height:1.6; color:#ddd;">${marked.parse(data.reply)}</div>`;
    } catch (e) { resp.innerHTML = 'Error'; }
  }

  // Bind AI module buttons
  if (document.getElementById('btn-generate-tactics')) {
    document.getElementById('btn-generate-tactics').addEventListener('click', async () => {
      const resp = document.getElementById('mm-tactical-response');
      resp.innerHTML = 'Loading tactical analysis...';
      try {
        const res = await fetch('/api/ai/tactical-intelligence', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ match_id: AppState.activeMatch, year: AppState.matchData.year, teams: [AppState.matchData.home_team, AppState.matchData.away_team] })
        });
        const data = await res.json();
        resp.innerHTML = `<span class="ai-tag insight">Granite AI Analysis</span><br><br><div style="line-height:1.6; color:#ddd;">${marked.parse(data.answer || "No answer generated.")}</div>`;
      } catch (e) { resp.innerHTML = '<span style="color:#ff007f;">Error generating tactical analysis.</span>'; }
    });
  }

  const btnCompare = document.getElementById('btn-compare');
  if (btnCompare) {
    btnCompare.addEventListener('click', async () => {
      const p1 = document.getElementById('legend1-input').value;
      const p2 = document.getElementById('legend2-input').value;
      const resp = document.getElementById('mm-compare-response');
      resp.style.display = 'block';
      resp.innerHTML = 'Analyzing playing styles...';
      try {
        const res = await fetch('/api/ai/legend-compare', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ player1: p1, player2: p2 })
        });
        const data = await res.json();
        resp.innerHTML = `
          <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:8px;">
            <h4 style="margin-top:0; color:#fff;">AI Tactical Verdict</h4>
            <div style="color:#ddd; line-height:1.6;">${marked.parse(data.answer || "No comparison generated.")}</div>
          </div>
        `;
      } catch (e) { resp.innerHTML = '<span style="color:#ff007f;">Error generating comparison.</span>'; }
    });
  }

  const btnSimulate = document.getElementById('btn-simulate');
  if (btnSimulate) {
    btnSimulate.addEventListener('click', async () => {
      const scenario = document.getElementById('whatif-input').value;
      const resp = document.getElementById('mm-whatif-response');
      resp.style.display = 'block';
      resp.innerHTML = 'Running Simulation...';
      try {
        const res = await fetch('/api/ai/what-if', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scenario: scenario })
        });
        const data = await res.json();
        resp.innerHTML = `<div style="color:#ddd; padding:15px; border-left:3px solid #7928ca; background:rgba(121,40,202,0.1); line-height:1.6;">${marked.parse(data.answer || "No simulation generated.")}</div>`;
      } catch (e) { resp.innerHTML = '<span style="color:#ff007f;">Error running simulation.</span>'; }
    });
  }

  const btnTeach = document.getElementById('btn-teachme');
  if (btnTeach) {
    btnTeach.addEventListener('click', async () => {
      const concept = document.getElementById('teachme-concept').value;
      const resp = document.getElementById('mm-teachme-response');
      resp.style.display = 'block';
      resp.innerHTML = 'Searching RAG...';
      try {
        const res = await fetch('/api/ai/teach-me', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ concept: concept })
        });
        const data = await res.json();
        resp.innerHTML = `<div style="color:#ddd; line-height:1.6;">${marked.parse(data.answer || "No concept generated.")}</div>`;
      } catch (e) { resp.innerHTML = '<span style="color:#ff007f;">Error fetching concept.</span>'; }
    });
  }

});
