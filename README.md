<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#0b1018">
  <title>Subject & Status Manager</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="app-shell">
    <header class="topbar">
      <a class="brand" href="#subjects" aria-label="Subject Manager home">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span><strong>FIELDNOTES</strong><small>SUBJECT MANAGER</small></span>
      </a>
      <div class="topbar-right"><span class="local-indicator"><i></i> SAVED LOCALLY</span><span class="version-tag">CAMPAIGN TOOLKIT</span></div>
    </header>
    <div class="layout">
      <aside class="sidebar">
        <div class="side-label">WORKSPACE</div>
        <nav class="primary-nav" aria-label="Main navigation">
          <button class="nav-link active" data-view="subjects"><span class="nav-icon">◈</span><span>Subjects</span><span class="nav-count" id="subjectCount">0</span></button>
          <button class="nav-link" data-view="effects"><span class="nav-icon">✳</span><span>Effect library</span><span class="nav-count" id="effectCount">0</span></button>
          <button class="nav-link" data-view="sets"><span class="nav-icon">▦</span><span>Sets & turns</span></button>
        </nav>
        <div class="sidebar-bottom"><div class="sidebar-rule"></div><div class="sidebar-foot-icon">⌘</div><div><strong>LOCAL CAMPAIGN</strong><small>Your data stays on this PC.</small></div></div>
      </aside>
      <main id="mainContent" class="main-content" tabindex="-1"></main>
    </div>
  </div>
  <div id="modalLayer"></div>
  <div id="toast" role="status" aria-live="polite"></div>
  <script src="app.js"></script>
</body>
</html>
