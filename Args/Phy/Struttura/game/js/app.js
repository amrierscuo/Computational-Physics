import { createSheet } from "./map.js";

(() => {
  const DATA = window.FDSDM_DATA;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const touch = matchMedia("(pointer: coarse)"), small = matchMedia("(pointer: coarse), (max-width: 820px)"); // small: the layout of the phones
  const LEVEL_SECONDS = 10 * 60;
  const SAVE_KEY = "fdsdm_pretrained_v12_save";
  const LEVEL_TASKS = ["core", "concepts", "links", "oral", "forge"];
  const TASK_LABELS = { core:"CORE", concepts:"CONCEPTS", links:"CONNECTIONS", oral:"ORAL", forge:"FORGE" };
  const TERMINAL_COUNT = LEVEL_TASKS.length;
  const langStore = "cp-language-v1"; // the same key as the other pages of the site

  // a browser that refuses to store can still play: it only forgets
  const store = {
    get(k){ try{ return localStorage.getItem(k); }catch{ return null; } },
    set(k, v){ try{ localStorage.setItem(k, v); }catch{} },
    drop(k){ try{ localStorage.removeItem(k); }catch{} }
  };
  store.set("fdsdm_try", 1); const keeps = !!store.get("fdsdm_try"); store.drop("fdsdm_try");
  // ../metal.js draws the painted metal and the letters of dots; without it plain colours and plain letters stay
  const Metal = window.Metal || Object.assign(() => ({ draw(){}, measure(){} }), { write: (e, text) => { e.textContent = e.dataset.text = text; } });

  let lang = store.get(langStore) || store.get("fdsdm_pretrained_v12_lang") || "en";
  if(lang !== "it") lang = "en";
  let route = "menu";
  let currentWorld = "atomic";
  let currentLesson = null;
  let selectedLesson = null;
  let justDone = 0, justLeft = 0;
  let sheet = null;
  let THREE = null, PointerLockControls = null, asking = null;
  let levelSecondsLeft = LEVEL_SECONDS;
  let levelMsLeft = LEVEL_SECONDS * 1000;
  let levelEndAt = 0;
  let levelTimer = null;
  let activeTask = null;
  let holdingE = false; // the key that opened a terminal, until it is let go
  let sfxEnabled = true;
  let musicEnabled = false;
  let levelStartedAt = 0;
  let levelElapsedMs = 0;
  let replayPath = [];
  let lastReplaySampleAt = 0;
  let replayAnimation = null;
  let replayHoldLesson = null;
  let topReplay = null;
  let musicLevels = { bass:0, mid:0, treble:0, beat:0, energy:0 };
  let musicSmooth = { bass:0, mid:0, treble:0, beat:0, energy:0 };
  let lastBeatAt = 0;

  let save = loadSave();
  let three = null;

  // ---------- Audio V6: background tracks + WebAudio SFX / walking + portal transitions ----------
  const audioPaths = DATA.audio;
  // one player for all the music: a phone lets a player touched once change its track, and nothing is fetched before it plays
  const music = new Audio();
  music.loop = true;
  music.preload = "none";
  music.setAttribute("playsinline", "");

  const audioFX = {
    ctx: null,
    buffers: {},
    loading: null,
    walkSrc: null,
    walkGain: null,
    lastHitAt: 0,
    walkActive: false,
    analyser: null,
    freq: null
  };

  async function ensureAudio(){
    if(audioFX.ctx) {
      try{ await audioFX.ctx.resume(); }catch{}
      return audioFX;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioFX.ctx = Ctx ? new Ctx() : null;
    if(!audioFX.ctx) return audioFX;
    audioFX.analyser = audioFX.ctx.createAnalyser();
    audioFX.analyser.fftSize = 1024;
    audioFX.analyser.smoothingTimeConstant = .72;
    audioFX.freq = new Uint8Array(audioFX.analyser.frequencyBinCount);
    audioFX.analyser.connect(audioFX.ctx.destination);
    try{ audioFX.ctx.createMediaElementSource(music).connect(audioFX.analyser); }catch{ /* unsupported */ }
    const load = async (key, url) => {
      try{
        const res = await fetch(url);
        const arr = await res.arrayBuffer();
        audioFX.buffers[key] = await audioFX.ctx.decodeAudioData(arr);
      }catch(err){ console.warn("audio buffer failed", key, err); }
    };
    audioFX.loading = Promise.all([
      load("glitch", audioPaths.glitch.file),
      load("walk", audioPaths.walk.file)
    ]).finally(()=>{ audioFX.loading = null; });
    try{ await audioFX.ctx.resume(); }catch{}
    await audioFX.loading;
    return audioFX;
  }

  function t(key){ return DATA.i18n[lang]?.[key] || DATA.i18n.en?.[key] || DATA.i18n.it?.[key] || key; }
  function loc(v){ return typeof v === "string" ? v : (v?.[lang] || v?.en || v?.it || ""); }
  function code(l){ return `L${String(l.id).padStart(2,"0")}`; }
  function blockOf(l){ return DATA.blocks.find(b => l.id >= b.range[0] && l.id <= b.range[1]); }
  function setRoute(r){
    if(r !== route && small.matches) $("#debugPanel").classList.add("hidden"); // left open it would come along and lie over the card of the room
    route = r; document.body.dataset.route = r; const box = r === "level" ? $("#lockCard") : $(".topbar"); if($(".controls").parentElement !== box) box.append($(".controls")); }
  function lessonById(id){ return DATA.lessons.find(l => l.id === Number(id)); }
  function worldLessons(world){ return DATA.lessons.filter(l => l.world === world); }
  function setTerminal(txt){ $("#terminalText").textContent = txt; }


  function setLoaderProgress(title="Loading", sub="preparing assets...", pct=0){
    const k = $("#loaderKicker"), tEl = $("#loaderTitle"), sEl = $("#loaderSub"), b = $("#loaderProgressBar");
    if(k) k.textContent = "V12 PRELOAD";
    if(tEl) tEl.textContent = title;
    if(sEl) sEl.textContent = sub;
    if(b) b.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }
  function waitWithTimeout(promise, ms=2800){
    return Promise.race([promise, new Promise(resolve => setTimeout(resolve, ms))]);
  }
  function preloadImage(src){
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = src;
      if(img.decode) img.decode().then(()=>resolve(true)).catch(()=>{});
    });
  }
  async function preloadEssentialAssets(){
    show('#loadingScreen');
    setLoaderProgress('Loading map', 'page 120 of the notebook...', 20);
    $('#mapImage').src = DATA.map.ink;
    await waitWithTimeout(preloadImage(DATA.map.ink), 8000);
    setLoaderProgress('Ready', '36 lessons', 100);
    await new Promise(r => setTimeout(r, 260));
  }

  function playGlitchSlice(){
    if(!sfxEnabled) return;
    ensureAudio().then(() => {
      const ctx = audioFX.ctx, buf = audioFX.buffers.glitch;
      if(!ctx || !buf) return;
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      const dur = Math.min(0.25, Math.max(0.04, buf.duration));
      const offset = Math.max(0, Math.random() * Math.max(0, buf.duration - dur));
      src.buffer = buf;
      src.playbackRate.value = 0.92 + Math.random() * 0.22;
      gain.gain.value = 0.28;
      src.connect(gain).connect(ctx.destination);
      src.start(0, offset, dur);
    });
  }

  function playSfx(kind="glitch"){
    if(!sfxEnabled) return;
    playGlitchSlice();
  }

  function setWalking(active){
    active = active && sfxEnabled;
    if(audioFX.walkActive === active && (active ? !!audioFX.walkSrc : !audioFX.walkSrc)) return;
    audioFX.walkActive = active;
    ensureAudio().then(() => {
      const ctx = audioFX.ctx, buf = audioFX.buffers.walk;
      if(!ctx || !buf) return;
      if(active && !audioFX.walkSrc){
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        src.loop = true;
        src.playbackRate.value = 0.95 + Math.random() * 0.08;
        gain.gain.value = 0.0;
        src.connect(gain).connect(ctx.destination);
        src.start();
        gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.08);
        audioFX.walkSrc = src;
        audioFX.walkGain = gain;
      }else if(!active && audioFX.walkSrc){
        const src = audioFX.walkSrc, gain = audioFX.walkGain;
        audioFX.walkSrc = null; audioFX.walkGain = null;
        try{
          gain.gain.cancelScheduledValues(ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.10);
          setTimeout(()=>{ try{ src.stop(); }catch{} }, 130);
        }catch{ try{ src.stop(); }catch{} }
      }
    });
  }

  function playCollisionGlitch(){
    const now = performance.now();
    if(now - audioFX.lastHitAt < 220) return;
    audioFX.lastHitAt = now;
    playGlitchSlice();
  }

  function setMusicTrack(key, volume=0.22){
    if(!musicEnabled) return;
    const file = (audioPaths[key] || audioPaths.music).file;
    if(music.dataset.file !== file) music.src = music.dataset.file = file;
    else if(!music.paused) return;
    music.volume = volume;
    music.play().catch(err => { if(err.name === "NotAllowedError") setTerminal("audio waiting for user gesture · tap MUSIC again if needed"); });
  }

  function updateRouteMusic(){
    if(route === "level"){
      if(currentLesson?.boss) setMusicTrack("boss", 0.24);
      else setMusicTrack("level", 0.22);
    }else if(route === "map"){
      setMusicTrack(currentWorld, 0.24);
    }else{
      setMusicTrack("menu", 0.20);
    }
  }

  function sampleMusicLevels(){
    const now = performance.now();
    if(audioFX.analyser && musicEnabled && !music.paused){
      audioFX.analyser.getByteFrequencyData(audioFX.freq);
      const avg = (a,b) => { let sum=0,n=0; for(let i=a;i<b && i<audioFX.freq.length;i++){ sum += audioFX.freq[i]; n++; } return n ? sum/(n*255) : 0; };
      const bass = avg(1,14), mid = avg(14,80), treble = avg(80,210);
      const energy = bass*.58 + mid*.28 + treble*.14;
      const beat = Math.max(0, Math.min(1, (bass - musicSmooth.bass) * 4.2 + (energy - musicLevels.energy) * 1.8));
      musicLevels = { bass, mid, treble, beat, energy };
      if(beat > .38 && now - lastBeatAt > 180){ lastBeatAt = now; document.body.classList.add('beatHit'); setTimeout(()=>document.body.classList.remove('beatHit'),100); }
    }else{
      const b = Math.sin(now*.004)*.5+.5;
      musicLevels = { bass:b*.58, mid:(Math.sin(now*.0027+1)*.5+.5)*.42, treble:(Math.sin(now*.006+3)*.5+.5)*.34, beat: Math.sin(now*.004)>0.945 ? .65 : 0, energy:b };
    }
    for(const k of Object.keys(musicSmooth)) musicSmooth[k] += (musicLevels[k] - musicSmooth[k]) * (k === 'beat' ? .32 : .13);
    if(route === "map"){ // only the ring around the chosen level follows the music
      const s = $("#mapOrbit").style;
      s.setProperty("--bass", musicSmooth.bass.toFixed(2)); s.setProperty("--beat", musicSmooth.beat.toFixed(2));
    }
  }

  function stopAllAudio(){
    setWalking(false);
    music.pause();
  }

  function loadSave(text){
    const base = { version: 12, currentWorld: "atomic", currentLesson: 1, unlocked: {1:true}, completed: {}, notes: {}, tasks: {}, debug: false };
    try{
      const got = JSON.parse(text ?? store.get(SAVE_KEY)) || {};
      for(const k in base) if(got[k] !== null && typeof got[k] === typeof base[k]) base[k] = got[k]; // a field missing or broken stays as new
    }catch{}
    if(!DATA.worlds[base.currentWorld]) base.currentWorld = "atomic";
    return base;
  }
  function persist(){ store.set(SAVE_KEY, JSON.stringify(save)); }
  function isUnlocked(id){ return !!save.unlocked[id] || id === 1; }
  function isDone(id){ return !!save.completed[id]; }
  function unlockNext(id){ const next = lessonById(id + 1); if(next) save.unlocked[next.id] = true; }
  function levelTaskKey(id){ return `L${String(id).padStart(2,"0")}`; }
  function getTaskState(id){
    const k = levelTaskKey(id);
    save.tasks[k] ||= {};
    for(const task of LEVEL_TASKS) save.tasks[k][task] ||= false;
    // start/finish are portals, not scoring terminals. Old saves may contain start; it is ignored.
    return save.tasks[k];
  }
  function terminalDoneCount(id){ const s = getTaskState(id); return LEVEL_TASKS.filter(k => !!s[k]).length; }
  function allTasksDone(id){ const s = getTaskState(id); return LEVEL_TASKS.every(k => !!s[k]); }

  function applyLang(){
    document.documentElement.lang = lang;
    $$('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
    $$('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));
    $$('.chip[data-lang]').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
    $("#mapImage").alt = t("map.alt");
    $("#taskNote").placeholder = t("level.note");
    $("#lockText").textContent = t(touch.matches ? "level.lockTouch" : "level.lock");
    $("#interactionHint").textContent = t(touch.matches ? "level.nearTouch" : "level.near");
    updateProgress();
    sheet?.words(lang);
    if(route === "map"){ sheet.refresh(); showLessonPanel(selectedLesson); setTerminal(`${DATA.worlds[currentWorld].title} · ${t(`world.${currentWorld}.desc`)}`); }
    if(currentLesson) updateLevelText();
  }

  function show(id){ ["#menuScreen", "#mapScreen", "#levelScreen", "#loadingScreen"].forEach(s => $(s).classList.add("hidden")); $(id).classList.remove("hidden"); }
  let doors = 0;
  function loading(title, cb){ // whoever leaves while a door opens is not pulled back: cb asks "here" again after every wait
    const door = ++doors, here = () => door === doors && route === "loading";
    setRoute("loading"); show("#loadingScreen");
    setLoaderProgress(title, "transition sync...", 35);
    playSfx("glitch");
    setTimeout(() => { if(here()) cb(here); }, 420);
  }
  function goMenu(){ hideTransitionOverlay(); clearInterval(levelTimer); setRoute("menu"); destroyLevel3D(); show("#menuScreen"); setTerminal(`menu online · select map or continue${keeps ? "" : " · this browser does not keep saves"}`); updateRouteMusic(); }
  // Which level to stand on when a world opens: the one just finished or left, else the first open one still to do, else the first
  function levelFor(world){
    const own = worldLessons(world);
    return own.find(l => l.id === (justDone || justLeft)) || own.find(l => isUnlocked(l.id) && !isDone(l.id)) || own.find(l => isUnlocked(l.id)) || own[0];
  }
  function openWorld(world){
    if(route === "map"){ pick(levelFor(world).id); return; }
    loading(`${DATA.worlds[world].title} transition`, () => {
      setRoute("map"); show("#mapScreen");
      const l = levelFor(world), fresh = justDone; justDone = justLeft = 0;
      layoutMap(); sheet.go(l.id, { jump:true, read:!fresh }); sheet.refresh(fresh); selectedLesson = null; showLessonPanel(l); updateProgress(); sheet.warm(); loadThree();
      if(fresh && lessonById(fresh + 1)) setTimeout(() => { if(route === "map" && selectedLesson?.id === fresh) pick(fresh + 1); }, 1250);
    });
  }
  function layoutMap(){
    const top = $(".topbar").getBoundingClientRect(), deck = $("#sidePanel").getBoundingClientRect();
    sheet.resize(top.bottom, innerHeight - deck.top);
  }
  function pick(id){
    const l = lessonById(id); if(!l) return;
    showLessonPanel(l); sheet.go(id);
  }
  function lessonState(l){ return isDone(l.id) ? t("map.done") : isUnlocked(l.id) ? "" : t("map.locked"); }
  function travel(trip, e = 0){ // the words of a video recorder in the corner: the date runs with the electron, then they fade
    const osd = $("#mapOsd"), l = selectedLesson; if(!l) return;
    const a = Date.parse(lessonById(trip ? trip.from : l.id).date), b = Date.parse(lessonById(trip ? trip.to : l.id).date), way = trip ? trip.dir : 0;
    Metal.write(osd.firstElementChild, way ? (way > 0 ? "FF >>" : "REW <<") : isUnlocked(l.id) ? "PLAY >" : "PAUSE |");
    Metal.write(osd.lastElementChild, new Date(a + (b - a) * e).toISOString().slice(0,10).split("-").reverse().join("-"));
    if(osd.dataset.run !== String(!!trip)){ osd.dataset.run = !!trip; osd.style.animation = "none"; osd.offsetWidth; osd.style.animation = ""; }
    if(osd.dataset.way !== String(way)){ osd.dataset.way = way; $("#ffBtn").classList.toggle("down", way > 0); $("#rewBtn").classList.toggle("down", way < 0); deck.draw(); }
  }

  function showLessonPanel(l){
    const w = DATA.worlds[l.world], locked = !isUnlocked(l.id), page = l.pages.match(/\d+/)[0];
    if(currentWorld !== l.world || !selectedLesson){
      currentWorld = l.world; save.currentWorld = l.world; persist();
      setTerminal(`${w.title} · ${t(`world.${l.world}.desc`)}`); updateRouteMusic();
    }
    selectedLesson = l;
    document.documentElement.style.setProperty("--accent", w.ink || w.color);
    document.documentElement.style.setProperty("--accent2", w.accent);
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.routeWorld === l.world));
    $("#panelKicker").textContent = `${w.index} · ${w.title} · ${code(l)}`;
    $("#panelTitle").textContent = loc(l.title);
    $("#panelDescription").textContent = loc(l.topic);
    $("#panelMeta").textContent = `${l.date} · ${l.time} · ${t("panel.pages")} ${l.pages}`;
    $("#panelTags").innerHTML = [ ...(l.tags||[]), l.stat ? "Statistical Current" : null, l.boss ? "Boss" : null ].filter(Boolean).map(x=>`<span class="tag">${lang === "it" && DATA.tagsIt[x] || x}</span>`).join("");
    const shot = $("#panelPage"); shot.href = `../notes/${page}.webp`; shot.setAttribute("aria-label", t("panel.page").replace("{n}", page)); shot.dataset.page = page;
    clearTimeout(shot.wait); shot.wait = setTimeout(() => { $("#panelPage img").src = shot.href; }, sheet?.travelling || route !== "map" ? 420 : 120);
    const enter = $("#enterLevelBtn"); enter.disabled = locked; enter.title = locked ? t("panel.locked") : "";
    enter.firstElementChild.textContent = locked ? "\u275A\u275A" : "\u25B6\uFE0E"; enter.lastElementChild.textContent = t(locked ? "panel.lock" : "panel.enter");
    $("#markDoneBtn").disabled = locked || isDone(l.id);
    $("#sidePanel").classList.toggle("locked", locked);
    $("#rewBtn").disabled = l.id === 1; $("#ffBtn").disabled = l.id === DATA.lessons.length;
    $("#mapTape").value = l.id; $("#mapTape").setAttribute("aria-valuetext", `${code(l)} · ${loc(l.topic)}`);
    travel(null);
    $$(".deckKey").forEach(b => { b.paint ||= b.dataset.key; b.dataset.key = b.disabled ? "steel" : b.paint; }); // a key that does nothing is grey
    deck.measure();
  }
  function updateProgress(){
    const n = DATA.lessons.filter(l => isDone(l.id)).length;
    $("#progressText").textContent = `${t("map.path")} ${Math.round(n/36*100)}% · ${n}/36`;
    // the tape: one cell for each lesson, passed with the highlighter when it is done
    $("#mapTape").style.setProperty("--cells", `linear-gradient(90deg,${DATA.lessons.map((l,i) => { const c = isDone(l.id) ? "#e81084" : isUnlocked(l.id) ? "#ff9a3d" : "#22336f"; return `${c} ${(i/36*100).toFixed(2)}% ${((i+1)/36*100).toFixed(2)}%`; }).join(",")})`);
  }

  let passage = 0; // only the last passage counts, and whoever leaves ends it
  const returning = () => $("#levelTransition").classList.contains("out");
  function transitionOverlay(mode, title, sub, cb, duration=1550){
    const el = $("#levelTransition"), mine = ++passage;
    if(!el){ cb?.(); return; }
    const titleEl = $("#transitionTitle");
    const subEl = $("#transitionSub");
    const phaseEl = $("#transitionPhase");
    const barEl = $("#transitionBar");
    titleEl.textContent = title || "Transition";
    subEl.textContent = sub || "";
    phaseEl.textContent = mode === "out" ? "STABILIZING CORE" : "PORTAL SYNC";
    barEl.style.transition = "none";
    barEl.style.width = "0%";
    el.className = `levelTransition ${mode || "in"} show`;
    playSfx("glitch");
    // force style recalc before animating bar
    void barEl.offsetWidth;
    barEl.style.transition = `width ${Math.max(500, duration-300)}ms cubic-bezier(.22,.8,.22,1)`;
    barEl.style.width = "100%";
    setTimeout(() => {
      if(mine !== passage) return;
      cb?.();
      if(mode === "out") return;
      el.classList.add("leaving");
      setTimeout(() => { if(mine === passage) el.className = "levelTransition"; }, 420);
    }, duration);
  }

  function hideTransitionOverlay(){
    const el = $("#levelTransition"); passage++;
    if(el) el.className = "levelTransition";
  }

  function enterLevel(l){
    if(route === "loading") return;
    currentLesson = l;
    save.currentLesson = l.id; save.currentWorld = l.world; persist();
    loading(`L${String(l.id).padStart(2,"0")} · ${loc(l.title)}`, async here => {
      if(!THREE){ await waitWithTimeout(loadThree(), 15000); if(!here()) return; }
      setRoute("level"); show("#levelScreen"); updateRouteMusic();
      $("#taskPanel").classList.remove("open");
      $("#pointerOverlay").style.display = "none";
      updateLevelText();
      levelMsLeft = LEVEL_SECONDS * 1000;
      levelSecondsLeft = LEVEL_SECONDS;
      levelStartedAt = 0;
      levelElapsedMs = 0;
      replayPath = [];
      lastReplaySampleAt = 0;
      $("#levelReplay")?.classList.add("hidden");
      initLevel3D(l);
      updateTimer();
      transitionOverlay(
        "in",
        `L${String(l.id).padStart(2,"0")} · ${loc(l.title)}`,
        `${DATA.worlds[l.world].title} gate · 10:00.000 challenge ready`,
        () => {
          if(route !== "level" || currentLesson !== l || !three) return; // already left, or no room
          startTimer();
          setTerminal(`portal stabilized · L${String(l.id).padStart(2,"0")} ready · click to play`);
        },
        1650
      );
    });
  }
  function updateLevelText(){
    if(!currentLesson) return;
    const l = currentLesson;
    const done = allTasksDone(l.id);
    const completedCount = terminalDoneCount(l.id);
    $("#levelKicker").textContent = `L${String(l.id).padStart(2,"0")} · ${DATA.worlds[l.world].title} · ${l.date} ${l.time}`;
    $("#levelTitle").textContent = loc(l.title);
    $("#levelStateLine").textContent = `FPS room · ${blockOf(l)[lang]} · ${completedCount}/${TERMINAL_COUNT} terminals · ${done?"finish portal unlocked":"finish locked"} · Q exit`;
    $("#lockTitle").textContent = `L${String(l.id).padStart(2,"0")} chamber ready`;
    updateTaskChecklist();
  }
  function formatMs(ms){
    const safe = Math.max(0, Math.floor(ms));
    const m = Math.floor(safe / 60000);
    const s = Math.floor((safe % 60000) / 1000);
    const mm = safe % 1000;
    return `${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}.${String(mm).padStart(3,"0")}`;
  }
  function startTimer(){
    clearInterval(levelTimer);
    levelStartedAt = performance.now();
    levelEndAt = performance.now() + levelMsLeft;
    updateTimer();
    levelTimer = setInterval(() => {
      levelMsLeft = Math.max(0, levelEndAt - performance.now());
      levelSecondsLeft = Math.ceil(levelMsLeft / 1000);
      updateTimer();
      if(levelMsLeft <= 0){ clearInterval(levelTimer); setTerminal("timer expired · late flag active · finish still possible in demo"); }
    }, 47);
  }
  function updateTimer(){
    const label = formatMs(levelMsLeft);
    const box = $("#timerBox");
    $("#timerLabel").textContent = label;
    $("#timerBar").style.width = `${Math.max(0, Math.min(100, (levelMsLeft/(LEVEL_SECONDS*1000))*100))}%`;
    box.classList.toggle("warning", levelMsLeft <= 60000 && levelMsLeft > 30000);
    box.classList.toggle("danger", levelMsLeft <= 30000);
  }
  function updateTaskChecklist(){
    const el = $("#taskChecklist");
    if(!el || !currentLesson) return;
    const st = getTaskState(currentLesson.id);
    const rows = LEVEL_TASKS.map(k => `<div class="taskChip ${st[k]?"done":""}"><span>${TASK_LABELS[k] || k.toUpperCase()}</span><b>${st[k]?"✓":"○"}</b></div>`);
    rows.push(`<div class="taskChip ${allTasksDone(currentLesson.id)?"done":"lockedFinish"}"><span>FINISH</span><b>${allTasksDone(currentLesson.id)?"OPEN":"LOCKED"}</b></div>`);
    el.innerHTML = rows.join("");
  }
  function exitLevel(){
    hideTransitionOverlay(); closeTask(); justLeft = currentLesson?.id || 0;
    destroyLevel3D(); clearInterval(levelTimer); $("#pointerOverlay").style.display = "none"; openWorld(currentLesson?.world || currentWorld);
  }
  function completeLevel(){
    if(!currentLesson) return;
    const lesson = currentLesson;
    const late = levelMsLeft <= 0;
    const remaining = formatMs(levelMsLeft);
    levelElapsedMs = Math.max(0, LEVEL_SECONDS * 1000 - levelMsLeft);
    justDone = lesson.id;
    save.completed[lesson.id] = { at: new Date().toISOString(), late, remaining, elapsed: formatMs(levelElapsedMs), score: scoreFromTime(levelElapsedMs, late), rank: rankFromTime(levelElapsedMs, late) };
    unlockNext(lesson.id);
    persist();
    clearInterval(levelTimer);
    setWalking(false);
    try{ three?.controls?.unlock(); }catch{}
    setTerminal(`L${String(lesson.id).padStart(2,"0")} complete · replay compiling · ${late?"late flag":"safe clear"}`);
    showReplaySummary(lesson, late, levelElapsedMs, levelMsLeft);
  }
  function rankFromTime(elapsedMs, late=false){
    if(late) return "LATE";
    const pct = elapsedMs / (LEVEL_SECONDS * 1000);
    if(pct <= .35) return "S+";
    if(pct <= .50) return "S";
    if(pct <= .65) return "A";
    if(pct <= .80) return "B";
    if(pct <= .95) return "C";
    return "D";
  }
  function scoreFromTime(elapsedMs, late=false){
    const base = Math.max(0, LEVEL_SECONDS * 1000 - elapsedMs);
    const score = Math.round(base / (LEVEL_SECONDS * 1000) * 100000) + (late ? 0 : 5000);
    return Math.max(0, score);
  }
  function showReplaySummary(lesson, late, elapsedMs, remainingMs){
    replayHoldLesson = lesson;
    const overlay = $("#levelReplay");
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden","false");
    $("#replayKicker").textContent = late ? "LATE CLEAR" : "SAFE CLEAR";
    $("#replayTitle").textContent = `L${String(lesson.id).padStart(2,"0")} COMPLETE`;
    $("#replaySub").textContent = "Broadcast top-camera playback · countdown 10:00.000 · x4 speed";
    $("#replayTime").textContent = formatMs(elapsedMs);
    $("#replayRemaining").textContent = formatMs(remainingMs);
    const rank = rankFromTime(elapsedMs, late), score = scoreFromTime(elapsedMs, late);
    $("#replayRank").textContent = rank;
    $("#replayScore").textContent = "000000";
    $("#rankBar").style.width = "0%";
    $("#replayNote").textContent = "Compiling score...";
    animateScore(score);
    initTopDownReplay();
    renderTopDownReplayAtTime(0, elapsedMs);
    const start = performance.now();
    const lastRecordedMs = replayPath.at(-1)?.t || elapsedMs;
    const playbackTotalMs = Math.max(1, Math.min(elapsedMs, lastRecordedMs));
    const replayDuration = Math.max(900, playbackTotalMs / 4); // run reale, riprodotta a velocità x4
    cancelAnimationFrame(replayAnimation);
    function loop(now){
      const realElapsed = now - start;
      const playbackMs = Math.min(playbackTotalMs, realElapsed * 4);
      renderTopDownReplayAtTime(playbackMs, playbackTotalMs);
      const countdown = Math.max(0, LEVEL_SECONDS * 1000 - playbackMs);
      const pct = Math.min(100, (playbackMs / playbackTotalMs) * 100);
      $("#replayNote").textContent = `TOP CAMERA REC · BRIGHT PASS · TIMER ${formatMs(countdown)} · PLAYBACK x4 · ${pct.toFixed(0)}%`;
      if(realElapsed < replayDuration) replayAnimation = requestAnimationFrame(loop);
      else {
        renderTopDownReplayAtTime(playbackTotalMs, playbackTotalMs);
        $("#replayNote").textContent = `Replay complete · final timer ${formatMs(Math.max(0, LEVEL_SECONDS*1000-playbackTotalMs))} · clear moment reached.`;
      }
    }
    replayAnimation = requestAnimationFrame(loop);
  }
  function animateScore(score){
    const start = performance.now();
    const barPct = Math.min(100, Math.max(0, score / 105000 * 100));
    $("#rankBar").style.width = barPct.toFixed(1) + "%";
    function tick(now){
      const p = Math.min(1, (now - start) / 1400);
      const eased = 1 - Math.pow(1-p, 3);
      $("#replayScore").textContent = String(Math.round(score * eased)).padStart(6,"0");
      if(p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function freeScene(root){ // shapes, paints and pictures leave the graphics card with the room
    root.traverse(o => {
      o.geometry?.dispose();
      for(const m of [o.material].flat()) if(m){ for(const k in m) if(m[k]?.isTexture) m[k].dispose(); m.dispose(); }
    });
  }
  function cleanupTopDownReplay(){
    if(!topReplay) return;
    try{
      freeScene(topReplay.group);
      if(topReplay.group && three?.scene) three.scene.remove(topReplay.group);
      topReplay.renderer?.dispose?.();
    }catch{}
    topReplay = null;
  }
  function initTopDownReplay(){
    cleanupTopDownReplay();
    const canvas = $("#replayCanvas");
    if(!canvas || !three?.scene) return null;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(360, Math.floor(rect.width * dpr));
    canvas.height = Math.max(220, Math.floor(rect.height * dpr));

    const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:false });
    renderer.setPixelRatio(1);
    renderer.setSize(canvas.width, canvas.height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // V12: top replay needs broadcast-style visibility, not the darker FPS ambience.
    renderer.toneMappingExposure = 1.72;
    renderer.setClearColor(0x031225, 1);

    const aspect = canvas.width / canvas.height;
    // Fit all invisible-wall bounds (-24..24) with a small cinematic margin.
    const halfH = 28.5;
    const halfW = halfH * aspect;
    const cam = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 180);
    cam.position.set(0, 74, 0);
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);

    const group = new THREE.Group();
    group.name = "V12_TopDownReplayOverlay";

    // Replay-only light rig: visible only in the recap renderer.
    const replayLightRig = new THREE.Group();
    replayLightRig.name = "V12_ReplayLightRig";
    replayLightRig.add(new THREE.AmbientLight(0xffffff, 1.05));
    const topLight = new THREE.DirectionalLight(0xffffff, 2.35);
    topLight.position.set(0, 60, 0);
    replayLightRig.add(topLight);
    const fillA = new THREE.PointLight(0x66eaff, 18, 80, 1.4);
    fillA.position.set(-18, 18, -18);
    replayLightRig.add(fillA);
    const fillB = new THREE.PointLight(0xffb347, 12, 70, 1.4);
    fillB.position.set(18, 16, 18);
    replayLightRig.add(fillB);
    group.add(replayLightRig);

    // Thin translucent floor overlay to make the arena bounds readable from above.
    const arena = new THREE.Mesh(
      new THREE.PlaneGeometry(48,48),
      new THREE.MeshBasicMaterial({ color:0x0b3550, transparent:true, opacity:.16, depthWrite:false, side:THREE.DoubleSide })
    );
    arena.rotation.x = -Math.PI/2;
    arena.position.y = 1.0;
    group.add(arena);

    const ghost = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 32, 16),
      new THREE.MeshBasicMaterial({ color:0xffa12b, transparent:false })
    );
    ghost.position.set(0, 1.65, 9);
    ghost.renderOrder = 990;
    group.add(ghost);

    const ghostGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: makeReplayGlowTexture(),
      color:0xffb347,
      transparent:true,
      opacity:.88,
      depthTest:false,
      depthWrite:false,
      blending:THREE.AdditiveBlending
    }));
    ghostGlow.scale.set(4.2,4.2,1);
    ghostGlow.position.set(0,1.7,9);
    ghostGlow.renderOrder = 989;
    group.add(ghostGlow);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(1.28, 0.06, 8, 64),
      new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:.95, depthTest:false, blending:THREE.AdditiveBlending })
    );
    halo.rotation.x = Math.PI/2;
    ghost.add(halo);

    const pathLine = new THREE.Mesh(penLine([{ x:0, z:9 }, { x:0, z:9 }]), new THREE.MeshBasicMaterial({ color:0xe02418, side:THREE.DoubleSide, toneMapped:false, transparent:true, depthTest:false }));
    pathLine.renderOrder = 980;
    group.add(pathLine);

    const frameMat = new THREE.LineBasicMaterial({ color:0xffb347, transparent:true, opacity:1.0 });
    const framePts = [
      new THREE.Vector3(-24,1.28,-24), new THREE.Vector3(24,1.28,-24),
      new THREE.Vector3(24,1.28,24), new THREE.Vector3(-24,1.28,24),
      new THREE.Vector3(-24,1.28,-24)
    ];
    const frame = new THREE.Line(new THREE.BufferGeometry().setFromPoints(framePts), frameMat);
    frame.renderOrder = 981;
    group.add(frame);

    const cornerMat = new THREE.MeshBasicMaterial({ color:0xffb347, transparent:true, opacity:.95, depthTest:false });
    [[-24,-24],[24,-24],[24,24],[-24,24]].forEach(([x,z])=>{
      const m = new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.8), cornerMat);
      m.position.set(x,1.38,z);
      group.add(m);
    });

    three.scene.add(group);
    topReplay = { renderer, cam, group, ghost, ghostGlow, halo, pathLine, previousFog: three.scene.fog };
    return topReplay;
  }

  function penLine(points, half=.2){ // lines of the graphics card are one pixel wide: this one is a ribbon on the floor
    const v = [], k = [];
    points.forEach((p, i) => {
      const a = points[Math.max(0, i-1)], b = points[Math.min(points.length-1, i+1)], n = Math.hypot(b.x-a.x, b.z-a.z) || 1, dx = (b.x-a.x)/n*half, dz = (b.z-a.z)/n*half;
      v.push(p.x-dz, 1.24, p.z+dx, p.x+dz, 1.24, p.z-dx);
      if(i) k.push(i*2-2, i*2-1, i*2, i*2-1, i*2+1, i*2);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(k); return g;
  }
  function makeReplayGlowTexture(){
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,"rgba(255,255,255,1)");
    g.addColorStop(.22,"rgba(255,196,92,.75)");
    g.addColorStop(1,"rgba(255,196,92,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,128,128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
  function sampleReplayPositionAt(playbackMs){
    const points = replayPath.length ? replayPath : [{x:0,z:9,t:0}];
    if(points.length === 1 || playbackMs <= points[0].t) return points[0];
    for(let i=1;i<points.length;i++){
      const a = points[i-1], b = points[i];
      if(b.t >= playbackMs){
        const k = Math.max(0, Math.min(1, (playbackMs - a.t) / Math.max(1, b.t - a.t)));
        return { x: a.x + (b.x-a.x)*k, z: a.z + (b.z-a.z)*k, t: playbackMs };
      }
    }
    return points[points.length-1];
  }

  function renderTopDownReplayAtTime(playbackMs=0, totalMs=1){
    if(!topReplay && !initTopDownReplay()){
      drawReplayCanvasByTime(playbackMs, totalMs);
      return;
    }
    const points = replayPath.length ? replayPath : [{x:0,z:9,t:0}];
    const visibleRaw = points.filter(p => p.t <= playbackMs);
    const current = sampleReplayPositionAt(playbackMs);
    visibleRaw.push(current);
    if(visibleRaw.length < 2) visibleRaw.push(current);
    topReplay.pathLine.geometry.dispose();
    topReplay.pathLine.geometry = penLine(visibleRaw);
    topReplay.ghost.position.set(current.x, 1.65, current.z);
    if(topReplay.ghostGlow) topReplay.ghostGlow.position.set(current.x, 1.72, current.z);
    topReplay.halo.rotation.z += 0.12;
    topReplay.halo.scale.setScalar(1 + Math.sin(performance.now()*0.012)*0.08);
    // Broadcast-replay pass: disable fog only for this render so the real room stays readable from above.
    const oldFog = three.scene.fog;
    three.scene.fog = null;
    topReplay.renderer.render(three.scene, topReplay.cam);
    three.scene.fog = oldFog;
  }

  function mapRoomToCanvas(x,z,w,h){
    return { x: w/2 + (x/24)*(w*.42), y: h/2 + (z/24)*(h*.42) };
  }
  function drawReplayCanvasByTime(playbackMs=0, totalMs=1){
    const canvas = $("#replayCanvas"); if(!canvas) return;
    const ctx = canvas.getContext("2d"), w=canvas.width, h=canvas.height;
    if(!ctx) return; // the 3D replay is already using this canvas
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = "rgba(3,8,22,.86)"; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = "rgba(93,246,255,.16)"; ctx.lineWidth = 1;
    for(let i=0;i<=12;i++){ const x=i*w/12; ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for(let i=0;i<=8;i++){ const y=i*h/8; ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }
    const points = replayPath.length ? replayPath : [{x:0,z:9,t:0}];
    const visible = points.filter(p=>p.t<=playbackMs);
    const current = sampleReplayPositionAt(playbackMs);
    visible.push(current);
    ctx.lineWidth = 4; ctx.strokeStyle = "rgba(77,255,177,.85)"; ctx.shadowColor = "rgba(77,255,177,.8)"; ctx.shadowBlur = 14;
    ctx.beginPath();
    visible.forEach((p,i)=>{ const q=mapRoomToCanvas(p.x,p.z,w,h); if(i===0) ctx.moveTo(q.x,q.y); else ctx.lineTo(q.x,q.y); });
    ctx.stroke(); ctx.shadowBlur = 0;
    const lp = mapRoomToCanvas(current.x,current.z,w,h);
    ctx.fillStyle = "#ffb347"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(lp.x, lp.y, 11 + Math.sin(performance.now()*.012)*2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.86)"; ctx.font = "bold 14px ui-monospace,Consolas"; ctx.fillText(`REC TIMER ${formatMs(Math.max(0, LEVEL_SECONDS*1000-playbackMs))} · x4`, 16, 24);
  }
  function returnToMapAfterReplay(){
    cancelAnimationFrame(replayAnimation);
    $("#levelReplay")?.classList.add("hidden");
    transitionOverlay("out", "RETURN TO MAP", "saving clear data · opening world map", () => exitLevel(), 1250);
  }
  function replaySameLevel(){
    const l = replayHoldLesson || currentLesson;
    destroyLevel3D(); clearInterval(levelTimer);
    if(l) enterLevel(l);
  }

  function openTask(task){
    if(task === "start"){ setTerminal("start portal · not a terminal · complete the 5 active terminals"); playSfx("glitch"); return; }
    activeTask = task;
    const l = currentLesson;
    const isDemo = l.id === 1;
    const titles = {
      start: "Start Portal", core:"Core Terminal", concepts:"Concepts Terminal", links:"Connections Terminal", oral:"Oral Trial", forge:"Summary Forge", finish:"Finish Portal"
    };
    $("#taskKicker").textContent = `${code(l)} · ${TASK_LABELS[task]}`;
    $("#taskTitle").textContent = titles[task] || task;
    $("#taskText").textContent = isDemo ? t(`task.${task}`) : t("task.empty").replace("{n}", String(l.id).padStart(2,"0")).replace("{topic}", loc(l.topic));
    $("#taskNote").value = save.notes[`${levelTaskKey(l.id)}:${task}`] || "";
    $("#taskPanel").classList.add("open");
    document.exitPointerLock?.();
    if(!touch.matches) setTimeout(() => $("#taskNote").focus(), 90);
  }
  function closeTask(){
    if(!$("#taskPanel").classList.contains("open")) return;
    $("#taskPanel").classList.remove("open"); keepNote();
  }
  function keepNote(){ // what was written stays, finished or not, also when the page is closed
    const k = `${levelTaskKey(currentLesson.id)}:${activeTask}`, text = $("#taskNote").value;
    if(text) save.notes[k] = text; else delete save.notes[k];
    persist();
  }
  function completeTask(){
    if(!currentLesson || !activeTask) return;
    getTaskState(currentLesson.id)[activeTask] = true;
    closeTask();
    updateTaskChecklist();
    updateLevelObjects();
    playSfx("glitch");
    setTerminal(`${TASK_LABELS[activeTask].toLowerCase()} complete · ${allTasksDone(currentLesson.id)?"finish portal unlocked":"continue"}`);
    three?.resume();
  }

  // ---------- Three.js first-person level ----------
  function loadThree(){ // asked for when the map opens; a failed answer can be asked again
    return asking ||= Promise.all([import("three"), import("three/addons/controls/PointerLockControls.js")])
      .then(([t, p]) => { THREE = t; PointerLockControls = p.PointerLockControls; }, () => { asking = null; });
  }
  function initLevel3D(l){
    destroyLevel3D();
    try{
      if(!THREE) throw Error("three.js not loaded");
      const mount = $("#threeMount");
      three = createThreeState(mount, l);
      $("#threeFallback").classList.add("hidden");
      $("#pointerOverlay").style.display = "grid";
      updateLevelObjects();
    }catch(err){
      console.error(err);
      const box = $("#threeFallback"); box.dataset.i18n = THREE ? "level.noGL" : "level.no3d"; box.textContent = t(box.dataset.i18n); box.classList.remove("hidden");
      setTerminal(`three.js level failed · ${THREE ? "no WebGL in this browser" : "check connection/CDN"}`);
    }
  }
  function createThreeState(mount, l){
    mount.innerHTML = "";
    const renderer = new THREE.WebGLRenderer({ antialias:true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const world = DATA.worlds[l.world];
    scene.fog = new THREE.FogExp2(new THREE.Color(world.color).multiplyScalar(.16), 0.025);
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 500);
    camera.position.set(0, 1.7, 9);
    const controls = new PointerLockControls(camera, renderer.domElement);
    scene.add(controls.getObject());
    // a laptop with a touch screen still has its mouse: it keeps the mouse look
    const mobileMode = touch.matches || !renderer.domElement.requestPointerLock;
    let mobileActive = false;
    let touchLookActive = false;
    let lastTouchX = 0, lastTouchY = 0;
    camera.rotation.order = "YXZ";

    const texLoader = new THREE.TextureLoader();
    const groundTex = texLoader.load("assets/textures/ground.jpg"); groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(18,18);
    const metalTex = texLoader.load("assets/textures/metal.jpg"); metalTex.wrapS = metalTex.wrapT = THREE.RepeatWrapping; metalTex.repeat.set(2,2);

    const ambient = new THREE.AmbientLight(0x9bbcff, .55); scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, 1.4); dir.position.set(6,11,5); scene.add(dir);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(80,80), new THREE.MeshStandardMaterial({ map: groundTex, roughness: .9 }));
    floor.rotation.x = -Math.PI/2; scene.add(floor);
    const grid = new THREE.GridHelper(80, 40, new THREE.Color(world.color), 0x183050); grid.material.transparent=true; grid.material.opacity=.42; scene.add(grid);

    // V12: invisible-wall bounds are also readable in monitor/replay as faint holographic borders.
    const wallFrameMat = new THREE.MeshBasicMaterial({ color:0xffb347, transparent:true, opacity:.075, side:THREE.DoubleSide });
    const wallLineMat = new THREE.LineBasicMaterial({ color:0xffb347, transparent:true, opacity:.72 });
    function addWallPlane(x,z,rotY,w=48){
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), wallFrameMat.clone());
      wall.position.set(x, 1.6, z); wall.rotation.y = rotY; scene.add(wall);
    }
    addWallPlane(0, -24, 0); addWallPlane(0, 24, 0); addWallPlane(-24, 0, Math.PI/2); addWallPlane(24, 0, Math.PI/2);
    const boundPts = [new THREE.Vector3(-24,.04,-24),new THREE.Vector3(24,.04,-24),new THREE.Vector3(24,.04,24),new THREE.Vector3(-24,.04,24),new THREE.Vector3(-24,.04,-24)];
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(boundPts), wallLineMat));

    const room = new THREE.Group(); scene.add(room);
    const objects = [];
    const interactables = [];
    const colliders = [];
    const zaps = [];
    let nearestObj = null;
    const playerBeacon = new THREE.Mesh(new THREE.SphereGeometry(.18,16,12), new THREE.MeshBasicMaterial({ color:0xffb347 }));
    playerBeacon.position.set(0,2.35,0);
    scene.add(playerBeacon);
    const color = new THREE.Color(world.color);
    const accent = new THREE.Color(world.accent);

    function addCollider(group, radius=1.25, kind="object"){
      colliders.push({ group, radius, kind });
    }
    function flashHit(){
      const el = $("#hitFlash");
      if(!el) return;
      el.classList.add("show");
      setTimeout(()=>el.classList.remove("show"), 95);
    }
    function spawnZap(x,z,c=0xff4d7e){
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(.55,.035,8,48),
        new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.95, blending:THREE.AdditiveBlending })
      );
      ring.position.set(x, .18, z);
      ring.rotation.x = Math.PI/2;
      scene.add(ring);
      zaps.push({ mesh:ring, age:0 });
    }
    function setInteractionHint(text, mode=""){
      const el = $("#interactionHint");
      if(!el) return;
      el.textContent = text;
      el.className = `interactionHint glass ${mode}`.trim();
    }
    function taskDone(task){
      return !!getTaskState(currentLesson.id)[task];
    }
    function taskDisplay(task){
      const names = {start:"START PORTAL", core:"CORE", concepts:"CONCEPTS", links:"CONNECTIONS", oral:"ORAL", forge:"FORGE", finish:"FINISH"};
      return names[task] || task.toUpperCase();
    }

    function glowSprite(c){
      const canvas = document.createElement("canvas"); canvas.width = canvas.height = 128;
      const ctx = canvas.getContext("2d");
      const g = ctx.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.18,"rgba(255,255,255,.6)"); g.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.fillRect(0,0,128,128);
      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({ map:tex, color:c, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false });
      const sp = new THREE.Sprite(mat); sp.scale.set(5,5,1); return sp;
    }
    function makeLabel(text){
      const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 128;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "rgba(3,7,25,.82)"; ctx.roundRect(12,18,488,92,22); ctx.fill();
      ctx.strokeStyle = "rgba(160,240,255,.7)"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "white"; ctx.font = "bold 42px system-ui"; ctx.textAlign = "center"; ctx.textBaseline="middle";
      ctx.fillText(text,256,64);
      const tex = new THREE.CanvasTexture(canvas);
      const mat = new THREE.SpriteMaterial({ map:tex, transparent:true });
      const sp = new THREE.Sprite(mat); sp.scale.set(4.2,1.05,1); return sp;
    }
    function terminal(task, x, z, c){
      const group = new THREE.Group(); group.position.set(x,0,z); group.userData.task = task;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.9,1.1,.35,32), new THREE.MeshStandardMaterial({ map: metalTex, color:0x333744, metalness:.7, roughness:.32 })); base.position.y=.18; group.add(base);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(.38,.48,1.8,32), new THREE.MeshStandardMaterial({ color:c, emissive:c, emissiveIntensity:.45, metalness:.15, roughness:.28 })); pillar.position.y=1.1; group.add(pillar);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(.5,32,16), new THREE.MeshStandardMaterial({ color:0xffffff, emissive:c, emissiveIntensity:1.2, roughness:.1 })); orb.position.y=2.25; group.add(orb);
      const light = new THREE.PointLight(c, 3.5, 12, 2); light.position.set(0,2.35,0); group.add(light);
      const sp = glowSprite(c); sp.position.y=2.35; group.add(sp);
      const lab = makeLabel(taskDisplay(task)); lab.position.y=3.25; group.add(lab);
      room.add(group); interactables.push(group); addCollider(group, 1.55, task); objects.push({group, orb, sp, task, label:lab, baseColor:new THREE.Color(c)}); return group;
    }
    function portal(task, x, z, c){
      const group = new THREE.Group(); group.position.set(x,0,z); group.userData.task = task;
      const torus = new THREE.Mesh(new THREE.TorusGeometry(1.35,.13,16,96), new THREE.MeshStandardMaterial({ color:c, emissive:c, emissiveIntensity:.9, metalness:.25, roughness:.16 })); torus.position.y=1.65; torus.rotation.y=Math.PI/2; group.add(torus);
      const core = new THREE.Mesh(new THREE.CircleGeometry(1.05,64), new THREE.MeshBasicMaterial({ color:c, transparent:true, opacity:.35, side:THREE.DoubleSide })); core.position.y=1.65; core.rotation.y=Math.PI/2; group.add(core);
      const light = new THREE.PointLight(c, 5.5, 15, 2); light.position.set(0,1.65,0); group.add(light);
      const lab = makeLabel(task === "finish" ? "FINISH" : "START"); lab.position.y=3.15; group.add(lab);
      room.add(group); interactables.push(group); addCollider(group, 1.9, task); objects.push({group, orb:torus, sp:core, task, label:lab, baseColor:new THREE.Color(c)}); return group;
    }

    portal("start", 0, 12, color);
    terminal("core", -8, 5, color);
    terminal("concepts", 8, 5, accent);
    terminal("links", -8, -4, 0x58ffd1);
    terminal("oral", 8, -4, 0xffd866);
    terminal("forge", 0, -8, 0xff5cc8);
    portal("finish", 0, -15, 0x4dffb1);

    // low-poly landmarks: rings, crystals, pillars
    for(let i=0;i<18;i++){
      const a = i/18*Math.PI*2; const r = 15 + (i%3)*3;
      const h = 1.2 + (i%5)*.45;
      const m = new THREE.Mesh(new THREE.ConeGeometry(.45 + (i%2)*.25, h, 5), new THREE.MeshStandardMaterial({ color:i%2?world.color:world.accent, emissive:i%2?world.color:world.accent, emissiveIntensity:.18, roughness:.28 }));
      m.position.set(Math.cos(a)*r, h/2, Math.sin(a)*r);
      room.add(m); addCollider(m, .75 + (i%2)*.18, "crystal"); objects.push({group:m, orb:m, task:null});
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7,.045,8,128), new THREE.MeshBasicMaterial({ color: color, transparent:true, opacity:.55 })); ring.position.y=.05; ring.rotation.x=Math.PI/2; room.add(ring); objects.push({group:ring, orb:ring});

    const keys = {};
    function bindHoldButton(id, code){
      const el = $(id); if(!el) return;
      const on = e => { e.preventDefault(); keys[code] = true; mobileActive = true; ensureAudio(); };
      const off = e => { e?.preventDefault?.(); keys[code] = false; };
      el.onpointerdown = on; el.onpointerup = off; el.onpointercancel = off; el.onpointerleave = off;
    }
    bindHoldButton("#mobileForward", "KeyW");
    bindHoldButton("#mobileBack", "KeyS");
    bindHoldButton("#mobileLeft", "KeyA");
    bindHoldButton("#mobileRight", "KeyD");
    const mi = $("#mobileInteract"); if(mi) mi.onclick = e => { e.preventDefault(); mobileActive = true; interactNearest(); };
    function down(e){ if($("#taskPanel").classList.contains("open") || !$("#levelReplay").classList.contains("hidden") || returning()) return; keys[e.code]=true; if(e.code === "KeyE"){ holdingE = true; interactNearest(); } }
    function up(e){ keys[e.code]=false; if(e.code === "KeyE") holdingE = false; }
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    function getNearest(){
      const pos = controls.getObject().position; let best=null, dmin=3.35;
      for(const obj of interactables){
        const d = pos.distanceTo(obj.position);
        if(d < dmin){ best = obj; dmin = d; }
      }
      return best ? { obj:best, dist:dmin } : null;
    }
    function interactNearest(){
      const near = getNearest();
      if(near){
        const task = near.obj.userData.task;
        if(task === "finish"){
          if(allTasksDone(currentLesson.id)){ completeLevel(); }
          else { setTerminal("finish locked · complete all 5 terminals first"); setInteractionHint(`FINISH locked · ${terminalDoneCount(currentLesson.id)}/${TERMINAL_COUNT} terminals`, "locked"); }
          playSfx();
        } else {
          openTask(task);
        }
      } else {
        setTerminal(t(mobileMode ? "level.noneTouch" : "level.none").toLowerCase());
        setInteractionHint(t(mobileMode ? "level.noneTouch" : "level.none"), "");
      }
    }
    function lock(){
      if(mobileMode){
        mobileActive = true;
        $("#pointerOverlay").style.display = "none";
        ensureAudio();
        setTerminal("mobile chamber active · left pad move · drag screen look · E/Interact");
      }else{
        controls.lock();
      }
    }
    const lockBtn = $("#lockBtn"); lockBtn.onclick = lock;
    controls.addEventListener("lock",()=>{ $("#pointerOverlay").style.display = "none"; ensureAudio(); });
    controls.addEventListener("unlock",()=>{ for(const k in keys) keys[k] = false; if(!mobileActive && !$("#taskPanel").classList.contains("open") && $("#levelReplay").classList.contains("hidden") && !returning()) $("#pointerOverlay").style.display = "grid"; setWalking(false); });

    if(mobileMode){
      renderer.domElement.addEventListener("pointerdown", e => {
        if(e.pointerType === "mouse") return;
        touchLookActive = true; lastTouchX = e.clientX; lastTouchY = e.clientY;
        try{ renderer.domElement.setPointerCapture(e.pointerId); }catch{}
      });
      renderer.domElement.addEventListener("pointermove", e => {
        if(!touchLookActive || !mobileActive) return;
        const dx = e.clientX - lastTouchX, dy = e.clientY - lastTouchY;
        lastTouchX = e.clientX; lastTouchY = e.clientY;
        camera.rotation.y -= dx * 0.0042;
        camera.rotation.x = Math.max(-1.25, Math.min(1.25, camera.rotation.x - dy * 0.0032));
      });
      renderer.domElement.addEventListener("pointerup", () => touchLookActive = false);
      renderer.domElement.addEventListener("pointercancel", () => touchLookActive = false);
    }

    function maybeSampleReplayPath(pos){
      if(route !== "level") return;
      const now = performance.now();
      if(!levelStartedAt) return;
      if(now - lastReplaySampleAt > 180){
        lastReplaySampleAt = now;
        replayPath.push({ x:pos.x, z:pos.z, t: now - levelStartedAt });
        if(replayPath.length > 3600) replayPath.shift(); // ten minutes and some
      }
    }
    function drawRadar(pos){
      const c = $("#radarCanvas"); if(!c) return;
      const ctx = c.getContext("2d"), w=c.width, h=c.height;
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle = "rgba(3,8,22,.80)"; ctx.fillRect(0,0,w,h);
      ctx.strokeStyle = "rgba(255,164,61,.14)"; ctx.lineWidth = 1;
      for(let i=0;i<=6;i++){ ctx.beginPath(); ctx.moveTo(i*w/6,0); ctx.lineTo(i*w/6,h); ctx.stroke(); }
      for(let i=0;i<=4;i++){ ctx.beginPath(); ctx.moveTo(0,i*h/4); ctx.lineTo(w,i*h/4); ctx.stroke(); }
      ctx.strokeStyle = "rgba(77,255,177,.65)"; ctx.lineWidth = 2; ctx.beginPath();
      const pts = replayPath.slice(-120);
      pts.forEach((p,i)=>{ const q=mapRoomToCanvas(p.x,p.z,w,h); if(i===0) ctx.moveTo(q.x,q.y); else ctx.lineTo(q.x,q.y); });
      ctx.stroke();
      const q = mapRoomToCanvas(pos.x,pos.z,w,h);
      ctx.fillStyle = "#ffb347"; ctx.beginPath(); ctx.arc(q.x,q.y,6,0,Math.PI*2); ctx.fill();
    }
    const clock = new THREE.Clock(), key = mobileMode ? "" : "E · ";
    let gone = false; // the loop of a room ends with the room
    function animate(){
      if(gone) return;
      requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), .05);
      const obj = controls.getObject();
      playerBeacon.position.set(obj.position.x, 2.35, obj.position.z);
      maybeSampleReplayPath(obj.position);
      drawRadar(obj.position);
      const speed = keys.ShiftLeft ? 10 : 6;
      if(controls.isLocked || mobileActive){
        const moving = !!(keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD);
        const beforeX = obj.position.x, beforeZ = obj.position.z;
        if(keys.KeyW) controls.moveForward(speed*dt);
        if(keys.KeyS) controls.moveForward(-speed*dt);
        if(keys.KeyA) controls.moveRight(-speed*dt);
        if(keys.KeyD) controls.moveRight(speed*dt);

        let collided = false;
        const clampedX = Math.max(-24, Math.min(24, obj.position.x));
        const clampedZ = Math.max(-24, Math.min(24, obj.position.z));
        if(obj.position.x !== clampedX || obj.position.z !== clampedZ){ collided = true; obj.position.x = clampedX; obj.position.z = clampedZ; }
        for(const c of colliders){
          const dx = obj.position.x - c.group.position.x;
          const dz = obj.position.z - c.group.position.z;
          const dist = Math.hypot(dx,dz);
          const minDist = c.radius + .42;
          if(dist < minDist && dist > .0001){
            const nx = dx / dist, nz = dz / dist;
            obj.position.x = c.group.position.x + nx * minDist;
            obj.position.z = c.group.position.z + nz * minDist;
            collided = true;
          }
        }
        if(collided && moving){ playCollisionGlitch(); flashHit(); spawnZap(obj.position.x, obj.position.z); setInteractionHint(t("level.zap"), "collision"); }
        obj.position.y = 1.7;
        setWalking(moving && !collided);
      } else {
        setWalking(false);
      }
      const time = performance.now()*.001;
      const near = getNearest();
      if((controls.isLocked || mobileActive) && near){
        const task = near.obj.userData.task;
        const done = task !== "finish" && taskDone(task);
        if(task === "start") setInteractionHint(taskDisplay(task), "");
        else if(task === "finish" && !allTasksDone(currentLesson.id)) setInteractionHint(`${key}FINISH LOCKED · ${terminalDoneCount(currentLesson.id)}/${TERMINAL_COUNT}`, "locked");
        else if(task === "finish") setInteractionHint(`${key}FINISH OPEN`, "ready");
        else setInteractionHint(`${key}${taskDisplay(task)} ${done ? t("level.isDone") : t("level.toDo")}`, done ? "ready" : "");
      }else if(controls.isLocked || mobileActive){
        setInteractionHint(t(mobileMode ? "level.moveTouch" : "level.move"), "");
      }
      for(let zi=zaps.length-1; zi>=0; zi--){
        const z = zaps[zi]; z.age += dt;
        z.mesh.scale.setScalar(1 + z.age*6);
        z.mesh.material.opacity = Math.max(0, 1 - z.age*4);
        if(z.age > .28){ scene.remove(z.mesh); freeScene(z.mesh); zaps.splice(zi,1); }
      }
      objects.forEach((o,i)=>{
        if(o.orb){ o.orb.rotation.y += dt*(.6+i*.015); o.orb.rotation.x += dt*.25; }
        if(o.sp && o.sp.material){ o.sp.material.opacity = .55 + .25*Math.sin(time*2+i); }
        if(o.task && o.group){ o.group.position.y = Math.sin(time*1.8+i)*.05; }
      });
      renderer.render(scene,camera);
    }
    animate();
    function resize(){ renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); }
    window.addEventListener("resize", resize);
    return { renderer, scene, camera, controls, objects, interactables, resize, down, up, mount, stop: () => { gone = true; }, resume: () => { if(mobileMode) return; controls.lock(); setTimeout(() => { if(!gone && !controls.isLocked && !$("#taskPanel").classList.contains("open")) $("#pointerOverlay").style.display = "grid"; }, 400); } };
  }
  function updateLevelObjects(){
    if(!three || !currentLesson) return;
    const st = getTaskState(currentLesson.id);
    for(const o of three.objects){
      if(!o.task || !o.group) continue;
      if(st[o.task]) o.group.traverse(ch => { if(ch.material?.emissive) ch.material.emissiveIntensity = 1.4; });
      if(o.task === "finish"){
        const ok = allTasksDone(currentLesson.id);
        o.group.visible = true;
        o.group.traverse(ch => { if(ch.material){ const m = ch.material; m.userData.full ??= m.opacity; m.opacity = ok ? m.userData.full : .25; m.transparent = !ok || m.userData.full < 1; m.needsUpdate = true; } });
      }
    }
    updateLevelText();
  }
  function destroyLevel3D(){
    cancelAnimationFrame(replayAnimation); $("#levelReplay").classList.add("hidden");
    if(three){ three.stop(); freeScene(three.scene); } // while the camera above is still there to hear it
    cleanupTopDownReplay();
    if(!three) return;
    window.removeEventListener("resize", three.resize);
    window.removeEventListener("keydown", three.down);
    window.removeEventListener("keyup", three.up);
    try{ three.controls.unlock(); three.controls.dispose(); }catch{}
    ["#mobileForward","#mobileBack","#mobileLeft","#mobileRight"].forEach(id=>{ const el=$(id); if(el){ el.onpointerdown=el.onpointerup=el.onpointercancel=el.onpointerleave=null; }});
    const mi=$("#mobileInteract"); if(mi) mi.onclick=null;
    try{ three.renderer.dispose(); three.renderer.forceContextLoss(); three.mount.innerHTML = ""; }catch{}
    setWalking(false);
    three = null;
  }

  // ---------- FX Canvas ----------
  function initFX(){
    const c = $("#fxCanvas"), ctx = c.getContext("2d");
    let w,h,pts=[];
    function resize(){ w=c.width=innerWidth; h=c.height=innerHeight; pts=Array.from({length:80},()=>({x:Math.random()*w,y:Math.random()*h,r:Math.random()*2+0.5,v:Math.random()*0.6+0.2})); }
    resize(); addEventListener("resize", resize);
    function tick(now){
      requestAnimationFrame(tick);
      sampleMusicLevels();
      if(route === "map") sheet.frame(now);
      if(route === "map" || route === "level") return; // the stars are behind, nobody sees them
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation = "lighter";
      pts.forEach(p=>{
        p.y-=p.v*(1+musicSmooth.mid*2.2); if(p.y<0)p.y=h;
        const r = p.r*(1+musicSmooth.beat*1.8);
        ctx.fillStyle = p.r>1.6 ? `rgba(255,92,200,${.28+musicSmooth.treble*.35})` : `rgba(110,240,255,${.34+musicSmooth.mid*.28})`;
        ctx.beginPath(); ctx.arc(p.x + Math.sin(performance.now()*.001+p.r)*8*musicSmooth.bass,p.y,r,0,Math.PI*2); ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";
    }
    requestAnimationFrame(tick);
  }

  let deck = null;
  function initMap(){
    deck = Metal($("#sidePanel"), { frame: 14, light: () => (getComputedStyle(document.documentElement).getPropertyValue("--accent").match(/[0-9a-f]{2}/gi) || ["48","b9","ff"]).map(v => (parseInt(v, 16) / 255) ** 2.2) });
    sheet = createSheet({ data: DATA, stage: $("#mapStage"), isDone, isUnlocked, onPick: id => { playSfx(); pick(id); }, onTravel: travel, name: l => [code(l), loc(l.topic), lessonState(l)].filter(Boolean).join(" · ") });
    addEventListener("resize", () => { if(route === "map") layoutMap(); });
    const step = d => { const l = lessonById(selectedLesson.id + d); if(l){ playSfx(); pick(l.id); } };
    $("#rewBtn").onclick = () => step(-1); $("#ffBtn").onclick = () => step(1);
    $("#mapTape").oninput = e => pick(Number(e.target.value));
    $("#panelPage img").onerror = e => { e.target.removeAttribute("src"); };
    addEventListener("keydown", e => {
      const tape = e.target.id === "mapTape"; // pressed on the tape or on the sheet, a key does the same thing
      if(route !== "map" || e.ctrlKey || e.altKey || e.metaKey || e.target.matches("input") && !tape) return;
      const d = { ArrowUp:-1, ArrowLeft:-1, ArrowDown:1, ArrowRight:1 }[e.key];
      if(d){ e.preventDefault(); step(d); }
      else if(e.key === "Enter" && (e.target === document.body || tape || Number(e.target.dataset.id) === selectedLesson.id) && isUnlocked(selectedLesson.id)){ e.preventDefault(); enterLevel(selectedLesson); }
    });
  }

  function bind(){
    $$("[data-lang]").forEach(b => b.onclick = () => { lang=b.dataset.lang; store.set(langStore, lang); applyLang(); });
    $("#homeBtn").onclick = goMenu;
    $("#startBtn").onclick = () => openWorld("atomic");
    $("#continueBtn").onclick = () => { const open = DATA.lessons.filter(l => isUnlocked(l.id) && !isDone(l.id)); openWorld((open.find(l => l.world === save.currentWorld) || open[0])?.world || save.currentWorld); };
    $$("[data-open-world]").forEach(b => b.onclick = () => openWorld(b.dataset.openWorld));
    $$("[data-route-world]").forEach(b => b.onclick = () => openWorld(b.dataset.routeWorld));
    $("#enterLevelBtn").onclick = () => selectedLesson && enterLevel(selectedLesson);
    $("#markDoneBtn").onclick = () => { const l = selectedLesson; if(!l || !isUnlocked(l.id)) return; save.completed[l.id] = {at:new Date().toISOString(), quick:true}; unlockNext(l.id); persist(); playSfx(); sheet.refresh(l.id); updateProgress(); showLessonPanel(l); setTimeout(() => { if(route === "map" && selectedLesson === l && lessonById(l.id + 1)) pick(l.id + 1); }, 950); };
    $("#exitLevelBtn").onclick = exitLevel;
    $("#replayMapBtn").onclick = returnToMapAfterReplay;
    $("#replayAgainBtn").onclick = replaySameLevel;
    $("#closeTask").onclick = () => { closeTask(); three?.resume(); };
    addEventListener("keydown", e => {
      if(route !== "level" || e.ctrlKey || e.metaKey || returning()) return;
      const open = $("#taskPanel").classList.contains("open");
      if(e.key === "Escape" && open){ closeTask(); three?.resume(); }
      else if(e.code === "KeyQ" && !open) exitLevel(); // also when the room did not open
    });
    $("#mobileExit").onclick = () => { if(route === "level" && !returning()) exitLevel(); };
    $("#taskNote").oninput = () => { if($("#taskPanel").classList.contains("open")) keepNote(); };
    $("#taskNote").addEventListener("keydown", e => { if(holdingE && e.repeat && e.code === "KeyE") e.preventDefault(); });
    $("#closeDebug").onclick = () => $("#debugPanel").classList.add("hidden");
    $("#completeTaskBtn").onclick = completeTask;
    $("#exportBtn").onclick = () => { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([JSON.stringify(save,null,2)],{type:"application/json"})); a.download="fdsdm-save-v12.json"; a.click(); };
    $("#importInput").onchange = async e => { const f=e.target.files[0]; if(!f) return;
      const text = await f.text(); e.target.value = "";
      let good = false; try{ const s = JSON.parse(text); good = !!s.unlocked && typeof s.unlocked === "object"; }catch{}
      if(!good){ setTerminal("not a save file · nothing changed"); return; }
      save = loadSave(text); persist(); updateProgress(); setTerminal("save imported");
    };
    const debug = $("#debugPanel");
    const place = () => { // never over its own key: a second tap in the same place closes it
      debug.removeAttribute("style"); if(debug.classList.contains("hidden")) return;
      const b = $("#debugBtn").getBoundingClientRect(), r = debug.getBoundingClientRect(), below = innerHeight - b.bottom, up = b.top > below;
      if(!b.height || r.left > b.right || r.right < b.left || r.top > b.bottom || r.bottom < b.top) return;
      debug.style.top = up ? "auto" : `${b.bottom + 8}px`; debug.style.bottom = up ? `${innerHeight - b.top + 8}px` : "auto"; debug.style.maxHeight = `${Math.max(b.top, below) - 16}px`;
    };
    const cheats = () => { debug.classList.toggle("hidden"); place(); };
    $("#debugBtn").onclick = cheats; addEventListener("resize", place);
    addEventListener("keydown", e => { if(e.ctrlKey && e.code === "KeyD"){ e.preventDefault(); cheats(); } });
    const again = () => { updateProgress(); if(route === "map"){ sheet.refresh(); showLessonPanel(selectedLesson); } };
    // the game open in a second tab: go on from what the other one has written, not from the copy read at the start
    const reread = () => { save = loadSave(); again(); if(route === "level"){ updateTaskChecklist(); updateLevelObjects(); } };
    addEventListener("storage", e => { if(!e.key || e.key === SAVE_KEY) reread(); });
    addEventListener("pageshow", e => { if(!e.persisted) return; const l = store.get(langStore); if(l && l !== lang){ lang = l === "it" ? "it" : "en"; applyLang(); } reread(); });
    $("#cheatUnlockAll").onclick = () => { DATA.lessons.forEach(l=>save.unlocked[l.id]=true); persist(); again(); setTerminal("cheat · all levels unlocked"); };
    $("#cheatCompleteAll").onclick = () => { DATA.lessons.forEach(l=>{ save.unlocked[l.id]=true; save.completed[l.id]={at:new Date().toISOString(), cheat:true}; }); persist(); again(); setTerminal("cheat · all levels completed"); };
    $("#cheatCompleteCurrent").onclick = () => route === "level" && currentLesson && completeLevel();
    $("#cheatAddTime").onclick = () => { levelMsLeft += LEVEL_SECONDS * 1000; if(route === "level") levelEndAt = performance.now() + levelMsLeft; levelSecondsLeft = Math.ceil(levelMsLeft/1000); updateTimer(); setTerminal("cheat · +10 minutes"); };
    $("#cheatSkipTasks").onclick = () => { if(currentLesson){ const s=getTaskState(currentLesson.id); LEVEL_TASKS.forEach(k=>s[k]=true); persist(); updateLevelObjects(); setTerminal("cheat · 5 terminals completed · finish portal unlocked"); } };
    $("#cheatReset").onclick = () => { if(!confirm(t("debug.sure"))) return; closeTask(); store.drop(SAVE_KEY); save=loadSave(); if(route === "map") pick(1); again(); setTerminal("save reset"); if(route === "level"){ justDone = 0; currentLesson = lessonById(1); exitLevel(); } };
    const say = (id, on, more) => { $(id).setAttribute("aria-pressed", on); $(`${id} .more`).textContent = more; };
    $("#sfxBtn").onclick = () => { sfxEnabled=!sfxEnabled; say("#sfxBtn", sfxEnabled, sfxEnabled ? "" : " OFF"); };
    $("#musicBtn").onclick = async () => {
      musicEnabled=!musicEnabled; say("#musicBtn", musicEnabled, musicEnabled ? "..." : "");
      if(!musicEnabled){ stopAllAudio(); return; }
      const ready = ensureAudio(); updateRouteMusic(); // started by the tap itself: a phone does not let a later moment do it
      await ready; if(musicEnabled) say("#musicBtn", true, " ON");
    };
  }
  async function boot(){ setRoute("loading"); initMap(); bind(); initFX(); applyLang(); updateProgress(); await preloadEssentialAssets(); goMenu(); }
  boot();
})();
