/* ============================================================
   app.js — frontend controller
   Talks exclusively to GuardianBackend (js/backend.js), which
   plays the role of the server. No localStorage calls here.
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

  function setAuthState(isLoggedIn){
    document.body.classList.toggle("is-logged-in", isLoggedIn);
  }

  const VIEW_META = {
    dashboard:  { title:"Dashboard",        sub:"Your live safety status, at a glance." },
    password:   { title:"Password Scan",    sub:"Test a password's strength before you use it anywhere." },
    quiz:       { title:"Phishing Drill",   sub:"Practice spotting scams before they land in your real inbox." },
    screentime: { title:"Screen Balance",   sub:"Log today's activities to see where your time is going." },
    report:     { title:"Report Incident",  sub:"A private space to log something and get pointed to help." },
    tips:       { title:"Field Guide",      sub:"Short, practical digital-safety rules." }
  };

  /* ---------- navigation ---------- */
  const navButtons = document.querySelectorAll(".nav-item");
  navButtons.forEach(btn => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  function switchView(view){
    navButtons.forEach(b => b.classList.toggle("is-active", b.dataset.view === view));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("is-active"));
    document.getElementById(`view-${view}`).classList.add("is-active");
    document.getElementById("viewTitle").textContent = VIEW_META[view].title;
    document.getElementById("viewSubtitle").textContent = VIEW_META[view].sub;
    if(view === "dashboard") refreshDashboard();
    if(view === "password") refreshPasswordHistory();
    if(view === "screentime") refreshScreenTime();
    if(view === "report") refreshReports();
    if(view === "tips") loadTips();
  }

  /* ---------- auth ---------- */
  const loginForm = document.getElementById("loginForm");
  const loginMessage = document.getElementById("loginMessage");

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("loginUsername").value;
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    if(!username.trim() || !email.trim() || !password.trim()){
      loginMessage.textContent = "Please complete all fields to log in.";
      return;
    }

    try{
      await GuardianBackend.loginUser({ username, email, password });
      loginMessage.textContent = "";
      loginForm.reset();
      setAuthState(true);
      await initProfile();
      await refreshDashboard();
      await startQuiz();
      toast(`Welcome back, ${username.trim()}.`);
    }catch(error){
      loginMessage.textContent = error.message || "Unable to log in. Please try again.";
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await GuardianBackend.logoutUser();
    setAuthState(false);
    document.getElementById("loginPassword").value = "";
    loginMessage.textContent = "";
    document.getElementById("loginForm").reset();
    toast("Logged out successfully.");
  });

  /* ---------- toast ---------- */
  let toastTimer;
  function toast(msg){
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  function timeAgo(ts){
    const s = Math.floor((Date.now() - ts) / 1000);
    if(s < 60) return "just now";
    if(s < 3600) return Math.floor(s/60) + "m ago";
    if(s < 86400) return Math.floor(s/3600) + "h ago";
    return Math.floor(s/86400) + "d ago";
  }

  /* ============================================================
     PROFILE
     ============================================================ */
  const profileModal = document.getElementById("profileModal");
  document.getElementById("profileChip").addEventListener("click", () => {
    profileModal.classList.add("is-open");
  });
  document.getElementById("modalSaveBtn").addEventListener("click", async () => {
    const name = document.getElementById("modalName").value.trim();
    const grade = document.getElementById("modalGrade").value.trim();
    if(!name){ toast("Enter a first name to continue."); return; }
    await GuardianBackend.saveProfile({ name, grade: grade || "—" });
    profileModal.classList.remove("is-open");
    applyProfileToChrome({ name, grade });
    toast(`Welcome, ${name}.`);
    refreshDashboard();
  });

  function applyProfileToChrome(profile){
    document.getElementById("avatarInitial").textContent = profile.name[0].toUpperCase();
    document.getElementById("profileName").textContent = profile.name;
    document.getElementById("profileGrade").textContent = profile.grade || "—";
  }

  async function initProfile(){
    const profile = await GuardianBackend.getProfile();
    if(profile){
      applyProfileToChrome(profile);
    }else{
      profileModal.classList.add("is-open");
    }
  }

  /* ============================================================
     RESET
     ============================================================ */
  document.getElementById("resetDataBtn").addEventListener("click", async () => {
    if(!confirm("Clear all locally stored Guardian Console data? This can't be undone.")) return;
    await GuardianBackend.resetAll();
    toast("Local data cleared.");
    document.getElementById("profileName").textContent = "Set up profile";
    document.getElementById("profileGrade").textContent = "Tap to edit";
    document.getElementById("avatarInitial").textContent = "S";
    refreshDashboard();
    profileModal.classList.add("is-open");
  });

  /* ============================================================
     DASHBOARD
     ============================================================ */
  const BRIEFINGS = [
    "A strong password is the single fastest safety upgrade you can make today.",
    "Most scams rely on urgency — messages that pressure you to act in minutes are worth a second look.",
    "Screen balance matters as much as screen limits: mix schoolwork, social, and offline time.",
    "If something online feels off, telling a trusted adult is a strength, not a failure.",
    "Attackers count on reused passwords — a password manager removes that risk entirely."
  ];

  async function refreshDashboard(){
    const data = await GuardianBackend.getDashboard();

    const circumference = 540.4;
    const offset = circumference - (circumference * data.score / 100);
    const progressEl = document.getElementById("shieldProgress");
    progressEl.style.strokeDashoffset = offset;
    progressEl.style.stroke = data.score >= 70 ? "var(--mint)" : data.score >= 40 ? "var(--amber)" : "var(--coral)";
    document.getElementById("shieldScore").textContent = data.score;

    document.getElementById("shieldCaption").textContent =
      data.score === 0 ? "Complete drills below to raise your score." :
      data.score >= 70 ? "Strong overall safety posture. Keep it up." :
      data.score >= 40 ? "Decent start — a few more drills will raise this." :
      "Low score — start with a password scan and the phishing drill.";

    document.getElementById("statQuizzes").textContent = data.quizzesPassed;
    document.getElementById("statPassword").textContent = data.lastPasswordVerdict || "—";
    document.getElementById("statScreenToday").textContent = data.screenToday + "h";
    document.getElementById("statReports").textContent = data.reportsCount;

    const logEl = document.getElementById("activityLog");
    logEl.innerHTML = "";
    if(!data.activityLog.length){
      logEl.innerHTML = `<li class="log-empty">No activity yet — run a scan to begin.</li>`;
    }else{
      data.activityLog.slice(0,8).forEach(item => {
        const li = document.createElement("li");
        li.innerHTML = `<span>${escapeHTML(item.text)}</span><span class="log-time">${timeAgo(item.ts)}</span>`;
        logEl.appendChild(li);
      });
    }

    document.getElementById("briefingText").textContent =
      BRIEFINGS[new Date().getDate() % BRIEFINGS.length];

    const badgeRow = document.getElementById("badgeRow");
    badgeRow.innerHTML = "";
    const BADGE_LABELS = {
      "first-scan":"First password scan",
      "strong-password":"Strong password",
      "quiz-ace":"Perfect phishing drill",
      "spoke-up":"Filed a report"
    };
    data.badges.forEach(b => {
      const span = document.createElement("span");
      span.className = "badge";
      span.textContent = BADGE_LABELS[b] || b;
      badgeRow.appendChild(span);
    });
    if(!data.badges.length){
      badgeRow.innerHTML = `<span class="badge" style="opacity:.55">No badges yet</span>`;
    }
  }

  function escapeHTML(str){
    const d = document.createElement("div");
    d.textContent = str;
    return d.innerHTML;
  }

  /* ============================================================
     PASSWORD SCAN
     ============================================================ */
  const pwInput = document.getElementById("pwInput");
  const pwToggle = document.getElementById("pwToggle");
  pwToggle.addEventListener("click", () => {
    const show = pwInput.type === "password";
    pwInput.type = show ? "text" : "password";
    pwToggle.textContent = show ? "Hide" : "Show";
  });

  document.getElementById("pwScanBtn").addEventListener("click", async () => {
    const val = pwInput.value;
    if(!val){ toast("Type a password to scan first."); return; }
    const btn = document.getElementById("pwScanBtn");
    btn.disabled = true; btn.textContent = "Scanning…";
    const { analysis } = await GuardianBackend.scanPassword(val);
    btn.disabled = false; btn.textContent = "Scan password";
    renderPasswordResult(analysis);
    refreshPasswordHistory();
  });

  function renderPasswordResult(analysis){
    const fill = document.getElementById("pwMeterFill");
    fill.style.width = analysis.score + "%";
    fill.style.background = analysis.score >= 80 ? "var(--mint)" : analysis.score >= 55 ? "var(--cyan)" : analysis.score >= 30 ? "var(--amber)" : "var(--coral)";
    document.getElementById("pwVerdict").textContent = `${analysis.verdict} — ${analysis.score}/100`;

    const items = [
      [analysis.checks.length12, "12+ characters"],
      [analysis.checks.upper, "Contains uppercase letters"],
      [analysis.checks.lower, "Contains lowercase letters"],
      [analysis.checks.number, "Contains a number"],
      [analysis.checks.symbol, "Contains a symbol"],
      [analysis.checks.notCommon, "Not a commonly leaked password"],
      [analysis.checks.noRepeat, "No 3+ repeated characters in a row"]
    ];
    const list = document.getElementById("pwChecklist");
    list.innerHTML = "";
    items.forEach(([pass, label]) => {
      const li = document.createElement("li");
      li.className = pass ? "pass" : "";
      li.innerHTML = `<span class="mark">${pass ? "✓" : "○"}</span> ${label}`;
      list.appendChild(li);
    });
  }

  async function refreshPasswordHistory(){
    const history = await GuardianBackend.getPasswordHistory();
    const el = document.getElementById("pwHistory");
    el.innerHTML = "";
    if(!history.length){
      el.innerHTML = `<li class="log-empty">No scans yet.</li>`;
      return;
    }
    history.forEach(h => {
      const li = document.createElement("li");
      li.innerHTML = `<span>${h.password_masked} — ${h.verdict}</span><span class="log-time">${timeAgo(h.ts)}</span>`;
      el.appendChild(li);
    });
  }

  /* ============================================================
     PHISHING DRILL
     ============================================================ */
  let quizQuestions = [];
  let quizKey = [];
  let quizIndex = 0;
  let quizScore = 0;
  let quizSelected = null;
  let quizAnswered = false;

  async function startQuiz(){
    quizQuestions = await GuardianBackend.getQuizQuestions();
    quizKey = await GuardianBackend.getQuizAnswerKey();
    quizIndex = 0; quizScore = 0;
    renderQuizQuestion();
  }

  function renderQuizQuestion(){
    quizSelected = null; quizAnswered = false;
    const q = quizQuestions[quizIndex];
    const body = document.getElementById("quizBody");
    body.innerHTML = `
      <div class="quiz-scenario">
        <span class="from">FROM: ${escapeHTML(q.from)}</span>
        ${escapeHTML(q.body)}
      </div>
      <div class="quiz-options">
        <button class="quiz-option" data-choice="phish">🚩 This looks suspicious / phishing</button>
        <button class="quiz-option" data-choice="safe">✅ This looks safe</button>
      </div>
      <div class="quiz-feedback" id="quizFeedback"></div>
    `;
    body.querySelectorAll(".quiz-option").forEach(btn => {
      btn.addEventListener("click", () => {
        if(quizAnswered) return;
        quizSelected = btn.dataset.choice;
        body.querySelectorAll(".quiz-option").forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });
    document.getElementById("quizProgress").textContent = `Question ${quizIndex+1} of ${quizQuestions.length}`;
    document.getElementById("quizNextBtn").textContent = "Submit answer";
    document.getElementById("quizNextBtn").disabled = false;
  }

  document.getElementById("quizNextBtn").addEventListener("click", async () => {
    const nextBtn = document.getElementById("quizNextBtn");

    if(!quizAnswered){
      if(!quizSelected){ toast("Pick an answer first."); return; }
      quizAnswered = true;
      const q = quizQuestions[quizIndex];
      const key = quizKey.find(k => k.id === q.id);
      const userSaysPhish = quizSelected === "phish";
      const correct = userSaysPhish === key.isPhishing;
      if(correct) quizScore++;

      const options = document.querySelectorAll(".quiz-option");
      options.forEach(btn => {
        const btnSaysPhish = btn.dataset.choice === "phish";
        if(btnSaysPhish === key.isPhishing) btn.classList.add("correct");
        else if(btn.classList.contains("selected")) btn.classList.add("incorrect");
      });
      document.getElementById("quizFeedback").textContent =
        (correct ? "Correct. " : "Not quite. ") + key.explain;

      nextBtn.textContent = quizIndex < quizQuestions.length - 1 ? "Next question" : "See results";
      return;
    }

    // advance
    if(quizIndex < quizQuestions.length - 1){
      quizIndex++;
      renderQuizQuestion();
    }else{
      await GuardianBackend.submitQuizResult(quizScore, quizQuestions.length);
      renderQuizResult();
    }
  });

  function renderQuizResult(){
    const body = document.getElementById("quizBody");
    body.innerHTML = `
      <div class="quiz-result">
        <div class="big">${quizScore}/${quizQuestions.length}</div>
        <p class="card-desc" style="margin-top:8px;">${
          quizScore === quizQuestions.length
            ? "Perfect run — you caught every scam pattern."
            : "Nice work. Review the explanations above next time to sharpen your eye."
        }</p>
      </div>
    `;
    document.getElementById("quizProgress").textContent = "Drill complete";
    const nextBtn = document.getElementById("quizNextBtn");
    nextBtn.textContent = "Restart drill";
    nextBtn.onclick = () => { nextBtn.onclick = null; startQuiz(); rebindQuizSubmit(); };
  }

  // re-bind the default submit handler after a restart replaces onclick
  function rebindQuizSubmit(){
    const nextBtn = document.getElementById("quizNextBtn");
    nextBtn.onclick = null;
  }

  /* ============================================================
     SCREEN TIME
     ============================================================ */
  document.getElementById("stLogBtn").addEventListener("click", async () => {
    const activity = document.getElementById("stActivity").value;
    const hours = parseFloat(document.getElementById("stHours").value);
    if(!hours || hours <= 0){ toast("Enter a valid number of hours."); return; }
    await GuardianBackend.logScreenTime(activity, hours);
    document.getElementById("stHours").value = "";
    toast(`Logged ${hours}h of ${activity}.`);
    refreshScreenTime();
  });

  async function refreshScreenTime(){
    const today = await GuardianBackend.getTodayScreenTime();
    const chart = document.getElementById("stChart");
    chart.innerHTML = "";
    const entries = Object.entries(today);
    const total = entries.reduce((a,[,h]) => a+h, 0);

    if(!entries.length){
      chart.innerHTML = `<p class="meter-caption">Nothing logged yet today.</p>`;
    }else{
      const max = Math.max(...entries.map(([,h]) => h), 1);
      entries.sort((a,b) => b[1]-a[1]).forEach(([name, hours]) => {
        const pct = Math.min(100, (hours/max)*100);
        const row = document.createElement("div");
        row.className = "bar-row";
        const cls = hours >= 4 ? "over" : hours >= 2.5 ? "warn" : "";
        row.innerHTML = `
          <span class="bar-name">${escapeHTML(name)}</span>
          <span class="bar-track"><span class="bar-fill ${cls}" style="width:${pct}%"></span></span>
          <span class="bar-val">${hours}h</span>
        `;
        chart.appendChild(row);
      });
    }

    const cap = GuardianBackend.HEALTHY_DAILY_CAP;
    const verdict = document.getElementById("stVerdict");
    if(total === 0){
      verdict.textContent = "Log an activity to see your balance.";
    }else if(total <= cap){
      verdict.textContent = `Total: ${total}h — within a healthy daily range.`;
    }else{
      verdict.textContent = `Total: ${total}h — above the ${cap}h reference point. Consider a break.`;
    }
  }

  /* ============================================================
     INCIDENT REPORTS
     ============================================================ */
  document.getElementById("rpSubmitBtn").addEventListener("click", async () => {
    const type = document.getElementById("rpType").value;
    const details = document.getElementById("rpDetails").value.trim();
    if(!details){ toast("Add a short description first."); return; }
    const btn = document.getElementById("rpSubmitBtn");
    btn.disabled = true; btn.textContent = "Submitting…";
    const ticket = await GuardianBackend.submitReport(type, details);
    btn.disabled = false; btn.textContent = "Submit report";
    document.getElementById("rpDetails").value = "";
    document.getElementById("rpStatus").textContent =
      `Filed as ${ticket.id}. Please also tell a trusted adult or teacher.`;
    refreshReports();
    setTimeout(refreshReports, 2700); // pick up the simulated "reviewed" status
  });

  async function refreshReports(){
    const reports = await GuardianBackend.getReports();
    const el = document.getElementById("ticketList");
    el.innerHTML = "";
    if(!reports.length){
      el.innerHTML = `<li class="log-empty">No reports filed.</li>`;
      return;
    }
    reports.forEach(r => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span>${r.id} — ${escapeHTML(r.type)}</span>
        <span class="ticket-status ${r.status}">${r.status}</span>
      `;
      el.appendChild(li);
    });
  }

  /* ============================================================
     FIELD GUIDE / TIPS
     ============================================================ */
  let tipsCache = [];
  let activeCategory = "All";

  async function loadTips(){
    if(!tipsCache.length){
      tipsCache = await GuardianBackend.getTips();
      const cats = ["All", ...new Set(tipsCache.map(t => t.cat))];
      const filterEl = document.getElementById("tipFilter");
      filterEl.innerHTML = "";
      cats.forEach(cat => {
        const chip = document.createElement("button");
        chip.className = "tip-chip" + (cat === activeCategory ? " is-active" : "");
        chip.textContent = cat;
        chip.addEventListener("click", () => {
          activeCategory = cat;
          filterEl.querySelectorAll(".tip-chip").forEach(c => c.classList.remove("is-active"));
          chip.classList.add("is-active");
          renderTips();
        });
        filterEl.appendChild(chip);
      });
    }
    renderTips();
  }

  function renderTips(){
    const grid = document.getElementById("tipGrid");
    grid.innerHTML = "";
    const list = activeCategory === "All" ? tipsCache : tipsCache.filter(t => t.cat === activeCategory);
    list.forEach(t => {
      const card = document.createElement("div");
      card.className = "tip-card";
      card.innerHTML = `
        <span class="tip-cat">${escapeHTML(t.cat)}</span>
        <h3 class="tip-title">${escapeHTML(t.title)}</h3>
        <p class="tip-body">${escapeHTML(t.body)}</p>
      `;
      grid.appendChild(card);
    });
  }

  /* ============================================================
     BOOT
     ============================================================ */
  (async function init(){
    const session = await GuardianBackend.getAuthSession();
    setAuthState(Boolean(session));

    if(!session){
      return;
    }

    await initProfile();
    await refreshDashboard();
    await startQuiz();
  })();

});
