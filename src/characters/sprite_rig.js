/* Skill Arcade sprite rig runtime (image-part version).
 * Uses spec objects from <char>_rig.js (window.SkillArcadeSprites.boy / .girl).
 * Rotations: screen degrees, 0 = rest pose, positive = clockwise. Same bone names as the vector rig:
 * root > torso > head(...), armL/handL, armR/handR, legL, legR. */
(function (root) {
  const sin = Math.sin, abs = Math.abs, max = Math.max, PI = Math.PI;
  const img = (s, base) => {
    const t = s.flip ? `transform="translate(${s.x + s.w / 2} 0) scale(-1 1) translate(${-(s.x + s.w / 2)} 0)"` : '';
    return `<image href="${base}${s.src}" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" ${t} preserveAspectRatio="none"/>`;
  };
  function spritesOf(node, pose, base) {
    if (node.states) { const st = (pose.st && pose.st[node.n]) || node.def; return (node.states[st] || node.states[node.def]).map((s) => img(s, base)).join(''); }
    return (node.sp || []).map((s) => img(s, base)).join('');
  }
  // ---------- layering ----------
  // Front-view arms: hanging -> IN FRONT of the torso (sleeve covers the armhole line); raised -> BEHIND it (sleeve end
  // hidden). Hysteresis (front below 35deg, back above 45deg) stops the arm flip-flopping near the threshold.
  // pose.front = { armR: true } puts an arm above everything (hand at chin/chest); pose.back forces it behind.
  const LAYERED_ARMS = { armL: true, armR: true };
  function armLayer(name, pose, mem) {
    if (pose.front && pose.front[name]) return 'top';
    if (pose.back && pose.back[name]) return 'back';
    if (pose.layer && pose.layer[name]) return pose.layer[name];
    const a = abs((pose.rot && pose.rot[name]) || 0);
    let back = a >= 40;
    if (mem) { const prev = mem[name]; back = prev === undefined ? a >= 40 : (prev ? a > 35 : a >= 45); mem[name] = back; }
    return back ? 'back' : 'front';
  }
  function orderChildren(node, pose, mem) {
    const back = [], front = [], top = [];
    const sort = (c, wasBehind) => {
      if (LAYERED_ARMS[c.n]) { const l = armLayer(c.n, pose, mem); (l === 'top' ? top : l === 'back' ? back : front).push(c); return; }
      (wasBehind ? back : front).push(c);
    };
    (node.behind || []).forEach((c) => sort(c, true));
    (node.kids || []).forEach((c) => sort(c, false));
    return { back, front: front.concat(top) };
  }
  const xf = (node, pp, pose) => {
    // node.r = rest rotation baked into the rig (e.g. a part turned to fit); poses rotate on top of it
    const rot = ((pose.rot && pose.rot[node.n]) || 0) + (node.r || 0), off = (pose.off && pose.off[node.n]) || [0, 0], sc = (pose.s && pose.s[node.n]) || [1, 1];
    const r2 = (v) => Math.round(v * 100) / 100;
    return `translate(${r2(node.p[0] - pp[0] + off[0])} ${r2(node.p[1] - pp[1] + off[1])}) rotate(${r2(rot)}) scale(${r2(sc[0] * 1000) / 1000} ${r2(sc[1] * 1000) / 1000})`;
  };
  const DIM = 'filter:brightness(.9)';   // far-side limbs read as further away (stronger dimming turned the far hand's skin grey-brown)
  function renderNode(node, pp, pose, base) {
    const o = orderChildren(node, pose, null);
    const beh = o.back.map((c) => renderNode(c, node.p, pose, base)).join('');
    const kids = o.front.map((c) => renderNode(c, node.p, pose, base)).join('');
    return `<g id="${node.n}"${node.dim ? ` style="${DIM}"` : ''} transform="${xf(node, pp, pose)}">${beh}<g transform="translate(${-node.p[0]} ${-node.p[1]})">${spritesOf(node, pose, base)}</g>${kids}</g>`;
  }
  // One unified outer contour: dilate the whole silhouette, smooth it, paint it ink behind the art. The filter region is
  // fixed in user space (not the moving bounding box), so the outline never shifts or clips when arms/legs move.
  // silhouette line weight (canvas units): bold outer contour, interior lines stay at the normalised ~5.5
  const OUTLINE_W = 4.2;
  const outlineDef = (id, v) => `<filter id="${id}" filterUnits="userSpaceOnUse" x="${v[0] - v[2] * .4}" y="${v[1] - v[3] * .4}" width="${v[2] * 1.8}" height="${v[3] * 1.8}" color-interpolation-filters="sRGB">
    <feMorphology in="SourceAlpha" operator="dilate" radius="${OUTLINE_W}" result="d"/>
    <feGaussianBlur in="d" stdDeviation="1" result="b"/>
    <feComponentTransfer in="b" result="a"><feFuncA type="linear" slope="3.2" intercept="-1.1"/></feComponentTransfer>
    <feFlood flood-color="#2E2327"/><feComposite in2="a" operator="in" result="o"/>
    <feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  // Straight limb -> the original uncut piece (no seam); bent -> two jointed pieces. The bend ramps in continuously
  // (0 at 8deg, full at 16deg) so switching pieces never makes the hand or foot jump.
  function limbStates(pose, mode) {
    pose.st = Object.assign({}, pose.st); pose.rot = Object.assign({}, pose.rot);
    const T = 8;
    if (mode) {                                    // live playback: mode fixed for the whole animation -> no swaps at all
      for (const [up, lo] of [['armL', 'foreL'], ['armR', 'foreR'], ['legL', 'shinL'], ['legR', 'shinR']]) {
        pose.st[up] = pose.st[lo] = mode[up];
        if (mode[up] === 'whole') pose.rot[lo] = 0;
      }
      return pose;
    }
    const scaled = (n) => pose.s && pose.s[n] && (abs(pose.s[n][0] - 1) > .01 || abs(pose.s[n][1] - 1) > .01);
    for (const [up, lo] of [['armL', 'foreL'], ['armR', 'foreR'], ['legL', 'shinL'], ['legR', 'shinR']]) {
      const r = pose.rot[lo] || 0, a = abs(r);
      const split = a > T || scaled(lo);
      pose.st[up] = pose.st[lo] = split ? 'split' : 'whole';
      pose.rot[lo] = a <= T ? 0 : Math.sign(r) * (a < 2 * T ? (a - T) * 2 : a);
    }
    return pose;
  }
  // shared preparation: limb states, side-view leg correction, front/side rig choice, shadow
  function prepare(kind, pose, opts) {
    pose = limbStates(Object.assign({}, pose), opts.limbMode);
    if (pose.view === 'side' && pose.rot.torso) {
      pose.rot.legN = (pose.rot.legN || 0) - pose.rot.torso; pose.rot.legF = (pose.rot.legF || 0) - pose.rot.torso;
    }
    const baseKind = kind.split('_')[0];
    if (pose.view === 'side' && root.SkillArcadeSprites[baseKind + '_side']) kind = baseKind + '_side';
    const spec = root.SkillArcadeSprites[kind], v = spec.view;
    const rootOff = ((pose.off || {}).root) || [0, 0];
    const lift = max(0, -rootOff[1]), k = 1 / (1 + lift / 160), srx = spec.shadowRx || 230;
    const shadow = { cx: spec.tree.p[0] + rootOff[0], cy: spec.ground || 1198, rx: srx * k, ry: 26 * k * srx / 230, op: (.14 * k).toFixed(3) };
    const w = opts.width || 300, h = opts.height || Math.round(w * v[3] / v[2]);
    return { kind, pose, spec, v, shadow, w, h, base: opts.base || baseKind + '/', flip: opts.flip ? `translate(${v[0] * 2 + v[2]} 0) scale(-1 1)` : '' };
  }
  // static render (pose sheets, thumbnails, server-side)
  function renderSVG(kind, pose, opts) {
    opts = opts || {}; const P = prepare(kind, pose, opts), fid = 'saOutline_' + P.kind;
    const sh = opts.shadow === false ? '' : `<ellipse cx="${P.shadow.cx}" cy="${P.shadow.cy}" rx="${P.shadow.rx}" ry="${P.shadow.ry}" fill="#2E2327" opacity="${P.shadow.op}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${P.v.join(' ')}" width="${P.w}" height="${P.h}" style="overflow:visible"><defs>${outlineDef(fid, P.v)}</defs><g transform="${P.flip}">${sh}<g ${opts.outline === false ? '' : `filter="url(#${fid})"`}>${renderNode(P.spec.tree, [0, 0], P.pose, P.base)}</g></g></svg>`;
  }
  // live render: the SVG is built ONCE (every image and state created up front); each frame only changes transforms,
  // which state is visible, and - only when it really changes - the stacking order. No images are ever re-created,
  // so nothing blinks.
  const NS = 'http://www.w3.org/2000/svg';
  function mk(tag, attrs) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function buildLive(P, outline) {
    const svg = mk('svg', { viewBox: P.v.join(' '), width: P.w, height: P.h, style: 'overflow:visible' });
    const fid = 'saOutline_' + P.kind + '_' + Math.random().toString(36).slice(2, 7);
    svg.innerHTML = `<defs>${outlineDef(fid, P.v)}</defs>`;
    const flipG = mk('g', {}), shadow = mk('ellipse', { fill: '#2E2327' }), body = mk('g', outline ? { filter: `url(#${fid})` } : {});
    flipG.appendChild(shadow); flipG.appendChild(body); svg.appendChild(flipG);
    const image = (s) => { const e = mk('image', { href: P.base + s.src, x: s.x, y: s.y, width: s.w, height: s.h, preserveAspectRatio: 'none' });
      if (s.flip) e.setAttribute('transform', `translate(${s.x + s.w / 2} 0) scale(-1 1) translate(${-(s.x + s.w / 2)} 0)`); return e; };
    function build(node) {
      const g = mk('g', node.dim ? { style: DIM } : {}), spr = mk('g', { transform: `translate(${-node.p[0]} ${-node.p[1]})` }), st = {};
      if (node.states) for (const k in node.states) { const sg = mk('g', { display: 'none' }); node.states[k].forEach((s) => sg.appendChild(image(s))); spr.appendChild(sg); st[k] = sg; }
      else (node.sp || []).forEach((s) => spr.appendChild(image(s)));
      const rec = { node, g, spr, st, cur: null, kids: {}, order: '', tf: '' };
      (node.behind || []).concat(node.kids || []).forEach((c) => { rec.kids[c.n] = build(c); });
      return rec;
    }
    const tree = build(P.spec.tree); body.appendChild(tree.g);
    return { svg, flipG, shadow, tree, kind: P.kind, mem: {}, flip: null };
  }
  function updateLive(L, P) {
    if (L.flip !== P.flip) { L.flipG.setAttribute('transform', P.flip); L.flip = P.flip; }
    const s = P.shadow; L.shadow.setAttribute('cx', s.cx); L.shadow.setAttribute('cy', s.cy); L.shadow.setAttribute('rx', s.rx); L.shadow.setAttribute('ry', s.ry); L.shadow.setAttribute('opacity', s.op);
    (function up(rec, pp) {
      const n = rec.node, tf = xf(n, pp, P.pose);
      if (tf !== rec.tf) { rec.g.setAttribute('transform', tf); rec.tf = tf; }
      if (n.states) {
        let want = (P.pose.st && P.pose.st[n.n]) || n.def; if (!rec.st[want]) want = n.def;
        if (want !== rec.cur) { if (rec.cur) rec.st[rec.cur].setAttribute('display', 'none'); rec.st[want].setAttribute('display', 'inline'); rec.cur = want; }
      }
      const o = orderChildren(n, P.pose, L.mem), key = o.back.map((c) => c.n).join(',') + '|' + o.front.map((c) => c.n).join(',');
      if (key !== rec.order) {
        o.back.forEach((c) => rec.g.appendChild(rec.kids[c.n].g)); rec.g.appendChild(rec.spr); o.front.forEach((c) => rec.g.appendChild(rec.kids[c.n].g));
        rec.order = key;
      }
      o.back.concat(o.front).forEach((c) => up(rec.kids[c.n], n.p));
    })(L.tree, [0, 0]);
  }
  // decide per limb, once per animation, whether it ever bends (sampled over 4 s): bending limbs use the jointed
  // pieces for the WHOLE animation, straight ones the uncut piece - so the art never swaps mid-motion
  const modeCache = new WeakMap();   // sampling 4 s of an animation is not free - do it once per animation, not per play()
  function limbModeFor(anim) {
    const hit = modeCache.get(anim); if (hit) return hit;
    const m = { armL: 'whole', armR: 'whole', legL: 'whole', legR: 'whole' };
    modeCache.set(anim, m);
    for (let t = 0; t < 4; t += 1 / 30) {
      const p = anim(t);
      for (const [up, lo] of [['armL', 'foreL'], ['armR', 'foreR'], ['legL', 'shinL'], ['legR', 'shinR']]) {
        const sc = p.s && p.s[lo] && (abs(p.s[lo][0] - 1) > .01 || abs(p.s[lo][1] - 1) > .01);
        if (abs((p.rot && p.rot[lo]) || 0) > 3 || sc) m[up] = 'split';
      }
    }
    return m;
  }
  // blend two poses (numbers interpolate, face/hand states switch half-way) - smooth changes between animations
  function blendPose(a, b, k) {
    if (!a || a.view !== b.view) return b;
    const mix = (A, B, isPair) => { const o = {}; const keys = new Set(Object.keys(A || {}).concat(Object.keys(B || {})));
      keys.forEach((n) => { const x = (A || {})[n], y = (B || {})[n];
        if (isPair) { const d = n.startsWith('off') || true; const xa = x || (A === a.s || B === b.s ? [1, 1] : [0, 0]), ya = y || (A === a.s || B === b.s ? [1, 1] : [0, 0]); o[n] = [xa[0] + (ya[0] - xa[0]) * k, xa[1] + (ya[1] - xa[1]) * k]; }
        else o[n] = (x || 0) + ((y || 0) - (x || 0)) * k; }); return o; };
    return Object.assign({}, b, { rot: mix(a.rot, b.rot, false), off: mix(a.off, b.off, true), s: mix(a.s, b.s, true), st: k < .5 ? a.st : b.st, front: k < .5 ? a.front : b.front, back: k < .5 ? a.back : b.back });
  }  /* ---------- animation helpers (easing, springs, secondary motion) ---------- */
  const cos = Math.cos, exp = Math.exp, TAU = PI * 2;
  const clamp01 = (x) => max(0, Math.min(1, x));
  const seg = (p, a, b) => clamp01((p - a) / (b - a));                       // progress 0..1 inside [a,b]
  const inOut = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const outCubic = (x) => 1 - Math.pow(1 - x, 3);
  const outBack = (x) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
  // loop envelope: 0 at the start, eases in over 'a' seconds, eases out over the last 'b' seconds of period P -> seamless loops
  const env = (p, P, a, b) => smooth(p / a) * (1 - smooth((p - (P - b)) / b));
  const settle = (t, f, k) => 1 - exp(-k * t) * cos(f * t);                  // spring towards 1 with overshoot
  // natural blink: every ~3.7 s, plus an occasional double blink
  const blinkSt = (t, base) => { const a = t % 3.7, b = t % 11.3; return (a < .11 || (b > .24 && b < .34)) ? 'blink' : (base || 'open'); };
  // secondary motion: hair, bun and headphones lag behind the body's vertical motion (overlapping action)
  function sec(pose, B, t, k) {
    k = k == null ? 1 : k; pose.off = pose.off || {};
    const add = (n, dy) => { const o = pose.off[n] || [0, 0]; pose.off[n] = [o[0], o[1] + dy]; };
    const d = (lag, amt) => (B(t - lag) - B(t)) * amt * k;
    add('head', d(.05, .22)); add('hair_front', d(.08, .10)); add('hair_back', d(.12, .45)); add('headphones', d(.09, .35));
    return pose;
  }
  // front-view leg lift: the whole leg rises (its top tucks up behind the shirt), with light foreshortening of
  // thigh and shin as the knee comes towards the camera. The shoe is never squashed flat.
  function legLift(pose, side, l, amt) {
    pose.s = pose.s || {}; pose.rot = pose.rot || {}; pose.off = pose.off || {};
    const k = l * amt, o = side === 'L' ? 1 : -1;
    const prev = pose.off['leg' + side] || [0, 0];
    pose.off['leg' + side] = [prev[0] + o * 3 * k, prev[1] - 21 * k];
    // thigh and shin keep the same width and stay in line, so the knee never shows a step
    pose.s['leg' + side] = [1 + .02 * k, max(.8, 1 - .06 * k)];
    pose.s['shin' + side] = [1, max(.82, 1 - .06 * k)];
    pose.rot['leg' + side] = (pose.rot['leg' + side] || 0) + o * 2 * k;
  }
  // front-view arm swing: f = how far this arm swings forward (towards the camera), b = how far back.
  // Forward: the forearm points at the camera, so it foreshortens and the hand grows a little - it does NOT cross the body.
  function limbSwing(pose, side, f, b, kind) {
    const o = side === 'L' ? 1 : -1, run = kind === 'run';
    pose.rot = pose.rot || {}; pose.s = pose.s || {};
    pose.rot['arm' + side] = o * ((run ? 18 : 7) + (run ? 4 : 2) * f + (run ? 12 : 5) * b);
    pose.rot['fore' + side] = -o * ((run ? 22 : 4) + (run ? 18 : 10) * f - (run ? 6 : 2) * b);
    // the hand counter-rotates so a fist stays upright (knuckles to camera) instead of tipping sideways with the arm
    pose.rot['hand' + side] = -(pose.rot['arm' + side] + pose.rot['fore' + side]) * (run ? 1 : .5);
    pose.s['arm' + side] = [1, 1 - (run ? .1 : .06) * f];
    // the forearm foreshortens towards the camera; the hand cancels the parent's vertical squash so it keeps its shape
    const fy = run ? .82 - .1 * f + .06 * b : 1 - .16 * f, hs = 1 + (run ? .1 : .06) * f;
    pose.s['fore' + side] = [1, fy];
    pose.s['hand' + side] = [hs, hs / fy];
  }
  const ANIMS = {
    // breathing, slow weight shift, head drift, natural blinks
    idle(t) {
      const br = sin(TAU * t / 3.2), ws = sin(TAU * t / 7);
      const B = (u) => 3 * sin(TAU * u / 3.2);
      return sec({ off: { root: [3.5 * ws, B(t)] }, s: { torso: [1 - .004 * br, 1 + .012 * br] },
        rot: { torso: .8 * ws, head: 1.6 * sin(TAU * t / 5 + 1) - .8 * ws, armL: 5 + 1.2 * br, armR: -5 - 1.2 * br,
          foreL: -4 - 1.5 * sin(TAU * t / 3.2 - .6), foreR: 4 + 1.5 * sin(TAU * t / 3.2 - .6), handL: -2 * br, handR: 2 * br },
        st: { eyes: blinkSt(t), mouth: 'smile' } }, B, t);
    },
    // front-view walk (2 steps / second): contact (body low, feet down) -> passing (one knee lifted towards the camera,
    // body high). Weight shifts over the planted foot, shoulders counter-tilt, the arm opposite the lifted leg swings
    // forward (foreshortened, elbow bent) and the head trails the bob.
    walk(t) {
      const P = 1.0, w = TAU * t / P, s = sin(w);
      const L = Math.pow(max(0, s), 1.2), R = Math.pow(max(0, -s), 1.2);
      const B = (u) => -11 * abs(sin(TAU * u / P)) + 3;
      const pose = { off: { root: [8 * s, B(t)] }, s: { torso: [1, 1 + .015 * abs(s)] },
        rot: { torso: -2.6 * s, head: 2 * s },
        st: { eyes: blinkSt(t), mouth: 'smile' } };
      limbSwing(pose, 'L', R, L, 'walk'); limbSwing(pose, 'R', L, R, 'walk');
      legLift(pose, 'L', L, 1.7); legLift(pose, 'R', R, 1.7);
      pose.rot.legL += -1.5 * R; pose.rot.legR += 1.5 * L;          // planted leg angles in under the body
      return sec(pose, B, t, 1.1);
    },
    // front-view run: high knees, a short airborne moment at each passing, forward lean, strong arm pump with fists
    // ===== SIDE VIEW (profile rig, facing right; hero.flip = true faces left) =====
    // Bones: legN/shinN + armN/foreN/handN = near side (in front), legF/shinF + armF/foreF/handF = far side.
    // Angles: negative = swing forward (to the right), positive = backward.
    // RUN: contact (legs split, body low) -> push-off -> flight (body high) -> passing. Thigh drives forward and
    // up, the shin folds tight behind during recovery, arms pump opposite the legs with ~90deg elbows, forward lean.
    run(t) {
      const P = .62, w = TAU * t / P;
      const leg = (ph) => {
        const a = w + ph, s = sin(a), c = cos(a);
        return { thigh: -38 * s - 6, shin: 18 + 92 * Math.pow(max(0, c), 1.4) + 10 * max(0, s) };
      };
      const n = leg(0), f = leg(PI);
      const B = (u) => -24 * Math.pow(abs(sin(TAU * u / P)), .8) + 10;      // high in flight (legs split), low at passing
      const sw = sin(w);
      const rot = { torso: 10 + 2 * sin(2 * w), head: -6 + 2 * sin(2 * w + .8),
        legN: n.thigh, shinN: n.shin, legF: f.thigh, shinF: f.shin,
        armN: 46 * sw, foreN: -92 + 14 * sw, handN: 10,
        armF: -46 * sw, foreF: -92 - 14 * sw, handF: 10 };
      return sec({ view: 'side', off: { root: [0, B(t)] }, s: { torso: [1, 1 - .02 * abs(sw)] }, rot,
        st: { handN: 'fist', handF: 'fist' } }, B, t, 1.3);
    },
    // WALK (side): heel contact with a straight front leg, the back knee bends as the foot lifts,
    // body highest at passing, relaxed arm swing with a slight elbow bend.
    walkSide(t) {
      const P = 1.05, w = TAU * t / P;
      const leg = (ph) => {
        const a = w + ph, s = sin(a), c = cos(a);
        return { thigh: -24 * s, shin: 4 + 38 * Math.pow(max(0, c), 1.6) };
      };
      const n = leg(0), f = leg(PI), sw = sin(w);
      const B = (u) => -8 * (1 - abs(sin(TAU * u / P))) + 4;
      const lag = 0.4 * 22 * (sin(w - .7) - sw);   // hand angle = how far the arm was a moment ago
      return sec({ view: 'side', off: { root: [0, B(t)] },
        rot: { torso: 3, head: -1.5 + 1.5 * sin(2 * w), legN: n.thigh, shinN: n.shin, legF: f.thigh, shinF: f.shin,
          // relaxed hands trail the arm swing a little (follow-through) and stay curled slightly forward
          armN: 22 * sw, foreN: -14 - 8 * max(0, -sw), handN: -4 + lag, armF: -22 * sw, foreF: -14 - 8 * max(0, sw), handF: -4 - lag },
        st: { handN: 'open', handF: 'open' } }, B, t);
    },
    // IDLE (side): breathing and a small arm sway, for side-scrolling games between runs
    idleSide(t) {
      const br = sin(TAU * t / 3.2), B = (u) => 2.5 * sin(TAU * u / 3.2);
      return sec({ view: 'side', off: { root: [0, B(t)] }, s: { torso: [1, 1 + .01 * br] },
        rot: { torso: .8 * br, head: 1.5 * sin(TAU * t / 5), armN: 3 * br, foreN: -6, armF: -3 * br, foreF: -6 },
        st: { handN: 'open', handF: 'open' } }, B, t);
    },    runFront(t) {
      const P = .56, w = TAU * t / P, s = sin(w);
      const L = Math.pow(max(0, s), .9), R = Math.pow(max(0, -s), .9);
      const B = (u) => -26 * Math.pow(abs(sin(TAU * u / P)), .7) + 6;
      const pose = { off: { root: [6 * s, B(t)] }, s: { torso: [1.01, .97 + .02 * abs(s)] },
        rot: { torso: -2.2 * s, head: 4 + 2.2 * s },
        // arms pump in front of the torso but BEHIND the headphones and head (fists never cover the headset)
        st: { eyes: 'open', mouth: 'grin', handL: 'fist', handR: 'fist' }, layer: { armL: 'front', armR: 'front' } };
      limbSwing(pose, 'L', R, L, 'run'); limbSwing(pose, 'R', L, R, 'run');
      legLift(pose, 'L', L, 2.5); legLift(pose, 'R', R, 2.5);
      return sec(pose, B, t, 1.4);
    },    // anticipation crouch -> stretch take-off -> hang -> squash landing -> recover
    jump(t) {
      const P = 1.5, f = (u) => {
        const p = ((u % P) + P) % P / P;
        const crouch = p < .2 ? inOut(seg(p, 0, .2)) : p < .27 ? 1 - outCubic(seg(p, .2, .27)) : 0;
        const air = p >= .22 && p < .82 ? sin(PI * seg(p, .22, .82)) : 0;
        const land = p >= .8 && p < .97 ? sin(PI * seg(p, .8, .97)) : 0;
        return { p, crouch, air, land };
      };
      const B = (u) => { const k = f(u); return -190 * k.air + 26 * k.crouch + 22 * k.land; };
      const { p, crouch, air, land } = f(t);
      const rise = smooth(seg(p, .14, .34)) * (1 - smooth(seg(p, .8, .98)));   // eased up at take-off, down on landing
      const pose = { off: { root: [0, B(t)] },
        s: { torso: [1 + .05 * crouch + .06 * land - .03 * air, 1 - .07 * crouch - .08 * land + .05 * air] },
        rot: { armL: -12 * crouch + 138 * rise, armR: 12 * crouch - 138 * rise, foreL: -14 * air, foreR: 14 * air,
          handL: -10 * air, handR: 10 * air, head: -3 * air + 4 * land },
        st: { eyes: air > .15 ? 'happy' : (crouch > .3 ? 'open' : blinkSt(t)), mouth: air > .15 ? 'laugh' : (crouch > .3 ? 'flat' : 'smile'),
          handL: air > .15 ? 'palm' : 'relaxed', handR: air > .15 ? 'palm' : 'relaxed' } };   // raised hands in the air show the open palm
      const bend = max(crouch, land) * .9 + air * .6;
      legLift(pose, 'L', bend, 1); legLift(pose, 'R', bend, 1);
      return sec(pose, B, t, 1.3);
    },
    // celebrate: bouncing, arms up with waving forearms, hands follow through
    cheer(t) {
      const w = TAU * t / .55;
      const B = (u) => -22 * Math.pow(abs(sin(TAU * u / 1.1)), .8);
      const b = -B(t) / 22;
      const pose = { off: { root: [0, B(t)] }, s: { torso: [1 - .02 * b, 1 + .03 * b] },
        rot: { armL: 132 + 6 * sin(w), armR: -132 - 6 * sin(w + .4), foreL: -14 + 14 * sin(w), foreR: 14 - 14 * sin(w + .4),
          handL: 14 * sin(w - .9), handR: -14 * sin(w - .5), head: 3.5 * sin(TAU * t / 1.1) },
        st: { eyes: 'happy', mouth: 'laugh', handL: 'palm', handR: 'palm' } };   // raised hands show the open palm
      legLift(pose, 'L', .25 * (1 - b), 1); legLift(pose, 'R', .25 * (1 - b), 1);
      return sec(pose, B, t, 1.2);
    },
    // wave: forearm swings, the hand trails behind it (follow-through), head tilts towards the wave
    wave(t) {
      const w = TAU * t / .7, B = (u) => 2.5 * sin(TAU * u / 1.4);
      return sec({ off: { root: [2 * sin(TAU * t / 1.4), B(t)] },
        rot: { torso: -1.5, armR: -98 + 3 * sin(w), foreR: -40 + 26 * sin(w), handR: -20 * sin(w - 1.1), armL: 5, foreL: -5, head: 4 + 1.5 * sin(w) },
        st: { eyes: blinkSt(t), mouth: 'grin', handR: 'palm' } }, B, t);   // waving hand shows the open palm
    },
    // point: quick raise with overshoot, then hold with a little emphasis pulse
    point(t) {
      const p = t % 3, r = settle(p, 16, 7) * (1 - smooth((p - 2.4) / .6)), B = (u) => 2 * sin(TAU * u / 2);
      return sec({ off: { root: [0, B(t)] }, rot: { torso: -2 * r, armR: -86 * r, foreR: -4 + 3 * sin(TAU * t / .8) * r, handR: 0, armL: 5, foreL: -5, head: -4 * r },
        st: { eyes: blinkSt(t, 'lookR'), mouth: 'smile', handR: r > .5 ? 'point' : 'relaxed' } }, B, t);
    },
    // think: hand to chin, eyes up to the side, slow head tilt
    think(t) {
      const B = (u) => 1.5 * sin(TAU * u / 3);
      return sec({ off: { root: [0, B(t)] }, rot: { armR: 14, foreR: 126, handR: 18 + 3 * sin(TAU * t / 2), armL: 5, foreL: -5, head: -8 + 2.5 * sin(TAU * t / 3.4), torso: -1 },
        st: { eyes: blinkSt(t, 'lookL'), mouth: 'flat', handR: 'fistUp' }, front: { armR: true } }, B, t);
    },
    // sad: slumped posture, head down, slow heavy breathing
    sad(t) {
      const br = sin(TAU * t / 4), B = (u) => 5 + 2 * sin(TAU * u / 4);
      return sec({ off: { head: [0, 10], root: [1.5 * sin(TAU * t / 6), B(t)] }, s: { torso: [1.01, .97 + .008 * br] },
        rot: { head: 7 + br, armL: 2, armR: -2, foreL: -7, foreR: 7, handL: -6, handR: 6 },
        st: { eyes: 'sad', mouth: 'sad' } }, B, t);
    },
    // hit: knock-back with a whip of the head, then damped recovery
    hit(t) {
      const K = (q) => smooth(q / .06) * exp(-5 * max(0, q - .06));       // fast wind-in to the impact, damped recovery
      const p = t % 1.8, k = K(p), osc = cos(14 * p), B = (u) => 10 * K(((u % 1.8) + 1.8) % 1.8);
      const pose = { off: { root: [-30 * k * (.6 + .4 * osc), B(t)] }, s: { torso: [1 + .05 * k, 1 - .06 * k] },
        rot: { torso: -12 * k * osc, head: 18 * k * cos(12 * p + .6), armL: 50 * k, armR: -50 * k, foreL: -35 * k, foreR: 35 * k, handL: 20 * k * osc, handR: -20 * k * osc },
        st: { eyes: p < .7 ? 'surprised' : 'sad', mouth: p < .7 ? 'shout' : 'worry', handL: 'spread', handR: 'spread' }, layer: { armL: 'front', armR: 'front' } };
      legLift(pose, 'L', .5 * k, 1);
      return sec(pose, B, t, 1.4);
    },
    // surprised: jolt up, arms pop out with spring overshoot, then hold
    surprised(t) {
      const p = t % 2.4, pop = settle(p, 18, 6) * (1 - smooth((p - 1.9) / .5)), B = (u) => { const q = ((u % 2.4) + 2.4) % 2.4; return -20 * sin(PI * clamp01(q / .3)); };
      return sec({ off: { root: [0, B(t)] },
        rot: { armL: 40 * pop, armR: -40 * pop, foreL: -18 * pop, foreR: 18 * pop, handL: -8, handR: 8, head: -4 * pop },
        st: { eyes: 'surprised', mouth: p < 1.2 ? 'shout' : 'o', handL: 'spread', handR: 'spread' }, layer: { armL: 'front', armR: 'front' } }, B, t, 1.3);
    },
    // angry: fists clenched, trembling, head shake, "grr" mouth pulses
    angry(t) {
      const B = (u) => 1.5 * sin(u * 31);
      return sec({ off: { root: [1.2 * sin(t * 47), B(t)] }, s: { torso: [1.02, .99] },
        rot: { torso: 1.5 * sin(TAU * t / 1.2), armL: 14, armR: -14, foreL: -34 + 3 * sin(t * 40), foreR: 34 - 3 * sin(t * 40), head: 2.2 * sin(t * 19) },
        st: { eyes: 'angry', mouth: (t % 1.2) < .6 ? 'flat' : 'shout', handL: 'fist', handR: 'fist' } }, B, t);
    },
    // laugh: quick shoulder shakes, hands on the tummy, head tipped back
    laugh(t) {
      const w = TAU * t / .26, B = (u) => -5 * abs(sin(TAU * u / .26));
      return sec({ off: { root: [0, B(t)] }, s: { torso: [1, 1 + .015 * sin(w)] },
        rot: { torso: 1.5 * sin(TAU * t / 1.6), head: -5 + 2.5 * sin(w + 1), armL: -14, armR: 14, foreL: -58, foreR: 58, handL: -10, handR: 10 },
        st: { eyes: 'happy', mouth: 'laugh' }, front: { armL: true, armR: true } }, B, t, 1.3);
    },
    // wink: little head nod that settles, smirk
    wink(t) {
      const p = t % 3, n = 1 - settle(p, 13, 5), e = env(p, 3, .2, .5), B = (u) => 2 * sin(TAU * u / 2);
      return sec({ off: { root: [0, B(t)] }, rot: { head: (6 + 6 * n) * e, torso: 1.5 * e, armL: 5, armR: -5, foreL: -5, foreR: 5 },
        st: { eyes: p > .15 && p < 2.4 ? 'wink' : 'open', mouth: 'smirk' } }, B, t);
    },
    // thumbs up at the chest: elbow stays at the side, forearm comes up across the front so the fist sits on the
    // middle of the chest (below the headphones), thumb pointing up. Slightly bigger hand = closer to camera.
    thumbs(t) {
      const p = t % 3.2, r = settle(p, 13, 6.5) * (1 - smooth((p - 2.6) / .6)), B = (u) => 2 * sin(TAU * u / 2);
      const hs = 1 + .2 * r;   // uniform scale only - a squashed parent + rotated child would skew the hand
      // elbow at the side, forearm angled up ~26deg, so the fist sits in front of its own side of the chest; the wrist
      // bends only 14deg (more and the drawing's straight wrist stub pokes out of the cuff); arm + fore + hand = 96deg
      // keeps the thumb pointing straight up
      return sec({ off: { root: [0, B(t)] }, s: { handR: [hs, hs] },
        rot: { torso: -2 * r, armR: -6 * r, foreR: 116 * r, handR: -14 * r, armL: 5, foreL: -5, head: 5 * r },
        st: { eyes: p > .35 && p < 2.7 ? 'wink' : 'open', mouth: 'grin', handR: r > .5 ? 'thumb' : 'fist' }, front: { armR: true } }, B, t);
    }  };  ANIMS.dash = ANIMS.run;   // old name
  class Character {
    constructor(el, kind, opts) { this.el = el; this.kind = kind; this.opts = opts || {}; this.anim = 'idle'; this.t0 = 0; this.running = false; this.flip = !!this.opts.flip; this.over = null; this.live = null; this.lives = null; this.last = null; this.from = null; }
    // switching animation blends from the current pose over 0.2 s instead of snapping
    play(n) { if (!ANIMS[n]) throw new Error('Unknown animation ' + n); if (n === this.anim && this.running) return this; this.from = this.last; this.fromMode = this.mode; this.blendT0 = performance.now(); this.anim = n; this.mode = null; this.t0 = performance.now(); return this; }
    // force a face/hand state on top of the animation, e.g. hero.express({ eyes: 'angry', mouth: 'shout' }); hero.express(null) clears it
    express(o) { this.over = o; return this; }
    start() { if (this.running) return this; this.running = true; this.t0 = performance.now(); const tick = (now) => { if (!this.running) return; this.draw((now - this.t0) / 1000, now); requestAnimationFrame(tick); }; requestAnimationFrame(tick); return this; }
    stop() { this.running = false; }
    draw(t, now) {
      let pose = ANIMS[this.anim](t);
      if (this.over) pose.st = Object.assign({}, pose.st, this.over);
      if (this.from && now != null) { const k = Math.min(1, (now - this.blendT0) / 200); const e = k * k * (3 - 2 * k); pose = blendPose(this.from, pose, e); if (k >= 1) this.from = null; }
      this.last = pose;
      if (!this.mode) this.mode = limbModeFor(ANIMS[this.anim]);
      let mode = this.mode;
      if (this.from && this.fromMode) { mode = {}; for (const k in this.mode) mode[k] = this.mode[k] === 'split' || this.fromMode[k] === 'split' ? 'split' : 'whole'; }
      const P = prepare(this.kind, pose, { limbMode: mode, flip: this.flip, width: this.opts.width, height: this.opts.height, base: this.opts.base });
      if (typeof document === 'undefined') return;
      // Front and side rigs are both built on the first frame (images load up front) and then only shown/hidden,
      // so switching between e.g. 'idle' and 'run' never shows an empty frame.
      if (!this.lives) {
        this.lives = {}; this.el.innerHTML = '';
        const baseKind = this.kind.split('_')[0];
        for (const k of [baseKind, baseKind + '_side']) {
          if (!root.SkillArcadeSprites[k]) continue;
          const Pk = k === P.kind ? P : prepare(k, k === baseKind ? {} : { view: 'side' }, { width: this.opts.width, height: this.opts.height, base: this.opts.base });
          const L = buildLive(Pk, this.opts.outline !== false);
          L.svg.style.display = 'none'; this.el.appendChild(L.svg); this.lives[k] = L;
          updateLive(L, Pk);
        }
      }
      const L = this.lives[P.kind];
      if (this.live !== L) { if (this.live) this.live.svg.style.display = 'none'; L.svg.style.display = ''; this.live = L; }
      updateLive(L, P);
    }
  }  // register rig data without globals (e.g. from an imported JSON file in a bundler / React app)
  function register(specs) { root.SkillArcadeSprites = Object.assign(root.SkillArcadeSprites || {}, specs); }
  const api = { renderSVG, ANIMS, Character, blendPose, register, _prepare: prepare, _armLayer: armLayer, _limbModeFor: limbModeFor };
  root.SkillArcadeSpriteRig = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;   // CommonJS / bundlers
})(typeof window !== 'undefined' ? window : globalThis);
