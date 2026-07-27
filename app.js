const API = 'https://feargreedchart.com/api/?action=all';
const $ = (id) => document.getElementById(id);

function classify(stress) {
  if (stress >= 85) return ['Capitulation-like conditions', 'Several gauges are consistent with panic. A bottom is possible, but panic can continue.'];
  if (stress >= 70) return ['Near capitulation', 'Fear is unusually elevated. Look for selling-volume exhaustion and a strong breadth reversal before assuming the low is in.'];
  if (stress >= 55) return ['High market stress', 'Conditions are deteriorating, but this is not yet a classic washout. Risk control matters more than predicting the exact bottom.'];
  if (stress >= 35) return ['Correction risk', 'Investors are cautious and weakness may continue, but broad panic is not evident.'];
  return ['Normal / low stress', 'The market is not displaying the broad fear normally associated with capitulation.'];
}

function componentStress(component) {
  return Math.max(0, Math.min(100, 100 - Number(component.val || 50)));
}

function renderComponents(components) {
  const root = $('components');
  root.innerHTML = '';
  components.forEach(c => {
    const stress = componentStress(c);
    const card = document.createElement('article');
    card.className = 'metric card';
    card.innerHTML = `
      <div class="metric-top">
        <span class="metric-name">${escapeHtml(c.name || 'Indicator')}</span>
        <span class="metric-score">${Math.round(stress)}</span>
      </div>
      <div class="bar"><span style="width:${stress}%"></span></div>
      <p class="metric-raw">${escapeHtml(c.raw || c.desc || 'Latest component reading')}</p>`;
    root.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
}

async function loadData() {
  $('refreshBtn').disabled = true;
  $('dataStatus').textContent = 'Updating';
  try {
    const response = await fetch(API, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const fg = Number(data?.score?.score);
    if (!Number.isFinite(fg)) throw new Error('Score missing');
    const stress = Math.round(100 - fg);
    const [verdict, explanation] = classify(stress);
    $('score').textContent = stress;
    $('gauge').style.setProperty('--score', stress);
    $('verdict').textContent = verdict;
    $('explanation').textContent = explanation;
    $('updated').textContent = `Updated ${new Date(data.ts || Date.now()).toLocaleString('en-CA', { dateStyle:'medium', timeStyle:'short' })}`;
    renderComponents(data.score.components || []);
    $('dataStatus').textContent = 'Live / delayed';
    localStorage.setItem('capitulation-cache', JSON.stringify({data, saved:Date.now()}));
  } catch (error) {
    const cached = localStorage.getItem('capitulation-cache');
    if (cached) {
      const {data, saved} = JSON.parse(cached);
      const fg = Number(data.score.score);
      const stress = Math.round(100 - fg);
      const [verdict, explanation] = classify(stress);
      $('score').textContent = stress;
      $('gauge').style.setProperty('--score', stress);
      $('verdict').textContent = verdict;
      $('explanation').textContent = explanation;
      $('updated').textContent = `Offline copy saved ${new Date(saved).toLocaleString('en-CA')}`;
      renderComponents(data.score.components || []);
      $('dataStatus').textContent = 'Cached';
    } else {
      $('verdict').textContent = 'Data unavailable';
      $('explanation').innerHTML = 'The free data source could not be reached. Check your internet connection and tap Refresh.';
      $('explanation').classList.add('error');
      $('dataStatus').textContent = 'Offline';
    }
  } finally {
    $('refreshBtn').disabled = false;
  }
}

$('refreshBtn').addEventListener('click', loadData);
loadData();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
