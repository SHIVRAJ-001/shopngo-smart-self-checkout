// Scanner Page JavaScript

console.log('Scanner.js loaded');
const CSRF = window.CSRF_TOKEN;
console.log('CSRF token:', CSRF ? 'Available' : 'Missing');
let scanner = null, scanning = false, triedExact = false;
let curPrice = 0, curQty = 1, curQtyNet = 1;
let curNetData = {};

// ── Camera using html5-qrcode ───────────────────────────────────────────────
function startCamera() {
  console.log('Starting camera...');
  console.log('Html5Qrcode available:', typeof Html5Qrcode);
  
  if (typeof Html5Qrcode === 'undefined') {
    console.error('Html5Qrcode library not loaded');
    document.getElementById('cam-idle-msg').style.display = 'block';
    document.getElementById('cam-idle-msg').innerHTML =
      '<p style="color:var(--danger);font-size:12px">Camera library not loaded. Please refresh the page.</p>';
    return;
  }
  
  document.getElementById('cam-idle-msg').style.display = 'none';
  document.getElementById('startCamBtn').style.display = 'none';
  document.getElementById('stopCamBtn').style.display = '';

  // Clear any existing scanner
  if (scanner) {
    try {
      scanner.stop().then(() => {
        scanner = null;
        // Now start a new scanner
        startNewScanner();
      }).catch(() => { 
        scanner = null;
        startNewScanner();
      });
      return;
    } catch (e) {
      scanner = null;
      startNewScanner();
      return;
    }
  }

  startNewScanner();
}

function startNewScanner() {
  scanner = new Html5Qrcode("reader");
  const config = {
    fps: 10,
    qrbox: { width: 250, height: 250 },
    aspectRatio: 1.0,
    experimentalFeatures: {
      useBarCodeDetectorIfSupported: true
    }
  };

  const onScanSuccess = function(decodedText, decodedResult) {
    console.log('Barcode scanned:', decodedText);
    if (scanning) return;
    scanning = true;
    stopCamera();
    document.getElementById('lastScannedLabel').textContent = '📷 Scanned: ' + decodedText;
    document.getElementById('lastScannedLabel').style.display = 'block';
    document.getElementById('barcodeInput').value = decodedText;
    lookup(decodedText);
    setTimeout(() => scanning = false, 3000);
  };

  const onScanFailure = function(errorMessage) {
    // ignore scan failures while scanning
  };

  // Enumerate cameras and pick the best one for barcode scanning
  Html5Qrcode.getCameras().then(function(cameras) {
    if (!cameras || cameras.length === 0) {
      throw new Error('No camera devices found');
    }

    console.log('Available cameras:', cameras);
    
    let selectedCamera = cameras[0]; // default to first
    
    // Look for back/rear camera (usually better for barcode scanning)
    for (let i = 0; i < cameras.length; i++) {
      const label = cameras[i].label.toLowerCase();
      if (label.includes('back') || label.includes('rear') || label.includes('main')) {
        selectedCamera = cameras[i];
        console.log('Using back camera:', selectedCamera.label);
        break;
      }
    }

    // If no back camera found, try to pick one by excluding front
    if (!selectedCamera.label.toLowerCase().includes('back')) {
      for (let i = 0; i < cameras.length; i++) {
        const label = cameras[i].label.toLowerCase();
        if (!label.includes('front') && !label.includes('selfie')) {
          selectedCamera = cameras[i];
          console.log('Using non-front camera:', selectedCamera.label);
          break;
        }
      }
    }

    console.log('Starting scanner with camera:', selectedCamera.label);
    
    scanner.start(
      selectedCamera.id,
      config,
      onScanSuccess,
      onScanFailure
    ).then(() => {
      console.log('Camera started successfully');
    }).catch(function(err) {
      console.error('Camera start failed:', err);
      showCameraError(err);
    });
  }).catch(function(err) {
    console.error('Failed to enumerate cameras:', err);
    // Fallback: try with environment string
    console.log('Falling back to environment camera string...');
    scanner.start(
      "environment",
      config,
      onScanSuccess,
      onScanFailure
    ).then(() => {
      console.log('Camera started with environment string');
    }).catch(function(err2) {
      console.error('Environment camera failed:', err2);
      showCameraError(err2);
    });
  });
}

function showCameraError(err) {
  document.getElementById('cam-idle-msg').style.display = 'block';
  document.getElementById('cam-idle-msg').innerHTML =
    '<p style="color:var(--danger);font-size:12px">Camera error: ' + err +
    '<br>Allow camera permission or use manual entry below.</p>';
  document.getElementById('startCamBtn').style.display = '';
  document.getElementById('stopCamBtn').style.display = 'none';
}

function stopCamera() {
  console.log('Stopping camera...');
  if (scanner) {
    scanner.stop().then(function() {
      console.log('Camera stopped successfully');
      scanner = null;
    }).catch(function(err) {
      console.error('Error stopping camera:', err);
      scanner = null;
    });
  }
  document.getElementById('startCamBtn').style.display = '';
  document.getElementById('stopCamBtn').style.display = 'none';
  document.getElementById('cam-idle-msg').style.display = 'block';
  document.getElementById('cam-idle-msg').innerHTML =
    '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom:8px"><path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/></svg><p style="font-size:13px;margin:0">Camera stopped. Click Start Camera to scan again.</p>';
}

// ── Barcode lookup ──────────────────────────────────────────────────────────
function lookup(barcode) {
  console.log('Looking up barcode:', barcode);
  barcode = (barcode || '').trim().replace(/\s/g, '');
  if (!barcode) return;

  // Hide previous results
  ['localProductCard','netProductCard','notFoundCard'].forEach(function(id) {
    document.getElementById(id).style.display = 'none';
  });
  document.getElementById('addMsg').style.display = 'none';

  // Show loading state on the input
  document.getElementById('barcodeInput').value = barcode;
  fetch('/products/api/barcode/' + encodeURIComponent(barcode) + '/', {
    method: 'GET',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    credentials: 'same-origin'
  })
    .then(function(r) {
      console.log('API response status:', r.status);
      return r.json();
    })
    .then(function(d) {
      console.log('API response data:', d);
      if (d.found && d.source === 'local') {
        showLocalProduct(d);
      } else if (d.found && d.source === 'openfoodfacts') {
        showNetProduct(d);
      } else {
        showNotFound(barcode, d);
      }
    })
    .catch(function(err) {
      console.error('API call failed:', err);
      showNotFound(barcode, {});
    });
}

// ── Show product from LOCAL DB ──────────────────────────────────────────────
function showLocalProduct(d) {
  curPrice = parseFloat(d.price);
  curQty   = 1;

  document.getElementById('localName').textContent  = d.name;
  document.getElementById('localCat').textContent   = d.category || '';
  document.getElementById('localPrice').textContent = '₹' + d.price;
  document.getElementById('localStock').textContent = d.stock > 0 ? d.stock + ' in stock' : '⚠ Low stock';
  document.getElementById('qtyNum').textContent     = '1';
  document.getElementById('subtotalLabel').textContent = '= ₹' + curPrice.toFixed(2);
  document.getElementById('addForm').action = '/cart/add/' + d.id + '/';

  if (d.image_url && !d.image_url.includes('no-product')) {
    document.getElementById('localImg').innerHTML =
      '<img src="' + d.image_url + '" style="width:72px;height:72px;object-fit:cover;border-radius:10px">';
  }
  document.getElementById('localProductCard').style.display = 'block';
  document.getElementById('localProductCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// ── Show product from INTERNET ──────────────────────────────────────────────
function showNetProduct(d) {
  curNetData = d;
  document.getElementById('netName').textContent  = d.name;
  document.getElementById('netBrand').textContent = d.brand ? 'Brand: ' + d.brand : '';
  document.getElementById('netCat').textContent   = 'Category: ' + (d.category || 'General');

  if (d.image_url) {
    document.getElementById('netImg').innerHTML =
      '<img src="' + d.image_url + '" style="width:72px;height:72px;object-fit:cover;border-radius:10px" ' +
      'onerror="this.parentElement.innerHTML=\'<span style=font-size:2rem>📦</span>\'">';
  }
  document.getElementById('netPrice').value = '';
  document.getElementById('qtyNetNum').textContent = '1';
  document.getElementById('netProductCard').style.display = 'block';
  document.getElementById('netProductCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function showNotFound(barcode, d) {
  document.getElementById('notFoundBarcode').textContent = barcode;
  document.getElementById('notFoundCard').style.display = 'block';
}

// ── Quantity controls ───────────────────────────────────────────────────────
function qty(delta) {
  curQty = Math.max(1, Math.min(99, curQty + delta));
  document.getElementById('qtyNum').textContent = curQty;
  document.getElementById('subtotalLabel').textContent = '= ₹' + (curPrice * curQty).toFixed(2);
}
function qtyNet(delta) {
  curQtyNet = Math.max(1, Math.min(99, curQtyNet + delta));
  document.getElementById('qtyNetNum').textContent = curQtyNet;
  updateNetSubtotal();
}
function updateNetSubtotal() {
  const p = parseFloat(document.getElementById('netPrice').value) || 0;
  // No subtotal display needed for net products; just validate
}

// ── Add to Cart (local product, multi-qty) ──────────────────────────────────
document.getElementById('addForm').addEventListener('submit', function(e) {
  e.preventDefault();
  const btn = this.querySelector('button[type=submit]');
  btn.disabled = true;

  let chain = Promise.resolve();
  for (let i = 0; i < curQty; i++) {
    chain = chain.then(() =>
      fetch(this.action, {
        method: 'POST',
        headers: { 'X-CSRFToken': CSRF, 'X-Requested-With': 'XMLHttpRequest' }
      }).then(r => r.json())
    );
  }

  chain.then(function(d) {
    document.getElementById('addMsg').textContent = '✓ ' + curQty + ' × ' +
      document.getElementById('localName').textContent + ' added!';
    document.getElementById('addMsg').style.display = 'block';
    document.getElementById('cartCount').textContent = d.cart_count;
    const nb = document.querySelector('.cart-badge');
    if (nb) nb.textContent = d.cart_count;
    btn.disabled = false;
    btn.textContent = '✓ Added to Cart!';
    setTimeout(() => {
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 001.99 1.61h9.72a2 2 0 001.99-1.61L23 6H6"/></svg> Add to Cart';
    }, 2500);
  });
});

// ── Admin: Save internet product to system ───────────────────────────────────
function adminSaveProduct() {
  const price = document.getElementById('adminPriceInput').value;
  if (!price || parseFloat(price) <= 0) {
    alert('Please enter a valid price before saving.');
    return;
  }
  const saveMsg = document.getElementById('saveMsg');
  saveMsg.textContent = 'Saving...'; saveMsg.style.display = 'block'; saveMsg.style.color = 'var(--muted)';

  fetch('/products/api/save-scanned/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-CSRFToken': CSRF },
    body: JSON.stringify({
      barcode:   curNetData.barcode,
      name:      curNetData.name,
      category:  curNetData.category,
      price:     price,
      image_url: curNetData.image_url || ''
    })
  })
  .then(r => r.json())
  .then(function(d) {
    if (d.success) {
      saveMsg.textContent = d.already_existed
        ? '⚠ Already in system (ID: ' + d.id + ')'
        : '✅ ' + d.message;
      saveMsg.style.color = 'var(--success)';
      // Reload the product as local
      setTimeout(() => lookup(curNetData.barcode), 800);
    } else {
      saveMsg.textContent = '✗ ' + (d.message || 'Error saving product');
      saveMsg.style.color = 'var(--danger)';
    }
  })
  .catch(() => { saveMsg.textContent = '✗ Network error'; saveMsg.style.color = 'var(--danger)'; });
}

// ── Reset ────────────────────────────────────────────────────────────────────
function resetScan() {
  ['localProductCard','netProductCard','notFoundCard'].forEach(id => {
    document.getElementById(id).style.display = 'none';
  });
  document.getElementById('barcodeInput').value = '';
  document.getElementById('lastScannedLabel').style.display = 'none';
  startCamera();
}

// Enter key on manual input
document.getElementById('barcodeInput').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') lookup(this.value);
});