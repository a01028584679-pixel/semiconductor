// State variables
let dopingType = 'N'; // 'N' or 'P'
let dopingExponent = 16.0; // 10^15 to 10^19
let appliedVoltage = 1.5; // 0 to 5 V

// Dopant Elements Data
const DOPANTS = {
  'N': [
    { id: 'P', name: '인 (Phosphorus)', symbol: 'P', energy: 0.045 },
    { id: 'As', name: '비소 (Arsenic)', symbol: 'As', energy: 0.054 },
    { id: 'Sb', name: '안티모니 (Antimony)', symbol: 'Sb', energy: 0.039 }
  ],
  'P': [
    { id: 'B', name: '붕소 (Boron)', symbol: 'B', energy: 0.045 },
    { id: 'Al', name: '알루미늄 (Aluminum)', symbol: 'Al', energy: 0.067 },
    { id: 'In', name: '인듐 (Indium)', symbol: 'In', energy: 0.160 }
  ]
};
let selectedDopantId = 'P'; // default

// DOM Elements
const btnNType = document.getElementById('btn-n-type');
const btnPType = document.getElementById('btn-p-type');
const selectElement = document.getElementById('select-element');
const sliderDoping = document.getElementById('slider-doping');
const dopingValLabel = document.getElementById('doping-val');
const sliderVoltage = document.getElementById('slider-voltage');
const voltageValLabel = document.getElementById('voltage-val');

const metricIonEnergy = document.getElementById('metric-ion-energy');
const metricIonRate = document.getElementById('metric-ion-rate');
const metricCarrier = document.getElementById('metric-carrier');
const metricConductivity = document.getElementById('metric-conductivity');
const metricDrift = document.getElementById('metric-drift');

const legendCarrier = document.getElementById('legend-carrier');
const legendImpurity = document.getElementById('legend-impurity');
const eduTypeExplanation = document.getElementById('edu-type-explanation');

// Canvases
const latticeCanvas = document.getElementById('lattice-canvas');
const bandCanvas = document.getElementById('band-canvas');
const ctxLattice = latticeCanvas.getContext('2d');
const ctxBand = bandCanvas.getContext('2d');

// Particles list for Lattice animation
let particles = [];
let latticeGrid = [];
const COLS = 8;
const ROWS = 4;

// Particles list for Energy Band animation
let bandParticles = [];

// Physics constants
const q = 1.602e-19; // Electron charge (C)
const ni = 1.5e10; // Intrinsic carrier concentration of Si at 300K (cm^-3)
const sampleLength = 10e-4; // 10 micrometers in cm

// Resize handler
function resizeCanvases() {
  const containerW = latticeCanvas.parentElement.clientWidth;
  latticeCanvas.width = containerW;
  latticeCanvas.height = 250;
  bandCanvas.width = containerW;
  bandCanvas.height = 350; // Increased height for better visibility
  initLatticeGrid();
}
window.addEventListener('resize', resizeCanvases);

// Populate Dopant Dropdown
function populateDopants() {
  if (!selectElement) return;
  selectElement.innerHTML = '';
  const list = DOPANTS[dopingType];
  list.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.symbol} - ${d.name} (${d.energy} eV)`;
    selectElement.appendChild(opt);
  });
  selectedDopantId = list[0].id;
  selectElement.value = selectedDopantId;
}

// Set Dopant Element Select
function setDopantElement(id) {
  selectedDopantId = id;
  updateSimulation();
}

// Set Doping Type
function setDopingType(type) {
  dopingType = type;
  populateDopants();
  
  if (dopingType === 'N') {
    btnNType.classList.add('active');
    btnPType.classList.remove('active');
    document.body.classList.remove('p-type-theme');
    
    // Update labels and classes
    legendCarrier.innerHTML = '<span class="legend-dot electron animated"></span> 자유전자 (e⁻)';
    legendImpurity.innerHTML = '<span class="legend-line dl"></span> 도너 준위 (Ed)';
    legendImpurity.querySelector('.legend-line').className = 'legend-line dl';
    
    eduTypeExplanation.innerHTML = `
      <h3>2. N형 반도체 (N-type)</h3>
      <p>
        실리콘 격자(4가 원소)에 5가 원소인 인(P), 비소(As), 안티모니(Sb) 등을 도핑하면, 공유 결합에 참여하고 남는 <strong>1개의 전자가 자유전자가 됩니다.</strong> 이 여분의 전자는 에너지 밴드에서 도너 준위(Ed)를 형성하며 상온에서 쉽게 전도대로 여기되어 우수한 전도성을 나타냅니다.
      </p>
    `;
  } else {
    btnPType.classList.add('active');
    btnNType.classList.remove('active');
    document.body.classList.add('p-type-theme');
    
    // Update labels and classes
    legendCarrier.innerHTML = '<span class="legend-dot electron animated p-type"></span> 양공 (Hole, h⁺)';
    legendImpurity.innerHTML = '<span class="legend-line dl p-type"></span> 억셉터 준위 (Ea)';
    legendImpurity.querySelector('.legend-line').className = 'legend-line dl p-type';
    
    eduTypeExplanation.innerHTML = `
      <h3>2. P형 반도체 (P-type)</h3>
      <p>
        실리콘 격자(4가 원소)에 3가 원소인 붕소(B), 알루미늄(Al), 인듐(In) 등을 도핑하면, 전자가 1개 부족하여 <strong>양공(Hole)이 생성됩니다.</strong> 양공은 에너지 밴드에서 가전자대 바로 위의 억셉터 준위(Ea)를 형성하며, 주변 가전자대 전자가 양공을 채우는 과정에서 전류가 흐릅니다.
      </p>
    `;
  }
  
  // Custom theme updating for slider thumb via CSS class
  const appContainer = document.querySelector('.app-container');
  if (dopingType === 'P') {
    appContainer.classList.add('p-type-theme');
  } else {
    appContainer.classList.remove('p-type-theme');
  }
  
  updateSimulation();
}

// Update Slider Values
function updateDoping(val) {
  dopingExponent = parseFloat(val);
  const coeff = 1.0;
  dopingValLabel.textContent = `${coeff.toFixed(1)} × 10${getSuperscript(Math.floor(dopingExponent))} cm⁻³`;
  updateSimulation();
}

function updateVoltage(val) {
  appliedVoltage = parseFloat(val);
  voltageValLabel.textContent = `${appliedVoltage.toFixed(1)} V`;
  updateSimulation();
}

function getSuperscript(num) {
  const sups = {
    '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹'
  };
  return num.toString().split('').map(char => sups[char] || char).join('');
}

// Calculations and UI update
function updateSimulation() {
  const dopantList = DOPANTS[dopingType];
  const dopant = dopantList.find(d => d.id === selectedDopantId) || dopantList[0];
  const dE = dopant.energy; // eV
  
  const N_dop = Math.pow(10, dopingExponent);
  
  // Calculate Ionization Rate alpha at 300K
  const kT = 0.0259; // eV (300K thermal energy)
  const Nc = 2.8e19; // cm^-3 (Si effective conduction DOS)
  const Nv = 1.04e19; // cm^-3 (Si effective valence DOS)
  const N_eff = dopingType === 'N' ? Nc : Nv;
  const g = dopingType === 'N' ? 2 : 4; // Degeneracy factor: 2 for donors, 4 for acceptors
  
  // Neutrality equation solver: K * alpha^2 + alpha - 1 = 0
  // where K = (g * N_dop / N_eff) * exp(dE / kT)
  const K = (g * N_dop / N_eff) * Math.exp(dE / kT);
  let alpha = 1.0;
  if (K > 0) {
    alpha = (-1 + Math.sqrt(1 + 4 * K)) / (2 * K);
  }
  
  // Clamp alpha realistically for visualization
  alpha = Math.max(0.001, Math.min(1.0, alpha));
  
  const Nd = dopingType === 'N' ? N_dop : 0;
  const Na = dopingType === 'P' ? N_dop : 0;
  
  // Carrier concentration depends on ionization
  let n = 0, p = 0;
  if (dopingType === 'N') {
    n = N_dop * alpha;
    p = (ni * ni) / n;
  } else {
    p = N_dop * alpha;
    n = (ni * ni) / p;
  }
  
  // Mobility (empirical formula)
  let mu_n = 92 + 1268 / (1 + Math.pow(Nd / 1.3e17, 0.91));
  let mu_p = 47.7 + 447.3 / (1 + Math.pow(Na / 6.3e16, 0.76));
  
  const mu = dopingType === 'N' ? mu_n : mu_p;
  const electricField = appliedVoltage / sampleLength; // V/cm
  
  // Drift velocity (v_d = mu * E)
  const driftVelocity = mu * electricField;
  
  // Conductivity (sigma = q * (n*mu_n + p*mu_p))
  const conductivity = q * (n * mu_n + p * mu_p);
  
  // Update UI Elements
  if (metricIonEnergy) metricIonEnergy.textContent = `${dE.toFixed(3)} eV`;
  if (metricIonRate) metricIonRate.textContent = `${(alpha * 100).toFixed(1)} %`;
  
  const carrierValue = dopingType === 'N' ? n : p;
  metricCarrier.textContent = `${carrierValue.toExponential(2).replace('e+', ' × 10¹')} cm⁻³`;
  metricCarrier.className = `metric-value ${dopingType === 'N' ? 'text-n' : 'text-p'}`;
  
  metricConductivity.textContent = `${conductivity.toExponential(3).replace('e+', ' × 10¹')} S/cm`;
  metricDrift.textContent = appliedVoltage === 0 ? "0.00 cm/s" : `${driftVelocity.toExponential(2).replace('e+', ' × 10¹')} cm/s`;

  // Scale particle representation: baseCount scaled by ionization rate alpha
  const baseCount = Math.floor(2 + (dopingExponent - 15) * 5.5);
  const targetCarriersCount = Math.max(1, Math.round(baseCount * alpha));
  adjustCarriers(targetCarriersCount);
}

// 2D Lattice Grid initialization
function initLatticeGrid() {
  latticeGrid = [];
  const w = latticeCanvas.width;
  const h = latticeCanvas.height;
  
  const colSpacing = w / (COLS + 1);
  const rowSpacing = h / (ROWS + 1);
  
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      latticeGrid.push({
        x: colSpacing * (c + 1),
        y: rowSpacing * (r + 1),
        isDopant: false,
        type: 'Si'
      });
    }
  }
}

// Adjust carriers / dopants in the lattice grid and energy band particles
function adjustCarriers(count) {
  // Clear and update dopant nodes in the grid
  latticeGrid.forEach(node => {
    node.isDopant = false;
    node.type = 'Si';
  });
  
  // Randomly set 'count' nodes as dopants
  const indices = Array.from({length: latticeGrid.length}, (_, i) => i);
  // shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  
  const actualDopantsCount = Math.min(count, latticeGrid.length);
  for (let i = 0; i < actualDopantsCount; i++) {
    const idx = indices[i];
    latticeGrid[idx].isDopant = true;
    latticeGrid[idx].type = selectedDopantId;
  }
  
  // Re-initialize lattice particles (free electrons or holes)
  particles = [];
  for (let i = 0; i < actualDopantsCount; i++) {
    const sourceNode = latticeGrid[indices[i]];
    particles.push({
      x: sourceNode.x + (Math.random() * 20 - 10),
      y: sourceNode.y + (Math.random() * 20 - 10),
      vx: 0,
      vy: 0
    });
  }

  // Re-initialize Energy Band Particles (Double the density for visual impact)
  bandParticles = [];
  const bandW = bandCanvas.width || 600;
  const startX = 60;
  const endX = bandW - 60;
  const activeW = endX - startX;
  const carriersInBand = actualDopantsCount * 2; // More carriers for richer look

  for (let i = 0; i < carriersInBand; i++) {
    bandParticles.push({
      x: startX + Math.random() * activeW,
      // yOffset represents local height offset inside the band
      // N-type electrons float above Ec (negative yOffset)
      // P-type holes float below Ev (positive yOffset)
      yOffset: dopingType === 'N' ? -(8 + Math.random() * 45) : (8 + Math.random() * 45),
      vx: (Math.random() - 0.5) * 1.2,
      vy: (Math.random() - 0.5) * 1.2
    });
  }
}

// Band carriers animation phase
let bandPhase = 0;

// Animation Loop
function animate() {
  requestAnimationFrame(animate);
  
  const w = latticeCanvas.width;
  const h = latticeCanvas.height;
  
  // --- 1. LATTICE CANVAS RENDER ---
  ctxLattice.clearRect(0, 0, w, h);
  
  // Draw covalent bond lines
  ctxLattice.strokeStyle = 'rgba(30, 48, 88, 0.4)';
  ctxLattice.lineWidth = 2;
  
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const node = latticeGrid[idx];
      if (!node) continue;
      
      // Horizontal bond
      if (c < COLS - 1) {
        const nextNode = latticeGrid[r * COLS + c + 1];
        ctxLattice.beginPath();
        ctxLattice.moveTo(node.x, node.y);
        ctxLattice.lineTo(nextNode.x, nextNode.y);
        ctxLattice.stroke();
      }
      // Vertical bond
      if (r < ROWS - 1) {
        const downNode = latticeGrid[(r + 1) * COLS + c];
        ctxLattice.beginPath();
        ctxLattice.moveTo(node.x, node.y);
        ctxLattice.lineTo(downNode.x, downNode.y);
        ctxLattice.stroke();
      }
    }
  }
  
  // Draw Atoms
  latticeGrid.forEach(node => {
    ctxLattice.beginPath();
    ctxLattice.arc(node.x, node.y, 14, 0, Math.PI * 2);
    
    if (node.isDopant) {
      if (node.type === 'P') {
        ctxLattice.fillStyle = '#1e40af'; // Blue P-core
        ctxLattice.strokeStyle = '#60a5fa';
      } else {
        ctxLattice.fillStyle = '#831843'; // Pink B-core
        ctxLattice.strokeStyle = '#f472b6';
      }
    } else {
      ctxLattice.fillStyle = '#1e293b'; // Grey Si-core
      ctxLattice.strokeStyle = '#475569';
    }
    ctxLattice.lineWidth = 2;
    ctxLattice.fill();
    ctxLattice.stroke();
    
    // Label
    ctxLattice.fillStyle = '#cbd5e1';
    ctxLattice.font = '10px Outfit';
    ctxLattice.textAlign = 'center';
    ctxLattice.textBaseline = 'middle';
    ctxLattice.fillText(node.type, node.x, node.y);
  });
  
  // Update & Draw Carriers (Particles)
  const electricFieldForce = appliedVoltage * 0.45;
  const particleColor = dopingType === 'N' ? 'var(--neon-cyan)' : 'var(--neon-magenta)';
  const glowColor = dopingType === 'N' ? 'var(--neon-cyan-glow)' : 'var(--neon-magenta-glow)';
  
  particles.forEach(p => {
    // Thermal/Random walk velocity
    const thermalSpeed = 0.8;
    p.vx += (Math.random() - 0.5) * thermalSpeed;
    p.vy += (Math.random() - 0.5) * thermalSpeed;
    
    // Drift velocity contribution
    if (dopingType === 'N') {
      p.vx += electricFieldForce * 0.15; // Electrons drift Right
    } else {
      p.vx -= electricFieldForce * 0.15; // Holes drift Left
    }
    
    // Limit speed
    const maxSpeed = 3.5;
    const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }
    
    // Position update
    p.x += p.vx;
    p.y += p.vy;
    
    // Boundary collision/wrap-around
    if (p.x < 10) { p.x = w - 10; }
    if (p.x > w - 10) { p.x = 10; }
    if (p.y < 10) { p.y = h - 10; }
    if (p.y > h - 10) { p.y = 10; }
    
    // Render Particle
    ctxLattice.shadowBlur = 10;
    ctxLattice.shadowColor = glowColor;
    ctxLattice.beginPath();
    
    if (dopingType === 'N') {
      // Electron: Solid glow dot
      ctxLattice.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctxLattice.fillStyle = particleColor;
      ctxLattice.fill();
    } else {
      // Hole: Hollow ring
      ctxLattice.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctxLattice.strokeStyle = particleColor;
      ctxLattice.lineWidth = 2;
      ctxLattice.stroke();
    }
    ctxLattice.shadowBlur = 0; // reset
  });
  
  // --- 2. ENERGY BAND CANVAS RENDER ---
  ctxBand.clearRect(0, 0, bandCanvas.width, bandCanvas.height);
  const bw = bandCanvas.width;
  const bh = bandCanvas.height;
  
  const startX = 60;
  const endX = bw - 60;
  const activeW = endX - startX;
  
  // Draw Energy Axes
  ctxBand.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctxBand.lineWidth = 1.5;
  // Energy Axis (Y)
  ctxBand.beginPath();
  ctxBand.moveTo(startX - 20, bh - 40);
  ctxBand.lineTo(startX - 20, 20);
  ctxBand.stroke();
  // Arrow head for Y
  ctxBand.beginPath();
  ctxBand.moveTo(startX - 24, 25);
  ctxBand.lineTo(startX - 20, 17);
  ctxBand.lineTo(startX - 16, 25);
  ctxBand.fillStyle = 'rgba(148, 163, 184, 0.7)';
  ctxBand.fill();
  
  ctxBand.fillStyle = 'rgba(148, 163, 184, 0.8)';
  ctxBand.font = '10px Outfit';
  ctxBand.textAlign = 'right';
  ctxBand.fillText('Energy (E)', startX - 28, 28);
  
  // Position Axis (X)
  ctxBand.beginPath();
  ctxBand.moveTo(startX - 20, bh - 40);
  ctxBand.lineTo(bw - 25, bh - 40);
  ctxBand.stroke();
  // Arrow head for X
  ctxBand.beginPath();
  ctxBand.moveTo(bw - 32, bh - 44);
  ctxBand.lineTo(bw - 24, bh - 40);
  ctxBand.lineTo(bw - 32, bh - 36);
  ctxBand.fillStyle = 'rgba(148, 163, 184, 0.7)';
  ctxBand.fill();
  
  ctxBand.textAlign = 'right';
  ctxBand.fillText('Position (x)', bw - 25, bh - 20);
  
  // Core Band Positions (Increased vertical size)
  const tilt = appliedVoltage * 25; // More distinct tilt
  const ecY = 70; // Conduction band edge at startX
  const evY = 230; // Valence band edge at startX (Gap height: 160px)
  const bandThickness = 65; // Thicker bands (was 30)
  
  // Draw Band Gap (Forbidden gap) Background (shaded dark region)
  ctxBand.beginPath();
  ctxBand.moveTo(startX, ecY + bandThickness);
  ctxBand.lineTo(endX, ecY + bandThickness + tilt);
  ctxBand.lineTo(endX, evY + tilt);
  ctxBand.lineTo(startX, evY);
  ctxBand.closePath();
  ctxBand.fillStyle = 'rgba(15, 23, 42, 0.6)';
  ctxBand.fill();
  
  // Text for Band Gap
  ctxBand.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctxBand.font = 'bold 13px Outfit';
  ctxBand.textAlign = 'center';
  ctxBand.textBaseline = 'middle';
  ctxBand.fillText('Forbidden Band Gap (금지대 / 밴드갭)', startX + activeW / 2, (ecY + bandThickness + evY + tilt) / 2);
  
  // Drawing Conduction Band (Ec)
  ctxBand.beginPath();
  ctxBand.moveTo(startX, ecY);
  ctxBand.lineTo(endX, ecY + tilt);
  ctxBand.lineTo(endX, ecY - bandThickness + tilt);
  ctxBand.lineTo(startX, ecY - bandThickness);
  ctxBand.closePath();
  ctxBand.fillStyle = 'rgba(239, 68, 68, 0.12)';
  ctxBand.strokeStyle = '#ef4444';
  ctxBand.lineWidth = 2.5;
  ctxBand.fill();
  ctxBand.stroke();
  
  // Drawing Valence Band (Ev)
  ctxBand.beginPath();
  ctxBand.moveTo(startX, evY);
  ctxBand.lineTo(endX, evY + tilt);
  ctxBand.lineTo(endX, evY + bandThickness + tilt);
  ctxBand.lineTo(startX, evY + bandThickness);
  ctxBand.closePath();
  ctxBand.fillStyle = 'rgba(59, 130, 246, 0.12)';
  ctxBand.strokeStyle = '#3b82f6';
  ctxBand.lineWidth = 2.5;
  ctxBand.fill();
  ctxBand.stroke();
  
  // Fermi Level (Ef):
  const exponentPercent = (dopingExponent - 15) / 4;
  let efShift = 0;
  
  if (dopingType === 'N') {
    efShift = -30 - exponentPercent * 35; // shifts up towards Ec
  } else {
    efShift = 30 + exponentPercent * 35; // shifts down towards Ev
  }
  
  const midY = (ecY + evY) / 2;
  const efY = midY + efShift;
  
  // Draw Fermi Level Line
  ctxBand.beginPath();
  ctxBand.setLineDash([6, 5]);
  ctxBand.moveTo(startX, efY);
  ctxBand.lineTo(endX, efY + tilt);
  ctxBand.strokeStyle = '#eab308';
  ctxBand.lineWidth = 2;
  ctxBand.stroke();
  ctxBand.setLineDash([]); // reset
  
  // Impurity Level (Ed or Ea)
  const dopantList = DOPANTS[dopingType];
  const dopant = dopantList.find(d => d.id === selectedDopantId) || dopantList[0];
  const dE = dopant.energy;
  // Band gap of Silicon is ~1.12 eV, and the visual gap (ecY to evY) is 160 px.
  // Scale is 160 / 1.12 = 142.86 px/eV.
  const evScale = 142.86;
  const dEY = dE * evScale;
  
  let impurityY = 0;
  if (dopingType === 'N') {
    impurityY = ecY + dEY; // Ed is dEY below Ec
    ctxBand.strokeStyle = 'var(--neon-cyan)';
  } else {
    impurityY = evY - dEY; // Ea is dEY above Ev
    ctxBand.strokeStyle = 'var(--neon-magenta)';
  }
  
  ctxBand.beginPath();
  ctxBand.setLineDash([3, 4]);
  ctxBand.moveTo(startX, impurityY);
  ctxBand.lineTo(endX, impurityY + tilt);
  ctxBand.lineWidth = 1.2;
  ctxBand.stroke();
  ctxBand.setLineDash([]); // reset
  
  // Update & Draw Band Carriers (Particles with chaotic/drift motion)
  ctxBand.shadowBlur = 8;
  const driftVelocityCoeff = appliedVoltage * 1.8;
  
  bandParticles.forEach(p => {
    // Thermal/Random walk perturbation inside the band
    p.vx += (Math.random() - 0.5) * 0.4;
    p.vy += (Math.random() - 0.5) * 0.4;
    
    // Voltage drift movement
    if (dopingType === 'N') {
      p.x += (driftVelocityCoeff * 0.15) + p.vx; // Electrons slide down the slope (Left to Right)
    } else {
      p.x -= (driftVelocityCoeff * 0.15) - p.vx; // Holes bubble up the slope (Right to Left)
    }
    
    // Horizontal wrapping
    if (p.x < startX) { p.x = endX; }
    if (p.x > endX) { p.x = startX; }
    
    // Cap thermal velocities to prevent flying away
    const maxBandSpeed = 1.5;
    const currentSpeed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (currentSpeed > maxBandSpeed) {
      p.vx = (p.vx / currentSpeed) * maxBandSpeed;
      p.vy = (p.vy / currentSpeed) * maxBandSpeed;
    }
    
    // Vertical boundary constraints within their respective bands
    p.yOffset += p.vy;
    if (dopingType === 'N') {
      // Electrons must stay above Ec (remember, screen Y decreases going up)
      // yOffset must be negative (between -5 and -bandThickness + 5)
      if (p.yOffset > -5) { p.yOffset = -5; p.vy = -Math.abs(p.vy); }
      if (p.yOffset < -bandThickness + 5) { p.yOffset = -bandThickness + 5; p.vy = Math.abs(p.vy); }
    } else {
      // Holes must stay below Ev (screen Y increases going down)
      // yOffset must be positive (between 5 and bandThickness - 5)
      if (p.yOffset < 5) { p.yOffset = 5; p.vy = Math.abs(p.vy); }
      if (p.yOffset > bandThickness - 5) { p.yOffset = bandThickness - 5; p.vy = -Math.abs(p.vy); }
    }
    
    // Calculate exact visual Y coordinate incorporating the current tilt/slope
    const currentSlopeOffset = ((p.x - startX) / activeW) * tilt;
    const py = (dopingType === 'N' ? ecY : evY) + currentSlopeOffset + p.yOffset;
    
    // Render band particle
    ctxBand.beginPath();
    if (dopingType === 'N') {
      ctxBand.shadowColor = 'var(--neon-cyan-glow)';
      ctxBand.fillStyle = 'var(--neon-cyan)';
      ctxBand.arc(p.x, py, 4.5, 0, Math.PI * 2);
      ctxBand.fill();
    } else {
      ctxBand.shadowColor = 'var(--neon-magenta-glow)';
      ctxBand.strokeStyle = 'var(--neon-magenta)';
      ctxBand.lineWidth = 1.8;
      ctxBand.arc(p.x, py, 5.5, 0, Math.PI * 2);
      ctxBand.stroke();
    }
  });
  
  // Render ionized donor/acceptor atoms on Ed/Ea (Static positions but glowing)
  const numImpurities = 6;
  ctxBand.shadowBlur = 4;
  for (let i = 0; i < numImpurities; i++) {
    const px = startX + 30 + (i / (numImpurities - 1 || 1)) * (activeW - 60);
    const pyTilt = ((px - startX) / activeW) * tilt;
    const py = impurityY + pyTilt;
    
    ctxBand.beginPath();
    if (dopingType === 'N') {
      ctxBand.shadowColor = 'rgba(96, 165, 250, 0.4)';
      ctxBand.fillStyle = '#60a5fa'; // Ionized Donor P+
      ctxBand.arc(px, py, 3.5, 0, Math.PI * 2);
      ctxBand.fill();
    } else {
      ctxBand.shadowColor = 'rgba(244, 114, 182, 0.4)';
      ctxBand.fillStyle = '#f472b6'; // Ionized Acceptor B-
      ctxBand.arc(px, py, 3.5, 0, Math.PI * 2);
      ctxBand.fill();
    }
  }
  ctxBand.shadowBlur = 0; // reset
  
  // Draw direction flow arrow if voltage is applied
  if (appliedVoltage > 0) {
    ctxBand.fillStyle = dopingType === 'N' ? 'var(--neon-cyan)' : 'var(--neon-magenta)';
    ctxBand.font = 'bold 11px Outfit';
    ctxBand.textAlign = 'center';
    if (dopingType === 'N') {
      ctxBand.fillText('Electron Flow (전자 흐름) ➔', startX + activeW / 2, ecY - bandThickness - 10);
    } else {
      ctxBand.fillText('➔ Hole Flow (양공 흐름, 전류 방향)', startX + activeW / 2, evY + bandThickness + 15 + tilt);
    }
  }
  
  // Labels on Band Diagram
  ctxBand.fillStyle = '#ef4444';
  ctxBand.font = 'bold 11px Outfit';
  ctxBand.textAlign = 'left';
  ctxBand.fillText('Conduction Band (Ec: 전도대)', startX + 10, ecY - 10);
  
  ctxBand.fillStyle = '#3b82f6';
  ctxBand.fillText('Valence Band (Ev: 가전자대)', startX + 10, evY + bandThickness - 8);
  
  ctxBand.fillStyle = '#eab308';
  ctxBand.fillText(`Fermi Level (Ef: 페르미 준위)`, startX + 10, efY - 8);
}

// Initial setup
resizeCanvases();
setDopingType('N');
animate();

