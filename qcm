<!DOCTYPE html>
<html lang="fr" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Centralstud — Espace d'études modulaire</title>

  <!-- Google Fonts : Plus Jakarta Sans (UI) & JetBrains Mono (Badges / Raccourcis) -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS via CDN -->
  <script src="https://cdn.tailwindcss.com"></script>

  <!-- Lucide Icons via CDN -->
  <script src="https://unpkg.com/lucide@latest"></script>

  <!-- Supabase JS v2 SDK officiel via CDN -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

  <!-- Configuration Tailwind & Design Tokens -->
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          },
          colors: {
            nordic: {
              bg: '#070D19',
              bgDeep: '#0B1526',
              accent: '#38BDF8',
              blue: '#3B82F6',
              cyan: '#06B6D4',
            }
          }
        }
      }
    };
  </script>

  <!-- Styles Glassmorphic Nordic / Dark Aurora -->
  <style>
    :root {
      --bg-base: #070D19;
      --bg-deep: #0B1526;
      --glass-bg: rgba(15, 25, 42, 0.58);
      --glass-bg-hover: rgba(22, 35, 58, 0.72);
      --glass-border: rgba(148, 163, 184, 0.14);
      --glass-border-strong: rgba(148, 163, 184, 0.24);
      --glass-highlight: rgba(255, 255, 255, 0.06);
    }

    * {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      min-height: 100%;
      background-color: var(--bg-base);
      color: #E2E8F0;
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }

    .aurora-bg {
      position: fixed;
      inset: 0;
      z-index: -1;
      background: radial-gradient(circle at 12% 10%, rgba(14, 165, 233, 0.13) 0%, transparent 42%),
                  radial-gradient(circle at 86% 18%, rgba(37, 99, 235, 0.14) 0%, transparent 45%),
                  radial-gradient(circle at 50% 92%, rgba(6, 182, 212, 0.08) 0%, transparent 50%),
                  linear-gradient(160deg, #070D19 0%, #0B1526 100%);
      pointer-events: none;
    }

    .glass-panel {
      background: var(--glass-bg);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--glass-border);
      box-shadow:
        inset 0 1px 0 0 var(--glass-highlight),
        0 12px 32px -8px rgba(0, 0, 0, 0.45);
    }

    .glass-card-interactive {
      background: var(--glass-bg);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid var(--glass-border);
      box-shadow: inset 0 1px 0 0 var(--glass-highlight);
      transition: transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
    }

    .glass-card-interactive:hover {
      background: var(--glass-bg-hover);
      border-color: rgba(56, 189, 248, 0.32);
      transform: translateY(-2px);
      box-shadow:
        inset 0 1px 0 0 rgba(255, 255, 255, 0.09),
        0 16px 36px -12px rgba(14, 165, 233, 0.15);
    }

    .btn-primary {
      background: linear-gradient(135deg, #3B82F6 0%, #06B6D4 100%);
      color: #FFFFFF;
      box-shadow: 0 6px 20px -6px rgba(14, 165, 233, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.2);
      transition: filter 0.18s ease, transform 0.15s ease, box-shadow 0.18s ease;
    }
    .btn-primary:hover {
      filter: brightness(1.08);
      box-shadow: 0 8px 24px -6px rgba(14, 165, 233, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.25);
    }
    .btn-primary:active {
      transform: scale(0.985);
    }

    .glass-input {
      background: rgba(7, 13, 25, 0.65);
      border: 1px solid rgba(148, 163, 184, 0.18);
      color: #F8FAFC;
      transition: border-color 0.18s ease, box-shadow 0.18s ease;
    }
    .glass-input:focus {
      outline: none;
      border-color: #38BDF8;
      box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.16);
    }
    .glass-input::placeholder {
      color: #64748B;
    }

    .nav-item-active {
      background: linear-gradient(90deg, rgba(56, 189, 248, 0.16) 0%, rgba(59, 130, 246, 0.06) 100%);
      border: 1px solid rgba(56, 189, 248, 0.26);
      color: #F8FAFC;
      box-shadow: inset 2px 0 0 #38BDF8;
    }

    .fade-in {
      animation: fadeIn 0.24s ease-out forwards;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }

    ::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    ::-webkit-scrollbar-track {
      background: transparent;
    }
    ::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.2);
      border-radius: 9999px;
    }
    ::-webkit-scrollbar-thumb:hover {
      background: rgba(148, 163, 184, 0.35);
    }
  </style>
</head>

<body class="selection:bg-sky-500/30 selection:text-sky-100">
  <!-- Fond ambiant Dark Aurora -->
  <div class="aurora-bg" aria-hidden="true"></div>

  <!-- ===================================================================== -->
  <!-- ÉTAT 1 : PAGE DE CONNEXION SUPABASE & MODE LOCAL-FIRST                -->
  <!-- ===================================================================== -->
  <section id="auth-screen" class="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6">
    <div class="w-full max-w-md fade-in">
      <div class="text-center mb-7">
        <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl btn-primary mb-4">
          <i data-lucide="layers" class="w-6 h-6 text-white"></i>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-white">Centralstud</h1>
        <p class="text-sm text-slate-400 mt-1.5">
          Espace d'études modulaire • Local-First & Sync Cloud
        </p>
      </div>

      <div class="glass-panel rounded-2xl p-6 sm:p-7">
        <div class="flex items-center justify-between gap-2 mb-5 pb-4 border-b border-slate-700/40">
          <div id="auth-supabase-badge" class="inline-flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
            <span>Clés Supabase à configurer</span>
          </div>
          <button
            type="button"
            id="toggle-supabase-config-btn"
            class="text-xs text-sky-400 hover:text-sky-300 font-medium inline-flex items-center gap-1 transition-colors"
          >
            <i data-lucide="settings-2" class="w-3.5 h-3.5"></i>
            Configurer Supabase
          </button>
        </div>

        <div id="auth-supabase-config-panel" class="hidden mb-5 p-4 rounded-xl bg-slate-950/60 border border-slate-700/50 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-300">Configuration Cloud</span>
            <span class="font-mono text-[11px] text-slate-500">localStorage</span>
          </div>
          <div>
            <label for="auth-cfg-url" class="block text-xs text-slate-400 mb-1">SUPABASE_URL</label>
            <input
              id="auth-cfg-url"
              type="url"
              placeholder="https://votre-projet.supabase.co"
              class="glass-input w-full rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div>
            <label for="auth-cfg-key" class="block text-xs text-slate-400 mb-1">SUPABASE_ANON_KEY</label>
            <input
              id="auth-cfg-key"
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              class="glass-input w-full rounded-lg px-3 py-2 text-xs font-mono"
            />
          </div>
          <div class="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              id="auth-cfg-cancel"
              class="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              Fermer
            </button>
            <button
              type="button"
              id="auth-cfg-save"
              class="btn-primary px-3.5 py-1.5 rounded-lg text-xs font-medium"
            >
              Enregistrer les clés
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 p-1 rounded-xl bg-slate-950/55 border border-slate-800/80 mb-5">
          <button
            type="button"
            id="tab-login"
            class="py-2 text-xs sm:text-sm font-medium rounded-lg bg-slate-800/80 text-white shadow-sm transition-all"
          >
            Connexion
          </button>
          <button
            type="button"
            id="tab-signup"
            class="py-2 text-xs sm:text-sm font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all"
          >
            Créer un compte
          </button>
        </div>

        <div id="auth-feedback" class="hidden mb-4 p-3 rounded-xl text-xs leading-relaxed border"></div>

        <form id="auth-form" class="space-y-4">
          <div>
            <label for="auth-email" class="block text-xs font-medium text-slate-300 mb-1.5">Adresse e-mail</label>
            <div class="relative">
              <i data-lucide="mail" class="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
              <input
                id="auth-email"
                type="email"
                required
                autocomplete="email"
                placeholder="nom@exemple.fr"
                class="glass-input w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label for="auth-password" class="block text-xs font-medium text-slate-300 mb-1.5">Mot de passe</label>
            <div class="relative">
              <i data-lucide="lock" class="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"></i>
              <input
                id="auth-password"
                type="password"
                required
                minlength="6"
                autocomplete="current-password"
                placeholder="••••••••"
                class="glass-input w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            id="auth-submit-btn"
            class="btn-primary w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 mt-2"
          >
            <span id="auth-submit-label">Se connecter avec Supabase</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </button>
        </form>

        <div class="relative my-5">
          <div class="absolute inset-0 flex items-center">
            <div class="w-full border-t border-slate-700/50"></div>
          </div>
          <div class="relative flex justify-center text-[11px] uppercase tracking-wider">
            <span class="px-3 bg-[#0C1628] text-slate-500 rounded-full">ou</span>
          </div>
        </div>

        <button
          type="button"
          id="enter-local-btn"
          class="w-full py-2.5 px-4 rounded-xl text-sm font-medium text-slate-200 bg-slate-800/45 hover:bg-slate-800/80 border border-slate-700/60 hover:border-slate-600 transition-all flex items-center justify-center gap-2"
        >
          <i data-lucide="hard-drive" class="w-4 h-4 text-amber-400"></i>
          <span>Continuer en mode Local-First (sans compte)</span>
        </button>
      </div>

      <p class="text-center text-xs text-slate-500 mt-5">
        Architecture évolutive • Vos données locales restent sur votre appareil.
      </p>
    </div>
  </section>

  <!-- ===================================================================== -->
  <!-- ÉTAT 2 : INTERFACE PRINCIPALE MODULAIRE (COQUILLE CENTRALSTUD)        -->
  <!-- ===================================================================== -->
  <div id="app-shell" class="hidden min-h-screen w-full flex">
    <div
      id="mobile-sidebar-backdrop"
      class="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-30 hidden lg:hidden"
    ></div>

    <!-- BARRE LATÉRALE GAUCHE -->
    <aside
      id="sidebar"
      class="fixed lg:sticky top-0 left-0 z-40 h-screen w-72 glass-panel border-y-0 border-l-0 flex flex-col transition-all duration-300 -translate-x-full lg:translate-x-0 shrink-0"
    >
      <div class="h-16 px-4 flex items-center justify-between border-b border-slate-700/40 shrink-0">
        <div class="flex items-center gap-3 overflow-hidden">
          <div class="w-9 h-9 rounded-xl btn-primary flex items-center justify-center shrink-0">
            <i data-lucide="layers" class="w-5 h-5 text-white"></i>
          </div>
          <div class="sidebar-label truncate">
            <div class="text-base font-bold tracking-tight text-white leading-none">Centralstud</div>
            <div class="font-mono text-[10px] text-sky-400/90 mt-1">v0.2 • QCM INTÉGRÉ</div>
          </div>
        </div>

        <button
          type="button"
          id="desktop-collapse-btn"
          title="Replier la barre latérale"
          class="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
        >
          <i data-lucide="panel-left-close" class="w-4 h-4"></i>
        </button>

        <button
          type="button"
          id="mobile-close-btn"
          title="Fermer le menu"
          class="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
        >
          <i data-lucide="x" class="w-4 h-4"></i>
        </button>
      </div>

      <nav class="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div>
          <button
            type="button"
            data-route="overview"
            class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
          >
            <i data-lucide="layout-dashboard" class="w-4 h-4 shrink-0 text-sky-400"></i>
            <span class="sidebar-label truncate">Vue d'ensemble</span>
          </button>
        </div>

        <div>
          <div class="sidebar-label px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Noyau V1
          </div>
          <div class="space-y-1">
            <button
              type="button"
              data-route="exam"
              class="nav-link w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <span class="flex items-center gap-3 min-w-0">
                <i data-lucide="timer" class="w-4 h-4 shrink-0 text-sky-400"></i>
                <span class="sidebar-label truncate">QCM & Examens</span>
              </span>
              <span class="sidebar-label font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">Actif</span>
            </button>
            <button
              type="button"
              data-route="subjects"
              class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <i data-lucide="folder-tree" class="w-4 h-4 shrink-0 text-slate-400"></i>
              <span class="sidebar-label truncate">Matières & Cours</span>
            </button>
            <button
              type="button"
              data-route="fsrs"
              class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <i data-lucide="brain-circuit" class="w-4 h-4 shrink-0 text-slate-400"></i>
              <span class="sidebar-label truncate">Révision FSRS</span>
            </button>
          </div>
        </div>

        <div>
          <div class="sidebar-label px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Avancé V2 / V3
          </div>
          <div class="space-y-1">
            <button
              type="button"
              data-route="analytics"
              class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <i data-lucide="bar-chart-3" class="w-4 h-4 shrink-0 text-slate-400"></i>
              <span class="sidebar-label truncate">Analytique & Planning</span>
            </button>
            <button
              type="button"
              data-route="deepwork"
              class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <i data-lucide="focus" class="w-4 h-4 shrink-0 text-slate-400"></i>
              <span class="sidebar-label truncate">Deep Work</span>
            </button>
            <button
              type="button"
              data-route="ai"
              class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
            >
              <i data-lucide="sparkles" class="w-4 h-4 shrink-0 text-slate-400"></i>
              <span class="sidebar-label truncate">Assistant IA (BYOK)</span>
            </button>
          </div>
        </div>

        <div class="pt-2 border-t border-slate-700/40">
          <button
            type="button"
            data-route="settings"
            class="nav-link w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/50 transition-all"
          >
            <i data-lucide="sliders-horizontal" class="w-4 h-4 shrink-0 text-slate-400"></i>
            <span class="sidebar-label truncate">Paramètres & Cloud</span>
          </button>
        </div>
      </nav>

      <div class="p-3 border-t border-slate-700/40 shrink-0">
        <div class="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-slate-900/50 border border-slate-800/80">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="relative shrink-0">
              <div id="sidebar-avatar" class="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300 font-semibold text-xs flex items-center justify-center">
                LC
              </div>
              <span id="sidebar-status-dot" class="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[#0B1526]"></span>
            </div>
            <div class="sidebar-label min-w-0">
              <div id="sidebar-user-name" class="text-xs font-semibold text-white truncate">Session Locale</div>
              <div id="sidebar-user-sub" class="text-[11px] text-slate-400 truncate">Hors ligne</div>
            </div>
          </div>

          <button
            type="button"
            id="sidebar-auth-action"
            title="Se connecter / Déconnexion"
            class="sidebar-label p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors shrink-0"
          >
            <i data-lucide="log-out" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    </aside>

    <!-- COLONNE PRINCIPALE -->
    <div class="flex-1 flex flex-col min-w-0">
      <header class="sticky top-0 z-20 h-16 glass-panel border-t-0 border-x-0 px-4 sm:px-6 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            id="mobile-menu-btn"
            class="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
            aria-label="Ouvrir le menu"
          >
            <i data-lucide="menu" class="w-5 h-5"></i>
          </button>

          <h2 id="topbar-title" class="text-base sm:text-lg font-semibold text-white truncate">
            Vue d'ensemble
          </h2>
        </div>

        <div class="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            id="open-cmd-btn"
            class="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-700/60 text-slate-400 hover:text-slate-200 text-xs sm:text-sm transition-all"
          >
            <i data-lucide="search" class="w-3.5 h-3.5 text-slate-400"></i>
            <span class="hidden sm:inline">Rechercher...</span>
            <kbd class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">Ctrl+K</kbd>
          </button>

          <button
            type="button"
            id="topbar-sync-badge"
            class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
            title="Synchroniser / Paramètres Cloud"
          >
            <span id="topbar-sync-dot" class="w-2 h-2 rounded-full"></span>
            <span id="topbar-sync-text" class="hidden sm:inline">Mode Local</span>
          </button>
        </div>
      </header>

      <main id="main-content" class="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        <!-- Les vues et modules montés s'affichent ici -->
      </main>
    </div>
  </div>

  <!-- MODALE PALETTE DE COMMANDES (Ctrl + K) -->
  <div
    id="cmd-modal"
    class="fixed inset-0 z-50 hidden items-start justify-center pt-[12vh] px-4 bg-slate-950/75 backdrop-blur-sm"
    role="dialog"
    aria-modal="true"
  >
    <div class="w-full max-w-lg glass-panel rounded-2xl overflow-hidden shadow-2xl border border-slate-700/60 fade-in">
      <div class="flex items-center gap-3 px-4 py-3.5 border-b border-slate-700/50">
        <i data-lucide="search" class="w-4 h-4 text-sky-400 shrink-0"></i>
        <input
          id="cmd-input"
          type="text"
          placeholder="Aller à un module ou une action..."
          class="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <kbd class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">ESC</kbd>
      </div>
      <div id="cmd-list" class="max-h-72 overflow-y-auto p-2 space-y-1"></div>
    </div>
  </div>

  <!-- TOAST DE NOTIFICATION -->
  <div id="toast-container" class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none"></div>

  <!-- CHARGEMENT DU MODULE QCM AUTONOME (placé dans le même dossier que index.html) -->
  <script src="./qcm-module.js"></script>

  <!-- LOGIQUE APPLICATIVE CENTRALSTUD -->
  <script>
    /* =====================================================================
     * 1. CONFIGURATION SUPABASE CENTRALE (Aucune clé codée en dur)
     * ===================================================================== */
    const DEFAULT_SUPABASE_URL = "";
    const DEFAULT_SUPABASE_ANON_KEY = "";

    const STORAGE_KEYS = {
      SUPABASE_URL: 'centralstud_supabase_url',
      SUPABASE_KEY: 'centralstud_supabase_anon_key',
      LOCAL_MODE: 'centralstud_local_mode',
      LAST_ROUTE: 'centralstud_last_route'
    };

    const CLOUD_TABLE = 'centralstud_sync';

    /* =====================================================================
     * 2. REGISTRE DES MODULES (Architecture évolutive V1 -> V2 -> V3)
     * ===================================================================== */
    const MODULES = [
      {
        id: 'overview',
        title: "Vue d'ensemble",
        shortTitle: "Vue d'ensemble",
        layer: 'CORE',
        status: 'Actif',
        icon: 'layout-dashboard',
        description: "Tableau de bord général, état de synchronisation et accès rapide aux modules."
      },
      {
        id: 'exam',
        title: 'QCM & Examens',
        shortTitle: 'QCM & Examens',
        layer: 'V1',
        status: 'Actif',
        icon: 'timer',
        description: "Banques QCM par subdivisions/matières, import JSON, 5 barèmes de notation, chronomètres, statistiques et rapport Gemini (.md)."
      },
      {
        id: 'subjects',
        title: 'Matières & Cours',
        shortTitle: 'Matières & Cours',
        layer: 'V1',
        status: 'À développer',
        icon: 'folder-tree',
        description: "Arborescence hiérarchique Matières > Chapitres, tags, recherche globale et gestion de vos fiches de cours."
      },
      {
        id: 'fsrs',
        title: 'Révision FSRS',
        shortTitle: 'Révision FSRS',
        layer: 'V1',
        status: 'À développer',
        icon: 'brain-circuit',
        description: "Moteur de répétition espacée FSRS dédié aux flashcards recto/verso et au score de confiance métacognitif."
      },
      {
        id: 'analytics',
        title: 'Analytique & Planning',
        shortTitle: 'Analytique & Planning',
        layer: 'V2',
        status: 'À développer',
        icon: 'bar-chart-3',
        description: "Matrice des lacunes (Weakness Matrix), simulateur de note pondérée et rétro-planificateur automatique d'examens."
      },
      {
        id: 'deepwork',
        title: 'Deep Work',
        shortTitle: 'Deep Work',
        layer: 'V2',
        status: 'À développer',
        icon: 'focus',
        description: "Minuteur Pomodoro adaptatif / Flowtime, suivi de concentration, bruits blancs et journal de session automatique."
      },
      {
        id: 'ai',
        title: 'Assistant IA (BYOK)',
        shortTitle: 'Assistant IA',
        layer: 'V3',
        status: 'À développer',
        icon: 'sparkles',
        description: "Connexion à votre propre clé API (Gemini, OpenAI, Claude) pour générer flashcards, QCM et plannings en JSON."
      },
      {
        id: 'settings',
        title: 'Paramètres & Cloud',
        shortTitle: 'Paramètres & Cloud',
        layer: 'CORE',
        status: 'Actif',
        icon: 'sliders-horizontal',
        description: "Configuration de Supabase, synchronisation cloud centrale et gestion du stockage Local-First."
      }
    ];

    /* =====================================================================
     * 3. ÉTAT GLOBAL DE L'APPLICATION
     * ===================================================================== */
    const state = {
      supabaseClient: null,
      user: null,
      isLocalMode: false,
      authTab: 'login',
      currentRoute: 'overview',
      sidebarCollapsed: false,
      syncTimer: null,
      isSyncing: false,
      lastSyncAt: null
    };

    /* =====================================================================
     * 4. UTILITAIRES & SYNCHRONISATION CLOUD CENTRALE (SUPABASE)
     * ===================================================================== */
    function showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const colors = {
        success: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
        error: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
        warning: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
        info: 'bg-sky-500/15 border-sky-500/30 text-sky-200'
      };
      const el = document.createElement('div');
      el.className = `pointer-events-auto glass-panel px-4 py-2.5 rounded-xl border text-xs font-medium shadow-lg fade-in ${colors[type] || colors.info}`;
      el.textContent = message;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s ease';
        setTimeout(() => el.remove(), 260);
      }, 3200);
    }

    function getSupabaseConfig() {
      const url = (localStorage.getItem(STORAGE_KEYS.SUPABASE_URL) || DEFAULT_SUPABASE_URL || '').trim();
      const key = (localStorage.getItem(STORAGE_KEYS.SUPABASE_KEY) || DEFAULT_SUPABASE_ANON_KEY || '').trim();
      return { url, key };
    }

    function initSupabaseClient() {
      const { url, key } = getSupabaseConfig();
      if (url && key && window.supabase && typeof window.supabase.createClient === 'function') {
        try {
          state.supabaseClient = window.supabase.createClient(url, key);
          return true;
        } catch (err) {
          console.error('Erreur initialisation Supabase:', err);
          state.supabaseClient = null;
          return false;
        }
      }
      state.supabaseClient = null;
      return false;
    }

    function getLocalStorageSizeKB() {
      let total = 0;
      for (const key in localStorage) {
        if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
          total += (localStorage[key].length + key.length) * 2;
        }
      }
      return (total / 1024).toFixed(2);
    }

    // Synchronisation centrale (Centralstud <-> Supabase) pour tous les modules branchés
    async function syncCloudNow(silent = false) {
      if (!state.supabaseClient || !state.user) {
        if (!silent) showToast('Connectez-vous à Supabase pour synchroniser vos données.', 'warning');
        return false;
      }
      if (!navigator.onLine) {
        if (!silent) showToast('Hors ligne : vos données restent sauvegardées en local.', 'warning');
        return false;
      }
      if (state.isSyncing) return false;

      state.isSyncing = true;
      updateShellUserUI();

      try {
        // 1. Lire l'état cloud existant
        const { data: remoteRow, error: readErr } = await state.supabaseClient
          .from(CLOUD_TABLE)
          .select('payload, updated_at')
          .eq('user_id', state.user.id)
          .maybeSingle();

        if (readErr) throw readErr;

        // 2. Fusionner les données distantes dans le module QCM s'il est chargé
        let mergedQcm = null;
        if (window.QCMModule) {
          if (remoteRow && remoteRow.payload && remoteRow.payload.qcm) {
            mergedQcm = await window.QCMModule.loadPayload(remoteRow.payload.qcm, { merge: true });
          } else {
            mergedQcm = window.QCMModule.getPayload();
          }
        }

        // 3. Sauvegarder le payload fusionné sur Supabase
        const fullPayload = {
          ...(remoteRow?.payload || {}),
          qcm: mergedQcm,
          app_version: '0.2'
        };

        const { error: upsertErr } = await state.supabaseClient
          .from(CLOUD_TABLE)
          .upsert({
            user_id: state.user.id,
            payload: fullPayload,
            updated_at: new Date().toISOString()
          }, { onConflict: 'user_id' });

        if (upsertErr) throw upsertErr;

        state.lastSyncAt = new Date().toISOString();
        if (!silent) showToast('Synchronisation Supabase réussie !', 'success');
        return true;
      } catch (err) {
        console.warn('Sync Supabase:', err);
        if (!silent) {
          showToast(`Sync cloud impossible : ${err.message || 'vérifiez la table centralstud_sync'}`, 'error');
        }
        return false;
      } finally {
        state.isSyncing = false;
        updateShellUserUI();
      }
    }

    function scheduleCloudSync() {
      if (!state.supabaseClient || !state.user) return;
      clearTimeout(state.syncTimer);
      state.syncTimer = setTimeout(() => { syncCloudNow(true); }, 2000);
    }

    /* =====================================================================
     * 5. GESTION DE L'ÉCRAN D'AUTHENTIFICATION SUPABASE
     * ===================================================================== */
    function updateAuthStatusBadge() {
      const badge = document.getElementById('auth-supabase-badge');
      const { url, key } = getSupabaseConfig();

      if (url && key && state.supabaseClient) {
        badge.className = 'inline-flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span><span>Supabase prêt</span>';
      } else {
        badge.className = 'inline-flex items-center gap-2 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20';
        badge.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span><span>Clés Supabase à configurer</span>';
      }
    }

    function setAuthFeedback(message, type = 'error') {
      const box = document.getElementById('auth-feedback');
      if (!message) {
        box.classList.add('hidden');
        return;
      }
      const styles = {
        error: 'bg-rose-500/10 border-rose-500/25 text-rose-300',
        success: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300',
        info: 'bg-sky-500/10 border-sky-500/25 text-sky-300'
      };
      box.className = `mb-4 p-3 rounded-xl text-xs leading-relaxed border ${styles[type] || styles.info}`;
      box.textContent = message;
      box.classList.remove('hidden');
    }

    function switchAuthTab(tab) {
      state.authTab = tab;
      const tabLogin = document.getElementById('tab-login');
      const tabSignup = document.getElementById('tab-signup');
      const submitLabel = document.getElementById('auth-submit-label');

      if (tab === 'login') {
        tabLogin.className = 'py-2 text-xs sm:text-sm font-medium rounded-lg bg-slate-800/80 text-white shadow-sm transition-all';
        tabSignup.className = 'py-2 text-xs sm:text-sm font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all';
        submitLabel.textContent = 'Se connecter avec Supabase';
      } else {
        tabSignup.className = 'py-2 text-xs sm:text-sm font-medium rounded-lg bg-slate-800/80 text-white shadow-sm transition-all';
        tabLogin.className = 'py-2 text-xs sm:text-sm font-medium rounded-lg text-slate-400 hover:text-slate-200 transition-all';
        submitLabel.textContent = 'Créer mon compte Supabase';
      }
      setAuthFeedback('');
    }

    async function handleAuthSubmit(e) {
      e.preventDefault();
      setAuthFeedback('');

      if (!state.supabaseClient) {
        setAuthFeedback("Veuillez d'abord renseigner votre SUPABASE_URL et SUPABASE_ANON_KEY via le bouton « Configurer Supabase » ci-dessus, ou continuez en mode Local-First.", 'error');
        return;
      }

      const email = document.getElementById('auth-email').value.trim();
      const password = document.getElementById('auth-password').value;
      const btn = document.getElementById('auth-submit-btn');
      const label = document.getElementById('auth-submit-label');
      const originalText = label.textContent;

      btn.disabled = true;
      label.textContent = 'Connexion en cours...';

      try {
        if (state.authTab === 'login') {
          const { data, error } = await state.supabaseClient.auth.signInWithPassword({ email, password });
          if (error) throw error;
          state.user = data.user;
          state.isLocalMode = false;
          localStorage.removeItem(STORAGE_KEYS.LOCAL_MODE);
          await enterApp();
          showToast('Connecté à Supabase avec succès.', 'success');
          syncCloudNow(true);
        } else {
          const { data, error } = await state.supabaseClient.auth.signUp({ email, password });
          if (error) throw error;
          if (data.session && data.user) {
            state.user = data.user;
            state.isLocalMode = false;
            localStorage.removeItem(STORAGE_KEYS.LOCAL_MODE);
            await enterApp();
            showToast('Compte créé et connecté !', 'success');
            syncCloudNow(true);
          } else {
            setAuthFeedback("Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse avant de vous connecter.", 'success');
          }
        }
      } catch (err) {
        setAuthFeedback(err.message || "Une erreur est survenue lors de l'authentification.", 'error');
      } finally {
        btn.disabled = false;
        label.textContent = originalText;
      }
    }

    /* =====================================================================
     * 6. TRANSITION ENTRE ÉCRAN AUTH & INTERFACE PRINCIPALE
     * ===================================================================== */
    function showAuthScreen() {
      if (window.QCMModule) window.QCMModule.unmount();
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('auth-screen').classList.remove('hidden');
      updateAuthStatusBadge();
      lucide.createIcons();
    }

    async function enterApp() {
      document.getElementById('auth-screen').classList.add('hidden');
      document.getElementById('app-shell').classList.remove('hidden');
      updateShellUserUI();
      const savedRoute = localStorage.getItem(STORAGE_KEYS.LAST_ROUTE) || 'overview';
      await navigateTo(savedRoute);
    }

    function updateShellUserUI() {
      const avatar = document.getElementById('sidebar-avatar');
      const statusDot = document.getElementById('sidebar-status-dot');
      const userName = document.getElementById('sidebar-user-name');
      const userSub = document.getElementById('sidebar-user-sub');
      const authActionBtn = document.getElementById('sidebar-auth-action');

      const syncBadge = document.getElementById('topbar-sync-badge');
      const syncDot = document.getElementById('topbar-sync-dot');
      const syncText = document.getElementById('topbar-sync-text');

      if (state.user) {
        const email = state.user.email || 'Utilisateur';
        avatar.textContent = email.substring(0, 2).toUpperCase();
        statusDot.className = 'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#0B1526]';
        userName.textContent = email;
        userSub.textContent = state.isSyncing ? 'Synchronisation...' : 'Sync Supabase active';
        authActionBtn.title = 'Se déconnecter';
        authActionBtn.innerHTML = '<i data-lucide="log-out" class="w-4 h-4"></i>';

        syncBadge.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/20';
        syncDot.className = `w-2 h-2 rounded-full bg-emerald-400 ${state.isSyncing ? 'animate-pulse' : ''}`;
        syncText.textContent = state.isSyncing ? 'Sync...' : 'Sync Supabase';
      } else {
        avatar.textContent = 'LC';
        statusDot.className = 'absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[#0B1526]';
        userName.textContent = 'Session Locale';
        userSub.textContent = 'Local-First (hors ligne)';
        authActionBtn.title = 'Se connecter à Supabase';
        authActionBtn.innerHTML = '<i data-lucide="log-in" class="w-4 h-4"></i>';

        syncBadge.className = 'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border transition-all bg-amber-500/10 border-amber-500/25 text-amber-300 hover:bg-amber-500/20';
        syncDot.className = 'w-2 h-2 rounded-full bg-amber-400';
        syncText.textContent = 'Mode Local';
      }
      lucide.createIcons();
    }

    /* =====================================================================
     * 7. ROUTEUR DE MODULES & INTÉGRATION DE QCMModule
     * ===================================================================== */
    async function navigateTo(routeId, subTab = null) {
      // Démontage propre du module QCM si on change de vue
      if (window.QCMModule && state.currentRoute === 'exam' && routeId !== 'exam') {
        window.QCMModule.unmount();
      }

      const target = MODULES.find(m => m.id === routeId) || MODULES[0];
      state.currentRoute = target.id;
      localStorage.setItem(STORAGE_KEYS.LAST_ROUTE, target.id);

      document.getElementById('topbar-title').textContent = target.title;

      document.querySelectorAll('.nav-link').forEach(btn => {
        if (btn.dataset.route === target.id) {
          btn.classList.add('nav-item-active');
        } else {
          btn.classList.remove('nav-item-active');
        }
      });

      const main = document.getElementById('main-content');

      if (target.id === 'overview') {
        main.innerHTML = renderOverviewView();
      } else if (target.id === 'exam') {
        main.innerHTML = '<div id="module-exam-root" class="fade-in"></div>';
        if (window.QCMModule) {
          await window.QCMModule.mount('#module-exam-root', {
            dbName: 'centralstud_qcm_db',
            theme: 'dark',
            initialTab: subTab || 'setup',
            onToast: (msg, type) => showToast(msg, type),
            onDirty: () => scheduleCloudSync(),
            onAttemptComplete: () => scheduleCloudSync()
          });
        } else {
          main.innerHTML = `
            <div class="glass-panel rounded-2xl p-8 max-w-xl mx-auto mt-8 text-center border border-amber-500/30 fade-in">
              <div class="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 mb-4">
                <i data-lucide="file-warning" class="w-6 h-6"></i>
              </div>
              <h3 class="text-lg font-bold text-white">Fichier <code class="font-mono text-sky-400">qcm-module.js</code> introuvable</h3>
              <p class="text-sm text-slate-400 mt-2 leading-relaxed">
                Placez le fichier <code class="font-mono text-sky-300">qcm-module.js</code> dans le même dossier que <code class="font-mono text-sky-300">index.html</code> sur votre dépôt GitHub, puis rechargez la page.
              </p>
            </div>
          `;
        }
      } else if (target.id === 'settings') {
        main.innerHTML = renderSettingsView();
        bindSettingsEvents();
      } else {
        main.innerHTML = renderEmptyModuleView(target);
      }

      closeMobileSidebar();
      lucide.createIcons();
    }

    /* --- VUE : VUE D'ENSEMBLE --- */
    function renderOverviewView() {
      const isCloud = Boolean(state.user);
      const storageKB = getLocalStorageSizeKB();
      const featureModules = MODULES.filter(m => m.layer !== 'CORE');
      const qcmReady = Boolean(window.QCMModule);
      const activeCount = MODULES.filter(m => m.status === 'Actif' && m.id !== 'overview').length;
      const totalModules = MODULES.filter(m => m.id !== 'overview').length;

      const layerBadgeStyle = (layer) => {
        if (layer === 'V1') return 'bg-sky-500/15 text-sky-300 border-sky-500/25';
        if (layer === 'V2') return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/25';
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/25';
      };

      const statusBadgeStyle = (status) => {
        if (status === 'Actif') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';
        return 'bg-slate-800/80 text-slate-400 border-slate-700/60';
      };

      return `
        <div class="space-y-8 fade-in">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span class="font-mono text-xs text-sky-400 uppercase tracking-wider">Espace de travail</span>
              <h1 class="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Bienvenue sur Centralstud
              </h1>
              <p class="text-sm text-slate-400 mt-1.5 max-w-2xl">
                Votre module <strong>QCM & Examens</strong> est intégré et prêt à l'emploi. Utilisez la barre latérale ou <kbd class="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">Ctrl+K</kbd> pour naviguer.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <button
                type="button"
                onclick="navigateTo('exam')"
                class="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold"
              >
                <i data-lucide="play" class="w-4 h-4"></i>
                Ouvrir QCM & Examens
              </button>
              <button
                type="button"
                onclick="navigateTo('settings')"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-slate-800/60 hover:bg-slate-800 text-slate-200 border border-slate-700/60 transition-colors"
              >
                <i data-lucide="cloud" class="w-4 h-4 text-sky-400"></i>
                Cloud Supabase
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="glass-panel rounded-2xl p-5">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span>Statut de synchronisation</span>
                <i data-lucide="cloud" class="w-4 h-4 ${isCloud ? 'text-emerald-400' : 'text-amber-400'}"></i>
              </div>
              <div class="text-lg font-semibold ${isCloud ? 'text-emerald-400' : 'text-amber-400'}">
                ${isCloud ? 'Connecté (Cloud)' : 'Mode Local-First'}
              </div>
              <div class="text-xs text-slate-500 mt-1 truncate">
                ${isCloud ? state.user.email : 'Aucune donnée envoyée en ligne'}
              </div>
            </div>

            <div class="glass-panel rounded-2xl p-5">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span>Modules actifs</span>
                <i data-lucide="blocks" class="w-4 h-4 text-sky-400"></i>
              </div>
              <div class="text-lg font-semibold text-white font-mono">
                ${activeCount} <span class="text-slate-500 text-sm">/ ${totalModules}</span>
              </div>
              <div class="text-xs text-slate-500 mt-1">
                ${qcmReady ? 'QCM & Examens + Cloud opérationnels' : 'Ajoutez qcm-module.js pour activer QCM'}
              </div>
            </div>

            <div class="glass-panel rounded-2xl p-5">
              <div class="flex items-center justify-between text-xs text-slate-400 mb-3">
                <span>Stockage local</span>
                <i data-lucide="hard-drive" class="w-4 h-4 text-slate-400"></i>
              </div>
              <div class="text-lg font-semibold text-white font-mono">
                ${storageKB} <span class="text-slate-500 text-sm">Ko</span>
              </div>
              <div class="text-xs text-slate-500 mt-1">
                IndexedDB (QCM) + localStorage (Config)
              </div>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-sm font-semibold uppercase tracking-wider text-slate-300">
                Architecture des modules
              </h3>
              <span class="font-mono text-xs text-slate-500">Feuille de route V1 → V3</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              ${featureModules.map(mod => `
                <button
                  type="button"
                  onclick="navigateTo('${mod.id}')"
                  class="glass-card-interactive text-left rounded-2xl p-5 flex flex-col justify-between group"
                >
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-3.5">
                      <div class="w-10 h-10 rounded-xl bg-slate-800/70 border border-slate-700/60 flex items-center justify-center text-sky-400 group-hover:border-sky-400/40 transition-colors">
                        <i data-lucide="${mod.icon}" class="w-5 h-5"></i>
                      </div>
                      <div class="flex items-center gap-1.5">
                        <span class="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${layerBadgeStyle(mod.layer)}">
                          ${mod.layer}
                        </span>
                        <span class="text-[11px] px-2 py-0.5 rounded-full border ${statusBadgeStyle(mod.status)}">
                          ${mod.status}
                        </span>
                      </div>
                    </div>
                    <h4 class="text-sm font-semibold text-white group-hover:text-sky-300 transition-colors">
                      ${mod.title}
                    </h4>
                    <p class="text-xs text-slate-400 leading-relaxed mt-1.5">
                      ${mod.description}
                    </p>
                  </div>
                  <div class="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-500 group-hover:text-sky-400 transition-colors">
                    <span>${mod.status === 'Actif' ? 'Ouvrir le module' : "Ouvrir l'emplacement"}</span>
                    <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>
                  </div>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    /* --- VUE : EMPLACEMENT RÉSERVÉ POUR LES FUTURS MODULES --- */
    function renderEmptyModuleView(mod) {
      return `
        <div id="module-${mod.id}-root" class="fade-in">
          <div class="glass-panel rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto mt-4 sm:mt-10 border border-slate-700/40">
            <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-500/10 border border-sky-400/25 text-sky-400 mb-5">
              <i data-lucide="${mod.icon}" class="w-7 h-7"></i>
            </div>

            <div class="flex items-center justify-center gap-2 mb-3">
              <span class="font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/25">
                Couche ${mod.layer}
              </span>
              <span class="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-slate-700/60">
                Emplacement prêt
              </span>
            </div>

            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">
              ${mod.title}
            </h1>

            <p class="text-sm text-slate-400 leading-relaxed mt-3 max-w-lg mx-auto">
              ${mod.description}
            </p>

            <div class="mt-7 p-4 rounded-2xl bg-slate-950/50 border border-dashed border-slate-700/70 text-xs text-slate-500 font-mono">
              <!-- Conteneur #module-${mod.id}-root prêt pour l'intégration -->
            </div>

            <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onclick="navigateTo('overview')"
                class="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-200 border border-slate-700/60 transition-colors inline-flex items-center gap-2"
              >
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                Retour à la vue d'ensemble
              </button>
            </div>
          </div>
        </div>
      `;
    }

    /* --- VUE : PARAMÈTRES & CLOUD SUPABASE CENTRALISÉ --- */
    function renderSettingsView() {
      const { url, key } = getSupabaseConfig();
      const storageKB = getLocalStorageSizeKB();
      const isCloud = Boolean(state.user);

      const sqlScript = `create table if not exists public.centralstud_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.centralstud_sync enable row level security;
drop policy if exists "Users manage own centralstud sync" on public.centralstud_sync;
create policy "Users manage own centralstud sync" on public.centralstud_sync
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);`;

      return `
        <div class="space-y-6 max-w-3xl fade-in">
          <div class="glass-panel rounded-2xl p-6">
            <div class="flex items-start justify-between gap-4 pb-4 border-b border-slate-700/40">
              <div>
                <h3 class="text-base font-semibold text-white">Compte & Synchronisation Cloud</h3>
                <p class="text-xs text-slate-400 mt-1">Centralstud synchronise l'ensemble de vos modules (dont QCM & Examens) sur votre compte Supabase.</p>
              </div>
              <span class="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${isCloud ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' : 'bg-amber-500/10 text-amber-400 border-amber-500/25'}">
                <span class="w-1.5 h-1.5 rounded-full ${isCloud ? 'bg-emerald-400' : 'bg-amber-400'}"></span>
                ${isCloud ? 'Synchronisé' : 'Mode Local'}
              </span>
            </div>

            <div class="pt-4 space-y-3 text-sm">
              ${isCloud ? `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div class="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                    <div class="text-[11px] text-slate-500 uppercase tracking-wider">Adresse e-mail</div>
                    <div class="text-sm font-medium text-white mt-1 truncate">${state.user.email}</div>
                  </div>
                  <div class="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80">
                    <div class="text-[11px] text-slate-500 uppercase tracking-wider">Dernière synchronisation</div>
                    <div class="font-mono text-xs text-slate-300 mt-1.5 truncate">${state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleString('fr-FR') : 'En attente'}</div>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    id="settings-sync-now-btn"
                    class="btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
                    Synchroniser maintenant
                  </button>
                  <button
                    type="button"
                    id="settings-logout-btn"
                    class="px-4 py-2 rounded-xl text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/25 transition-colors inline-flex items-center gap-2"
                  >
                    <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
                    Se déconnecter
                  </button>
                </div>
              ` : `
                <p class="text-xs text-slate-400 leading-relaxed">
                  Vous utilisez actuellement Centralstud en mode <strong class="text-amber-300">Local-First</strong> sans compte cloud. Connectez-vous à Supabase pour synchroniser vos banques QCM entre plusieurs appareils.
                </p>
                <div class="pt-1">
                  <button
                    type="button"
                    id="settings-go-login-btn"
                    class="btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <i data-lucide="log-in" class="w-3.5 h-3.5"></i>
                    Ouvrir la page de connexion Supabase
                  </button>
                </div>
              `}
            </div>
          </div>

          <div class="glass-panel rounded-2xl p-6">
            <div class="pb-4 border-b border-slate-700/40">
              <h3 class="text-base font-semibold text-white">Configuration Supabase</h3>
              <p class="text-xs text-slate-400 mt-1">
                Renseignez l'URL et la clé publique (anon key) de votre projet Supabase. Elles restent stockées uniquement dans votre navigateur.
              </p>
            </div>

            <div class="pt-4 space-y-4">
              <div>
                <label for="settings-sb-url" class="block text-xs font-medium text-slate-300 mb-1.5">SUPABASE_URL</label>
                <input
                  id="settings-sb-url"
                  type="url"
                  value="${url}"
                  placeholder="https://votre-projet.supabase.co"
                  class="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs font-mono"
                />
              </div>

              <div>
                <label for="settings-sb-key" class="block text-xs font-medium text-slate-300 mb-1.5">SUPABASE_ANON_KEY</label>
                <input
                  id="settings-sb-key"
                  type="password"
                  value="${key}"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
                  class="glass-input w-full rounded-xl px-3.5 py-2.5 text-xs font-mono"
                />
              </div>

              <div id="settings-sb-feedback" class="hidden p-3 rounded-xl text-xs border"></div>

              <div class="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  id="settings-sb-save"
                  class="btn-primary px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2"
                >
                  <i data-lucide="save" class="w-3.5 h-3.5"></i>
                  Enregistrer
                </button>
                <button
                  type="button"
                  id="settings-sb-test"
                  class="px-4 py-2 rounded-xl text-xs font-medium bg-slate-800/70 hover:bg-slate-800 text-slate-200 border border-slate-700/60 transition-colors inline-flex items-center gap-2"
                >
                  <i data-lucide="activity" class="w-3.5 h-3.5 text-sky-400"></i>
                  Tester la connexion
                </button>
              </div>

              <details class="pt-2">
                <summary class="text-xs font-medium text-sky-400 cursor-pointer select-none">Script SQL pour créer la table <code>public.centralstud_sync</code> sur Supabase</summary>
                <pre class="mt-2 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] font-mono text-sky-200 overflow-x-auto">${sqlScript}</pre>
              </details>
            </div>
          </div>

          <div class="glass-panel rounded-2xl p-6">
            <div class="flex items-center justify-between pb-4 border-b border-slate-700/40">
              <div>
                <h3 class="text-base font-semibold text-white">Stockage local (Navigateur)</h3>
                <p class="text-xs text-slate-400 mt-1">Configuration locale stockée dans localStorage.</p>
              </div>
              <span class="font-mono text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-lg">
                ${storageKB} Ko
              </span>
            </div>

            <div class="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p class="text-xs text-slate-400">
                Efface les clés Supabase enregistrées et les préférences locales de ce navigateur.
              </p>
              <div id="reset-confirm-zone" class="shrink-0">
                <button
                  type="button"
                  id="settings-reset-btn"
                  class="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-800/70 hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border border-slate-700/60 hover:border-rose-500/30 transition-colors"
                >
                  Réinitialiser la config locale
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function bindSettingsEvents() {
      document.getElementById('settings-sync-now-btn')?.addEventListener('click', () => syncCloudNow(false));
      document.getElementById('settings-logout-btn')?.addEventListener('click', handleLogout);
      document.getElementById('settings-go-login-btn')?.addEventListener('click', () => showAuthScreen());

      document.getElementById('settings-sb-save')?.addEventListener('click', () => {
        const url = document.getElementById('settings-sb-url').value.trim();
        const key = document.getElementById('settings-sb-key').value.trim();
        localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, url);
        localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, key);
        const ok = initSupabaseClient();
        showToast(ok ? 'Configuration Supabase enregistrée.' : 'Clés enregistrées (vérifiez le format).', ok ? 'success' : 'warning');
        navigateTo('settings');
      });

      document.getElementById('settings-sb-test')?.addEventListener('click', async () => {
        const fb = document.getElementById('settings-sb-feedback');
        const url = document.getElementById('settings-sb-url').value.trim();
        const key = document.getElementById('settings-sb-key').value.trim();

        if (!url || !key) {
          fb.className = 'p-3 rounded-xl text-xs border bg-amber-500/10 border-amber-500/25 text-amber-300';
          fb.textContent = 'Veuillez saisir une URL et une clé publique avant de tester.';
          fb.classList.remove('hidden');
          return;
        }

        localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, url);
        localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, key);
        initSupabaseClient();

        fb.className = 'p-3 rounded-xl text-xs border bg-sky-500/10 border-sky-500/25 text-sky-300';
        fb.textContent = 'Test de connexion au serveur Supabase...';
        fb.classList.remove('hidden');

        try {
          const { error } = await state.supabaseClient.auth.getSession();
          if (error) throw error;
          fb.className = 'p-3 rounded-xl text-xs border bg-emerald-500/10 border-emerald-500/25 text-emerald-300';
          fb.textContent = 'Connexion établie avec succès ! Votre instance Supabase répond correctement.';
        } catch (err) {
          fb.className = 'p-3 rounded-xl text-xs border bg-rose-500/10 border-rose-500/25 text-rose-300';
          fb.textContent = `Échec du test : ${err.message || 'Vérifiez votre URL et votre clé.'}`;
        }
      });

      document.getElementById('settings-reset-btn')?.addEventListener('click', () => {
        const zone = document.getElementById('reset-confirm-zone');
        zone.innerHTML = `
          <div class="inline-flex items-center gap-2">
            <button type="button" id="confirm-reset-yes" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/35 hover:bg-rose-500/30">Confirmer</button>
            <button type="button" id="confirm-reset-no" class="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white">Annuler</button>
          </div>
        `;
        document.getElementById('confirm-reset-yes').addEventListener('click', () => {
          Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
          state.supabaseClient = null;
          state.user = null;
          showToast('Configuration locale réinitialisée.', 'info');
          navigateTo('settings');
          updateShellUserUI();
        });
        document.getElementById('confirm-reset-no').addEventListener('click', () => {
          navigateTo('settings');
        });
      });
    }

    async function handleLogout() {
      if (state.supabaseClient && state.user) {
        await state.supabaseClient.auth.signOut();
      }
      state.user = null;
      state.isLocalMode = false;
      localStorage.removeItem(STORAGE_KEYS.LOCAL_MODE);
      showToast('Vous êtes déconnecté.', 'info');
      showAuthScreen();
    }

    /* =====================================================================
     * 8. PALETTE DE COMMANDES (Ctrl + K / Cmd + K)
     * ===================================================================== */
    function openCommandPalette() {
      const modal = document.getElementById('cmd-modal');
      const input = document.getElementById('cmd-input');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      input.value = '';
      renderCommandList('');
      setTimeout(() => input.focus(), 30);
    }

    function closeCommandPalette() {
      const modal = document.getElementById('cmd-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }

    function renderCommandList(query) {
      const list = document.getElementById('cmd-list');
      const q = query.trim().toLowerCase();

      const items = [
        ...MODULES.map(m => ({
          label: m.title,
          sub: m.layer === 'CORE' ? 'Navigation' : `Module ${m.layer} • ${m.status}`,
          icon: m.icon,
          action: () => navigateTo(m.id)
        })),
        {
          label: 'QCM : Ouvrir la Bibliothèque & Import JSON',
          sub: 'Action rapide',
          icon: 'book-open',
          action: () => navigateTo('exam', 'library')
        },
        {
          label: 'QCM : Voir mes Statistiques',
          sub: 'Action rapide',
          icon: 'bar-chart-2',
          action: () => navigateTo('exam', 'stats')
        },
        {
          label: 'Synchroniser maintenant avec Supabase',
          sub: 'Cloud',
          icon: 'refresh-cw',
          action: () => syncCloudNow(false)
        },
        {
          label: state.user ? 'Se déconnecter' : 'Ouvrir la page de connexion',
          sub: 'Compte',
          icon: state.user ? 'log-out' : 'log-in',
          action: () => (state.user ? handleLogout() : showAuthScreen())
        }
      ].filter(item => item.label.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q));

      if (items.length === 0) {
        list.innerHTML = '<div class="p-4 text-center text-xs text-slate-500">Aucun résultat trouvé.</div>';
        return;
      }

      list.innerHTML = items.map((item, idx) => `
        <button
          type="button"
          data-cmd-idx="${idx}"
          class="cmd-item w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-slate-800/70 transition-colors"
        >
          <div class="flex items-center gap-3 min-w-0">
            <i data-lucide="${item.icon}" class="w-4 h-4 text-sky-400 shrink-0"></i>
            <span class="text-sm text-slate-200 truncate">${item.label}</span>
          </div>
          <span class="font-mono text-[10px] text-slate-500 shrink-0">${item.sub}</span>
        </button>
      `).join('');

      list.querySelectorAll('.cmd-item').forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          closeCommandPalette();
          items[idx].action();
        });
      });

      lucide.createIcons();
    }

    /* =====================================================================
     * 9. RESPONSIVE SIDEBAR
     * ===================================================================== */
    function openMobileSidebar() {
      document.getElementById('sidebar').classList.remove('-translate-x-full');
      document.getElementById('mobile-sidebar-backdrop').classList.remove('hidden');
    }

    function closeMobileSidebar() {
      document.getElementById('sidebar').classList.add('-translate-x-full');
      document.getElementById('mobile-sidebar-backdrop').classList.add('hidden');
    }

    function toggleDesktopSidebar() {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      const sidebar = document.getElementById('sidebar');
      const labels = sidebar.querySelectorAll('.sidebar-label');
      const icon = document.querySelector('#desktop-collapse-btn i');

      if (state.sidebarCollapsed) {
        sidebar.classList.remove('w-72');
        sidebar.classList.add('w-20');
        labels.forEach(el => el.classList.add('hidden'));
        if (icon) icon.setAttribute('data-lucide', 'panel-left-open');
      } else {
        sidebar.classList.remove('w-20');
        sidebar.classList.add('w-72');
        labels.forEach(el => el.classList.remove('hidden'));
        if (icon) icon.setAttribute('data-lucide', 'panel-left-close');
      }
      lucide.createIcons();
    }

    /* =====================================================================
     * 10. INITIALISATION AU CHARGEMENT
     * ===================================================================== */
    async function bootstrap() {
      document.getElementById('tab-login').addEventListener('click', () => switchAuthTab('login'));
      document.getElementById('tab-signup').addEventListener('click', () => switchAuthTab('signup'));
      document.getElementById('auth-form').addEventListener('submit', handleAuthSubmit);

      document.getElementById('toggle-supabase-config-btn').addEventListener('click', () => {
        const panel = document.getElementById('auth-supabase-config-panel');
        const { url, key } = getSupabaseConfig();
        document.getElementById('auth-cfg-url').value = url;
        document.getElementById('auth-cfg-key').value = key;
        panel.classList.toggle('hidden');
      });

      document.getElementById('auth-cfg-cancel').addEventListener('click', () => {
        document.getElementById('auth-supabase-config-panel').classList.add('hidden');
      });

      document.getElementById('auth-cfg-save').addEventListener('click', () => {
        const url = document.getElementById('auth-cfg-url').value.trim();
        const key = document.getElementById('auth-cfg-key').value.trim();
        localStorage.setItem(STORAGE_KEYS.SUPABASE_URL, url);
        localStorage.setItem(STORAGE_KEYS.SUPABASE_KEY, key);
        initSupabaseClient();
        updateAuthStatusBadge();
        document.getElementById('auth-supabase-config-panel').classList.add('hidden');
        showToast('Clés Supabase enregistrées localement.', 'success');
      });

      document.getElementById('enter-local-btn').addEventListener('click', () => {
        state.isLocalMode = true;
        localStorage.setItem(STORAGE_KEYS.LOCAL_MODE, 'true');
        enterApp();
      });

      document.querySelectorAll('.nav-link').forEach(btn => {
        btn.addEventListener('click', () => navigateTo(btn.dataset.route));
      });

      document.getElementById('mobile-menu-btn').addEventListener('click', openMobileSidebar);
      document.getElementById('mobile-close-btn').addEventListener('click', closeMobileSidebar);
      document.getElementById('mobile-sidebar-backdrop').addEventListener('click', closeMobileSidebar);
      document.getElementById('desktop-collapse-btn').addEventListener('click', toggleDesktopSidebar);

      document.getElementById('topbar-sync-badge').addEventListener('click', () => {
        if (state.user) syncCloudNow(false);
        else navigateTo('settings');
      });

      document.getElementById('sidebar-auth-action').addEventListener('click', () => {
        if (state.user) handleLogout();
        else showAuthScreen();
      });

      document.getElementById('open-cmd-btn').addEventListener('click', openCommandPalette);
      document.getElementById('cmd-input').addEventListener('input', e => renderCommandList(e.target.value));
      document.getElementById('cmd-modal').addEventListener('click', e => {
        if (e.target.id === 'cmd-modal') closeCommandPalette();
      });

      window.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          const modal = document.getElementById('cmd-modal');
          if (!document.getElementById('app-shell').classList.contains('hidden')) {
            modal.classList.contains('hidden') ? openCommandPalette() : closeCommandPalette();
          }
        } else if (e.key === 'Escape') {
          closeCommandPalette();
        }
      });

      initSupabaseClient();
      if (state.supabaseClient) {
        try {
          const { data } = await state.supabaseClient.auth.getSession();
          if (data && data.session && data.session.user) {
            state.user = data.session.user;
            await enterApp();
            syncCloudNow(true);
            return;
          }
        } catch (err) {
          console.warn('Impossible de récupérer la session Supabase:', err);
        }
      }

      if (localStorage.getItem(STORAGE_KEYS.LOCAL_MODE) === 'true') {
        state.isLocalMode = true;
        await enterApp();
      } else {
        showAuthScreen();
      }
    }

    window.addEventListener('DOMContentLoaded', bootstrap);
  </script>
</body>
</html>
