/* مصحف الحفظ والمراجعة — التطبيق الكامل: إعدادات + تسلسل «رايح جاي» + صوت حقيقي
   الصوت: everyayah.com (ملف لكل آية). يعمل بلا نت للنص، والصوت بعد تحميل النطاق. */
(function () {
'use strict';

var READERS = [
    { id: 'minshawy', name: 'المنشاوي', folder: 'Minshawy_Murattal_128kbps' },
    { id: 'dussary', name: 'الدوسري', folder: 'Yasser_Ad-Dussary_128kbps' },
    { id: 'muaiqly', name: 'المعيقلي', folder: 'MaherAlMuaiqly128kbps' },
    { id: 'qatami', name: 'القطامي', folder: 'Nasser_Alqatami_128kbps' },
    { id: 'husary', name: 'الحصري', folder: 'Husary_128kbps' },
    { id: 'abdulbasit', name: 'عبدالباسط', folder: 'Abdul_Basit_Murattal_192kbps' },
    { id: 'ghamdi', name: 'الغامدي', folder: 'Ghamadi_40kbps' },
    { id: 'mousa', name: 'عبدالله الموسى', kind: 'timed', key: 'mousa', read: 243, base: 'abdullah-mousa/r1/' },
    { id: 'kurdi', name: 'رعد الكردي', kind: 'timed', key: 'kurdi', read: 221, base: 'raad-kurdi/r1/' },
    { id: 'dukhain', name: 'هيثم الدخين', kind: 'timed', key: 'dukhain', read: 273, base: 'haitham-dukhain/r1/' },
    { id: 'talib', name: 'أحمد بن طالب', kind: 'timed', key: 'talib', read: 137, base: 'ahmad-humaid/r1/',
      missing: [9, 14, 16, 17, 23, 24, 33] },
    { id: 'souilass', name: 'يونس اسويلص', kind: 'whole', base: 'younes-souilass/r1/', note: 'ورش',
      missing: [3,4,5,6,7,8,9,44,49,55,58,59,60,61,62,63,64,65,66,68,69,70,72,74,75,83,84,85,87,88,92,94,96,98,99,100,101,102,103,104,105,106,107,108,109,110,111,113,114] },
    { id: 'abdelrazzaq', name: 'أحمد عبدالرازق نصر', kind: 'off', why: 'مفيش تسجيل مفتوح متاح' },
    { id: 'ebada', name: 'محمد عبادة', kind: 'off', why: 'مفيش تسجيل مفتوح متاح' }
];
var MP3Q_BASE = 'https://cdn.mp3quran.net/audio/';
var checked = {};
var MODES = [
    { id: 'back-forth', name: 'رايح جاي' },
    { id: 'forward', name: 'رايح بس' },
    { id: 'back', name: 'جاي بس' }
];
var SPEEDS = [0.75, 1, 1.25, 1.5];
var AUDIO_BASE = 'https://everyayah.com/data/';
var STORE_KEY = 'mh-state-v1';
var TEST = /[?&]test=1/.test(location.search);

var AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function ar(v) { return String(v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
function arFloat(v) { return ar(String(v).replace('.', '٫')); }
function pad3(n) { return String(n).padStart(3, '0'); }

var inited = false;
function init() {
    var app = document.getElementById('mhApp');
    if (!app || inited) return;
    inited = true;

    var el = {
        app: app,
        sub: document.getElementById('mhSub'),
        theme: document.getElementById('mhTheme'),
        edit: document.getElementById('mhEdit'),
        settings: document.getElementById('mhSettings'),
        chipRange: document.getElementById('mhChipRange'),
        chipReader: document.getElementById('mhChipReader'),
        chipMode: document.getElementById('mhChipMode'),
        chipSpeed: document.getElementById('mhChipSpeed'),
        surah: document.getElementById('mhSurah'),
        from: document.getElementById('mhFrom'),
        to: document.getElementById('mhTo'),
        reader: document.getElementById('mhReaderSel'),
        mode: document.getElementById('mhMode'),
        speed: document.getElementById('mhSpeed'),
        repVal: document.getElementById('mhRepVal'),
        repMinus: document.getElementById('mhRepMinus'),
        repPlus: document.getElementById('mhRepPlus'),
        offline: document.getElementById('mhOffline'),
        offlineState: document.getElementById('mhOfflineState'),
        readerEl: document.getElementById('mhReader'),
        plate: document.getElementById('mhPlate'),
        basmala: document.getElementById('mhBasmala'),
        text: document.getElementById('mhText'),
        strip: document.getElementById('mhStrip'),
        stepCount: document.getElementById('mhStepCount'),
        ayahPos: document.getElementById('mhAyahPos'),
        fill: document.getElementById('mhFill'),
        play: document.getElementById('mhPlay'),
        prev: document.getElementById('mhPrev'),
        next: document.getElementById('mhNext'),
        stop: document.getElementById('mhStop'),
        hint: document.getElementById('mhHint')
    };

    var state = {
        surah: 67, from: 1, to: 5, reader: 'minshawy',
        mode: 'back-forth', repeat: 3, speed: 1,
        index: 0, rep: 1, segPos: 0, playing: false
    };
    restore(state);

    var audio = document.createElement('audio');
    audio.preload = 'auto';
    var pre = document.createElement('audio');
    pre.preload = 'auto';
    document.body.appendChild(audio);
    document.body.appendChild(pre);
    var errCount = 0, wakeLock = null, stripKey = '', testLog = [];

    /* ---------------------------------------------------- utilities */
    function listEntry(n) {
        for (var i = 0; i < window.__MH_LIST__.length; i++)
            if (window.__MH_LIST__[i].n === n) return window.__MH_LIST__[i];
        return { n: n, name: 'سورة ' + ar(n), count: 7 };
    }
    function readerEntry(id) {
        for (var i = 0; i < READERS.length; i++) if (READERS[i].id === id) return READERS[i];
        return READERS[0];
    }
    function modeEntry(id) {
        for (var i = 0; i < MODES.length; i++) if (MODES[i].id === id) return MODES[i];
        return MODES[0];
    }
    function timingsFor(r, surah) {
        var t = window.__MH_TIMINGS__ && r.key && window.__MH_TIMINGS__[r.key];
        return t && t[surah] ? t[surah] : null;
    }
    /* النوع الفعلي للقارئ مع السورة الحالية: ayah | timed | whole | none */
    function kindFor(r, surah) {
        if (r.kind === 'off') return 'none';
        if (r.missing && r.missing.indexOf(surah) !== -1) return 'none';
        if (!r.kind) return 'ayah';
        if (r.kind === 'timed') return timingsFor(r, surah) ? 'timed' : 'whole';
        return 'whole';
    }
    function curKind() { return kindFor(readerEntry(state.reader), state.surah); }
    function readerLabel(r) {
        var c = checked[r.id];
        if (r.kind === 'off') return r.name + ' · غير متاح حاليًا';
        if (c) return r.name + ' · ' + c.label;
        if (!r.kind) return r.name + ' · آية بآية';
        if (r.kind === 'timed') return r.name + ' · بتوقيتات (تكرار آية بآية)';
        return r.name + ' · سورة كاملة فقط' + (r.note ? ' (' + r.note + ')' : '');
    }
    function modeNote() {
        var r = readerEntry(state.reader), k = curKind();
        if (k === 'none') return r.kind === 'off' ? 'القارئ ده غير متاح حاليًا.' :
            'القارئ ' + r.name + ' مالوش سورة ' + listEntry(state.surah).name + ' في المصدر. اختار سورة أو قارئ تاني.';
        if (k === 'whole') return 'القارئ ' + r.name + ' بيتشغل سورة كاملة من غير توقيت للآيات: النطاق والتظليل مش هيشتغلوا، والتكرار بيعيد السورة كلها' +
            (r.note ? ' (رواية ' + r.note + ' والنص المعروض حفص)' : '') + '.';
        return null;
    }
    function bundled(n) {
        for (var i = 0; i < window.__MH_SURAHS__.length; i++)
            if (window.__MH_SURAHS__[i].n === n) return window.__MH_SURAHS__[i];
        return null;
    }
    function rangeArray(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }
    function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail })); }
    function hint(msg) {
        if (!msg) { el.hint.hidden = true; el.hint.textContent = ''; return; }
        el.hint.textContent = msg;
        el.hint.hidden = false;
    }
    function log(kind) {
        if (TEST) testLog.push({ kind: kind, i: state.index, rep: state.rep, p: state.segPos, url: audio.getAttribute('src') });
    }

    /* ---------------------------------------------------- persistence */
    function save() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify({
                surah: state.surah, from: state.from, to: state.to, reader: state.reader,
                mode: state.mode, repeat: state.repeat, speed: state.speed,
                index: state.index, rep: state.rep, segPos: state.segPos
            }));
        } catch (e) {}
    }
    function restore(st) {
        var sv;
        try { sv = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { return; }
        if (!sv) return;
        var entry = null;
        for (var i = 0; i < window.__MH_LIST__.length; i++)
            if (window.__MH_LIST__[i].n === sv.surah) entry = window.__MH_LIST__[i];
        if (!entry) return;
        st.surah = sv.surah;
        st.from = Math.min(Math.max(1, sv.from | 0), entry.count);
        st.to = Math.min(Math.max(st.from, sv.to | 0), entry.count);
        if (READERS.some(function (r) { return r.id === sv.reader && r.kind !== 'off'; })) st.reader = sv.reader;
        if (MODES.some(function (m) { return m.id === sv.mode; })) st.mode = sv.mode;
        st.repeat = Math.min(10, Math.max(1, sv.repeat | 0)) || 3;
        if (SPEEDS.indexOf(+sv.speed) !== -1) st.speed = +sv.speed;
        st.index = Math.max(0, sv.index | 0);
        st.rep = Math.max(1, sv.rep | 0);
        st.segPos = Math.max(0, sv.segPos | 0);
    }
    function clampPosition() {
        var segs = segments();
        if (state.index >= segs.length) { state.index = 0; state.rep = 1; state.segPos = 0; return; }
        var seg = segs[state.index];
        if (state.rep > seg.reps) state.rep = seg.reps;
        if (state.segPos >= seg.ayahs.length) state.segPos = 0;
    }

    /* ------------------------------------------------ playlist model */
    function segments() {
        var from = state.from, to = state.to, reps = state.repeat, out = [], a;
        if (curKind() === 'whole') return [{ type: 'whole', ayahs: [from], reps: reps }];
        if (state.mode === 'back-forth') {
            for (a = from; a <= to; a++) {
                out.push({ type: 'ayah', ayahs: [a], reps: reps });
                if (a > from) out.push({ type: 'range', ayahs: rangeArray(from, a), reps: 1 });
            }
            if (to > from) out.push({ type: 'final', ayahs: rangeArray(from, to), reps: 1 });
        } else if (state.mode === 'forward') {
            for (a = from; a <= to; a++) out.push({ type: 'ayah', ayahs: [a], reps: reps });
        } else {
            out.push({ type: 'range', ayahs: rangeArray(from, to), reps: reps });
        }
        return out;
    }
    function segmentLabel(seg) {
        if (seg.type === 'whole') return 'السورة كاملة';
        if (seg.type === 'final') return 'ختم';
        if (seg.type === 'range') return ar(seg.ayahs[0]) + '–' + ar(seg.ayahs[seg.ayahs.length - 1]);
        return ar(seg.ayahs[0]);
    }
    function curSeg() { return segments()[state.index]; }
    function curAyah() { var s = curSeg(); return s ? s.ayahs[state.segPos] : state.from; }
    function audioUrl(surah, ayah) {
        var r = readerEntry(state.reader);
        if (r.kind) return MP3Q_BASE + r.base + pad3(surah) + '.mp3';
        return AUDIO_BASE + r.folder + '/' + pad3(surah) + pad3(ayah) + '.mp3';
    }
    function bounds(surah, ayah) {
        var t = timingsFor(readerEntry(state.reader), surah);
        return t ? { start: t[2 * (ayah - 1)] / 1000, end: t[2 * (ayah - 1) + 1] / 1000 } : null;
    }
    function curUrl() { return audioUrl(state.surah, curAyah()); }
    function peekNextUrl() {
        var segs = segments(), s = segs[state.index];
        if (!s || curKind() !== 'ayah') return null;
        if (state.segPos < s.ayahs.length - 1) return audioUrl(state.surah, s.ayahs[state.segPos + 1]);
        if (state.rep < s.reps) return audioUrl(state.surah, s.ayahs[0]);
        var n = segs[state.index + 1];
        return n ? audioUrl(state.surah, n.ayahs[0]) : null;
    }

    /* ------------------------------------------------------- render */
    function paintSummary() {
        var entry = listEntry(state.surah);
        el.sub.textContent = entry.name + ' · الآيات ' + ar(state.from) + '–' + ar(state.to);
        el.chipRange.textContent = entry.name + ' ' + ar(state.from) + '–' + ar(state.to);
        el.chipReader.textContent = readerEntry(state.reader).name;
        el.chipMode.textContent = modeEntry(state.mode).name + ' ×' + ar(state.repeat);
        el.chipSpeed.textContent = 'سرعة ' + arFloat(state.speed) + '×';
    }
    function paintSettings() {
        el.surah.value = String(state.surah);
        el.from.value = String(state.from);
        el.to.value = String(state.to);
        el.reader.value = state.reader;
        el.repVal.textContent = ar(state.repeat);
        el.repMinus.disabled = state.repeat <= 1;
        el.repPlus.disabled = state.repeat >= 10;
        var i;
        var modeBtns = el.mode.querySelectorAll('button');
        for (i = 0; i < modeBtns.length; i++)
            modeBtns[i].classList.toggle('is-on', modeBtns[i].dataset.mode === state.mode);
        var speedBtns = el.speed.querySelectorAll('button');
        for (i = 0; i < speedBtns.length; i++)
            speedBtns[i].classList.toggle('is-on', +speedBtns[i].dataset.speed === state.speed);
        el.offline.firstChild.textContent = curKind() === 'ayah' ?
            '⬇ حمّل صوت النطاق (' + ar(state.from) + '–' + ar(state.to) + ') ' : '⬇ حمّل ملف السورة كاملة ';
    }
    function fillSelect(select, items, selected) {
        select.innerHTML = '';
        items.forEach(function (item) {
            var opt = document.createElement('option');
            opt.value = String(item.value);
            opt.textContent = item.label;
            if (item.disabled) opt.disabled = true;
            if (item.value === selected) opt.selected = true;
            select.appendChild(opt);
        });
    }
    function buildSurahSelect() {
        fillSelect(el.surah, window.__MH_LIST__.map(function (s) {
            return { value: s.n, label: s.name + ' (' + ar(s.count) + ')' };
        }), state.surah);
    }
    function buildRangeSelects() {
        var entry = listEntry(state.surah), items = [];
        for (var i = 1; i <= entry.count; i++) items.push({ value: i, label: ar(i) });
        fillSelect(el.from, items, state.from);
        fillSelect(el.to, items, state.to);
    }
    function buildReaderSelect() {
        fillSelect(el.reader, READERS.map(function (r) { return { value: r.id, label: readerLabel(r), disabled: r.kind === 'off' }; }), state.reader);
    }
    function renderText() {
        var entry = listEntry(state.surah);
        el.plate.textContent = 'سورة ' + entry.name;
        var showB = state.surah !== 1 && state.surah !== 9;
        el.basmala.textContent = showB ? (window.__MH_BASMALA__ || '') : '';
        el.basmala.hidden = !showB;
        var b = bundled(state.surah);
        if (!b) { el.text.innerHTML = ''; return; }
        var frag = document.createDocumentFragment();
        b.ayahs.forEach(function (text, i) {
            var n = i + 1;
            var span = document.createElement('span');
            span.className = 'mh-ayah';
            span.dataset.ayah = String(n);
            span.appendChild(document.createTextNode(text + ' '));
            var num = document.createElement('span');
            num.className = 'mh-num';
            num.textContent = ar(n);
            span.appendChild(num);
            frag.appendChild(span);
        });
        el.text.innerHTML = '';
        el.text.appendChild(frag);
        highlight();
    }
    function highlight() {
        var seg = curSeg();
        if (seg && seg.type === 'whole') seg = null;
        var cur = seg ? seg.ayahs[state.segPos] : -1;
        var spans = el.text.querySelectorAll('.mh-ayah');
        for (var i = 0; i < spans.length; i++) {
            var n = +spans[i].dataset.ayah;
            spans[i].classList.toggle('is-out', n < state.from || n > state.to);
            spans[i].classList.toggle('is-current', n === cur);
            spans[i].classList.toggle('is-in-seg', !!seg && n !== cur && seg.ayahs.indexOf(n) !== -1);
        }
        scrollToCurrent();
    }
    function scrollToCurrent() {
        var node = el.text.querySelector('.is-current');
        if (!node) return;
        var box = el.readerEl.getBoundingClientRect();
        var rect = node.getBoundingClientRect();
        var top = el.readerEl.scrollTop + (rect.top - box.top) - (box.height - rect.height) / 2;
        el.readerEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
    function renderStrip() {
        var segs = segments();
        var key = state.surah + '/' + state.from + '-' + state.to + '/' + state.mode + '/' + state.repeat;
        if (key !== stripKey) {
            stripKey = key;
            el.strip.innerHTML = '';
            segs.forEach(function (seg, i) {
                var chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'mh-step';
                chip.dataset.index = String(i);
                chip.innerHTML = segmentLabel(seg) + (seg.reps > 1 ? ' <i>×' + ar(seg.reps) + '</i>' : '');
                chip.setAttribute('aria-label', 'الخطوة ' + ar(i + 1) + ': ' + segmentLabel(seg));
                chip.addEventListener('click', function () { goTo(i); });
                el.strip.appendChild(chip);
            });
        }
        var chips = el.strip.children;
        for (var i = 0; i < chips.length; i++) {
            chips[i].classList.toggle('is-done', i < state.index);
            chips[i].classList.toggle('is-now', i === state.index);
        }
        var now = el.strip.querySelector('.is-now');
        if (now) {
            var box = el.strip.getBoundingClientRect();
            var c = now.getBoundingClientRect();
            el.strip.scrollLeft += (c.left - box.left) - (box.width - c.width) / 2;
        }
    }
    function paintProgress() {
        var segs = segments();
        var seg = segs[state.index] || segs[segs.length - 1];
        var total = segs.length || 1;
        var frac = seg ? (state.rep - 1 + (state.segPos + 1) / seg.ayahs.length) / seg.reps : 0;
        var pct = Math.min(100, ((state.index + frac) / total) * 100);
        el.fill.style.width = Math.max(1.5, pct).toFixed(2) + '%';
        el.stepCount.textContent = 'الخطوة ' + ar(Math.min(state.index + 1, total)) + ' من ' + ar(total);
        if (!seg) { el.ayahPos.textContent = ''; return; }
        if (seg.type === 'whole') {
            el.ayahPos.textContent = 'سورة كاملة · التكرار ' + ar(state.rep) + ' من ' + ar(seg.reps);
        } else if (seg.type === 'ayah') {
            el.ayahPos.textContent = 'الآية ' + ar(seg.ayahs[0]) + ' · التكرار ' + ar(state.rep) + ' من ' + ar(seg.reps);
        } else if (seg.type === 'final') {
            el.ayahPos.textContent = 'ختم النطاق · الآية ' + ar(curAyah()) + ' من ' + ar(state.from) + '–' + ar(state.to);
        } else {
            el.ayahPos.textContent = 'الآية ' + ar(curAyah()) + ' · من ' + ar(seg.ayahs[0]) + ' إلى ' + ar(seg.ayahs[seg.ayahs.length - 1]);
        }
    }
    function paint() {
        clampPosition();
        paintSummary();
        paintSettings();
        renderStrip();
        paintProgress();
        highlight();
        el.app.dataset.playing = state.playing ? 'true' : 'false';
        el.play.setAttribute('aria-label', state.playing ? 'إيقاف مؤقت' : 'تشغيل');
        el.prev.disabled = state.index === 0 && state.segPos === 0;
        setPlaybackState(state.playing ? 'playing' : 'paused');
    }

    /* ------------------------------------------------- audio engine */
    var watch = null;
    function clearWatch() { if (watch) { clearInterval(watch); watch = null; } }
    function playCurrent() {
        var u = curUrl(), kind = curKind();
        clearWatch();
        audio.playbackRate = state.speed;
        var b = kind === 'timed' ? bounds(state.surah, curAyah()) : null;
        if (audio.getAttribute('src') !== u) {
            audio.setAttribute('src', u);
            if (b) seekWhenReady(b.start);
        } else if (b) {
            var ct = audio.currentTime;
            if (!(ct >= b.start - 0.25 && ct < b.end - 0.1)) audio.currentTime = b.start;
        }
        var pr = audio.play();
        if (b) {
            var endAt = b.end - 0.04;
            watch = setInterval(function () {
                if (audio.currentTime >= endAt) { clearWatch(); if (state.playing) advance(); }
            }, 30);
        }
        if (pr && pr.catch) pr.catch(function () {
            state.playing = false;
            paint();
            hint('المتصفح منع التشغيل — دوس ▶ تاني.');
        });
        var nx = kind === 'ayah' ? peekNextUrl() : null;
        if (nx && pre.getAttribute('src') !== nx) pre.setAttribute('src', nx);
        updateMediaSession();
        log('play');
    }
    function seekWhenReady(t) {
        if (audio.readyState >= 1) { audio.currentTime = t; return; }
        var f = function () { audio.removeEventListener('loadedmetadata', f); audio.currentTime = t; };
        audio.addEventListener('loadedmetadata', f);
    }
    function lockScreen() {
        if ('wakeLock' in navigator) {
            navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () {});
        }
    }
    function unlockScreen() {
        if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
    }
    function setPlaybackState(s) {
        if ('mediaSession' in navigator) { try { navigator.mediaSession.playbackState = s; } catch (e) {} }
    }
    function updateMediaSession() {
        if (!('mediaSession' in navigator)) return;
        try {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: 'سورة ' + listEntry(state.surah).name + ' · آية ' + ar(curAyah()),
                artist: readerEntry(state.reader).name,
                album: 'مصحف الحفظ والمراجعة',
                artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
            });
        } catch (e) {}
    }
    if ('mediaSession' in navigator) {
        try {
            navigator.mediaSession.setActionHandler('play', function () { play(); });
            navigator.mediaSession.setActionHandler('pause', function () { pause(); });
            navigator.mediaSession.setActionHandler('previoustrack', function () { prev(); });
            navigator.mediaSession.setActionHandler('nexttrack', function () { next(); });
            navigator.mediaSession.setActionHandler('stop', function () { stop(); });
        } catch (e) {}
    }
    audio.addEventListener('ended', function () {
        if (!state.playing) return;
        clearWatch();
        advance();
    });
    audio.addEventListener('playing', function () { errCount = 0; hint(modeNote()); });
    audio.addEventListener('error', function () {
        if (!state.playing) return;
        if (errCount < 1) {
            errCount++;
            hint('بيحاول يحمّل الصوت تاني…');
            setTimeout(function () { if (state.playing) playCurrent(); }, 1500);
        } else {
            errCount = 0;
            state.playing = false;
            paint();
            hint('الصوت مش بيحمّل. اتأكد من النت، أو حمّل النطاق بلا نت من إعدادات الحفظ.');
        }
    });
    document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && state.playing) lockScreen();
    });

    /* ------------------------------------------------------ playback */
    function play() {
        if (curKind() === 'none') { hint(modeNote()); return; }
        var segs = segments();
        if (state.index >= segs.length) { state.index = 0; state.rep = 1; state.segPos = 0; }
        state.playing = true;
        lockScreen();
        paint();
        playCurrent();
        emit('mh:play', snapshot());
        save();
    }
    function pause() {
        state.playing = false;
        clearWatch();
        audio.pause();
        unlockScreen();
        paint();
        emit('mh:pause', snapshot());
        save();
    }
    function toggle() { state.playing ? pause() : play(); }
    function stop() {
        state.playing = false;
        clearWatch();
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
        pre.removeAttribute('src');
        pre.load();
        unlockScreen();
        state.index = 0; state.rep = 1; state.segPos = 0;
        paint();
        setPlaybackState('none');
        emit('mh:stop', snapshot());
        save();
    }
    function goTo(i) {
        var segs = segments();
        state.index = Math.max(0, Math.min(i, segs.length - 1));
        state.rep = 1; state.segPos = 0;
        paint();
        emit('mh:step', snapshot());
        if (state.playing) playCurrent();
        save();
    }
    function next() {
        var seg = curSeg();
        if (seg && state.segPos < seg.ayahs.length - 1) {
            state.segPos++;
            paint();
            emit('mh:step', snapshot());
            if (state.playing) playCurrent();
            save();
        } else {
            goTo(state.index + 1);
        }
    }
    function prev() {
        if (state.segPos > 0) {
            state.segPos--;
            paint();
            emit('mh:step', snapshot());
            if (state.playing) playCurrent();
            save();
        } else if (state.index > 0) {
            goTo(state.index - 1);
        }
    }
    function advance() {
        var segs = segments();
        var seg = segs[state.index];
        if (!seg) return;
        log('ended');
        if (state.segPos < seg.ayahs.length - 1) {
            state.segPos++;
            paint();
            emit('mh:step', snapshot());
            if (state.playing) playCurrent();
            save();
            return;
        }
        if (state.rep < seg.reps) {
            state.rep++;
            state.segPos = 0;
            paint();
            emit('mh:step', snapshot());
            if (state.playing) playCurrent();
            save();
            return;
        }
        if (state.index >= segs.length - 1) {
            state.playing = false;
            unlockScreen();
            state.rep = seg.reps;
            state.segPos = 0;
            paint();
            el.fill.style.width = '100%';
            hint('تمام، خلصت النطاق كامل 🎉');
            setPlaybackState('none');
            emit('mh:complete', snapshot());
            save();
            return;
        }
        state.index++;
        state.rep = 1;
        state.segPos = 0;
        paint();
        emit('mh:step', snapshot());
        if (state.playing) playCurrent();
        save();
    }
    function snapshot() {
        var segs = segments();
        return {
            state: {
                surah: state.surah, from: state.from, to: state.to, reader: state.reader,
                mode: state.mode, repeat: state.repeat, speed: state.speed,
                index: state.index, rep: state.rep, segPos: state.segPos, playing: state.playing
            },
            segment: segs[state.index] || null,
            segments: segs
        };
    }
    function applySettings() {
        state.playing = false;
        clearWatch();
        audio.pause();
        unlockScreen();
        state.index = 0; state.rep = 1; state.segPos = 0;
        hint(modeNote());
        paint();
        emit('mh:settings', snapshot());
        save();
        offlineStatus();
    }

    /* ---------------------------------------------- offline audio */
    function rangeUrls() {
        var out = [];
        if (curKind() === 'timed' || curKind() === 'whole') return [curUrl()];
        if (curKind() === 'none') return [];
        for (var a = state.from; a <= state.to; a++) out.push(audioUrl(state.surah, a));
        return out;
    }
    function offlineStatus() {
        if (!('caches' in window)) { el.offlineState.textContent = 'مش مدعوم هنا'; return; }
        el.offlineState.textContent = '';
        var urls = rangeUrls();
        caches.open('mh-audio').then(function (c) {
            return Promise.all(urls.map(function (u) { return c.match(u); })).then(function (ms) {
                var have = ms.filter(Boolean).length;
                el.offlineState.textContent = have === 0 ? '' :
                    (have === urls.length ? 'محفوظ ✓ يشتغل بلا نت' : 'محفوظ ' + ar(have) + ' من ' + ar(urls.length));
            });
        }).catch(function () {});
    }
    el.offline.addEventListener('click', function () {
        if (!('caches' in window)) { el.offlineState.textContent = 'مش مدعوم هنا'; return; }
        var urls = rangeUrls();
        if (!urls.length) { el.offlineState.textContent = 'مفيش صوت متاح لتحميله'; return; }
        if (curKind() !== 'ayah' && !window.confirm('القارئ ده صوته ملف سورة كاملة، وهيتحمّل الملف كله (ممكن يوصل عشرات الميجا). تكمل؟')) return;
        el.offline.disabled = true;
        var done = 0, failed = 0;
        caches.open('mh-audio').then(function (c) {
            var chain = Promise.resolve();
            urls.forEach(function (u) {
                chain = chain.then(function () {
                    return c.match(u).then(function (m) {
                        if (m) { done++; return; }
                        return fetch(u).then(function (r) {
                            if (!r.ok) throw new Error('http ' + r.status);
                            return c.put(u, r).then(function () { done++; });
                        }).catch(function () { failed++; });
                    }).then(function () {
                        el.offlineState.textContent = 'جاري التحميل ' + ar(done + failed) + ' من ' + ar(urls.length) + '…';
                    });
                });
            });
            return chain;
        }).then(function () {
            el.offline.disabled = false;
            el.offlineState.textContent = failed === 0 ? 'محفوظ ✓ يشتغل بلا نت' :
                'اتحمّل ' + ar(done) + ' — فشل ' + ar(failed) + '، جرب تاني';
        }).catch(function () {
            el.offline.disabled = false;
            el.offlineState.textContent = 'حصل خطأ — جرب تاني';
        });
    });


    /* ------------------------------------------- فحص روابط الصوت */
    function probe(url) {
        return new Promise(function (resolve) {
            var a = new Audio(), done = false;
            function fin(res) { if (done) return; done = true; clearTimeout(t); a.removeAttribute('src'); a.load(); resolve(res); }
            var t = setTimeout(function () { fin({ ok: false, why: 'انتهت المهلة (١٥ث)' }); }, 15000);
            a.preload = 'metadata';
            a.addEventListener('loadedmetadata', function () { fin({ ok: true, dur: a.duration }); });
            a.addEventListener('error', function () {
                var c = a.error ? a.error.code : 0;
                fin({ ok: false, why: c === 4 ? 'الرابط مش موجود أو الصيغة مش مدعومة' : 'خطأ تحميل (' + c + ')' });
            });
            a.src = url;
        });
    }
    function checkReader(r) {
        if (r.kind === 'off') return Promise.resolve({ cls: 'off', tag: 'FAIL', label: 'غير متاح', why: r.why });
        if (!r.kind) {
            return probe(AUDIO_BASE + r.folder + '/112001.mp3').then(function (p1) {
                if (!p1.ok) return { cls: 'fail', tag: 'FAIL', label: 'آية بآية', why: p1.why };
                return probe(AUDIO_BASE + r.folder + '/112004.mp3').then(function (p4) {
                    return p4.ok ? { cls: 'ok', tag: 'OK', label: 'آية بآية', why: 'آية ١ و٤ اتحملوا' } :
                        { cls: 'fail', tag: 'FAIL', label: 'آية بآية', why: p4.why };
                });
            });
        }
        return probe(MP3Q_BASE + r.base + '112.mp3').then(function (p) {
            if (!p.ok) return { cls: 'fail', tag: 'FAIL', label: 'سورة كاملة فقط', why: p.why };
            if (r.kind === 'whole') return { cls: 'whole', tag: 'WHOLE', label: 'سورة كاملة فقط' + (r.note ? ' (' + r.note + ')' : ''), why: 'مفيش توقيتات للقارئ' };
            var bt = timingsFor(r, 112);
            function judge(arr, src) {
                var okCount = arr && arr.length === 8;
                var mono = okCount && arr[0] < arr[1] && arr[1] <= arr[2] && arr[6] < arr[7];
                var inFile = okCount && arr[7] / 1000 <= p.dur + 0.5;
                if (okCount && mono && inFile) return { cls: 'ok', tag: 'OK read=' + r.read, label: 'بتوقيتات (تكرار آية بآية)', why: src + '، ٤ آيات، ' + Math.round(p.dur) + 'ث' };
                return { cls: 'whole', tag: 'WHOLE', label: 'سورة كاملة فقط', why: 'التوقيتات مش مطابقة' };
            }
            return fetch('https://www.mp3quran.net/api/v3/ayat_timing?surah=112&read=' + r.read).then(function (x) { return x.json(); })
                .then(function (j) {
                    var arr = [];
                    j.sort(function (a, b) { return a.ayah - b.ayah; }).forEach(function (a) { arr.push(a.start_time, a.end_time); });
                    return judge(arr, 'توقيتات حيّة من MP3Quran');
                }).catch(function () { return judge(bt, 'توقيتات مدمجة (الـAPI مردّش)'); });
        });
    }
    var checkBtn = document.getElementById('mhCheck');
    checkBtn.addEventListener('click', function () {
        var list = document.getElementById('mhCheckList'), st = document.getElementById('mhCheckState');
        checkBtn.disabled = true; list.innerHTML = ''; st.textContent = 'بيفحص…';
        var chain = Promise.resolve(), n = 0;
        READERS.forEach(function (r) {
            chain = chain.then(function () { return checkReader(r); }).then(function (res) {
                checked[r.id] = res;
                n++;
                st.textContent = 'اتفحص ' + ar(n) + ' من ' + ar(READERS.length) + '…';
                var li = document.createElement('li');
                li.className = res.cls;
                var name = document.createElement('span');
                name.textContent = r.name + ' — ' + res.why;
                var tag = document.createElement('b');
                tag.textContent = res.tag;
                li.appendChild(name); li.appendChild(tag);
                list.appendChild(li);
                window.__mhCheck = checked;
            });
        });
        chain.then(function () {
            checkBtn.disabled = false;
            st.textContent = 'خلص الفحص';
            buildReaderSelect();
        });
    });

    /* -------------------------------------------------------- events */
    el.theme.addEventListener('click', function () {
        setTheme(el.app.dataset.theme === 'dark' ? 'light' : 'dark');
    });
    el.edit.addEventListener('click', function () {
        var open = el.settings.hasAttribute('hidden');
        if (open) { el.settings.removeAttribute('hidden'); offlineStatus(); }
        else el.settings.setAttribute('hidden', '');
        el.edit.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    [el.chipRange, el.chipReader, el.chipMode, el.chipSpeed].forEach(function (chip) {
        chip.addEventListener('click', function () { el.edit.click(); });
    });
    el.surah.addEventListener('change', function () {
        state.surah = +el.surah.value;
        var entry = listEntry(state.surah);
        state.from = 1;
        state.to = Math.min(entry.count, 5);
        buildRangeSelects();
        renderText();
        applySettings();
    });
    el.from.addEventListener('change', function () {
        state.from = +el.from.value;
        if (state.to < state.from) { state.to = state.from; el.to.value = String(state.to); }
        applySettings();
    });
    el.to.addEventListener('change', function () {
        state.to = +el.to.value;
        if (state.to < state.from) { state.from = state.to; el.from.value = String(state.from); }
        applySettings();
    });
    el.reader.addEventListener('change', function () {
        state.reader = el.reader.value;
        applySettings();
    });
    el.mode.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        state.mode = btn.dataset.mode;
        applySettings();
    });
    el.speed.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        state.speed = +btn.dataset.speed;
        audio.playbackRate = state.speed;
        applySettings();
    });
    el.repMinus.addEventListener('click', function () { state.repeat = Math.max(1, state.repeat - 1); applySettings(); });
    el.repPlus.addEventListener('click', function () { state.repeat = Math.min(10, state.repeat + 1); applySettings(); });
    el.play.addEventListener('click', toggle);
    el.prev.addEventListener('click', prev);
    el.next.addEventListener('click', next);
    el.stop.addEventListener('click', stop);
    document.addEventListener('keydown', function (e) {
        if (e.target.matches('input, select, textarea')) return;
        if (e.code === 'Space') { e.preventDefault(); toggle(); }
        if (e.code === 'ArrowLeft') next();
        if (e.code === 'ArrowRight') prev();
    });

    /* --------------------------------------------------------- theme */
    function setTheme(theme) {
        el.app.dataset.theme = theme;
        document.documentElement.dataset.theme = theme;
        try { localStorage.setItem('mh-theme', theme); } catch (e) {}
    }
    function initialTheme() {
        var param = new URLSearchParams(location.search).get('theme');
        if (param === 'dark' || param === 'light') return param;
        try {
            var saved = localStorage.getItem('mh-theme');
            if (saved === 'dark' || saved === 'light') return saved;
        } catch (e) {}
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    /* ------------------------------------------------------- public */
    window.MushafUI = {
        state: state,
        segments: segments,
        play: play, pause: pause, toggle: toggle, stop: stop,
        next: next, prev: prev, advance: advance, goTo: goTo,
        snapshot: snapshot,
        audioUrl: audioUrl,
        audio: audio,
        setTheme: setTheme,
        set: function (patch) {
            Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
            buildRangeSelects();
            renderText();
            hint(modeNote());
            paint();
            save();
        },
        testLog: function () { return testLog; }
    };

    /* --------------------------------------------------------- boot */
    buildSurahSelect();
    buildRangeSelects();
    buildReaderSelect();
    setTheme(initialTheme());
    renderText();
    paint();
    hint(modeNote());
    if (new URLSearchParams(location.search).get('panel') === 'open') el.edit.click();
}

window.__mhInit = init;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
})();
