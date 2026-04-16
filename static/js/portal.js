const CSRF = '{{ csrf_token }}';
let scanner = null, scanning = false, snd = true;
let lastScan = '', lastTime = 0;

// ── html5-qrcode scanner ─────────────────────────────────────────────────────
function startScan() {
  document.getElementById('startBtn').style.display = 'none';
  document.getElementById('stopBtn').style.display = '';

  scanner = new Html5Qrcode("qr-reader-div");
  const cfg = { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 };

  scanner.start(
    { facingMode: "environment" },
    cfg,
    function(text) {
      const now = Date.now();
      if (text === lastScan && now - lastTime < 4000) return;
      lastScan = text; lastTime = now;
      stopScan();
      doVerify(text);
    },
    null
  ).catch(function(err) {
    document.getElementById('result').innerHTML =
      '<div style="padding:14px;background:rgba(127,29,29,.25);border:1px solid rgba(239,68,68,.4);border-radius:12px;color:#f87171;font-size:13px">' +
      '❌ Camera error: ' + err + '<br><br>' +
      '<strong>Fix:</strong> Use HTTPS, allow camera permission, or use Manual tab.' +
      '</div>';
    document.getElementById('startBtn').style.display = '';
    document.getElementById('stopBtn').style.display = 'none';
  });
}

function stopScan() {
  if (scanner) {
    scanner.stop().catch(() => {});
    scanner = null;
  }
  document.getElementById('startBtn').style.display = '';
  document.getElementById('stopBtn').style.display = 'none';
}

// ── Call verify API ────────────────────────────────────────────────────────
function doVerify(raw) {
  raw = (raw || '').trim();
  if (!raw) return;

  document.getElementById('result').innerHTML =
    '<div style="text-align:center;padding:2rem;color:var(--muted)">⏳ Verifying...</div>';

  fetch('/orders/verify/?order_id=' + encodeURIComponent(raw), {
    headers: { 'X-Requested-With': 'XMLHttpRequest' }
  })
  .then(r => r.json())
  .then(showResult)
  .catch(() => showResult({ status:'ERROR', message:'Network error. Check connection.' }));
}

// ── Render bill result ─────────────────────────────────────────────────────
function showResult(d) {
  const cfg = {
    ALLOW:            { cls:'r-allow', ic:'ri-a', emo:'✅', vc:'va', vt:'✅ ALLOW EXIT',   tc:'#4ade80' },
    DENY:             { cls:'r-deny',  ic:'rid',  emo:'❌', vc:'vd', vt:'❌ DO NOT ALLOW', tc:'#f87171' },
    ALREADY_VERIFIED: { cls:'r-warn',  ic:'riw',  emo:'⚠️', vc:'vw', vt:'⚠️ VERIFY MANUALLY', tc:'#fbbf24' },
    NOT_FOUND:        { cls:'r-err',   ic:'',     emo:'⛔', vc:'',   vt:'⛔ NOT FOUND',    tc:'#9ca3af' },
    ERROR:            { cls:'r-err',   ic:'',     emo:'⛔', vc:'',   vt:'⛔ ERROR',         tc:'#9ca3af' },
  };
  const c = cfg[d.status] || cfg.ERROR;

  // Build items table
  let rows = '';
  if (d.items && d.items.length) {
    d.items.forEach(function(it, i) {
      rows += `<tr style="background:${i%2===0?'rgba(255,255,255,0.02)':''}">
        <td>${esc(it.product_name)}</td>
        <td>${it.quantity}</td>
        <td>₹${it.unit_price}</td>
        <td style="font-weight:700">₹${it.subtotal}</td>
      </tr>`;
    });
  }

  // Build meta rows
  function mr(label, val, color) {
    if (!val || val === 'N/A') return '';
    return `<div class="meta-item">
      <div class="lbl">${label}</div>
      <div class="val" style="${color?'color:'+color:''}">${esc(String(val))}</div>
    </div>`;
  }

  const html = `
  <div class="${c.cls}">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
      <div class="r-icon ${c.ic}" style="font-size:1.75rem">${c.emo}</div>
      <div>
        <div style="font-weight:800;font-size:1rem;color:${c.tc}">${esc(d.message || c.vt)}</div>
        ${d.order_number ? `<div style="font-family:monospace;font-size:11px;color:var(--muted);margin-top:3px">Order: ${esc(d.order_number)}</div>` : ''}
      </div>
    </div>
    <div class="verdict ${c.vc}">${c.vt}</div>
  </div>

  ${d.order_id ? `
  <!-- Transaction details -->
  <div class="card" style="margin-top:4px">
    <div class="card-title" style="margin-bottom:8px">TRANSACTION DETAILS</div>
    <div class="meta">
      ${mr('Customer', d.customer_name)}
      ${mr('Phone', d.customer_phone)}
      ${mr('Order Date', d.created_at)}
      ${mr('Payment', d.payment_status, d.payment_status==='COMPLETED'?'#4ade80':'#f87171')}
      ${mr('Method', d.payment_method)}
      ${mr('Transaction ID', d.transaction_id, '#93c5fd')}
      ${d.verified_at ? mr('Verified At', d.verified_at, '#a78bfa') : ''}
    </div>
  </div>

  <!-- Items table -->
  ${rows ? `
  <div class="card" style="padding:0;overflow:hidden">
    <div style="padding:10px 14px;background:rgba(255,255,255,.04);font-size:11px;font-weight:700;letter-spacing:.6px;color:var(--muted);text-transform:uppercase">
      PURCHASED ITEMS
    </div>
    <table class="bill-table">
      <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr class="bill-total">
          <td colspan="3">TOTAL PAID</td>
          <td>₹${d.total_amount}</td>
        </tr>
      </tfoot>
    </table>
  </div>` : ''}

  <button onclick="resetAndScan()" class="btn-or" style="width:100%;justify-content:center;margin-top:4px">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
    Scan Next Customer
  </button>` : ''}`;

  document.getElementById('result').innerHTML = html;
  document.getElementById('result').scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Sound + vibration
  playBeep(d.status === 'ALLOW' ? 'allow' : d.status === 'DENY' ? 'deny' : 'warn');
  if (navigator.vibrate) {
    navigator.vibrate(d.status === 'ALLOW' ? [100,50,100] : [300,100,300,100,300]);
  }

  // Add to live history
  addHistory(d);
}

function addHistory(d) {
  const count = parseInt(document.getElementById('histCount').textContent || 0) + 1;
  document.getElementById('histCount').textContent = count;

  const list = document.getElementById('histList');
  const ok = d.status === 'ALLOW';
  const clr = d.status === 'ALLOW' ? '#22c55e' : d.status === 'ALREADY_VERIFIED' ? '#fbbf24' : '#ef4444';
  const row = document.createElement('div');
  row.className = 'hi';
  row.innerHTML = `
    <div class="hd" style="background:${clr};box-shadow:0 0 6px ${clr}"></div>
    <div style="font-family:monospace;font-size:12px;color:var(--orange);font-weight:700;min-width:100px">${esc(d.order_number || d.order_id || '?')}</div>
    <div style="font-size:12px;color:var(--light);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.customer_name || '?')}</div>
    <div style="font-size:11px;font-weight:700;color:${clr}">${d.status}</div>
    <div style="font-size:11px;color:var(--muted);flex-shrink:0">${new Date().toLocaleTimeString('en',{hour:'2-digit',minute:'2-digit'})}</div>`;
  if (list.firstChild && list.firstChild.textContent && list.firstChild.textContent.includes('No scans')) {
    list.innerHTML = '';
  }
  list.insertBefore(row, list.firstChild);
}

// ── Reset ─────────────────────────────────────────────────────────────────
function resetAndScan() {
  document.getElementById('result').innerHTML = '';
  document.getElementById('manInput').value = '';
  lastScan = ''; lastTime = 0;
  showTab('cam', document.getElementById('tabCamBtn'));
  startScan();
}

// ── Tabs ─────────────────────────────────────────────────────────────────
function showTab(name, el) {
  ['cam','man','hist'].forEach(function(t) {
    document.getElementById('tab' + t.charAt(0).toUpperCase() + t.slice(1)).style.display = t === name ? '' : 'none';
  });
  document.querySelectorAll('.tab').forEach(function(b) { b.classList.remove('act'); });
  el.classList.add('act');
}

// ── Sound ─────────────────────────────────────────────────────────────────
let ac;
function getAC() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
function playBeep(t) {
  if (!snd) return;
  try {
    const a = getAC(), o = a.createOscillator(), g = a.createGain();
    o.connect(g); g.connect(a.destination);
    if (t === 'allow') {
      o.frequency.value = 880; o.frequency.setValueAtTime(1100, a.currentTime+.1);
      g.gain.setValueAtTime(.3, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime+.4);
    } else if (t === 'deny') {
      o.frequency.value = 200;
      g.gain.setValueAtTime(.5, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime+.6);
    } else {
      o.frequency.value = 550;
      g.gain.setValueAtTime(.25, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime+.35);
    }
    o.start(); o.stop(a.currentTime + .7);
  } catch(e) {}
}
function toggleSnd() {
  snd = !snd;
  document.getElementById('sndBtn').style.opacity = snd ? '1' : '0.4';
}

// Resume AudioContext on first tap (browser policy)
document.body.addEventListener('click', function() { try { getAC().resume(); } catch(e) {} }, { once: true });

// Enter key
document.getElementById('manInput').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') doVerify(this.value);
});

// HTML escape
function esc(s) {
  if (s == null) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}