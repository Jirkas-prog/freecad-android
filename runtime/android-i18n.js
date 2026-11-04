// SPDX-License-Identifier: GPL-3.0-only
// Fixed host messages only. Model names, file contents and Qt canvas text stay literal.
(() => {
  let selected;
  try { selected = window.FusionFlowAndroid?.interfaceLanguage(); } catch (_) {}
  const language = (selected || navigator.language || 'en').toLowerCase().split('-')[0] === 'cs' ? 'cs' : 'en';
  const czech = {
    'Preparing the workbench…': 'Připravuji pracovní prostředí…',
    'Preparing the workbench': 'Připravuji pracovní prostředí',
    'Bundled engine files': 'Přibalené soubory CADu',
    'Offline edition · FusionFlow included': 'Offline verze · včetně FusionFlow',
    'FreeCAD 1.1.3 with FusionFlow. The CAD engine runs locally on this device. First startup can take over a minute.':
      'FreeCAD 1.1.3 s FusionFlow. CAD běží přímo v tomto zařízení. První spuštění může trvat déle než minutu.',
    'Starting FreeCAD': 'Spouštím FreeCAD',
    'Loading bundled engine': 'Načítám přibalený CAD',
    'Loading from local cache': 'Načítám z místní mezipaměti',
    'Downloading': 'Načítám přibalené soubory',
    'Unpacking application data': 'Rozbaluji data aplikace',
    'Ready': 'Připraveno', 'Error': 'Chyba', 'FreeCAD loaded': 'FreeCAD načten',
    'loading…': 'načítání…', 'show/hide boot log': 'zobrazit / skrýt protokol spuštění', 'log': 'protokol',
    'Your name': 'Vaše jméno', 'Guest': 'Host', 'Session password': 'Heslo relace', 'Join': 'Připojit',
    'freecad-web by': 'freecad-web od', 'freecad-web by Virtastic': 'freecad-web od Virtastic',
    'Source': 'Zdrojový kód', 'Support': 'Podpořit',
    'Virtastic home': 'Domovská stránka Virtastic', 'Virtastic on social media': 'Virtastic na sociálních sítích',
    'Enjoying FreeCAD in your browser?': 'Líbí se vám FreeCAD ve webovém prostředí?',
    'It is free and stays free. A few dollars a month keeps it hosted and up to date.':
      'Je zdarma a zdarma zůstane. Malý měsíční příspěvek pomáhá s provozem a aktualizacemi.',
    'Support on Patreon': 'Podpořit na Patreonu', 'Give once on Ko-fi': 'Jednorázově přispět přes Ko-fi',
    'Not now': 'Teď ne', 'Do not ask again': 'Znovu se neptat',
    'Select Color': 'Vybrat barvu', 'Input': 'Zadání', 'Cancel': 'Zrušit', 'OK': 'OK',
    'Unable to start the CAD engine': 'CAD nelze spustit',
    'Update Android System WebView and reopen the app. This provider lacks the required WebAssembly features.':
      'Aktualizujte Android System WebView a znovu otevřete aplikaci. Tento poskytovatel nepodporuje potřebné funkce WebAssembly.',
    'The local CAD page could not obtain isolated shared memory. Update Android System WebView and reopen the app.':
      'Místní stránka CADu nemá k dispozici izolovanou sdílenou paměť. Aktualizujte Android System WebView a znovu otevřete aplikaci.',
    'WebGL2 graphics are unavailable. Check device graphics support and update Android System WebView.':
      'Grafika WebGL2 není dostupná. Zkontrolujte podporu grafiky v zařízení a aktualizujte Android System WebView.',
    'No CAD document has been changed.': 'Žádný dokument CADu nebyl změněn.',
    'The bundled FusionFlow files are missing': 'Chybí přibalené soubory FusionFlow',
    'Invalid bundled path': 'Neplatná cesta přibaleného souboru',
    'Another export is still pending': 'Předchozí export ještě není dokončen',
    'The file could not be transferred': 'Soubor se nepodařilo přenést',
    'Export failed: ': 'Export se nezdařil: '
  };
  const tr = value => language === 'cs' && Object.hasOwn(czech, value) ? czech[value] : value;
  window.fusionFlowLanguage = language;
  window.ffTr = tr;
  window.ffBootDetail = value => value === 'first load ~115 MB' ? tr('Bundled engine files')
    : language === 'cs' && /^\d+ left$/.test(value) ? value.replace(' left', ' zbývá') : value;
  // Only the initial, static loader/support markup is localized. Never observe
  // later DOM updates: those may contain filenames, model names or diagnostic data.
  function staticText(root) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node; (node = walk.nextNode());) {
      if (node.parentElement?.closest('script,style,input,textarea,canvas,[contenteditable],#ld-addons,#ld-join-err')) continue;
      const key = node.nodeValue.trim();
      if (key && Object.hasOwn(czech, key)) node.nodeValue = node.nodeValue.replace(key, tr(key));
    }
    for (const element of [root, ...root.querySelectorAll('[title],[placeholder],[aria-label]')]) {
      for (const attr of ['title', 'placeholder', 'aria-label']) {
        const value = element.getAttribute(attr);
        if (value && Object.hasOwn(czech, value)) element.setAttribute(attr, tr(value));
      }
    }
  }
  window.ffCompatibility = why => {
    const message = why === 'sab'
      ? 'The local CAD page could not obtain isolated shared memory. Update Android System WebView and reopen the app.'
      : why === 'webgl2'
        ? 'WebGL2 graphics are unavailable. Check device graphics support and update Android System WebView.'
        : 'Update Android System WebView and reopen the app. This provider lacks the required WebAssembly features.';
    for (const [id, value] of [['w-title', 'Unable to start the CAD engine'], ['w-why', message], ['w-seen', 'No CAD document has been changed.']]) {
      const node = document.getElementById(id); if (node) node.textContent = tr(value);
    }
    document.querySelectorAll('#wall .w-btns,#wall .w-foot').forEach(node => { node.hidden = true; });
  };
  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.lang = language;
    document.title = 'FreeCAD · FusionFlow';
    document.querySelectorAll('header,nav,#load,#wall,#logtoggle,#vtNudge').forEach(staticText);
  }, { once: true });
})();
