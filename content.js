const STUDENT_BRAIN = {
  firstName: { keywords: ['first name', 'fname', 'given name', 'first_name'], exclude: ['father', 'mother', 'last'], baseScore: 10 },
  lastName: { keywords: ['last name', 'lname', 'surname', 'family name', 'last_name'], exclude: ['father', 'mother', 'first'], baseScore: 10 },
  //fullName: { keywords: ['full name', 'candidate name', 'applicant name', 'student name', 'your name', 'name'], exclude: ['father', 'mother', 'school', 'college', 'university', 'user', 'file', 'country', 'state', 'city', 'company', 'nick'], baseScore: 6 },
  fullName: { keywords: ['full name', 'legal name', 'candidate name', 'applicant name', 'student name', 'your name', 'name'], exclude: ['father', 'mother', 'school', 'college', 'university', 'user', 'file', 'country', 'state', 'city', 'company', 'nick'], baseScore: 10 },

  email: { keywords: ['email', 'e-mail', 'mail id'], exclude: ['alternate', 'parent', 'college'], baseScore: 10 },
  phone: { keywords: ['mobile', 'phone', 'contact', 'whatsapp'], exclude: ['father', 'mother', 'alternate'], baseScore: 10 },
  rollNo: { keywords: ['roll', 'enrollment', 'registration no', 'univ roll', 'student id'], exclude: [], baseScore: 12 },
  branch: { keywords: ['branch', 'stream', 'specialization', 'department', 'course'], exclude: [], baseScore: 10 },
  cgpa: { keywords: ['cgpa', 'gpa', 'aggregate', 'btech percentage', 'current percentage'], exclude: ['10th', '12th', 'tenth', 'twelfth'], baseScore: 12 },
  gradYear: { keywords: ['passing year', 'graduation year', 'batch', 'passout', 'year of passing'], exclude: [], baseScore: 10 },
  tenthPct: { keywords: ['10th', 'tenth', 'high school', 'ssc', 'matriculation marks', 'matric %'], exclude: ['12th', 'name'], baseScore: 12 },

  //tenthPct: { keywords: ['10th', 'tenth', 'high school', 'ssc', 'matric'], exclude: ['12th'], baseScore: 12 },
  twelfthPct: { keywords: ['12th', 'twelfth', 'intermediate', 'hsc', 'senior secondary'], exclude: ['10th'], baseScore: 12 },
  college: { keywords: ['college', 'university', 'institute', 'campus'], exclude: ['id', 'roll', 'email'], baseScore: 10 },
  github: { keywords: ['github', 'git'], exclude: [], baseScore: 12 },
  linkedin: { keywords: ['linkedin'], exclude: [], baseScore: 12 },
  resumeLink: { keywords: ['resume', 'cv', 'drive link', 'portfolio'], exclude: [], baseScore: 10 }
};

function getFieldSignature(input) {
  let clues = [];
  if (input.name && !input.name.startsWith('entry.')) clues.push({ text: input.name.toLowerCase(), weight: 3 });
  if (input.id) clues.push({ text: input.id.toLowerCase(), weight: 3 });
  if (input.placeholder && input.placeholder !== 'Your answer') clues.push({ text: input.placeholder.toLowerCase(), weight: 2 });
  if (input.getAttribute('aria-label')) clues.push({ text: input.getAttribute('aria-label').toLowerCase(), weight: 4 });

  if (input.id) {
    const lbl = document.querySelector(`label[for="${input.id}"]`);
    if (lbl) clues.push({ text: lbl.innerText.toLowerCase(), weight: 4 });
  }

  // Google Forms Card Heading
  const googleCard = input.closest('[role="listitem"]');
  if (googleCard) {
    const heading = googleCard.querySelector('[role="heading"]');
    if (heading) {
      clues.push({ text: heading.innerText.replace('*', '').trim().toLowerCase(), weight: 5 });
    }
  }

  const labelledBy = input.getAttribute('aria-labelledby');
  if (labelledBy) {
    labelledBy.split(' ').forEach(id => {
      const el = document.getElementById(id);
      if (el) clues.push({ text: el.innerText.replace('*', '').trim().toLowerCase(), weight: 5 });
    });
  }

  const prev = input.previousElementSibling || input.parentElement?.previousElementSibling;
  if (prev && prev.innerText) clues.push({ text: prev.innerText.toLowerCase(), weight: 3 });

  return clues;
}

function predictField(clues) {
  let best = null, maxScore = 0;
  const combined = clues.map(c => c.text).join(' ');

  for (const [key, rule] of Object.entries(STUDENT_BRAIN)) {
    if (rule.exclude.some(ex => combined.includes(ex))) continue;
    let score = 0;
    for (const c of clues) {
      for (const kw of rule.keywords) {
        if (c.text.includes(kw)) score += (rule.baseScore * c.weight);
      }
    }
    if (score > maxScore) { maxScore = score; best = key; }
  }
  return maxScore >= 15 ? best : null;
}

function setNativeValue(el, val) {
  let cleanVal = String(val);
  // 1. Agar box sirf number leta hai (type="number"), to '%' ya text hata dein
  if (el.type === 'number') {
    cleanVal = cleanVal.replace(/[^0-9.]/g, '');
  }
  // 2. Agar mobile box me 10 digit ki limit hai aur number +91 se shuru hai
  if (el.maxLength === 10 && cleanVal.replace(/\D/g, '').length > 10) {
    cleanVal = cleanVal.replace(/\D/g, '').slice(-10);
  }

  const setter = Object.getOwnPropertyDescriptor(el, 'value')?.set;
  if (setter) setter.call(el, cleanVal);
  else el.value = cleanVal;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}


function handleGoogleFormRadios(profile, memory) {
  let radioFilled = 0;
  document.querySelectorAll('[role="listitem"]').forEach(card => {
    const heading = card.querySelector('[role="heading"]');
    if (!heading) return;
    const questionText = heading.innerText.replace('*', '').split('(')[0].trim().toLowerCase();

    let targetAnswer = memory[questionText] || '';
    if (!targetAnswer) {
      if (questionText.includes('gender') && profile.gender) targetAnswer = profile.gender;
      else if (questionText.includes('backlog') && profile.backlogs) {
        targetAnswer = (profile.backlogs === '0') ? 'no' : profile.backlogs;
      }
    }

    if (targetAnswer) {
      card.querySelectorAll('[role="radio"]').forEach(radio => {
        const label = (radio.getAttribute('aria-label') || radio.innerText || '').trim().toLowerCase();
        if (label === targetAnswer.toLowerCase() && radio.getAttribute('aria-checked') !== 'true') {
          radio.click();
          radioFilled++;
        }
      });
    }

    card.querySelectorAll('[role="checkbox"]').forEach(cb => {
      const label = (cb.getAttribute('aria-label') || cb.innerText || questionText).toLowerCase();
      const savedChoice = memory[questionText];
      if (savedChoice && label.includes(savedChoice.toLowerCase()) && cb.getAttribute('aria-checked') !== 'true') {
        cb.click();
        radioFilled++;
      } else if ((label.includes('agree') || label.includes('confirm') || label.includes('declare') || label.includes('record')) && cb.getAttribute('aria-checked') !== 'true') {
        cb.click();
        radioFilled++;
      }
    });
  });
  return radioFilled;
}

// Self-Learning for Radios & Checkboxes (User Click Only)
document.addEventListener('click', (e) => {
  if (!e.isTrusted) return;
  const radioOrCb = e.target.closest('[role="radio"], [role="checkbox"]');
  if (!radioOrCb) return;

  const card = radioOrCb.closest('[role="listitem"]');
  if (!card) return;
  const heading = card.querySelector('[role="heading"]');
  if (!heading) return;

  const questionKey = heading.innerText.replace('*', '').split('(')[0].trim().toLowerCase();
  const selectedVal = (radioOrCb.getAttribute('aria-label') || radioOrCb.innerText || '').trim();

  if (questionKey && selectedVal) {
    chrome.storage.local.get(['learnedMemory'], (res) => {
      const memory = res.learnedMemory || {};
      if (memory[questionKey] !== selectedVal) {
        memory[questionKey] = selectedVal;
        chrome.storage.local.set({ learnedMemory: memory }, () => {
          showToast(`🧠 Learned Choice: "${selectedVal}"`);
        });
      }
    });
  }
}, true);


// 1. MAIN AUTO-FILL (Brain + Self-Learned Memory + Radios)
function executeAutoFill() {
  chrome.storage.local.get(['userProfile', 'learnedMemory'], (res) => {
    const profile = res.userProfile ||{} ;
    const memory = res.learnedMemory || {};
    const inputs = document.querySelectorAll('input:not([type="hidden"]):not([type="submit"]):not([type="file"]):not([type="checkbox"]):not([type="radio"]), textarea');
    let filledCount = 0;

    inputs.forEach(input => {
      if (input.value.trim() !== '') return;
      const clues = getFieldSignature(input);
      const bestClue = [...clues].sort((a, b) => b.weight - a.weight)[0]?.text || '';
      const rawKey = bestClue || input.name || input.id || '';

      // Priority 1: Self-Learned Memory
      if (rawKey && memory[rawKey]) {
        setNativeValue(input, memory[rawKey]);
        highlightInput(input);
        filledCount++;
        return;
      }

      // Priority 2: Student Brain
      const matched = predictField(clues);
      if (matched && profile[matched]) {
        setNativeValue(input, profile[matched]);
        highlightInput(input);
        filledCount++;
      }
    });

    // Priority 3: Google Form Radios
    filledCount += handleGoogleFormRadios(profile, memory);

    if (filledCount > 0) {
      showToast(`⚡ CampusSnap filled ${filledCount} fields!`);
    }
  });
}

function highlightInput(input) {
  input.style.transition = 'background-color 0.4s';
  input.style.backgroundColor = '#dcfce7';
}

// 2. SELF-LEARNING ENGINE (Learns any new field user types manually)
document.addEventListener('blur', (e) => {
  const el = e.target;
  if ((el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.type !== 'password' && el.value.trim().length > 1) {
    const clues = getFieldSignature(el);
    const bestClue = [...clues].sort((a, b) => b.weight - a.weight)[0]?.text || '';
    const rawKey = (bestClue || el.name || el.id || '').trim().toLowerCase();
    if (!rawKey) return;

    // Don't duplicate core profile fields into learnedMemory if they already match
    const matchedCore = predictField(clues);
    if (matchedCore) return;

    chrome.storage.local.get(['learnedMemory'], (res) => {
      const memory = res.learnedMemory || {};
      if (memory[rawKey] !== el.value.trim()) {
        memory[rawKey] = el.value.trim();
        chrome.storage.local.set({ learnedMemory: memory }, () => {
          showToast(`🧠 Learned: "${rawKey}"`);
        });
      }
    });
  }
}, true);

// 3. FLOATING PILL ON FOCUS (Includes both Profile & Learned Memory)
let pillEl = null;
document.addEventListener('focusin', (e) => {
  const el = e.target;
  if ((el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA') || ['password', 'file', 'submit', 'checkbox', 'radio'].includes(el.type)) return;

  removePill();
  chrome.storage.local.get(['userProfile', 'learnedMemory'], (res) => {
    const combinedData = { ...(res.userProfile || {}), ...(res.learnedMemory || {}) };
    if (Object.keys(combinedData).length === 0) return;

    pillEl = document.createElement('div');
    pillEl.id = 'formsnap-floating-pill';

    Object.entries(combinedData).forEach(([k, v]) => {
      if (!v) return;
      const chip = document.createElement('span');
      chip.className = 'formsnap-chip';
      chip.innerText = `${k}: ${v.substring(0, 14)}`;
      chip.onmousedown = (ev) => {
        ev.preventDefault();
        setNativeValue(el, v);
        highlightInput(el);
        removePill();
      };
      pillEl.appendChild(chip);
    });

    const rect = el.getBoundingClientRect();
    pillEl.style.top = `${window.scrollY + rect.bottom + 4}px`;
    pillEl.style.left = `${window.scrollX + rect.left}px`;
    document.body.appendChild(pillEl);
  });
});

document.addEventListener('focusout', () => setTimeout(removePill, 200));
function removePill() { if (pillEl) { pillEl.remove(); pillEl = null; } }

function showToast(msg) {
  const existing = document.getElementById('formsnap-toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.id = 'formsnap-toast';
  toast.innerText = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2500);
}

// Alt + F Shortcut
document.addEventListener('keydown', (e) => {
  if (e.altKey && (e.code === 'KeyF' || e.key.toLowerCase() === 'f' || e.key === 'ƒ')) {
    e.preventDefault();
    executeAutoFill();
  }
});

// Popup Button Trigger
chrome.runtime.onMessage.addListener((req) => {
  if (req.action === 'TRIGGER_AUTOFILL') executeAutoFill();
});
