// language: JavaScript, file: app.js, target: Browser ES Module
import * as THREE from 'https://esm.sh/three@0.170.0';
import {
  ShaderMount,
  metaballsFragmentShader,
  getShaderColorFromString,
  getShaderNoiseTexture
} from 'https://esm.sh/@paper-design/shaders@0.0.84';

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let parallaxOff = reduceQuery || localStorage.getItem('lv_no_parallax') === '1';

const hdr = document.getElementById('hdr');
const menuBtn = document.getElementById('menuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');
const pxToggle = document.getElementById('pxToggle');
const pxText = document.getElementById('pxText');
const bioDock = document.getElementById('bioDock');
const bioSec = document.getElementById('assinatura');
const bioAvatar = document.getElementById('bioAvatar');
const bioCopy = document.getElementById('bioCopy');

let menuOpen = false;
let bioInView = false;
let shaderMount = null;

// ============================================================
// HEADER & MOBILE DRAWER
// ============================================================
function updateDockVisibility() {
  const pastHero = window.scrollY > 340;
  bioDock.classList.toggle('visible', pastHero && !openMenuState() && !bioInView);
}

function openMenuState() {
  return menuOpen;
}

function setMenuOpen(open) {
  menuOpen = open;
  menuBtn.setAttribute('aria-expanded', String(open));
  mobileDrawer.classList.toggle('open', open);
  mobileDrawer.setAttribute('aria-hidden', String(!open));
  hdr.classList.toggle('menu-open', open);
  updateDockVisibility();
}

menuBtn.addEventListener('click', () => setMenuOpen(!menuOpen));
document.querySelectorAll('[data-close-drawer]').forEach((el) => {
  el.addEventListener('click', () => setMenuOpen(false));
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) setMenuOpen(false);
});

document.querySelectorAll('[data-print]').forEach((btn) => {
  btn.addEventListener('click', () => window.print());
});

// ============================================================
// INTERSECTION OBSERVERS (VISUAL REVEALS & DOCKED CARD)
// ============================================================
const revealIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealIO.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 }
);
document.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

const bioIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      bioInView = entry.isIntersecting;
      updateDockVisibility();
    });
  },
  { threshold: 0.14 }
);
if (bioSec) bioIO.observe(bioSec);
window.addEventListener('scroll', updateDockVisibility, { passive: true });
updateDockVisibility();

// ============================================================
// PAYMENT PLAN SWITCHER (MÃO DE OBRA R$ 1.500,00 / 3)
// ============================================================
const paymentPlans = {
  '15d': {
    summary: 'Parcelamento em 3x de R$ 500,00 · intervalo de 15 dias',
    steps: [
      {
        idx: 'PARCELA 01 / 03',
        when: 'Entrada · Início',
        val: 'R$ 500,00',
        desc: 'Aprovação da proposta e abertura do desenvolvimento.'
      },
      {
        idx: 'PARCELA 02 / 03',
        when: '15 dias',
        val: 'R$ 500,00',
        desc: 'Segunda parcela quinzenal (15 dias após a entrada).'
      },
      {
        idx: 'PARCELA 03 / 03',
        when: '30 dias',
        val: 'R$ 500,00',
        desc: 'Quitação do saldo (15 dias após a 2ª parcela).'
      }
    ]
  },
  '30d': {
    summary: 'Parcelamento em 3x de R$ 500,00 · entrada + 2x de 30 dias',
    steps: [
      {
        idx: 'PARCELA 01 / 03',
        when: 'Entrada · Início',
        val: 'R$ 500,00',
        desc: 'Aprovação da proposta e abertura do desenvolvimento.'
      },
      {
        idx: 'PARCELA 02 / 03',
        when: '30 dias',
        val: 'R$ 500,00',
        desc: 'Primeira parcela mensal (30 dias após a entrada).'
      },
      {
        idx: 'PARCELA 03 / 03',
        when: '60 dias',
        val: 'R$ 500,00',
        desc: 'Segunda parcela mensal (60 dias após a entrada).'
      }
    ]
  }
};

const planTabs = Array.from(document.querySelectorAll('[data-plan]'));
const scheduleGrid = document.getElementById('scheduleGrid');
const planSummary = document.getElementById('planSummary');

function renderPlan(key) {
  const plan = paymentPlans[key];
  if (!plan || !scheduleGrid) return;

  planTabs.forEach((tab) => {
    const active = tab.dataset.plan === key;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-pressed', String(active));
  });

  if (planSummary) planSummary.textContent = plan.summary;

  scheduleGrid.innerHTML = plan.steps
    .map(
      (s) => `
      <div class="sched-step">
        <span class="sched-idx">${s.idx}</span>
        <span class="sched-when">${s.when}</span>
        <span class="sched-val">${s.val}</span>
        <span class="sched-desc">${s.desc}</span>
      </div>`
    )
    .join('');
}

planTabs.forEach((tab) => {
  tab.addEventListener('click', () => renderPlan(tab.dataset.plan));
});
renderPlan('15d');

// ============================================================
// SIMULADOR DO PRIMEIRO MÊS (PDF BASELINE + INTERATIVO)
// ============================================================
const ordersRange = document.getElementById('ordersRange');
const ordersOut = document.getElementById('ordersOut');
const simAmount = document.getElementById('simAmount');
const simBreakdown = document.getElementById('simBreakdown');
const domainChips = Array.from(document.querySelectorAll('[data-domain]'));
const laborToggleChips = Array.from(document.querySelectorAll('[data-include-labor]'));

const simState = {
  orders: 100,
  domainMode: 'range', // 'range' (40-150), 'min' (40), 'max' (150)
  includeLabor: false
};

const brl = (val) =>
  val.toLocaleString('pt-BR', { minimumFractionDigits: val % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });

function updateSimulator() {
  const n = simState.orders;
  const waMin = Math.round(n * 3 * 0.06);
  const waMax = Math.round(n * 3 * 0.07);

  let domMin = 40;
  let domMax = 150;
  if (simState.domainMode === 'min') domMax = 40;
  if (simState.domainMode === 'max') domMin = 150;

  const laborAddon = simState.includeLabor ? 500 : 0;
  const totalMin = domMin + waMin + laborAddon;
  const totalMax = domMax + waMax + laborAddon;

  if (ordersOut) ordersOut.textContent = `${n} pedidos/mês`;
  if (simAmount) {
    simAmount.textContent = totalMin === totalMax ? `R$ ${brl(totalMin)}` : `R$ ${brl(totalMin)}–${brl(totalMax)}`;
  }

  if (simBreakdown) {
    const domStr = domMin === domMax ? `Domínio R$ ${domMin}` : `Domínio R$ ${domMin}–${domMax}`;
    const waStr = `WhatsApp R$ ${waMin}–${waMax} (${n} pedidos × 3 notificações × R$ 0,06–0,07)`;
    const laborStr = simState.includeLabor ? ' + 1ª parcela mão de obra R$ 500' : '';
    simBreakdown.textContent = `${domStr} + ${waStr}${laborStr}.`;
  }
}

if (ordersRange) {
  ordersRange.addEventListener('input', (e) => {
    simState.orders = Number(e.target.value);
    updateSimulator();
  });
}

domainChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    simState.domainMode = chip.dataset.domain;
    domainChips.forEach((c) => c.classList.toggle('active', c === chip));
    updateSimulator();
  });
});

laborToggleChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    simState.includeLabor = chip.dataset.includeLabor === 'true';
    laborToggleChips.forEach((c) => c.classList.toggle('active', c === chip));
    updateSimulator();
  });
});

updateSimulator();

// ============================================================
// MANIFESTO SCRUB WORDS & PARALLAX TOGGLE
// ============================================================
const manifestoSec = document.getElementById('manifesto');
const mRuleTop = document.getElementById('mRuleTop');
const mRuleBot = document.getElementById('mRuleBot');
const mLabel = document.getElementById('mLabel');
const mLead = document.getElementById('mLead');
const mWords = [];

if (mLead) {
  Array.from(mLead.childNodes).forEach((node) => {
    const isRoyal = node.nodeType === 1 && node.classList.contains('mkey');
    node.textContent
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .forEach((w) => {
        const span = document.createElement('span');
        span.className = 'mw';
        if (isRoyal) span.dataset.royal = '1';
        span.textContent = w + ' ';
        mWords.push(span);
      });
  });
  mLead.textContent = '';
  mWords.forEach((s) => mLead.appendChild(s));
}

function applyParallaxState() {
  document.body.classList.toggle('no-parallax', parallaxOff);
  pxToggle.setAttribute('aria-pressed', String(parallaxOff));
  pxText.textContent = parallaxOff ? 'Ativar parallax' : 'Desligar parallax';
  if (shaderMount && typeof shaderMount.setSpeed === 'function') {
    shaderMount.setSpeed(parallaxOff ? 0 : 1);
  }
  if (parallaxOff) {
    mWords.forEach((w) => w.classList.add('lit'));
    if (bioAvatar) bioAvatar.style.transform = 'none';
    if (bioCopy) bioCopy.style.transform = 'none';
  }
}
applyParallaxState();

pxToggle.addEventListener('click', () => {
  parallaxOff = !parallaxOff;
  localStorage.setItem('lv_no_parallax', parallaxOff ? '1' : '0');
  applyParallaxState();
});

// ============================================================
// REAR METABALLS + THREE.JS DOT SPHERE (EXACT AESTHETIC)
// ============================================================
const metaballsEl = document.getElementById('metaballsMount');
try {
  const palette = ['#060d2e', '#1a2ffb', '#2563eb', '#60a5fa', '#dbeafe'].map(getShaderColorFromString);
  const noiseTex = getShaderNoiseTexture();
  function initMetaballs() {
    shaderMount = new ShaderMount(
      metaballsEl,
      metaballsFragmentShader,
      {
        u_colorBack: getShaderColorFromString('#000000'),
        u_colors: palette,
        u_colorsCount: palette.length,
        u_size: 0.83,
        u_count: 10,
        u_noiseTexture: noiseTex
      },
      undefined,
      parallaxOff ? 0 : 1
    );
  }
  if (noiseTex && !noiseTex.complete) noiseTex.addEventListener('load', initMetaballs, { once: true });
  else initMetaballs();
} catch (_) {
  // Fallback stays pure #000000 if WebGL shader fails
}

const visualLayer = document.getElementById('visualLayer');
const canvas = document.getElementById('globeCanvas');
let renderer = null;
let scene = null;
let camera = null;
let group = null;
let arc1 = null;
let arc2 = null;

if (canvas && visualLayer) {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.z = 5.4;

    group = new THREE.Group();
    scene.add(group);

    const N = 1500;
    const positions = new Float32Array(N * 3);
    const colors = new Float32Array(N * 3);
    const cWhite = new THREE.Color('#ffffff');
    const cMuted = new THREE.Color('#71717a');
    const cRoyal = new THREE.Color('#3b82f6');
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = golden * i;
      const r = 1.24;
      positions[i * 3] = Math.cos(theta) * radius * r;
      positions[i * 3 + 1] = y * r;
      positions[i * 3 + 2] = Math.sin(theta) * radius * r;
      const c = i % 17 === 0 ? cRoyal : i % 2 === 0 ? cWhite : cMuted;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    group.add(
      new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ size: 0.025, vertexColors: true, transparent: true, opacity: 0.92 })
      )
    );
    group.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(1.19, 48, 48),
        new THREE.MeshBasicMaterial({ color: 0x020205, transparent: true, opacity: 0.58 })
      )
    );

    arc1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.42, 0.005, 12, 120),
      new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9 })
    );
    arc1.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
    group.add(arc1);

    arc2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.54, 0.004, 12, 120),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })
    );
    arc2.rotation.set(-Math.PI * 0.28, Math.PI * 0.3, 0);
    group.add(arc2);

    const resize = () => {
      const s = visualLayer.clientWidth;
      if (s > 0) renderer.setSize(s, s, false);
    };
    resize();
    window.addEventListener('resize', resize);
  } catch (_) {
    renderer = null;
  }
}

let dragX = 0;
let dragY = 0;
let down = false;
let lx = 0;
let ly = 0;
let mx = 0;
let my = 0;

const isDesktopPointer =
  window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 820;

if (isDesktopPointer && canvas) {
  canvas.addEventListener('pointerdown', (e) => {
    down = true;
    lx = e.clientX;
    ly = e.clientY;
  });
  window.addEventListener('pointerup', () => {
    down = false;
  });
  window.addEventListener('pointermove', (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 0.5;
    my = (e.clientY / window.innerHeight - 0.5) * 0.5;
    if (down) {
      dragY += (e.clientX - lx) * 0.007;
      dragX += (e.clientY - ly) * 0.007;
      lx = e.clientX;
      ly = e.clientY;
    }
  });
}

// ============================================================
// SCROLL LOOP: MANIFESTO + STICKY ISOMETRIC PLATES + SERVICES
// ============================================================
const serviceItems = Array.from(document.querySelectorAll('.service-item'));
const plates = [0, 1, 2, 3].map((i) => document.getElementById('plate' + i));
const clock = new THREE.Clock();

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function animate() {
  const t = parallaxOff ? 0 : clock.getElapsedTime();
  const sy = window.scrollY;
  const vh = window.innerHeight;
  hdr.classList.toggle('scrolled', sy > 24);

  if (group) {
    if (!parallaxOff) {
      group.rotation.y = t * 0.14 + mx + dragY;
      group.rotation.x = 0.22 + my + dragX;
      arc1.rotation.z = t * 0.18;
      arc2.rotation.z = -t * 0.11;
    } else {
      group.rotation.y = 0.45 + mx + dragY;
      group.rotation.x = 0.22 + my + dragX;
    }
  }

  if (!parallaxOff && manifestoSec) {
    const mr = manifestoSec.getBoundingClientRect();
    const mp = clamp01((vh * 0.92 - mr.top) / (vh * 0.65));
    const litCount = Math.round(mp * mWords.length);
    mWords.forEach((w, idx) => w.classList.toggle('lit', idx < litCount));

    const ruleScale = 0.18 + 0.82 * clamp01(mp * 1.25);
    mRuleTop.style.transform = `scaleX(${ruleScale.toFixed(3)})`;
    mRuleBot.style.transform = `scaleX(${ruleScale.toFixed(3)})`;

    if (window.innerWidth >= 820) {
      const labelShift = (0.5 - mr.top / vh) * 32;
      mLabel.style.transform = `translate3d(0, ${Math.max(-22, Math.min(26, labelShift)).toFixed(1)}px, 0)`;
    }
  }

  if (!parallaxOff && bioSec && window.innerWidth >= 820) {
    const br = bioSec.getBoundingClientRect();
    const bNorm = (br.top + br.height * 0.5) / vh - 0.5;
    const clamped = Math.max(-0.5, Math.min(0.5, bNorm));
    if (bioAvatar) bioAvatar.style.transform = `translate3d(0, ${(clamped * -16).toFixed(1)}px, 0)`;
    if (bioCopy) bioCopy.style.transform = `translate3d(0, ${(clamped * 10).toFixed(1)}px, 0)`;
  }

  if (serviceItems.length) {
    const focusY = vh * 0.5;
    let bestIdx = 0;
    let bestDist = Infinity;
    serviceItems.forEach((item, idx) => {
      const r = item.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height * 0.5 - focusY);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    serviceItems.forEach((item, idx) => item.classList.toggle('active', parallaxOff || idx === bestIdx));

    // Map 7 services to 4 architectural plates cleanly
    const activePlate = Math.min(3, Math.floor((bestIdx / serviceItems.length) * 4));
    plates.forEach((plate, idx) => {
      if (!plate) return;
      const poly = plate.querySelector('polygon');
      const isAct = idx === activePlate;
      const lift = parallaxOff ? 0 : isAct ? -12 : idx < activePlate ? -4 : 6;
      plate.style.transform = `translate3d(0, ${lift}px, 0)`;
      poly.setAttribute('stroke', isAct ? '#4d6bff' : 'rgba(255,255,255,0.22)');
      poly.setAttribute('stroke-width', isAct ? '1.8' : '1.1');
      poly.setAttribute('fill', isAct ? 'rgba(26,47,251,0.18)' : '#05060a');
    });
  }

  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
