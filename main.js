// --- GLOBAL APP STATE & ROUTING ---
document.querySelector('h1').innerText = "JS Executing...";
const AppState = {
  currentModule: 'HUB',
  badges: {
    bowDrill: false,
    deadfall: false,
    water: false
  }
};

const app = document.querySelector('#game-container');

async function init() {
  try {
    const res = await fetch('./plants.json?v=' + Date.now());
    PLANT_DB = await res.json();
    const gRes = await fetch('./glossary.json?v=' + Date.now());
    GLOSSARY_DB = await gRes.json();
  } catch(e) {
    console.error("Failed to load plants DB", e);
  }
  renderApp();
}

function renderApp() {
  app.innerHTML = '';
  switch(AppState.currentModule) {
    case 'HUB': renderHub(); break;
    case 'BOW_DRILL': initBowDrill(); break;
    case 'DEADFALL': initDeadfall(); break;
    case 'WATER': initWaterPurification(); break;
    case 'FORAGING': initForaging(); break;
  }
}

function goBackToHub() {
  // Clear any potential event listeners from modules by forcing a hard re-render
  window.onkeydown = null;
  window.onkeyup = null;
  AppState.currentModule = 'HUB';
  renderApp();
}

// --- HUB DASHBOARD ---
function renderHub() {
  document.querySelector('h1').innerText = "Survival Skill Builder";
  const container = document.createElement('div');
  container.className = 'hub-container fade-in';
  container.innerHTML = `
    <h2>Select a Skill to Master</h2>
    <div class="skill-grid">
      <div class="skill-card" data-module="BOW_DRILL">
        <div class="skill-icon">🔥</div>
        <div class="skill-info">
            <h3>Friction Fire</h3>
            <p>Master the Bow Drill technique.</p>
        </div>
        ${AppState.badges.bowDrill ? '<div class="badge">Mastered 🏆</div>' : ''}
      </div>
      
      <div class="skill-card" data-module="DEADFALL">
        <div class="skill-icon">🪨</div>
        <div class="skill-info">
            <h3>Trapping & Snaring</h3>
            <p>Build a Figure-4 Deadfall Snare.</p>
        </div>
        ${AppState.badges.deadfall ? '<div class="badge">Mastered 🏆</div>' : ''}
      </div>
      
      
    <div class="skill-card unlocked" id="card-foraging" data-module="FORAGING">
        <div class="skill-icon">🌿</div>
        <div class="skill-info">
            <h3>Foraging & Botany</h3>
            <p>Learn to identify edible, medicinal, and poisonous plants.</p>
        </div>
        ${AppState.badges.foraging ? '<div class="badge-icon">🏅</div>' : ''}
    </div>

      
      <div class="skill-card" data-module="WATER">
        <div class="skill-icon">💧</div>
        <div class="skill-info">
            <h3>Water Purification</h3>
            <p>Filter and Boil pathogens.</p>
        </div>
        ${AppState.badges.water ? '<div class="badge">Mastered 🏆</div>' : ''}
      </div>
    </div>
    
    <div style="margin-top: 4rem; width: 100%; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 2rem;">
      <h3 style="color: var(--accent-color);">Experimental Prototypes</h3>
      <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 1rem;">
        <a href="./demo_2d_canvas.html" style="background: rgba(255,255,255,0.05); padding: 1rem 2rem; border-radius: 8px; text-decoration: none; color: white; border: 1px solid rgba(255,255,255,0.1);">2.5D Canvas Demo</a>
        <a href="./demo_3d_threejs.html" style="background: rgba(255,255,255,0.05); padding: 1rem 2rem; border-radius: 8px; text-decoration: none; color: white; border: 1px solid rgba(255,255,255,0.1);">Full 3D Three.js Demo</a>
      </div>
    </div>
  `;
  app.appendChild(container);

  container.querySelectorAll('.skill-card:not(.locked)').forEach(card => {
    card.addEventListener('click', () => {
      AppState.currentModule = card.dataset.module;
      renderApp();
    });
  });
}

// --- MODULE: BOW DRILL ---
let BDState = {};
function initBowDrill() {
  document.querySelector('h1').innerText = "Skill: Bow Drill";
  BDState = {
    phase: 'TUTORIAL',
    selectedItems: new Set(),
    assemblySequence: [],
    requiredItems: ['hearth', 'spindle', 'bearing-block', 'bow', 'tinder'],
    availableItems: [
      { id: 'hearth', name: 'Cedar Hearth Board', img: './assets/hearth_board.jpg' },
      { id: 'spindle', name: 'Mullein Spindle', img: './assets/spindle.jpg' },
      { id: 'bearing-block', name: 'Hardwood Block', img: './assets/bearing_block.jpg' },
      { id: 'bow', name: 'Curved Branch & Cord', img: './assets/bow_cord.jpg' },
      { id: 'tinder', name: 'Dry Grass Bundle', img: './assets/tinder_bundle.jpg' },
      { id: 'wet-wood', name: 'Damp Pine Branch', img: './assets/wet_wood.jpg' },
      { id: 'rock', name: 'Smooth River Stone', img: './assets/river_stone.jpg' },
      { id: 'leaves', name: 'Green Leaves', img: './assets/green_leaves.jpg' }
    ],
    heat: 0,
    stamina: 100,
    emberTemp: 0,
    frictionDirection: 'left',
    frictionTimer: null,
    breathInterval: null,
    failReason: ''
  };

  // Shuffle the available items so the grid is randomized each time
  BDState.availableItems.sort(() => Math.random() - 0.5);

  renderBowDrill();
}

function renderBowDrill() {
  app.innerHTML = '';
  // Top nav
  const nav = document.createElement('div');
  nav.className = 'module-nav fade-in';
  nav.innerHTML = `<button class="back-btn">← Back to Hub</button>`;
  app.appendChild(nav);
  nav.querySelector('.back-btn').addEventListener('click', () => {
    clearInterval(BDState.frictionTimer);
    clearInterval(BDState.breathInterval);
    goBackToHub();
  });

  const content = document.createElement('div');
  content.className = 'module-content fade-in';
  app.appendChild(content);

  switch(BDState.phase) {
    case 'TUTORIAL': bdRenderTutorial(content); break;
    case 'GATHERING': bdRenderGathering(content); break;
    case 'ASSEMBLY': bdRenderAssembly(content); break;
    case 'FRICTION': bdRenderFriction(content); break;
    case 'BREATH': bdRenderBreath(content); break;
    case 'SUCCESS': bdRenderSuccess(content); break;
    case 'FAIL': bdRenderFail(content); break;
  }
}

function bdRenderTutorial(container) {
  container.innerHTML = `
    <div class="field-guide">
      <h2>Field Guide: The Bow Drill</h2>
      <p class="guide-intro">The bow drill is an ancient friction fire method. By rapidly spinning a wooden shaft (spindle) against a wooden base (hearth), you generate enough heat to create a glowing ember, which is then transferred to a tinder bundle.</p>
      
      <div class="diagram-wrapper fade-in">
        <h3 class="diagram-title">Anatomy of the Bow Drill</h3>
        <div class="diagram-container">
          <img src="./assets/bow_drill_diagram.jpg" class="diagram-image" alt="Bow Drill Diagram">
          <div class="diagram-label block">Bearing Block</div>
          <div class="diagram-label spindle">Spindle</div>
          <div class="diagram-label bow">Bow & Cord</div>
          <div class="diagram-label hearth">Hearth Board</div>
        </div>
      </div>

      <div class="guide-components fade-in" style="margin-bottom: 2rem;">
        <h3 style="color: var(--primary-color);">The Golden Rules of Stance</h3>
        <p style="font-size: 0.95rem; margin-bottom: 1rem;">Without proper body mechanics, the spindle will wobble and fly out. You must lock your body into place:</p>
        
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; text-align: left;">
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #ffb347;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🦶</div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem;">Pin the Board</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">Place the arch of your non-dominant foot directly over the hearth board right next to the spindle to pin it to the earth.</span>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #ffb347;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🦾</div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem;">Brace the Wrist</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">The hand holding the bearing block must be locked tight against your shin/knee. This prevents the spindle from wobbling.</span>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #ffb347;">
            <div style="font-size: 2rem; margin-bottom: 0.5rem;">🏹</div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem;">Level Bow</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">Pull the bow back and forth parallel to the ground. If you pull at an angle, the string will climb up the spindle and pop off.</span>
          </div>
        </div>
      </div>
      
      <div class="guide-components">
        <h3>The 5 Essential Components</h3>
        <ul>
          <li><strong>🪵 Hearth Board:</strong> A flat piece of dry, medium-soft wood where the friction happens. It needs a small depression and a V-notch carved into it.</li>
          <li><strong>🌿 Spindle:</strong> A straight, dry stick (often slightly harder than the hearth) that spins inside the hearth depression.</li>
          <li><strong>🪨 Bearing Block:</strong> A hard object (like stone or hardwood) held in your palm to apply downward pressure on the spindle without burning your hand.</li>
          <li><strong>🏹 Bow & Cord:</strong> A flexible curved branch with a string (paracord, shoelace, etc.) used to spin the spindle rapidly.</li>
          <li><strong>🍂 Tinder Bundle:</strong> A birds-nest-shaped bundle of extremely dry, fibrous material (like dry grass, inner bark) used to catch the ember.</li>
        </ul>
      </div>
      
      <div class="guide-components" style="margin-bottom: 2rem;">
        <h3>Mechanical Assembly Order</h3>
        <ol style="padding-left: 1.5rem; margin: 0; line-height: 1.5; font-size: 0.95rem; color: var(--text-color);">
          <li>Lay down the <strong>Hearth Board</strong> on solid ground.</li>
          <li>Place the <strong>Tinder Bundle</strong> beneath the V-notch.</li>
          <li>Wrap the <strong>Bow Cord</strong> around the <strong>Spindle</strong>.</li>
          <li>Place the <strong>Bearing Block</strong> on top of the spindle to apply downward pressure.</li>
        </ol>
      </div>
      
      <button id="start-sim-btn">I'm Ready - Start Simulation</button>
    </div>
  `;

  container.querySelector('#start-sim-btn').addEventListener('click', () => {
    BDState.phase = 'GATHERING';
    renderBowDrill();
  });
}

function bdRenderGathering(container) {
  let gridHTML = BDState.availableItems.map(item => {
    const isSelected = BDState.selectedItems.has(item.id);
    return `
      <div class="item-card ${isSelected ? 'selected' : ''}" data-id="${item.id}">
        <img class="item-img" src="${item.img}" alt="${item.name}">
        <span class="name">${item.name}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <h2>Phase 1: Gather Resources</h2>
    <p>Select the 5 essential components for a bow drill fire.</p>
    <div class="items-grid">${gridHTML}</div>
    <div class="status-message"></div>
    <button id="craft-btn" ${BDState.selectedItems.size !== 5 ? 'disabled' : ''}>Craft Drill</button>
  `;

  container.querySelectorAll('.item-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.id;
      if (BDState.selectedItems.has(id)) {
        BDState.selectedItems.delete(id);
        card.classList.remove('selected');
      } else {
        if (BDState.selectedItems.size < 5) {
          BDState.selectedItems.add(id);
          card.classList.add('selected');
        }
      }
      
      const craftBtn = container.querySelector('#craft-btn');
      if (craftBtn) {
        craftBtn.disabled = BDState.selectedItems.size !== 5;
      }
    });
  });

  container.querySelector('#craft-btn').addEventListener('click', () => {
    const selectedArray = Array.from(BDState.selectedItems);
    const isCorrect = BDState.requiredItems.every(req => selectedArray.includes(req));
    
    if (isCorrect) {
      BDState.phase = 'ASSEMBLY';
      renderBowDrill();
    } else {
      container.querySelector('.status-message').innerHTML = '<span style="color: var(--error-color)">Incorrect materials! Try again.</span>';
    }
  });
}

function bdRenderAssembly(container) {
  const inventory = Array.from(BDState.selectedItems).filter(id => !BDState.assemblySequence.includes(id));
  
  let invHTML = inventory.map(id => {
    const item = BDState.availableItems.find(i => i.id === id);
    return `
      <div class="item-card assembly-item" data-id="${item.id}" draggable="true">
        <img class="item-img" src="${item.img}" alt="${item.name}">
        <span class="name">${item.name}</span>
      </div>
    `;
  }).join('');

  let workbenchHTML = BDState.assemblySequence.map(id => {
    const item = BDState.availableItems.find(i => i.id === id);
    return `<div class="assembled-part part-${id}"><img src="${item.img}"></div>`;
  }).join('');

  container.innerHTML = `
    <h2>Phase 2: Assembly</h2>
    <p>Construct the bow drill on the workbench by dragging items (or clicking them) in the correct mechanical order.</p>
    
    <div class="assembly-arena">
      <div class="workbench">
        ${workbenchHTML || '<span class="empty-text">Workbench is empty</span>'}
      </div>
      <div class="inventory-bar">
        ${invHTML}
      </div>
    </div>
    <div class="status-message" id="assembly-hint"></div>
  `;

  // Helper for both clicking and dropping
  const handlePlacement = (id, cardElement) => {
    const seq = BDState.assemblySequence;
    const hint = container.querySelector('#assembly-hint');
    
    let isValid = false;
    let errorMsg = '';

    if (seq.length === 0) {
      if (id === 'hearth') isValid = true;
      else errorMsg = "You need a solid base to build upon first!";
    } else if (seq.length === 1) {
      if (id === 'tinder') isValid = true;
      else errorMsg = "You should place the tinder under the hearth notch now so you don't disturb the rig later.";
    } else if (seq.length === 2 || seq.length === 3) {
      if (id === 'bow' || id === 'spindle') isValid = true;
      else if (id === 'bearing-block') errorMsg = "What is the block going to push down on? You need the spindle first!";
    } else if (seq.length === 4) {
      if (id === 'bearing-block') isValid = true;
    }

    if (isValid) {
      BDState.assemblySequence.push(id);
      hint.innerHTML = "";
      
      // Dynamic DOM insertion to prevent screen flash
      cardElement.remove(); 
      
      const item = BDState.availableItems.find(i => i.id === id);
      const partHTML = `<div class="assembled-part part-${id} fade-in"><img src="${item.img}"></div>`;
      
      const workbench = container.querySelector('.workbench');
      const emptyText = workbench.querySelector('.empty-text');
      if (emptyText) emptyText.remove();
      
      workbench.insertAdjacentHTML('beforeend', partHTML);
      
      // Check for completion
      if (BDState.assemblySequence.length === 5) {
        const invBar = container.querySelector('.inventory-bar');
        invBar.innerHTML = '<button id="start-friction-btn" class="fade-in">Commence Drilling!</button>';
        invBar.querySelector('#start-friction-btn').addEventListener('click', () => {
          BDState.phase = 'FRICTION';
          renderBowDrill();
        });
      }
    } else {
      hint.innerHTML = `<span style="color: var(--error-color)">${errorMsg}</span>`;
      // Shake effect on error
      cardElement.style.animation = 'none';
      cardElement.offsetHeight; // trigger reflow
      cardElement.style.animation = 'shake 0.4s';
    }
  };

  // Attach Event Listeners
  container.querySelectorAll('.assembly-item').forEach(card => {
    // 1. Click to snap
    card.addEventListener('click', () => handlePlacement(card.dataset.id, card));
    
    // 2. Drag Start
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.id);
      setTimeout(() => card.style.opacity = '0.5', 0);
    });
    
    // 3. Drag End
    card.addEventListener('dragend', () => {
      card.style.opacity = '1';
    });
  });

  // Workbench Drop Zone
  const workbench = container.querySelector('.workbench');
  workbench.addEventListener('dragover', (e) => {
    e.preventDefault(); // Necessary to allow dropping
  });
  workbench.addEventListener('drop', (e) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (id) {
      const card = container.querySelector(`.assembly-item[data-id="${id}"]`);
      if (card) handlePlacement(id, card);
    }
  });
}

function bdRenderFriction(container) {
  container.innerHTML = `
    <div class="engine-container" id="engine-container">
      <div class="instruction-overlay">Phase 3: Generate Friction<br><span style="font-size:0.8rem; color:#666;">Press LEFT and RIGHT arrows repeatedly in rhythm!</span></div>
      <div class="hud-overlay">
        <div class="meters">
          <div class="meter-label">Heat Meter</div>
          <div class="meter-bg"><div class="meter-fill" id="heat-fill" style="width: ${BDState.heat}%"></div></div>
          <div class="meter-label">Stamina</div>
          <div class="meter-bg"><div class="meter-fill stamina-fill" id="stamina-fill" style="width: ${BDState.stamina}%"></div></div>
        </div>
      </div>
        <div class="mobile-controls">
        <button class="mobile-btn" id="btn-pull-left">⬅️ PULL</button>
        <button class="mobile-btn" id="btn-push-right">PUSH ➡️</button>
      </div>
    </div>
  `;

  // Start 3D Engine
  const engineContainer = container.querySelector('#engine-container');
  Engine3D = init3DRig(engineContainer);

  const handleKeyDown = (e) => {
    if (AppState.currentModule !== 'BOW_DRILL' || BDState.phase !== 'FRICTION') {
      window.removeEventListener('keydown', handleKeyDown);
      return;
    }
    
    if ((e.key === 'ArrowLeft' && BDState.frictionDirection === 'left') ||
        (e.key === 'ArrowRight' && BDState.frictionDirection === 'right')) {
      BDState.heat += 4;
      BDState.stamina -= 1;
      BDState.frictionDirection = e.key === 'ArrowLeft' ? 'right' : 'left';
      
      const heatFill = document.getElementById('heat-fill');
      const staminaFill = document.getElementById('stamina-fill');

      if (heatFill) heatFill.style.width = Math.min(BDState.heat, 100) + '%';
      if (staminaFill) staminaFill.style.width = Math.max(BDState.stamina, 0) + '%';
      
      // Drive 3D Kinematics
      if (e.key === 'ArrowLeft') Engine3D.pushLeft();
      else Engine3D.pushRight();
      
      Engine3D.updateHeat(BDState.heat);

      if (BDState.heat >= 100) {
        BDState.heat = 100;
        BDState.phase = 'BREATH';
        window.removeEventListener('keydown', handleKeyDown);
        clearInterval(BDState.frictionTimer);
        renderBowDrill();
      }
      if (BDState.stamina <= 0) {
        BDState.failReason = "You ran out of stamina.";
        BDState.phase = 'FAIL';
        window.removeEventListener('keydown', handleKeyDown);
        clearInterval(BDState.frictionTimer);
        if(Engine3D) Engine3D.destroy();
        renderBowDrill();
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      BDState.stamina -= 3;
      BDState.heat = Math.max(0, BDState.heat - 5);
      Engine3D.updateHeat(BDState.heat);
    }
  };

  const handleKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (Engine3D) Engine3D.relax();
    }
  };

  window.addEventListener('keydown', handleKeyDown);

  const btnBlow = container.querySelector('#btn-blow-coal');
  if (btnBlow) {
      btnBlow.addEventListener('touchstart', (e) => { e.preventDefault(); isBlowing = true; });
      btnBlow.addEventListener('touchend', (e) => { e.preventDefault(); isBlowing = false; });
      btnBlow.addEventListener('mousedown', (e) => { isBlowing = true; });
      btnBlow.addEventListener('mouseup', (e) => { isBlowing = false; });
      btnBlow.addEventListener('mouseleave', (e) => { isBlowing = false; });
  }


  container.querySelector('#btn-pull-left').addEventListener('click', (e) => {
    e.preventDefault();
    if (BDState.frictionDirection === 'left') {
      BDState.frictionDirection = 'right';
      BDState.heat += 5;
      Engine3D.spinSpindle(3);
    }
  });
  
  container.querySelector('#btn-push-right').addEventListener('click', (e) => {
    e.preventDefault();
    if (BDState.frictionDirection === 'right') {
      BDState.frictionDirection = 'left';
      BDState.heat += 5;
      Engine3D.spinSpindle(-3);
    }
  });

  window.addEventListener('keyup', handleKeyUp);

  BDState.frictionTimer = setInterval(() => {
    if (BDState.phase !== 'FRICTION') {
      clearInterval(BDState.frictionTimer);
      return;
    }
    BDState.heat = Math.max(0, BDState.heat - 2);
    const heatFill = document.getElementById('heat-fill');
    if (heatFill) heatFill.style.width = BDState.heat + '%';
    Engine3D.updateHeat(BDState.heat);
  }, 500);
}

function bdRenderBreath(container) {
  BDState.emberTemp = 50;
  container.innerHTML = `
    <div class="engine-container" id="engine-container">
      <div class="instruction-overlay">Phase 4: The Breath of Life<br><span style="font-size:0.8rem; color:#666;">Hold SPACE to blow air, release to rest. Don't let it reach 0 or 100 too fast!</span></div>
      <div class="hud-overlay">
        <div class="meters">
          <div class="meter-label">Ember Temperature</div>
          <div class="meter-bg"><div class="meter-fill" id="ember-fill" style="width: ${BDState.emberTemp}%"></div></div>
        </div>
      </div>
    </div>
  `;

  // Re-attach the existing 3D Engine to this container
  if (Engine3D) {
    const engineContainer = container.querySelector('#engine-container');
    Engine3D.mount(engineContainer);
    Engine3D.startBreath();
  }

  let isBlowing = false;
  const handleKeyDown = (e) => { if (e.code === 'Space') { e.preventDefault(); isBlowing = true; } };
  const handleKeyUp = (e) => { if (e.code === 'Space') isBlowing = false; };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);

  BDState.breathInterval = setInterval(() => {
    if (BDState.phase !== 'BREATH') {
      clearInterval(BDState.breathInterval);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      return;
    }

    if (isBlowing) BDState.emberTemp += 3;
    else BDState.emberTemp -= 1.5;

    const emberFill = document.getElementById('ember-fill');
    
    if (emberFill) emberFill.style.width = Math.min(Math.max(BDState.emberTemp, 0), 100) + '%';
    if (Engine3D) Engine3D.updateEmber(BDState.emberTemp);

    if (BDState.emberTemp >= 100) {
      BDState.phase = 'SUCCESS';
      AppState.badges.bowDrill = true;
      if (Engine3D) Engine3D.destroy();
      renderBowDrill();
    } else if (BDState.emberTemp <= 0) {
      BDState.failReason = "The ember died.";
      BDState.phase = 'FAIL';
      if (Engine3D) Engine3D.destroy();
      renderBowDrill();
    }
  }, 100);
}

function bdRenderSuccess(container) {
  container.innerHTML = `
    <h2 style="color: var(--primary-color); font-size: 3rem;">FIRE! 🔥</h2>
    <p>You successfully built a bow drill fire.</p>
    <div class="badge-award">🏆 Bow Drill Badge Unlocked!</div>
    <button id="retry-btn">Play Again</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initBowDrill);
}

function bdRenderFail(container) {
  container.innerHTML = `
    <h2 style="color: var(--error-color);">Failure</h2>
    <p>${BDState.failReason}</p>
    <button id="retry-btn">Try Again</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initBowDrill);
}


// --- 3D ENGINE INTEGRATION ---
let Engine3D = null;

function init3DRig(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f1ea);
  
  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(-6, 6, 8);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 2, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xfff5e6, 1.0);
  directionalLight.position.set(8, 12, 4);
  scene.add(directionalLight);

  const outlineMat = new THREE.LineBasicMaterial({ color: 0x222222, linewidth: 2 });
  function addOutline(mesh) {
    const edges = new THREE.EdgesGeometry(mesh.geometry);
    const line = new THREE.LineSegments(edges, outlineMat);
    mesh.add(line);
    return mesh;
  }

  // Materials
  const hearthMat = new THREE.MeshPhongMaterial({ color: 0xc89f70, flatShading: true });
  const spindleMat = new THREE.MeshPhongMaterial({ color: 0x8b5a2b, flatShading: true });
  const stoneMat = new THREE.MeshPhongMaterial({ color: 0x778899, flatShading: true });
  const tinderMat = new THREE.MeshPhongMaterial({ color: 0xd2b48c, flatShading: true });
  const bowMat = new THREE.MeshPhongMaterial({ color: 0x4a5d23, flatShading: true });
  const cordMat = new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true });
  const bluntMat = new THREE.MeshPhongMaterial({ color: 0x3a1f11, flatShading: true }); 

  const bowDrillRig = new THREE.Group();
  scene.add(bowDrillRig);

  // Geometry
  const boardShape = new THREE.Shape();
  boardShape.moveTo(-4, 1.25);
  boardShape.lineTo(4, 1.25);
  boardShape.lineTo(4, -1.25);
  boardShape.lineTo(0.3, -1.25);
  boardShape.lineTo(0, -0.1); 
  boardShape.lineTo(-0.3, -1.25); 
  boardShape.lineTo(-4, -1.25);
  const extrudeSettings = { depth: 0.6, bevelEnabled: false };
  const hearthGeo = new THREE.ExtrudeGeometry(boardShape, extrudeSettings);
  hearthGeo.rotateX(-Math.PI / 2); 
  const hearth = new THREE.Mesh(hearthGeo, hearthMat);
  hearth.position.y = 0.4;
  bowDrillRig.add(addOutline(hearth));

  const trayGeo = new THREE.BoxGeometry(2, 0.1, 2);
  const tray = new THREE.Mesh(trayGeo, bowMat);
  tray.position.set(0, 0.05, 1.25);
  bowDrillRig.add(addOutline(tray));

  const tinderGroup = new THREE.Group();
  const fibers = [];
  for (let i = 0; i < 4; i++) {
    const fiberGeo = new THREE.DodecahedronGeometry(0.4, 0);
    const fiber = new THREE.Mesh(fiberGeo, tinderMat);
    fiber.position.set(Math.random()*0.4 - 0.2, Math.random()*0.2, Math.random()*0.4 - 0.2);
    fiber.rotation.set(Math.random(), Math.random(), Math.random());
    tinderGroup.add(addOutline(fiber));
    fibers.push(fiber);
  }
  tinderGroup.position.set(0, 0.2, 1.25);
  bowDrillRig.add(tinderGroup);

  const spindle = new THREE.Group();
  const spindleBodyGeo = new THREE.CylinderGeometry(0.2, 0.3, 4.3, 8); 
  const spindleBody = new THREE.Mesh(spindleBodyGeo, spindleMat);
  spindleBody.position.y = -0.15;
  spindle.add(addOutline(spindleBody));

  const bluntGeo = new THREE.SphereGeometry(0.3, 8, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const bluntTip = new THREE.Mesh(bluntGeo, bluntMat);
  bluntTip.position.y = -2.3;
  bluntTip.rotation.x = Math.PI;
  spindle.add(addOutline(bluntTip));

  const spindleTipGeo = new THREE.ConeGeometry(0.2, 0.5, 8);
  const spindleTip = new THREE.Mesh(spindleTipGeo, spindleMat);
  spindleTip.position.y = 2.25;
  spindle.add(addOutline(spindleTip));

  spindle.position.set(0, 3.5, 0); 
  bowDrillRig.add(spindle);

  const blockGeo = new THREE.DodecahedronGeometry(0.8, 0);
  const block = new THREE.Mesh(blockGeo, stoneMat);
  block.position.set(0, 6.2, 0); 
  bowDrillRig.add(addOutline(block));

  const bowGroup = new THREE.Group();
  const branchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4, -0.2, -0.3),
    new THREE.Vector3(-2, 0.5, -0.5),
    new THREE.Vector3(0, 0.8, -0.6),
    new THREE.Vector3(2, 0.4, -0.5),
    new THREE.Vector3(4, 0.1, -0.3)
  ]);
  const branchGeo = new THREE.TubeGeometry(branchCurve, 12, 0.2, 5, false);
  const branch = new THREE.Mesh(branchGeo, bowMat);
  bowGroup.add(addOutline(branch));
  bowGroup.position.set(0, 3.4, 0); 
  bowDrillRig.add(bowGroup);

  const coilPoints = [];
  const startY = 3.3, endY = 3.65;
  for(let i=0; i<=40; i++) {
    const t = i / 40;
    const angle = t * Math.PI * 2 * 2.25;
    const x = Math.cos(angle + Math.PI * 1.25) * 0.23;
    const z = Math.sin(angle + Math.PI * 1.25) * 0.23;
    const y = startY + t * (endY - startY);
    coilPoints.push(new THREE.Vector3(x, y, z));
  }
  const coilGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPoints), 64, 0.03, 5, false);
  scene.add(new THREE.Mesh(coilGeo, cordMat));
  scene.add(addOutline(new THREE.Mesh(coilGeo, outlineMat)));

  const leftCordGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 5);
  leftCordGeo.translate(0, 0.5, 0);
  const leftCord = new THREE.Mesh(leftCordGeo, cordMat);
  scene.add(leftCord);
  addOutline(leftCord);

  const rightCordGeo = new THREE.CylinderGeometry(0.03, 0.03, 1, 5);
  rightCordGeo.translate(0, 0.5, 0);
  const rightCord = new THREE.Mesh(rightCordGeo, cordMat);
  scene.add(rightCord);
  addOutline(rightCord);

  // Particles / Smoke
  const smokeParticles = [];
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0x888888, transparent: true, opacity: 0 });
  const smokeGeo = new THREE.DodecahedronGeometry(0.3, 0);
  for (let i = 0; i < 15; i++) {
    const p = new THREE.Mesh(smokeGeo, smokeMat);
    p.position.set(0, 0.5, 1.25);
    scene.add(p);
    smokeParticles.push({
      mesh: p,
      life: 0,
      maxLife: Math.random() * 2 + 1,
      velocity: new THREE.Vector3(Math.random()*0.02 - 0.01, Math.random()*0.02 + 0.02, Math.random()*0.02 - 0.01)
    });
  }

  // Kinematic state
  const state = {
    targetBowX: 0,
    currentBowX: 0,
    targetSpindleRot: 0,
    currentSpindleRot: 0,
    emberIntensity: 0,
    smokeIntensity: 0,
    isBreathPhase: false,
    isActive: true
  };

  const leftTip = new THREE.Vector3();
  const rightTip = new THREE.Vector3();
  const coilLeftPoint = coilPoints[0];
  const coilRightPoint = coilPoints[40];

  function animate() {
    if (!state.isActive) return;
    requestAnimationFrame(animate);
    
    // Lerp kinematics
    state.currentBowX += (state.targetBowX - state.currentBowX) * 0.3;
    state.currentSpindleRot += (state.targetSpindleRot - state.currentSpindleRot) * 0.3;

    spindle.rotation.y = state.currentSpindleRot;
    bowGroup.position.x = state.currentBowX;
    
    // Cord kinematics
    bowGroup.localToWorld(leftTip.set(-4, -0.2, -0.3));
    bowGroup.localToWorld(rightTip.set(4, 0.1, -0.3));
    leftCord.position.copy(leftTip);
    leftCord.lookAt(coilLeftPoint);
    leftCord.rotateX(Math.PI / 2);
    leftCord.scale.y = leftTip.distanceTo(coilLeftPoint);
    rightCord.position.copy(rightTip);
    rightCord.lookAt(coilRightPoint);
    rightCord.rotateX(Math.PI / 2);
    rightCord.scale.y = rightTip.distanceTo(coilRightPoint);

    // Smoke System
    smokeParticles.forEach(p => {
      p.life += 0.016;
      if (p.life > p.maxLife) {
        p.life = 0;
        p.mesh.position.set((Math.random()-0.5)*0.2, 0.5, 1.25 + (Math.random()-0.5)*0.2);
      }
      p.mesh.position.add(p.velocity);
      let pOpacity = Math.sin((p.life / p.maxLife) * Math.PI) * state.smokeIntensity;
      p.mesh.material.opacity = Math.max(0, pOpacity);
      p.mesh.scale.setScalar(1 + (p.life / p.maxLife) * 2);
    });

    // Ember glow
    if (state.emberIntensity > 0) {
      const glowColor = new THREE.Color(0xd2b48c).lerp(new THREE.Color(0xff4a22), state.emberIntensity * 1.5);
      fibers.forEach(f => f.material.color.copy(glowColor));
      tinderMat.emissive = new THREE.Color(0xff4a22);
      tinderMat.emissiveIntensity = state.emberIntensity * 0.8;
    }

    if (state.isBreathPhase) {
      // Smoothly move camera towards the ember
      camera.position.lerp(new THREE.Vector3(0, 1.5, 3), 0.05);
      controls.target.lerp(new THREE.Vector3(0, 0.2, 1.25), 0.05);
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    mount: (newContainer) => {
      newContainer.appendChild(renderer.domElement);
    },
    pushLeft: () => {
      state.targetBowX = 1.8;
      state.targetSpindleRot += Math.PI * 1.5;
    },
    pushRight: () => {
      state.targetBowX = -1.8;
      state.targetSpindleRot -= Math.PI * 1.5;
    },
    relax: () => {
      state.targetBowX = 0;
    },
    updateHeat: (heatPct) => {
      state.smokeIntensity = (heatPct / 100) * 0.8;
    },
    startBreath: () => {
      state.isBreathPhase = true;
      state.smokeIntensity = 0.2; // less smoke, more glow
    },
    updateEmber: (emberPct) => {
      state.emberIntensity = emberPct / 100;
    },
    destroy: () => {
      state.isActive = false;
      renderer.dispose();
      renderer.domElement.remove();
      Engine3D = null;
    }
  };
}

// --- MODULE: WATER PURIFICATION ---
let WPState = {};
function initWaterPurification() {
  document.querySelector('h1').innerText = "Skill: Water Purification";
  WPState = {
    phase: 'TUTORIAL',
    selectedItems: new Set(),
    assemblySequence: [],
    requiredItems: ['bottle', 'moss', 'charcoal', 'sand', 'gravel'],
    availableItems: [
      { id: 'bottle', name: 'Plastic Bottle', img: './assets/plastic_bottle.jpg' },
      { id: 'moss', name: 'Clean Moss', img: './assets/clean_moss.jpg?v=2' },
      { id: 'charcoal', name: 'Crushed Charcoal', img: './assets/crushed_charcoal.jpg?v=3' },
      { id: 'sand', name: 'Fine Sand', img: './assets/fine_sand.jpg?v=2' },
      { id: 'gravel', name: 'Small Gravel', img: './assets/small_gravel.jpg?v=2' },
      // Distractors (False images)
      { id: 'muddy_moss', name: 'Mud-Soaked Moss', img: './assets/tinder_bundle.jpg' }, // Using tinder bundle as dirty grass/moss
      { id: 'ash', name: 'Campfire Ash', img: './assets/bearing_block.jpg' }, // Using block as ash pile placeholder
      { id: 'leaves', name: 'Dry Leaves', img: './assets/green_leaves.jpg' },
      { id: 'sticks', name: 'Twigs', img: './assets/wet_wood.jpg' },
      { id: 'stone', name: 'Large River Stone', img: './assets/river_stone.jpg' },
      { id: 'cord', name: 'Paracord', img: './assets/bow_cord.jpg' }
    ],
    boilTimer: 0,
    fireIntensity: 50,
    fireInterval: null,
    failReason: ''
  };

  WPState.availableItems.sort(() => Math.random() - 0.5);
  renderWaterPurification();
}

function renderWaterPurification() {
  app.innerHTML = '';
  const nav = document.createElement('div');
  nav.className = 'module-nav fade-in';
  nav.innerHTML = `<button class="back-btn">← Back to Hub</button>`;
  app.appendChild(nav);
  nav.querySelector('.back-btn').addEventListener('click', () => {
    clearInterval(WPState.fireInterval);
    goBackToHub();
  });

  const content = document.createElement('div');
  content.className = 'module-content fade-in';
  app.appendChild(content);

  switch(WPState.phase) {
    case 'TUTORIAL': wpRenderTutorial(content); break;
    case 'GATHERING': wpRenderGathering(content); break;
    case 'ASSEMBLY': wpRenderAssembly(content); break;
    case 'BOILING': wpRenderBoiling(content); break;
    case 'SUCCESS': wpRenderSuccess(content); break;
    case 'FAIL': wpRenderFail(content); break;
  }
}

function wpRenderTutorial(container) {
  container.innerHTML = `
    <div class="field-guide">
      <h2>Field Guide: Water Purification</h2>
      <p class="guide-intro">In a survival situation, drinking unpurified water can lead to severe illness from pathogens like Giardia or Cryptosporidium. We will use a two-step process: First, build a <strong>Bio-Filter</strong> to remove sediment, heavy metals, and toxins. Second, <strong>Boil</strong> the filtered water to kill all microscopic pathogens.</p>
      
      <div class="diagram-wrapper fade-in">
        <h3 class="diagram-title">Step 1: Anatomy of a Bio-Filter</h3>
        <p style="font-size: 0.9rem; color: var(--text-color); margin-bottom: 1rem;">An improvised filter is built upside down in a cut plastic bottle. Gravity pulls the water through increasingly fine layers.</p>
        <div class="diagram-container">
          <img src="./assets/bio_filter_diagram.jpg" class="diagram-image" alt="Bio Filter Diagram">
        </div>
      </div>
      
      <div class="guide-components">
        <h3>Filter Layering Order (Bottom to Top)</h3>
        <ol style="padding-left: 1.5rem; margin: 0; line-height: 1.5; font-size: 0.95rem; color: var(--text-color);">
          <li><strong>Moss / Cloth (Bottom):</strong> Placed in the neck of the bottle. Prevents the charcoal and sand from washing out into your clean water.</li>
          <li><strong>Crushed Charcoal:</strong> The most important layer. Activated carbon binds with chemicals, toxins, and impurities to improve taste and safety.</li>
          <li><strong>Fine Sand:</strong> Filters out small particulate matter and dirt.</li>
          <li><strong>Small Gravel (Top):</strong> Filters out large debris like leaves and twigs, and prevents the sand from being displaced when you pour water in.</li>
        </ol>
      </div>

      <div class="diagram-wrapper fade-in" style="margin-top: 2rem;">
        <h3 class="diagram-title">Step 2: Rolling Boil</h3>
        <p style="font-size: 0.9rem; color: var(--text-color); margin-bottom: 1rem;">After filtering the mud out, the water must be brought to a rolling boil for at least 1 minute (or 3 minutes at high altitudes) to kill viruses and bacteria.</p>
        <div class="diagram-container" style="max-width: 400px; margin: 0 auto;">
          <img src="./assets/boiling_water_diagram.jpg" class="diagram-image" alt="Boiling Water Diagram">
        </div>
      </div>
      
      <button id="start-sim-btn">I'm Ready - Start Simulation</button>
    </div>
  `;
  container.querySelector('#start-sim-btn').addEventListener('click', () => {
    WPState.phase = 'GATHERING';
    renderWaterPurification();
  });
}

function wpRenderGathering(container) {
  let gridHTML = WPState.availableItems.map(item => {
    const isSelected = WPState.selectedItems.has(item.id);
    return `
      <div class="item-card ${isSelected ? 'selected' : ''}" data-id="${item.id}">
        <img class="item-img" src="${item.img}" alt="${item.name}">
        <span class="name">${item.name}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <h2>Phase 1: Gather Filter Components</h2>
    <p>Select the 5 essential components needed to build a bio-filter.</p>
    <div class="items-grid">${gridHTML}</div>
    <div class="status-message"></div>
    <button id="craft-btn" ${WPState.selectedItems.size !== 5 ? 'disabled' : ''}>Assemble Filter</button>
  `;

  container.querySelectorAll('.item-card').forEach(card => {
    card.addEventListener('click', () => {
      const id = card.dataset.id;
      if (WPState.selectedItems.has(id)) {
        WPState.selectedItems.delete(id);
        card.classList.remove('selected');
      } else {
        if (WPState.selectedItems.size < 5) {
          WPState.selectedItems.add(id);
          card.classList.add('selected');
        }
      }
      const craftBtn = container.querySelector('#craft-btn');
      if (craftBtn) craftBtn.disabled = WPState.selectedItems.size !== 5;
    });
  });

  container.querySelector('#craft-btn').addEventListener('click', () => {
    const selectedArray = Array.from(WPState.selectedItems);
    const isCorrect = WPState.requiredItems.every(req => selectedArray.includes(req));
    
    if (isCorrect) {
      WPState.phase = 'ASSEMBLY';
      renderWaterPurification();
    } else {
      container.querySelector('.status-message').innerHTML = '<span style="color: var(--error-color)">Incorrect materials! Check the field guide.</span>';
    }
  });
}

function wpRenderAssembly(container) {
  const inventory = Array.from(WPState.selectedItems).filter(id => !WPState.assemblySequence.includes(id));
  
  let invHTML = inventory.map(id => {
    const item = WPState.availableItems.find(i => i.id === id);
    return `
      <div class="item-card assembly-item" data-id="${item.id}" draggable="true">
        <img class="item-img" src="${item.img}" alt="${item.name}">
        <span class="name">${item.name}</span>
      </div>
    `;
  }).join('');

  // Draw the bottle and layers
  let layersHTML = '';
  // Bottle frame
  let bottleHTML = `<div class="bio-bottle"><div class="bottle-neck"></div>`;
  // Add layers from bottom to top visually (first added is bottom)
  WPState.assemblySequence.forEach(id => {
    if (id !== 'bottle') {
        bottleHTML += `<div class="bio-layer layer-${id}">${id.toUpperCase()}</div>`;
    }
  });
  bottleHTML += `</div>`;

  container.innerHTML = `
    <h2>Phase 2: Layering the Bio-Filter</h2>
    <p>Construct the filter by dragging materials into the upside-down bottle. Order matters! Start from the very bottom neck layer.</p>
    
    <div class="assembly-arena" style="flex-direction: column;">
      <div class="workbench filter-workbench" style="height: 300px; display: flex; align-items: flex-end; justify-content: center;">
        ${WPState.assemblySequence.includes('bottle') ? bottleHTML : '<span class="empty-text">Place the Plastic Bottle first</span>'}
      </div>
      <div class="inventory-bar" style="margin-top: 1rem;">
        ${invHTML}
      </div>
    </div>
    <div class="status-message" id="assembly-hint"></div>
  `;

  const handlePlacement = (id, cardElement) => {
    const seq = WPState.assemblySequence;
    const hint = container.querySelector('#assembly-hint');
    
    let isValid = false;
    let errorMsg = '';

    if (seq.length === 0) {
      if (id === 'bottle') isValid = true;
      else errorMsg = "You need the bottle to hold the layers!";
    } else if (seq.length === 1) {
      if (id === 'moss') isValid = true;
      else errorMsg = "The first layer at the bottom neck must keep everything else from falling out. Use Moss/Cloth.";
    } else if (seq.length === 2) {
      if (id === 'charcoal') isValid = true;
      else errorMsg = "The next layer should be the active carbon filter to trap toxins.";
    } else if (seq.length === 3) {
      if (id === 'sand') isValid = true;
      else errorMsg = "Now you need to filter fine particulates.";
    } else if (seq.length === 4) {
      if (id === 'gravel') isValid = true;
      else errorMsg = "Top layer must catch large debris so the sand isn't displaced.";
    }

    if (isValid) {
      WPState.assemblySequence.push(id);
      hint.innerHTML = "";
      
      if (WPState.assemblySequence.length === 5) {
        WPState.phase = 'BOILING';
        renderWaterPurification();
      } else {
        renderWaterPurification(); // re-render to show new layer
      }
    } else {
      hint.innerHTML = `<span style="color: var(--error-color)">${errorMsg}</span>`;
      cardElement.style.animation = 'none';
      cardElement.offsetHeight; 
      cardElement.style.animation = 'shake 0.4s';
    }
  };

  container.querySelectorAll('.assembly-item').forEach(card => {
    card.addEventListener('click', () => handlePlacement(card.dataset.id, card));
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', card.dataset.id);
      setTimeout(() => card.style.opacity = '0.5', 0);
    });
    card.addEventListener('dragend', () => card.style.opacity = '1');
  });

  const workbench = container.querySelector('.workbench');
  workbench.addEventListener('dragover', (e) => e.preventDefault());
  workbench.addEventListener('drop', (e) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (id) {
      const card = container.querySelector(`.assembly-item[data-id="${id}"]`);
      if (card) handlePlacement(id, card);
    }
  });
}

function wpRenderBoiling(container) {
  container.innerHTML = `
    <h2>Phase 3: Rolling Boil</h2>
    <p>You've filtered out the sediment. Now, manage the fire to keep the water at a rolling boil for a full cycle to kill pathogens.</p>
    
    <div class="drill-animation" style="display:flex; flex-direction:column; align-items:center; height: auto; margin: 2rem 0;">
      <div style="font-size: 3rem; margin-bottom: -10px; z-index: 2;" id="pot-visual">🍲</div>
      <div style="font-size: 4rem; opacity: 0.8;" id="fire-visual">🔥</div>
    </div>

    <div class="meters">
      <div class="meter-label">Fire Intensity (Keep in Green Zone!)</div>
      <div class="meter-bg" style="position:relative;">
        <div class="meter-fill" id="intensity-fill" style="width: ${WPState.fireIntensity}%; background: #ff4a22;"></div>
        <div style="position:absolute; left: 40%; width: 40%; height: 100%; border: 2px dashed #4ade80; top: -2px; box-sizing: border-box; pointer-events: none;"></div>
      </div>
      
      <div class="meter-label">Purification Timer</div>
      <div class="meter-bg"><div class="meter-fill" id="boil-fill" style="width: ${WPState.boilTimer}%; background: #3b82f6;"></div></div>
    </div>
    
    <div style="margin-top: 1rem;">
      <button id="stoke-btn" style="padding: 1rem 2rem;">Stoke Fire (+ Heat)</button>
    </div>
  `;

  const stokeBtn = container.querySelector('#stoke-btn');
  stokeBtn.addEventListener('click', () => {
    WPState.fireIntensity = Math.min(100, WPState.fireIntensity + 15);
  });

  WPState.fireInterval = setInterval(() => {
    if (WPState.phase !== 'BOILING') {
      clearInterval(WPState.fireInterval);
      return;
    }
    
    // Fire decays over time
    WPState.fireIntensity = Math.max(0, WPState.fireIntensity - 2);
    
    // Check if in "Green Zone" (40% to 80%)
    if (WPState.fireIntensity >= 40 && WPState.fireIntensity <= 80) {
      WPState.boilTimer += 2; // Water is boiling
      container.querySelector('#pot-visual').innerText = "🍲♨️"; // Bubbling
    } else if (WPState.fireIntensity > 80) {
      // Too hot! Water boils away!
      WPState.boilTimer = Math.max(0, WPState.boilTimer - 5);
      container.querySelector('#pot-visual').innerText = "♨️♨️♨️"; // Evaporating
    } else {
      // Too cold, pathogens multiplying
      WPState.boilTimer = Math.max(0, WPState.boilTimer - 1);
      container.querySelector('#pot-visual').innerText = "🍲"; // Still
    }

    const intFill = document.getElementById('intensity-fill');
    const boilFill = document.getElementById('boil-fill');
    const fireVis = document.getElementById('fire-visual');
    
    if (intFill) intFill.style.width = WPState.fireIntensity + '%';
    if (boilFill) boilFill.style.width = WPState.boilTimer + '%';
    if (fireVis) fireVis.style.transform = `scale(${0.5 + (WPState.fireIntensity/100)})`;

    if (WPState.boilTimer >= 100) {
      WPState.phase = 'SUCCESS';
      AppState.badges.water = true;
      clearInterval(WPState.fireInterval);
      renderWaterPurification();
    }
  }, 200);
}

function wpRenderSuccess(container) {
  container.innerHTML = `
    <h2 style="color: var(--primary-color); font-size: 3rem;">HYDRATED! 💧</h2>
    <p>You successfully filtered and boiled clean, safe drinking water.</p>
    <div class="badge-award">🏆 Water Purification Badge Unlocked!</div>
    <button id="retry-btn">Play Again</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initWaterPurification);
}

function wpRenderFail(container) {
  container.innerHTML = `
    <h2 style="color: var(--error-color);">Failure</h2>
    <p>${WPState.failReason}</p>
    <button id="retry-btn">Try Again</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initWaterPurification);
}


// --- MODULE: FIGURE-4 DEADFALL ---
function initDeadfall() {
  document.querySelector('h1').innerText = "Skill: Figure-4 Deadfall";
  DFState = {
    phase: 'TUTORIAL',
    carved: { upright: false, diagonal: false, bait: false },
    assembly: [], 
    failReason: ''
  };
  renderDeadfall();
}

function renderDeadfall() {
  app.innerHTML = '';
  const nav = document.createElement('div');
  nav.className = 'module-nav fade-in';
  nav.innerHTML = `<button class="back-btn">← Back to Hub</button>`;
  app.appendChild(nav);
  nav.querySelector('.back-btn').addEventListener('click', goBackToHub);

  const content = document.createElement('div');
  content.className = 'module-content fade-in';
  app.appendChild(content);

  switch(DFState.phase) {
    case 'TUTORIAL': dfRenderTutorial(content); break;
    case 'CARVING': dfRenderCarving(content); break;
    case 'ASSEMBLY': dfRenderAssembly(content); break;
    case 'SIMULATION': dfRenderSimulation(content); break;
    case 'SUCCESS': dfRenderSuccess(content); break;
    case 'FAIL': dfRenderFail(content); break;
  }
}

function dfRenderTutorial(container) {
  container.innerHTML = `
    <div class="field-guide">
      <h2>Field Guide: Figure-4 Deadfall</h2>
      <p class="guide-intro">The Figure-4 Deadfall is a friction-based trap. It uses three notched sticks to hold up a heavy rock. When an animal bumps the bait stick, the delicate friction lock collapses, dropping the rock instantly.</p>
      
      <div class="guide-components fade-in" style="margin-bottom: 2rem;">
        <h3 style="color: var(--primary-color);">The 3 Sticks</h3>
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; text-align: left;">
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #8b5a2b; display:flex; flex-direction:column; align-items:center;">
            <div style="display:flex; justify-content:center; align-items:center; height:60px; margin-bottom:1rem;"><div class="css-stick carved-upright" style="transform: scale(0.3); transform-origin: center;"></div></div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem; text-align:center;">1. Upright Post</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">Sharpened at the top like a flathead screwdriver to act as a pivot point for the diagonal stick.</span>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #8b5a2b; display:flex; flex-direction:column; align-items:center;">
            <div style="display:flex; justify-content:center; align-items:center; height:60px; margin-bottom:1rem;"><div class="css-stick carved-diagonal" style="transform: scale(0.3); transform-origin: center;"></div></div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem; text-align:center;">2. Diagonal Stick</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">Needs a notch near the top to lock onto the upright, and a catch near the bottom for the bait stick.</span>
          </div>
          <div style="background: rgba(255,255,255,0.05); padding: 1rem; border-radius: 8px; border-top: 3px solid #8b5a2b; display:flex; flex-direction:column; align-items:center;">
            <div style="display:flex; justify-content:center; align-items:center; height:60px; margin-bottom:1rem;"><div class="css-stick carved-bait" style="transform: scale(0.3); transform-origin: center;"></div></div>
            <strong style="color: white; display: block; margin-bottom: 0.5rem; text-align:center;">3. Bait Stick</strong>
            <span style="font-size: 0.85rem; color: var(--accent-color);">Needs a square notch to catch the upright post, locking the whole mechanism together into a '4' shape.</span>
          </div>
        </div>
      </div>

      <div class="guide-components fade-in" style="margin-bottom: 2rem;">
        <h3 style="color: var(--primary-color); text-align:center;">Fully Assembled</h3>
        
        <div style="position: relative; width: 400px; height: 300px; margin: 0 auto;">
          <div  style="position: absolute; left: 20px; bottom: 140px; font-size: 160px; z-index: 10; line-height: 1; text-shadow: 0 20px 20px rgba(0,0,0,0.8); transition: bottom 0.15s cubic-bezier(0.5, 0, 1, 1);">🪨</div>
          <div  class="css-stick carved-upright" style="position: absolute; left: 200px; bottom: 20px; z-index: 2; transition: all 0.3s;"></div>
          <div  class="css-stick carved-diagonal" style="position: absolute; left: 150px; bottom: 145px; transform: rotate(-55deg); z-index: 3; transition: all 0.3s;"></div>
          <div  class="css-stick carved-bait " style="position: absolute; left: 140px; bottom: 94px; transform: rotate(90deg); z-index: 4;  transition: all 0.3s;"></div>
          <div style="width: 100%; height: 6px; background: #333; position:absolute; bottom: 20px; border-radius: 3px;"></div>
        </div>

      </div>
      </div>
      
      <button id="start-carving-btn">Phase 1: Carve the Sticks</button>
    </div>
  `;
  container.querySelector('#start-carving-btn').addEventListener('click', () => {
    DFState.phase = 'CARVING';
    renderDeadfall();
  });
}

function dfRenderCarving(container) {
  container.innerHTML = `
    <h2>Phase 1: Carving</h2>
    <p>Select a stick and apply the correct knife cut to carve it.</p>
    
    <div style="display: flex; gap: 4rem; margin: 3rem 0; justify-content: center;">
      <div class="stick-container" id="stick-upright" data-id="upright">
        <div class="css-stick ${DFState.carved.upright ? 'carved-upright' : ''}"></div>
        <span style="display:block; margin-top:1rem; font-weight:bold;">Upright Post</span>
      </div>
      <div class="stick-container" id="stick-diagonal" data-id="diagonal">
        <div class="css-stick ${DFState.carved.diagonal ? 'carved-diagonal' : ''}"></div>
        <span style="display:block; margin-top:1rem; font-weight:bold;">Diagonal Stick</span>
      </div>
      <div class="stick-container" id="stick-bait" data-id="bait">
        <div class="css-stick ${DFState.carved.bait ? 'carved-bait' : ''}"></div>
        <span style="display:block; margin-top:1rem; font-weight:bold;">Bait Stick</span>
      </div>
    </div>
    
    <div class="carve-tools" style="display: flex; gap: 1rem; justify-content: center;">
      <button class="tool-btn" data-cut="sharpen">🔪 Sharpen Tip</button>
      <button class="tool-btn" data-cut="notch-7">🔪 Cut 7-Notch</button>
      <button class="tool-btn" data-cut="notch-square">🔪 Cut Square Catch</button>
    </div>
    
    <div class="status-message" id="carve-status" style="height: 2rem; margin-top: 1.5rem; font-size: 1.2rem;"></div>
    <button id="assembly-btn" style="display: none; margin-top: 2rem; margin-left: auto; margin-right: auto;">Proceed to Assembly</button>
  `;

  let selectedStick = null;

  container.querySelectorAll('.stick-container').forEach(el => {
    el.addEventListener('click', () => {
      container.querySelectorAll('.stick-container').forEach(c => c.style.outline = 'none');
      el.style.outline = '3px solid var(--primary-color)';
      el.style.outlineOffset = '10px';
      el.style.borderRadius = '8px';
      selectedStick = el.dataset.id;
      container.querySelector('#carve-status').innerHTML = `Selected: <strong>${selectedStick}</strong>`;
    });
  });

  container.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const status = container.querySelector('#carve-status');
      if (!selectedStick) {
        status.innerHTML = '<span style="color: var(--error-color)">Select a stick first!</span>';
        return;
      }
      
      const cut = btn.dataset.cut;
      let correct = false;
      
      if (selectedStick === 'upright' && cut === 'sharpen') correct = true;
      else if (selectedStick === 'diagonal' && cut === 'notch-7') correct = true;
      else if (selectedStick === 'bait' && cut === 'notch-square') correct = true;
      
      if (correct) {
        DFState.carved[selectedStick] = true;
        const stickEl = container.querySelector(`#stick-${selectedStick} .css-stick`);
        stickEl.className = `css-stick carved-${selectedStick}`;
        status.innerHTML = `<span style="color: #4CAF50">Successfully carved the ${selectedStick}!</span>`;
        
        // Add a satisfying animation
        stickEl.style.transform = 'scale(0.95)';
        setTimeout(() => stickEl.style.transform = 'none', 100);

        if (DFState.carved.upright && DFState.carved.diagonal && DFState.carved.bait) {
           container.querySelector('#assembly-btn').style.display = 'block';
           container.querySelector('.carve-tools').style.display = 'none';
           status.innerHTML = `<span style="color: #4CAF50; font-weight: bold;">All sticks carved perfectly!</span>`;
        }
      } else {
        status.innerHTML = `<span style="color: var(--error-color)">Wrong cut for the ${selectedStick}! Try again.</span>`;
        const stickEl = container.querySelector(`#stick-${selectedStick} .css-stick`);
        stickEl.style.animation = 'none';
        stickEl.offsetHeight; // trigger reflow
        stickEl.style.animation = 'shake 0.4s';
      }
    });
  });

  container.querySelector('#assembly-btn').addEventListener('click', () => {
    DFState.phase = 'ASSEMBLY';
    renderDeadfall();
  });
}

function dfRenderAssembly(container) {
  const parts = ['rock', 'upright', 'diagonal', 'bait'];
  const inventory = parts.filter(p => !DFState.assembly.includes(p));
  
  let invHTML = inventory.map(p => {
    let icon;
    if (p === 'rock') {
      icon = '<div style="font-size: 3rem; margin-bottom:0.5rem;">🪨</div>';
    } else {
      // Show the carved CSS stick instead of an emoji
      icon = `<div style="display:flex; justify-content:center; align-items:center; height:60px; margin-bottom:0.5rem;"><div class="css-stick carved-${p}" style="transform: scale(0.3); transform-origin: center;"></div></div>`;
    }
    return `
      <div class="item-card assembly-item df-assembly" data-id="${p}">
        ${icon}
        <span class="name">${p.charAt(0).toUpperCase() + p.slice(1)}</span>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <h2>Phase 2: Assemble the Figure-4</h2>
    <p>Click the components in the correct mechanical order to build the trap.</p>
    
    <div class="assembly-arena" style="height: 400px;">
      <div class="df-scene" style="width: 100%; display:flex; justify-content:center;">

        <div style="position: relative; width: 400px; height: 300px; margin: 0 auto;">
          <div id="df-rock-visual" style="display:none; position: absolute; left: 20px; bottom: 140px; font-size: 160px; z-index: 10; line-height: 1; text-shadow: 0 20px 20px rgba(0,0,0,0.8);">🪨</div>
          <div id="df-upright-visual" class="css-stick carved-upright" style="display:none; position: absolute; left: 200px; bottom: 20px; z-index: 2;"></div>
          <div id="df-diagonal-visual" class="css-stick carved-diagonal" style="display:none; position: absolute; left: 150px; bottom: 145px; transform: rotate(-55deg); z-index: 3;"></div>
          <div id="df-bait-visual" class="css-stick carved-bait" style="display:none; position: absolute; left: 140px; bottom: 94px; transform: rotate(90deg); z-index: 4;"></div>
          <div style="width: 100%; height: 6px; background: #333; position:absolute; bottom: 20px; border-radius: 3px;"></div>
        </div>

</div>
      <div class="inventory-bar">
        ${invHTML}
      </div>
    </div>
    <div class="status-message" id="df-assembly-hint"></div>
  `;

  // Re-render visual state based on assembly array
  DFState.assembly.forEach(p => {
    container.querySelector(`#df-${p}-visual`).style.display = 'block';
  });

  const handlePlacement = (id, cardElement) => {
    const seq = DFState.assembly;
    const hint = container.querySelector('#df-assembly-hint');
    
    let isValid = false;
    let errorMsg = '';

    if (seq.length === 0) {
      if (id === 'rock') isValid = true;
      else errorMsg = "You need to place the heavy rock first so you can prop it up.";
    } else if (seq.length === 1) {
      if (id === 'upright') isValid = true;
      else errorMsg = "Place the upright post under the rock's edge to hold the weight.";
    } else if (seq.length === 2) {
      if (id === 'diagonal') isValid = true;
      else errorMsg = "Now place the diagonal stick to lock onto the upright and pinch the rock.";
    } else if (seq.length === 3) {
      if (id === 'bait') isValid = true;
    }

    if (isValid) {
      DFState.assembly.push(id);
      hint.innerHTML = "";
      cardElement.remove(); 
      
      const visual = container.querySelector(`#df-${id}-visual`);
      visual.style.display = 'block';
      visual.classList.add('fade-in');
      
      if (DFState.assembly.length === 4) {
        const invBar = container.querySelector('.inventory-bar');
        invBar.innerHTML = '<button id="start-sim-btn" class="fade-in">Set Trap!</button>';
        invBar.querySelector('#start-sim-btn').addEventListener('click', () => {
          DFState.phase = 'SIMULATION';
          renderDeadfall();
        });
      }
    } else {
      hint.innerHTML = `<span style="color: var(--error-color)">${errorMsg}</span>`;
      cardElement.style.animation = 'none';
      cardElement.offsetHeight; 
      cardElement.style.animation = 'shake 0.4s';
    }
  };

  container.querySelectorAll('.df-assembly').forEach(card => {
    card.addEventListener('click', () => handlePlacement(card.dataset.id, card));
  });
}

function dfRenderSimulation(container) {
  container.innerHTML = `
    <div class="engine-container" style="background: var(--bg-color); position:relative; overflow:hidden;">
      <div class="instruction-overlay">Phase 3: The Drop<br><span style="font-size:0.8rem; color:#666;">Click the bait stick to trigger the trap!</span></div>
      
      <div id="sim-scene" style="width: 100%; display:flex; justify-content:center; align-items:flex-end; padding-bottom:40px;">

        <div style="position: relative; width: 400px; height: 300px; margin: 0 auto;">
          <div id="sim-rock" style="position: absolute; left: 20px; bottom: 140px; font-size: 160px; z-index: 10; line-height: 1; text-shadow: 0 20px 20px rgba(0,0,0,0.8); transition: bottom 0.15s cubic-bezier(0.5, 0, 1, 1);">🪨</div>
          <div id="sim-upright" class="css-stick carved-upright" style="position: absolute; left: 200px; bottom: 20px; z-index: 2; transition: all 0.3s;"></div>
          <div id="sim-diagonal" class="css-stick carved-diagonal" style="position: absolute; left: 150px; bottom: 145px; transform: rotate(-55deg); z-index: 3; transition: all 0.3s;"></div>
          <div id="sim-bait" class="css-stick carved-bait hover-glow" style="position: absolute; left: 140px; bottom: 94px; transform: rotate(90deg); z-index: 4; cursor:pointer; transition: all 0.3s;"></div>
          <div style="width: 100%; height: 6px; background: #333; position:absolute; bottom: 20px; border-radius: 3px;"></div>
        </div>

</div>
    </div>
  `;

  const bait = container.querySelector('#sim-bait');
  const rock = container.querySelector('#sim-rock');
  const upright = container.querySelector('#sim-upright');
  const diag = container.querySelector('#sim-diagonal');

  let triggered = false;
  bait.addEventListener('click', () => {
    if(triggered) return;
    triggered = true;
    
    // Animate the collapse
    bait.style.transform = 'translateX(100px) translateY(40px) rotate(130deg)';
    diag.style.transform = 'translateX(-60px) translateY(40px) rotate(-90deg)';
    upright.style.transform = 'translateX(50px) translateY(20px) rotate(80deg)';
    
    // Drop the rock
    rock.style.bottom = '30px';

    setTimeout(() => {
      DFState.phase = 'SUCCESS';
      AppState.badges.deadfall = true;
      renderDeadfall();
    }, 1500);
  });
}

function dfRenderSuccess(container) {
  container.innerHTML = `
    <h2 style="color: var(--primary-color); font-size: 3rem;">SNAP! 🪨</h2>
    <p>You successfully built and triggered a Figure-4 Deadfall Snare.</p>
    <div class="badge-award">🏆 Trapping Badge Unlocked!</div>
    <button id="retry-btn">Reset Trap</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initDeadfall);
}

function dfRenderFail(container) {
  container.innerHTML = `
    <h2 style="color: var(--error-color);">Failure</h2>
    <p>${DFState.failReason}</p>
    <button id="retry-btn">Try Again</button>
  `;
  container.querySelector('#retry-btn').addEventListener('click', initDeadfall);
}

// Start
init();

let PLANT_DB = [];
let GLOSSARY_DB = [];

let FGState = {
  phase: 'REGION',
  region: 'Global',
  streak: 0,
  currentIndex: 0,
  currentPlant: null,
  activeDeck: [],
  quizOptions: []
};


function parseGlossary(text) {
  if (!text) return "";
  let parsedText = text;
  GLOSSARY_DB.forEach(entry => {
    // Regex to find whole words, ignoring case, that aren't already inside a tag
    const regex = new RegExp(`\\b(${entry.term}s?)\\b(?![^<]*>)`, 'gi');
    parsedText = parsedText.replace(regex, `<span class="glossary-term">$1<span class="glossary-tooltip">${entry.definition}</span></span>`);
  });
  return parsedText;
}

function initForaging() {
  app.innerHTML = '';
  
  const h1 = document.createElement('h1');
  h1.innerText = "Skill: Foraging & Botany";
  app.appendChild(h1);
  
  const container = document.createElement('div');
  container.id = 'module-container';
  app.appendChild(container);
  
  FGState = { phase: 'REGION', region: 'Global', streak: 0, currentIndex: 0, currentPlant: null, activeDeck: [], quizOptions: [] };
  renderForaging();
}

function renderForaging() {
  const container = document.getElementById('module-container');
  if (FGState.phase === 'REGION') fgRenderRegionSelect(container);
  else if (FGState.phase === 'PRIMER') fgRenderPrimer(container);
  else if (FGState.phase === 'INTRO') fgRenderIntro(container);
  else if (FGState.phase === 'NAME_QUIZ') fgRenderNameQuiz(container);
  else if (FGState.phase === 'SURVIVAL_TEST') fgRenderSurvivalTest(container);
  else if (FGState.phase === 'RESULT') fgRenderResult(container);
  else if (FGState.phase === 'SUCCESS') fgRenderSuccess(container);
}

function fgRenderRegionSelect(container) {
  container.innerHTML = `
    <div class="field-guide fade-in">
      <h2>Select Your Region</h2>
      <p class="guide-intro">Survival botany is context-dependent. Select your region to test your knowledge on local flora.</p>
      
      <div style="display: flex; gap: 1rem; justify-content: center; margin-top: 2rem;">
        <button class="region-btn" data-region="North America">North America</button>
        <button class="region-btn" data-region="Europe">Europe</button>
        <button class="region-btn" data-region="Global">Global / Widespread</button>
      </div>
    </div>
  `;
  
  container.querySelectorAll('.region-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      FGState.region = e.target.getAttribute('data-region');
      FGState.activeDeck = PLANT_DB.filter(p => p.regions.includes(FGState.region));
      // Shuffle deck
      FGState.activeDeck.sort(() => Math.random() - 0.5);
      FGState.currentIndex = 0;
      FGState.phase = 'PRIMER';
      renderForaging();
    });
  });
}


function fgRenderPrimer(container) {
  container.innerHTML = `
    <div class="field-guide fade-in" style="max-width: 700px; text-align: left;">
      <h2 style="text-align: center; color: var(--accent-color);">Foraging Primer: The Golden Rules</h2>
      <p style="font-size: 1.1rem; color: #ddd; line-height: 1.6; text-align: center;">Before you study the regional flora, you must understand the universal rules of survival foraging.</p>
      
      <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 8px; margin-top: 2rem; border-left: 4px solid var(--primary-color);">
        <h3 style="margin-top: 0; color: white;">Rule #1: The 100% Rule</h3>
        <p style="color: #ccc; line-height: 1.5;">Never eat a plant unless you can positively identify it with 100% certainty. If you are 99% sure, treat it as deadly.</p>
      </div>

      <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 8px; margin-top: 1rem; border-left: 4px solid #f85149;">
        <h3 style="margin-top: 0; color: white;">Rule #2: Universal Danger Signs</h3>
        <p style="color: #ccc; line-height: 1.5;">When in doubt, avoid plants with the following characteristics unless you are an absolute expert:</p>
        <ul style="color: #ccc; line-height: 1.5;">
          <li><strong>Milky or discolored sap.</strong></li>
          <li><strong>Umbrella-shaped flowers</strong> (The carrot family contains deadly hemlock).</li>
          <li><strong>Spines, fine hairs, or thorns.</strong></li>
          <li><strong>Beans, bulbs, or seeds inside pods.</strong></li>
          <li><strong>A bitter or soapy taste.</strong></li>
        </ul>
      </div>

      <div style="background: rgba(255,255,255,0.05); padding: 1.5rem; border-radius: 8px; margin-top: 1rem; border-left: 4px solid #3fb950;">
        <h3 style="margin-top: 0; color: white;">Rule #3: The Universal Edibility Test</h3>
        <p style="color: #ccc; line-height: 1.5;">If you are starving and must test an unknown plant, you must follow this 24-hour procedure for ONE part of the plant (e.g., just the leaf):</p>
        <ol style="color: #ccc; line-height: 1.5;">
          <li><strong>Contact:</strong> Rub it on your inner wrist. Wait 15 minutes. (Checks for contact poisons).</li>
          <li><strong>Lip:</strong> Place it on your lip. Wait 3 minutes.</li>
          <li><strong>Chew:</strong> Chew it, but do NOT swallow. Wait 15 minutes. (Spit it out if it tastes bitter or soapy).</li>
          <li><strong>Swallow:</strong> Swallow a tiny amount. Wait 8 hours.</li>
          <li><strong>Eat:</strong> Eat a small handful. Wait another 8 hours. If you feel fine, it is safe.</li>
        </ol>
      </div>
      
      <div style="text-align: center; margin-top: 2rem;">
        <button id="btn-start-study" style="font-size: 1.2rem; padding: 1rem 3rem;">I Understand - Begin Regional Study</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-start-study').addEventListener('click', () => {
    FGState.phase = 'INTRO';
    renderForaging();
  });
}

function fgRenderIntro(container) {
  if (FGState.currentIndex >= FGState.activeDeck.length) {
    // Done with Intro, move to Name Quiz
    FGState.currentIndex = 0;
    FGState.activeDeck.sort(() => Math.random() - 0.5);
    FGState.phase = 'NAME_QUIZ';
    renderForaging();
    return;
  }
  
  const p = FGState.activeDeck[FGState.currentIndex];
  const isSafe = p.type === 'edible' || p.type === 'medicinal';
  const typeColor = isSafe ? '#3fb950' : '#f85149';
  
  container.innerHTML = `
    <div class="field-guide fade-in" style="max-width: 600px;">
      <h2>Phase 1: Meet the Plants (${FGState.currentIndex + 1} / ${FGState.activeDeck.length})</h2>
      
      <div style="background: rgba(255,255,255,0.05); border: 1px solid ${typeColor}; border-radius: 8px; overflow: hidden; margin-bottom: 2rem; text-align: left;">
        <div style="width: 100%; height: 250px;">
          <img src="${p.img}" style="width: 100%; height: 100%; object-fit: cover;" alt="${p.name}">
        </div>
        <div style="padding: 1.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 1rem;">
            <div>
              <h3 style="margin: 0; font-size: 1.8rem; color: white;">${p.name}</h3>
              <div style="font-style: italic; color: #aaa;">${p.scientific}</div>
            </div>
            <div style="font-weight: bold; padding: 0.4rem 1rem; border-radius: 12px; background: ${typeColor}33; color: ${typeColor}; text-transform: uppercase; font-size: 1rem;">
              ${p.type}
            </div>
          </div>
          <p style="margin-top: 0; color: #ddd; line-height: 1.6;">${parseGlossary(p.fact)}</p>
          ${p.application ? `
            <div style="margin-top: 1rem; padding: 1rem; background: rgba(63, 185, 80, 0.1); border-left: 4px solid #3fb950; border-radius: 4px; color: #ddd; font-size: 1.05rem; line-height: 1.5;">
              <strong style="color: #3fb950; display: block; margin-bottom: 0.5rem;">🛠️ How to Use It:</strong>
              ${parseGlossary(p.application)}
            </div>
          ` : ''}
          ${p.mnemonic ? `
            <div style="margin-top: 1.5rem; padding: 1rem; background: rgba(255, 255, 255, 0.1); border-left: 4px solid var(--accent-color); border-radius: 4px; font-style: italic; color: var(--accent-color); font-size: 1.1rem; text-align: center;">
              💡 Mnemonic: ${parseGlossary(p.mnemonic)}
            </div>
          ` : ''}
          <strong style="color: var(--primary-color); display: block; margin-top: 1.5rem;">Key Characteristics:</strong>
          <ul style="margin: 0.5rem 0 0 0; padding-left: 1.5rem; color: #ccc; line-height: 1.6;">
            ${p.characteristics.map(c => `<li>${c}</li>`).join('')}
          </ul>
          ${p.touchWarning ? `
            <div style="margin-top: 1rem; padding: 1rem; background: rgba(248, 81, 73, 0.2); border-left: 4px solid #f85149; color: white; font-weight: bold; border-radius: 4px;">
              🛑 CONTACT HAZARD: ${parseGlossary(p.touchWarning)}
            </div>
          ` : ''}
          ${p.lookalikeWarning ? `
            <div style="margin-top: 1rem; padding: 1rem; background: rgba(255, 165, 0, 0.2); border-left: 4px solid orange; color: white; font-weight: bold; border-radius: 4px;">
              ⚠️ WARNING: ${parseGlossary(p.lookalikeWarning)}
            </div>
          ` : ''}
        </div>
      </div>
      
      <button id="btn-next-intro" style="font-size: 1.2rem; padding: 1rem 3rem;">Next Plant</button>
    </div>
  `;
  
  container.querySelector('#btn-next-intro').addEventListener('click', () => {
    FGState.currentIndex++;
    renderForaging();
  });
}

function fgRenderNameQuiz(container) {
  if (FGState.currentIndex >= FGState.activeDeck.length) {
    FGState.streak = 0;
    FGState.phase = 'SURVIVAL_TEST';
    renderForaging();
    return;
  }
  
  const p = FGState.activeDeck[FGState.currentIndex];
  
  // Generate 3 random options
  if (!FGState.quizOptions || FGState.quizOptions.length === 0) {
      let options = [p.name];
      let pool = PLANT_DB.filter(x => x.name !== p.name);
      pool.sort(() => Math.random() - 0.5);
      options.push(pool[0].name);
      options.push(pool[1].name);
      options.sort(() => Math.random() - 0.5);
      FGState.quizOptions = options;
  }
  
  container.innerHTML = `
    <div class="field-guide fade-in" style="max-width: 600px;">
      <h2>Phase 2: Name Recall (${FGState.currentIndex + 1} / ${FGState.activeDeck.length})</h2>
      <p class="guide-intro">Identify the plant based on its photo and characteristics.</p>
      
      <div style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; overflow: hidden; margin-bottom: 2rem; text-align: left;">
        <div style="width: 100%; height: 250px;">
          <img src="${p.img}" style="width: 100%; height: 100%; object-fit: cover;" alt="Unknown">
        </div>
        <div style="padding: 1.5rem;">
          <h3 style="color: var(--primary-color); margin-top: 0;">Characteristics:</h3>
          <ul style="margin: 0; padding-left: 1.5rem; color: #ddd; line-height: 1.6;">
            ${p.characteristics.map(c => `<li>${c}</li>`).join('')}
          </ul>
        </div>
      </div>
      
      <div id="quiz-options" style="display: flex; flex-direction: column; gap: 1rem;">
        ${FGState.quizOptions.map(opt => `<button class="quiz-btn" style="padding: 1rem; font-size: 1.1rem; text-align: left;">${opt}</button>`).join('')}
      </div>
      
      <div id="quiz-feedback" style="margin-top: 1rem; font-weight: bold; font-size: 1.2rem; min-height: 30px;"></div>
    </div>
  `;
  
  container.querySelectorAll('.quiz-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      if (e.target.innerText === p.name) {
          e.target.style.background = '#3fb950';
          setTimeout(() => {
              FGState.currentIndex++;
              FGState.quizOptions = [];
              renderForaging();
          }, 800);
      } else {
          e.target.style.background = '#f85149';
          container.querySelector('#quiz-feedback').innerText = "Incorrect! Keep trying.";
          container.querySelector('#quiz-feedback').style.color = '#f85149';
      }
    });
  });
}

function fgRenderSurvivalTest(container) {
  // Pick random plant endlessly until streak == 5
  if (!FGState.currentPlant) {
      const rnd = Math.floor(Math.random() * FGState.activeDeck.length);
      FGState.currentPlant = FGState.activeDeck[rnd];
  }
  const p = FGState.currentPlant;
  
  container.innerHTML = `
    <div class="field-guide fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h2>Phase 3: Survival Test</h2>
        <div style="font-size: 1.2rem; font-weight: bold; color: var(--accent-color);">Streak: ${FGState.streak} / 5</div>
      </div>
      <p class="guide-intro">Would you harvest this plant, or avoid it?</p>
      
      <div class="flashcard-container" style="margin-bottom: 2rem;">
        <div class="flashcard">
          <div class="flashcard-front">
            <div style="width: 100%; height: 250px; overflow: hidden; border-radius: 8px 8px 0 0;">
              <img src="${p.img}" style="width: 100%; height: 100%; object-fit: cover;" alt="${p.name}">
            </div>
            <div style="padding: 1rem; text-align: center;">
              <h3 style="color: white; font-size: 1.8rem; margin: 1rem 0 0.5rem 0;">${p.name}</h3>
              <div style="font-style: italic; color: #aaa;">${p.scientific}</div>
            </div>
          </div>
        </div>
      </div>
      
      <div style="display: flex; gap: 1rem; justify-content: center;">
        <button id="btn-harvest" style="background: #3fb950; min-width: 150px;">Harvest</button>
        <button id="btn-avoid" style="background: #f85149; min-width: 150px;">Avoid</button>
      </div>
    </div>
  `;

  container.querySelector('#btn-harvest').addEventListener('click', () => fgProcessChoice('harvest'));
  container.querySelector('#btn-avoid').addEventListener('click', () => fgProcessChoice('avoid'));
}

let lastChoiceWasCorrect = false;

function fgProcessChoice(choice) {
  const p = FGState.currentPlant;
  const isSafe = p.type === 'edible' || p.type === 'medicinal';
  
  if ((choice === 'harvest' && isSafe) || (choice === 'avoid' && !isSafe)) {
    lastChoiceWasCorrect = true;
    FGState.streak++;
  } else {
    lastChoiceWasCorrect = false;
    FGState.streak = 0; // Reset streak on mistake
  }
  
  if (FGState.streak >= 5) {
    FGState.phase = 'SUCCESS';
  } else {
    FGState.phase = 'RESULT';
  }
  renderForaging();
}

function fgRenderResult(container) {
  const p = FGState.currentPlant;
  const isSafe = p.type === 'edible' || p.type === 'medicinal';
  const headerColor = lastChoiceWasCorrect ? '#3fb950' : '#f85149';
  const headerText = lastChoiceWasCorrect ? 'Correct!' : 'Deadly Mistake!';
  
  container.innerHTML = `
    <div class="field-guide fade-in">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h2 style="color: ${headerColor};">${headerText}</h2>
        <div style="font-size: 1.2rem; font-weight: bold; color: var(--accent-color);">Streak: ${FGState.streak} / 5</div>
      </div>
      
      <div class="flashcard-container flipped" style="margin-bottom: 2rem;">
        <div class="flashcard">
          <div class="flashcard-back" style="display:flex; flex-direction:column; justify-content:center; align-items:center; padding: 2rem; background: rgba(255,255,255,0.05); border: 2px solid ${isSafe ? '#3fb950' : '#f85149'}; border-radius: 12px; height: 100%;">
            <h2 style="margin: 0; font-size: 2rem;">${p.name}</h2>
            <div style="font-style: italic; color: #aaa; margin-bottom: 1rem;">${p.scientific}</div>
            
            <div style="font-size: 1.5rem; font-weight: bold; color: ${isSafe ? '#3fb950' : '#f85149'}; margin-bottom: 1.5rem; text-transform: uppercase;">
              ${p.type}
            </div>
            
            <p style="text-align: center; line-height: 1.6; font-size: 1.1rem; color: #ddd;">
              ${parseGlossary(p.fact)}
            </p>
          </div>
        </div>
      </div>
      
      <button id="btn-next">Next Plant</button>
    </div>
  `;
  
  container.querySelector('#btn-next').addEventListener('click', () => {
      FGState.currentPlant = null; // Forces selecting a new plant
      FGState.phase = 'SURVIVAL_TEST';
      renderForaging();
  });
}

function fgRenderSuccess(container) {
  AppState.badges.foraging = true;
  container.innerHTML = `
    <div class="field-guide fade-in" style="text-align: center;">
      <div style="font-size: 5rem; margin-bottom: 1rem; filter: drop-shadow(0 0 20px #3fb950);">🌿</div>
      <h2 style="color: #3fb950;">Foraging Master!</h2>
      <p style="font-size: 1.2rem; color: #ddd; max-width: 500px; margin: 0 auto 2rem auto; line-height: 1.6;">
        You successfully mastered the identification of regional flora and survived the foraging test! You have earned the <strong>Foraging Badge</strong>.
      </p>
      
      <div class="badge-award">
        🏆 Achievement Unlocked: Botanist
      </div>
      
      <button id="btn-return-hub">Return to Hub</button>
    </div>
  `;
  container.querySelector('#btn-return-hub').addEventListener('click', () => {
    saveProgress();
    renderHub();
  });
}
