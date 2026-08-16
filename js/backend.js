/* ============================================================
   backend.js
   ------------------------------------------------------------
   Acts as the "server" for the Guardian Console. There is no
   network call here on purpose — this app is meant to run
   entirely on the student's device, so every "request" is an
   async function that reads/writes localStorage and resolves
   after a short simulated delay, the way a real fetch() to an
   API would. app.js (the frontend) never touches localStorage
   directly — it only ever talks to window.GuardianBackend.
   ============================================================ */

const GuardianBackend = (() => {

  const DB_KEY = "guardianConsoleDB_v1";
  const LATENCY = 220; // ms — simulated network round-trip

  /* ---------- default data model ---------- */
  function freshDB(){
    return {
      session: null,                 // { username, email, password }
      profile: null,                 // { name, grade }
      passwordScans: [],              // [{ password_masked, score, verdict, ts }]
      quiz: { attempts: [], lastScore: null },
      screenTime: {},                 // { 'YYYY-MM-DD': { Activity: hours } }
      reports: [],                    // [{ id, type, details, status, ts }]
      activityLog: [],                // [{ text, ts }]
      badges: []                      // ['first-scan', 'quiz-ace', ...]
    };
  }

  function load(){
    try{
      const raw = localStorage.getItem(DB_KEY);
      if(!raw) return freshDB();
      const parsed = JSON.parse(raw);
      return { ...freshDB(), ...parsed };
    }catch(e){
      console.warn("GuardianBackend: corrupt store, resetting", e);
      return freshDB();
    }
  }

  function save(db){
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function todayKey(){
    return new Date().toISOString().slice(0,10);
  }

  function pushLog(db, text){
    db.activityLog.unshift({ text, ts: Date.now() });
    db.activityLog = db.activityLog.slice(0, 25);
  }

  function awardBadge(db, id){
    if(!db.badges.includes(id)) db.badges.push(id);
  }

  /* wraps a synchronous handler in a Promise + fake latency,
     so every call in app.js reads like a real API request */
  function request(handler){
    return new Promise((resolve) => {
      setTimeout(() => {
        const db = load();
        const result = handler(db);
        save(db);
        resolve(result);
      }, LATENCY);
    });
  }

  /* ============================================================
     PROFILE
     ============================================================ */
  function getProfile(){
    return request(db => db.profile);
  }

  function saveProfile(profile){
    return request(db => {
      db.profile = profile;
      pushLog(db, `Profile set up for ${profile.name}`);
      return db.profile;
    });
  }

  function getAuthSession(){
    return request(db => db.session);
  }

  function loginUser({ username, email, password }){
    return request(db => {
      const safeUsername = String(username || '').trim();
      const safeEmail = String(email || '').trim();
      const safePassword = String(password || '').trim();

      if(!safeUsername || !safeEmail || !safePassword){
        throw new Error('Username, email, and password are required.');
      }

      db.session = { username: safeUsername, email: safeEmail, password: safePassword };
      if(!db.profile){
        db.profile = { name: safeUsername, grade: 'Student' };
      }
      pushLog(db, `User signed in as ${safeUsername}`);
      return db.session;
    });
  }

  function logoutUser(){
    return request(db => {
      db.session = null;
      return true;
    });
  }

  /* ============================================================
     PASSWORD SCAN
     ------------------------------------------------------------
     Simple, transparent heuristic scorer (length + character
     classes + a small common-password blocklist). This is a
     teaching tool, not a production password validator.
     ============================================================ */
  const COMMON_PASSWORDS = [
    "password","123456","123456789","qwerty","letmein","iloveyou",
    "admin","welcome","monkey","football","abc123","passw0rd","000000"
  ];

  function analyzePassword(pw){
    const checks = {
      length12: pw.length >= 12,
      length8:  pw.length >= 8,
      upper:    /[A-Z]/.test(pw),
      lower:    /[a-z]/.test(pw),
      number:   /[0-9]/.test(pw),
      symbol:   /[^A-Za-z0-9]/.test(pw),
      notCommon: !COMMON_PASSWORDS.includes(pw.toLowerCase()),
      noRepeat: !/(.)\1\1/.test(pw)
    };

    let score = 0;
    if(checks.length8) score += 15;
    if(checks.length12) score += 20;
    if(checks.upper) score += 15;
    if(checks.lower) score += 10;
    if(checks.number) score += 15;
    if(checks.symbol) score += 15;
    if(checks.notCommon) score += 5;
    if(checks.noRepeat) score += 5;
    if(!checks.notCommon) score = Math.min(score, 20); // hard cap for known-bad passwords
    score = Math.max(0, Math.min(100, score));

    let verdict = "Weak";
    if(score >= 80) verdict = "Strong";
    else if(score >= 55) verdict = "Fair";
    else if(score >= 30) verdict = "Weak";
    else verdict = "Very weak";

    return { score, verdict, checks };
  }

  function scanPassword(pw){
    return request(db => {
      const analysis = analyzePassword(pw);
      db.passwordScans.unshift({
        password_masked: pw.length ? "•".repeat(Math.min(pw.length, 16)) : "",
        score: analysis.score,
        verdict: analysis.verdict,
        ts: Date.now()
      });
      db.passwordScans = db.passwordScans.slice(0, 8);
      pushLog(db, `Password scan → ${analysis.verdict} (${analysis.score}/100)`);
      if(db.passwordScans.length === 1) awardBadge(db, "first-scan");
      if(analysis.score >= 80) awardBadge(db, "strong-password");
      return { analysis, history: db.passwordScans };
    });
  }

  function getPasswordHistory(){
    return request(db => db.passwordScans);
  }

  /* ============================================================
     PHISHING DRILL (quiz)
     ============================================================ */
  const QUIZ_BANK = [
    {
      id: "q1",
      from: "prize-notify@schoo1-rewards.com",
      body: "Congratulations! You've been selected for a $50 gift card. Click here within 30 minutes and enter your school login to claim it before it expires.",
      isPhishing: true,
      explain: "Urgency, a lookalike domain (schoo1 with a digit), and a request for your school login are classic phishing signals."
    },
    {
      id: "q2",
      from: "no-reply@classroom.google.com",
      body: "Your teacher Ms. Alvarez posted a new assignment: 'Chapter 5 Reading Response', due Friday.",
      isPhishing: false,
      explain: "This is a routine notification from a real classroom platform with no urgency, links to click, or credentials requested."
    },
    {
      id: "q3",
      from: "unknown number",
      body: "hey it's your friend's older cousin, I need help with something private, don't tell your parents, just send me your Instagram password so I can help you fix your account",
      isPhishing: true,
      explain: "Secrecy from trusted adults plus a request for a password is a major red flag, even if the sender claims to be someone you know."
    },
    {
      id: "q4",
      from: "support@steam-community-help.net",
      body: "Your account will be permanently banned in 12 hours unless you verify your identity by logging in at this link and entering your card details.",
      isPhishing: true,
      explain: "A near-lookalike domain, a countdown threat, and a request for payment details together are textbook phishing."
    },
    {
      id: "q5",
      from: "library@yourschool.edu",
      body: "Reminder: 'The Hobbit' is due back on Monday. Reply to this email if you'd like to renew it.",
      isPhishing: false,
      explain: "A low-stakes reminder from a recognizable school domain, with no links or credential requests, is normal correspondence."
    }
  ];

  function getQuizQuestions(){
    return request(() => QUIZ_BANK.map(q => ({ id:q.id, from:q.from, body:q.body })));
  }

  function submitQuizResult(score, total, answers){
    return request(db => {
      db.quiz.attempts.unshift({ score, total, ts: Date.now() });
      db.quiz.attempts = db.quiz.attempts.slice(0, 10);
      db.quiz.lastScore = { score, total };
      pushLog(db, `Phishing drill completed → ${score}/${total}`);
      if(score === total) awardBadge(db, "quiz-ace");
      return db.quiz;
    });
  }

  function getQuizAnswerKey(){
    // used client-side only to grade instantly, kept in "backend" so
    // the frontend never hardcodes correct answers itself
    return request(() => QUIZ_BANK.map(q => ({ id:q.id, isPhishing:q.isPhishing, explain:q.explain })));
  }

  /* ============================================================
     SCREEN TIME
     ============================================================ */
  const HEALTHY_DAILY_CAP = 6; // hours, for the "balance" verdict

  function logScreenTime(activity, hours){
    return request(db => {
      const key = todayKey();
      if(!db.screenTime[key]) db.screenTime[key] = {};
      db.screenTime[key][activity] = (db.screenTime[key][activity] || 0) + hours;
      pushLog(db, `Logged ${hours}h of ${activity}`);
      return db.screenTime[key];
    });
  }

  function getTodayScreenTime(){
    return request(db => db.screenTime[todayKey()] || {});
  }

  /* ============================================================
     INCIDENT REPORTS
     ============================================================ */
  function submitReport(type, details){
    return request(db => {
      const ticket = {
        id: "T-" + Math.random().toString(36).slice(2, 7).toUpperCase(),
        type, details,
        status: "pending",
        ts: Date.now()
      };
      db.reports.unshift(ticket);
      pushLog(db, `Filed report: ${type} (${ticket.id})`);
      awardBadge(db, "spoke-up");
      return ticket;
    }).then(ticket => {
      // simulate a backend review step completing a little later
      setTimeout(() => {
        const db2 = load();
        const found = db2.reports.find(r => r.id === ticket.id);
        if(found){
          found.status = "reviewed";
          pushLog(db2, `${ticket.id} reviewed — resources ready`);
          save(db2);
        }
      }, 2500);
      return ticket;
    });
  }

  function getReports(){
    return request(db => db.reports);
  }

  /* ============================================================
     TIPS LIBRARY
     ============================================================ */
  const TIPS = [
    { cat:"Passwords", title:"Use a passphrase", body:"Four random words strung together (e.g. correct-horse-battery-lamp) beat a short complex password and are easier to remember." },
    { cat:"Passwords", title:"Never reuse passwords", body:"If one site is breached, a reused password lets attackers into every other account you used it on." },
    { cat:"Privacy", title:"Check your privacy settings", body:"Review who can see your posts, location tags, and friend list at least once a term — defaults change often." },
    { cat:"Privacy", title:"Think before you geotag", body:"Posting your location in real time can tell strangers exactly where to find you." },
    { cat:"Social Media", title:"Pause before posting angry", body:"Screenshots last forever. If you're upset, draft it, wait an hour, then decide whether to send." },
    { cat:"Social Media", title:"Verify before you trust", body:"A profile picture and a friendly bio are easy to fake — verify who you're really talking to before sharing anything personal." },
    { cat:"Cyberbullying", title:"Screenshot, don't engage", body:"Save evidence, then report to the platform and a trusted adult instead of arguing back." },
    { cat:"Cyberbullying", title:"You can block and move on", body:"You don't owe anyone a response. Blocking is not losing." },
    { cat:"Screen Time", title:"Set app timers", body:"Built-in phone timers make limits automatic instead of relying on willpower alone." },
    { cat:"Screen Time", title:"Keep devices out of the bedroom at night", body:"Charging your phone outside the bedroom protects both sleep and late-night impulse scrolling." }
  ];

  function getTips(){
    return request(() => TIPS);
  }

  /* ============================================================
     DASHBOARD AGGREGATE
     ============================================================ */
  function getDashboard(){
    return request(db => {
      const today = db.screenTime[todayKey()] || {};
      const screenTotal = Object.values(today).reduce((a,b) => a+b, 0);

      // safety score blends: best password score, quiz accuracy, and reporting engagement
      const bestPw = db.passwordScans.length ? Math.max(...db.passwordScans.map(s => s.score)) : 0;
      const quizAcc = db.quiz.lastScore ? (db.quiz.lastScore.score / db.quiz.lastScore.total) * 100 : 0;
      const reportBonus = db.reports.length ? 10 : 0;
      const balanceBonus = screenTotal > 0 && screenTotal <= HEALTHY_DAILY_CAP ? 10 : 0;

      let score = Math.round(bestPw*0.4 + quizAcc*0.4 + reportBonus + balanceBonus);
      score = Math.max(0, Math.min(100, score));

      return {
        score,
        profile: db.profile,
        quizzesPassed: db.quiz.attempts.filter(a => a.score === a.total).length,
        lastPasswordVerdict: db.passwordScans[0] ? db.passwordScans[0].verdict : null,
        screenToday: Math.round(screenTotal * 10) / 10,
        reportsCount: db.reports.length,
        activityLog: db.activityLog,
        badges: db.badges
      };
    });
  }

  function resetAll(){
    return request(db => {
      Object.assign(db, freshDB());
      return true;
    });
  }

  /* ============================================================
     public API — this is the "backend" surface the frontend calls
     ============================================================ */
  return {
    getProfile, saveProfile,
    getAuthSession, loginUser, logoutUser,
    scanPassword, getPasswordHistory,
    getQuizQuestions, getQuizAnswerKey, submitQuizResult,
    logScreenTime, getTodayScreenTime, HEALTHY_DAILY_CAP,
    submitReport, getReports,
    getTips,
    getDashboard,
    resetAll
  };
})();
