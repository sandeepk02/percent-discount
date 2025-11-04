/* Pretty UI + Theme switcher + Haptics */
(function(){
  const $ = sel => document.querySelector(sel);
  const $$ = sel => document.querySelectorAll(sel);
  const toNum = el => parseFloat((el?.value||'').toString().replace(',', '.'));
  const fmtMoney = n => isNaN(n) ? '—' : new Intl.NumberFormat(undefined, {style:'currency', currency: guessCurrency()}).format(n);
  const fmtPct = n => isNaN(n) ? '—' : (n.toFixed(2) + '%');
  const vibe = ms => ('vibrate' in navigator) && navigator.vibrate(ms);

  function guessCurrency(){
    const loc = (navigator.language || 'en-US');
    if (loc.includes('US')) return 'USD';
    return 'USD';
  }

  // Theme handling
  const themeSelect = $('#themeSelect');
  const applyTheme = (t)=>{
    const root = document.documentElement;
    root.classList.remove('theme-ocean','theme-sunset','theme-emerald','theme-orchid');
    if (t && t !== 'system') root.classList.add('theme-' + t);
    localStorage.setItem('pd:theme', t||'system');
  };
  themeSelect.addEventListener('change', ()=>{ applyTheme(themeSelect.value); vibe(8); });
  (function initTheme(){
    const saved = localStorage.getItem('pd:theme') || 'ocean';
    themeSelect.value = saved;
    applyTheme(saved);
  })();

  // Tabs
  const tabs = $$('.tab');
  const panels = { pct: $('#panel-pct'), 'discount-tax': $('#panel-discount-tax'), tip: $('#panel-tip') };
  tabs.forEach(btn => btn.addEventListener('click', () => {
    tabs.forEach(b => b.classList.remove('active'));
    Object.values(panels).forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    panels[btn.dataset.tab].classList.add('active');
    vibe(5);
  }));

  // Percentage tools dynamic inputs
  const pctOp = $('#pctOp');
  const pctInputs = $('#pctInputs');
  function renderPctInputs(){
    const op = pctOp.value;
    let html = '';

    } else if (op === 'multiDiscount'){ // Multiple sequential discounts
      const baseHtml = `
        <label>Price<input type="number" id="mdBase" inputmode="decimal" placeholder="e.g., 250"></label>
        <label>Discounts (%) comma-separated<input type="text" id="mdList" placeholder="e.g., 20, 10, 5"></label>`;
      pctInputs.innerHTML = baseHtml;
    } else if (op === 'tipREMOVED'){ // Tip & split bill
      const baseHtml = `
        <div class="grid two">
          <label>Bill amount<input type="number" id="tsBill" inputmode="decimal" placeholder="e.g., 86.50"></label>
          <label>Tip (%)<input type="number" id="tsTip" inputmode="decimal" placeholder="e.g., 18"></label>
        </div>
        <div class="grid two">
          <label>People<input type="number" id="tsPeople" inputmode="numeric" placeholder="e.g., 3" value="2"></label>
          <label>Round per-person?<select id="tsRound"><option value="no">No</option><option value="up">Round up</option></select></label>
        </div>`;
      pctInputs.innerHTML = baseHtml;
    if (op === 'of'){ // X% of Y
      html = `
        <div class="grid two">
          <label>Percent (X%)<input type="number" id="xPct" inputmode="decimal" placeholder="e.g., 25"></label>
          <label>Number (Y)<input type="number" id="yNum" inputmode="decimal" placeholder="e.g., 100"></label>
        </div>`;
    } else if (op === 'add'){ // Add X% to Y
      html = `
        <div class="grid two">
          <label>Base (Y)<input type="number" id="base" inputmode="decimal" placeholder="e.g., 100"></label>
          <label>Percent (X%)<input type="number" id="xPct" inputmode="decimal" placeholder="e.g., 25"></label>
        </div>`;
    } else if (op === 'sub'){ // Subtract X% from Y
      html = `
        <div class="grid two">
          <label>Base (Y)<input type="number" id="base" inputmode="decimal" placeholder="e.g., 100"></label>
          <label>Percent (X%)<input type="number" id="xPct" inputmode="decimal" placeholder="e.g., 25"></label>
        </div>`;
    } else if (op === 'whatPct'){ // How much % is A of B
      html = `
        <div class="grid two">
          <label>Part (A)<input type="number" id="aNum" inputmode="decimal" placeholder="e.g., 12"></label>
          <label>Whole (B)<input type="number" id="bNum" inputmode="decimal" placeholder="e.g., 100"></label>
        </div>`;
    } else if (op === 'pctChange'){ // % change from A to B
      html = `
        <div class="grid two">
          <label>From (A)<input type="number" id="fromNum" inputmode="decimal" placeholder="e.g., 100"></label>
          <label>To (B)<input type="number" id="toNum" inputmode="decimal" placeholder="e.g., 125"></label>
        </div>`;
    }
    pctInputs.innerHTML = html;
    $('#outPct').textContent = '';
  }
  pctOp.addEventListener('change', renderPctInputs);
  renderPctInputs();

  $('#btnPctCalc').addEventListener('click', () => {
    const op = pctOp.value;
    let out = '';

    } else if (op === 'multiDiscount'){
      const base = toNum($('#mdBase'));
      const listStr = ($('#mdList')?.value||'').trim();
      const arr = listStr ? listStr.split(/[, ]+/).map(x=>parseFloat(x)).filter(x=>!isNaN(x)) : [];
      if (!arr.length) { out = 'Enter at least one discount %'; $('#outPct').textContent = out; return; }
      let subtotal = base;
      let steps = [];
      arr.forEach((p,i)=>{
        const cut = subtotal * (p/100);
        subtotal = subtotal - cut;
        steps.push(`D${i+1} ${p}% → -${fmtMoney(cut)} ⇒ ${fmtMoney(subtotal)}`);
      });
      const effective = (1 - (subtotal/base)) * 100;
      out = `Start: ${fmtMoney(base)}\n` + steps.join('\n') + `\nFinal: ${fmtMoney(subtotal)}\nEffective discount: ${effective.toFixed(2)}%`;
    } else if (op === 'tipREMOVED'){
      const bill = toNum($('#tsBill'));
      const tip = toNum($('#tsTip'));
      const people = Math.max(1, parseInt($('#tsPeople')?.value||'1',10));
      const round = ($('#tsRound')?.value||'no');
      const tipAmt = bill * (tip/100);
      const total = bill + tipAmt;
      let per = total / people;
      if (round === 'up') per = Math.ceil(per*100)/100;
      out = `Bill: ${fmtMoney(bill)}\nTip: ${fmtMoney(tipAmt)} (${tip.toFixed(2)}%)\nTotal: ${fmtMoney(total)}\nPer-person (${people}): ${fmtMoney(per)}`;
    if (op === 'of'){
      const X = toNum($('#xPct')); const Y = toNum($('#yNum'));
      const R = (X/100) * Y;
      out = `${X}% of ${Y} = ${R} (${fmtMoney(R)})`;
    } else if (op === 'add'){
      const base = toNum($('#base')); const X = toNum($('#xPct'));
      const final = base * (1 + X/100);
      out = `${fmtMoney(base)} + ${X}% = ${fmtMoney(final)} (increase ${fmtMoney(final-base)})`;
    } else if (op === 'sub'){
      const base = toNum($('#base')); const X = toNum($('#xPct'));
      const final = base * (1 - X/100);
      out = `${fmtMoney(base)} - ${X}% = ${fmtMoney(final)} (you save ${fmtMoney(base-final)})`;
    } else if (op === 'whatPct'){
      const A = toNum($('#aNum')); const B = toNum($('#bNum'));
      const pct = (A / B) * 100;
      out = `${A} is ${fmtPct(pct)} of ${B}`;
    } else if (op === 'pctChange'){
      const A = toNum($('#fromNum')); const B = toNum($('#toNum'));
      const pct = ((B - A) / A) * 100;
      const dir = (pct >= 0) ? 'increase' : 'decrease';
      out = `From ${fmtMoney(A)} to ${fmtMoney(B)} = ${fmtPct(Math.abs(pct))} ${dir}`;
    }
    $('#outPct').textContent = out;
    vibe(10);
  });

  // Discount + State Tax
  const stateSelect = $('#stateSelect');
  const taxPercent = $('#taxPercent');

  function getStates(){
    try{
      const overrides = JSON.parse(localStorage.getItem('pc:stateRates') || '{}');
      return DEFAULT_STATE_TAXES.map(s => (overrides[s.code] ? {...s, rate: overrides[s.code]} : s));
    }catch{ return DEFAULT_STATE_TAXES; }
  }
  function getRate(code){
    const s = getStates().find(x => x.code === code);
    return s ? s.rate : 0;
  }
  function loadStates(){
    stateSelect.innerHTML = '';
    for (const s of getStates()){
      const opt = document.createElement('option');
      opt.value = s.code; opt.textContent = `${s.name} (${s.rate.toFixed(2)}%)`;
      stateSelect.appendChild(opt);
    }
    const def = localStorage.getItem('pd:defaultState');
    const last = localStorage.getItem('pc:lastState');
    if (def && [...stateSelect.options].some(o => o.value===def)) {
      stateSelect.value = def;
    } else if (last && [...stateSelect.options].some(o => o.value===last)) {
      stateSelect.value = last;
    }
    taxPercent.value = getRate(stateSelect.value).toFixed(3);
    updateDefaultHint();
  }
  stateSelect.addEventListener('change', () => {
    localStorage.setItem('pc:lastState', stateSelect.value);
    taxPercent.value = getRate(stateSelect.value).toFixed(3);
  });
  $('#btnSaveStateRate').addEventListener('click', () => {
    const code = stateSelect.value; const rate = parseFloat(taxPercent.value);
    if (isNaN(rate)) return alert('Enter a valid tax percent');
    const overrides = JSON.parse(localStorage.getItem('pc:stateRates') || '{}');
    overrides[code] = rate;
    localStorage.setItem('pc:stateRates', JSON.stringify(overrides));
    loadStates();
    alert('Saved');
    vibe(8);
  });
  function updateDefaultHint(){
    const def = localStorage.getItem('pd:defaultState');
    const el = document.getElementById('defaultStateHint');
    if (!el) return;
    if (def){ el.textContent = `Default state: ${def}. You can change it anytime.`; }
    else { el.textContent = `No default set. Choose a state and tap “Set as default”.`; }
  }
  document.getElementById('btnSetDefaultState')?.addEventListener('click', () => {
    const code = stateSelect.value;
    localStorage.setItem('pd:defaultState', code);
    updateDefaultHint();
    vibe(8);
    alert(`Saved ${code} as default state`);
  });
  document.getElementById('btnClearDefaultState')?.addEventListener('click', () => {
    localStorage.removeItem('pd:defaultState');
    updateDefaultHint();
    vibe(5);
    alert('Default state cleared');
  });

  $('#btnFinalWithTax').addEventListener('click', () => {
    const base = toNum($('#taxBase'));
    const disc = toNum($('#taxDiscount'));
    const tax = parseFloat($('#taxPercent').value);
    const discountAmt = base * (disc/100);
    const afterDiscount = base - discountAmt;
    const taxAmt = afterDiscount * (tax/100);
    const final = afterDiscount + taxAmt;
    $('#outFinalWithTax').innerHTML =
      `Discount: ${fmtMoney(discountAmt)}<br>` +
      `Subtotal: ${fmtMoney(afterDiscount)}<br>` +
      `Tax (${tax.toFixed(2)}%): ${fmtMoney(taxAmt)}<br>` +
      `<b>Final: ${fmtMoney(final)}</b>`;
    vibe(10);
  });

  // Install prompt (Android/desktop)
  let deferredPrompt;
  const installBtn = $('#installBtn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferredPrompt = e; installBtn.style.display='inline-block';
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return alert('On iPhone, use Share → Add to Home Screen.');
    deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installBtn.style.display='none';
  });

  // Boot
  loadStates();
})();

  // Copy buttons
  function copyTextFrom(elId){
    const txt = (document.getElementById(elId)?.innerText||'').trim();
    if (!txt) { alert('Nothing to copy'); return; }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(()=>{ alert('Copied'); vibe(8); })
      .catch(()=>{ fallbackCopy(txt); });
    } else { fallbackCopy(txt); }
  }
  function fallbackCopy(text){
    const ta=document.createElement('textarea'); ta.value=text; document.body.appendChild(ta);
    ta.select(); try{ document.execCommand('copy'); alert('Copied'); vibe(8); } finally { document.body.removeChild(ta); }
  }
  document.getElementById('copyPct')?.addEventListener('click', ()=>copyTextFrom('outPct'));
  document.getElementById('copyTax')?.addEventListener('click', ()=>copyTextFrom('outFinalWithTax'));

  // Tip (no split) — round final amount only (optional)
  $('#btnTipCalc')?.addEventListener('click', () => {
    const bill = toNum($('#tipBill'));
    const tipPct = toNum($('#tipPct'));
    const tipAmt = bill * (tipPct/100);
    let total = bill + tipAmt;
    if ($('#tipRoundWhole')?.checked) {
      total = Math.round(total); // round to whole currency
    }
    $('#outTip').innerText = `Bill: ${fmtMoney(bill)}\nTip: ${fmtMoney(tipAmt)} (${tipPct.toFixed(2)}%)\nFinal: ${fmtMoney(total)}`;
    vibe(10);
  });
  document.getElementById('copyTip')?.addEventListener('click', ()=>copyTextFrom('outTip'));
