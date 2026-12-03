const FIELDS = ['fullName', 'firstName', 'lastName', 'email', 'phone', 'gender', 'backlogs', 'rollNo', 'branch', 'cgpa', 'gradYear', 'tenthPct', 'twelfthPct', 'college', 'github', 'linkedin', 'resumeLink'];

document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
  loadLearnedMemory();
});

function loadProfile() {
  chrome.storage.local.get(['userProfile'], (res) => {
    if (res.userProfile) {
      FIELDS.forEach(f => {
        if (res.userProfile[f]) document.getElementById(f).value = res.userProfile[f];
      });
    }
  });
}

// Load & Render Self-Learned Memory in Tab 2
function loadLearnedMemory() {
  chrome.storage.local.get(['learnedMemory'], (res) => {
    const memory = res.learnedMemory || {};
    const keys = Object.keys(memory);
    document.getElementById('memCount').innerText = keys.length;
    const listEl = document.getElementById('memoryList');

    if (keys.length === 0) {
      listEl.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:20px; font-size:11px;">Abhi koi nayi field learn nahi hui hai. Kisi form me koi nayi field type karein!</div>';
      return;
    }

    listEl.innerHTML = '';
    keys.forEach(key => {
      const item = document.createElement('div');
      item.className = 'memory-item';
      item.innerHTML = `
        <span class="mem-key" title="${key}">${key}</span>
        <span class="mem-val" title="${memory[key]}">${memory[key]}</span>
        <button class="del-btn" data-key="${key}">✕</button>
      `;
      listEl.appendChild(item);
    });

    // Single item delete handler
    document.querySelectorAll('.del-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const k = e.target.dataset.key;
        delete memory[k];
        chrome.storage.local.set({ learnedMemory: memory }, loadLearnedMemory);
      });
    });
  });
}

// Clear All Memory
document.getElementById('clearAllMemBtn').addEventListener('click', () => {
  chrome.storage.local.set({ learnedMemory: {} }, loadLearnedMemory);
});

// Tab Switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab, .section').forEach(el => el.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.target).classList.add('active');
    if (tab.dataset.target === 'memorySec') loadLearnedMemory();
  });
});

// Save Profile
document.getElementById('saveBtn').addEventListener('click', () => {
  const userProfile = {};
  FIELDS.forEach(f => userProfile[f] = document.getElementById(f).value.trim());
  chrome.storage.local.set({ userProfile }, () => {
    document.getElementById('saveStatus').innerText = '✅ Student Profile Saved!';
    setTimeout(() => document.getElementById('saveStatus').innerText = '', 2000);
  });
});

// Trigger Auto-Fill on Active Tab (All Frames)
document.getElementById('fillNowBtn').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'TRIGGER_AUTOFILL' });
});

// Exact KB Photo Compressor
document.getElementById('presetSelect').addEventListener('change', (e) => {
  document.getElementById('targetKB').value = e.target.value;
});

document.getElementById('compressBtn').addEventListener('click', () => {
  const file = document.getElementById('imgInput').files[0];
  const maxKB = parseInt(document.getElementById('targetKB').value) || 50;
  const statusEl = document.getElementById('compressStatus');

  if (!file) { statusEl.innerText = '⚠️ Select an image first!'; return; }
  statusEl.innerText = '⏳ Compressing...';

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width, height = img.height, MAX_DIM = 800;
      if (width > MAX_DIM || height > MAX_DIM) {
        if (width > height) { height = Math.round((height * MAX_DIM) / width); width = MAX_DIM; }
        else { width = Math.round((width * MAX_DIM) / height); height = MAX_DIM; }
      }
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);

      let minQ = 0.05, maxQ = 0.95, bestDataUrl = '';
      for (let i = 0; i < 8; i++) {
        let midQ = (minQ + maxQ) / 2;
        let dataUrl = canvas.toDataURL('image/jpeg', midQ);
        let sizeKB = Math.round((dataUrl.length * 3) / 4 / 1024);
        if (sizeKB <= maxKB) { bestDataUrl = dataUrl; minQ = midQ; }
        else { maxQ = midQ; }
      }
      if (!bestDataUrl) bestDataUrl = canvas.toDataURL('image/jpeg', 0.05);
      const finalKB = Math.round((bestDataUrl.length * 3) / 4 / 1024);

      const a = document.createElement('a');
      a.href = bestDataUrl;
      a.download = `CampusSnap_${finalKB}KB.jpg`;
      a.click();
      statusEl.innerText = `✅ Downloaded (${finalKB} KB)!`;
    };
    img.src = event.target.result;
  };
  reader.readAsDataURL(file);
});
