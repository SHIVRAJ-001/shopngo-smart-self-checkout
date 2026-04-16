/**
 * qr_verify.js
 * ─────────────
 * Security Guard QR Verification – JavaScript snippet.
 *
 * Uses html5-qrcode library to scan QR codes, then calls
 * GET /orders/verify/?order_id=<id> and renders the bill.
 *
 * HOW TO USE IN ANY TEMPLATE:
 *   1. Include html5-qrcode CDN
 *   2. Add <div id="qr-reader"></div> + <div id="bill-output"></div>
 *   3. Include this script
 *
 * Dependencies:
 *   <script src="https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"></script>
 */

(function () {
    "use strict";

    /* ── Config ──────────────────────────────────────────────────── */
    const VERIFY_URL  = "/orders/verify/";   // Django endpoint
    const READER_ID   = "qr-reader";         // div for camera feed
    const OUTPUT_ID   = "bill-output";       // div for bill result
    const COOLDOWN_MS = 4000;                // ms before next scan allowed

    /* ── State ───────────────────────────────────────────────────── */
    let scanner     = null;
    let lastScanned = "";
    let lastTime    = 0;
    let isRunning   = false;

    /* ── Bootstrap entry point ───────────────────────────────────── */
    document.addEventListener("DOMContentLoaded", function () {
        const startBtn = document.getElementById("startScanBtn");
        const stopBtn  = document.getElementById("stopScanBtn");

        if (startBtn) startBtn.addEventListener("click", startScanner);
        if (stopBtn)  stopBtn.addEventListener("click",  stopScanner);

        // Manual lookup button
        const manualBtn = document.getElementById("manualVerifyBtn");
        if (manualBtn) {
            manualBtn.addEventListener("click", function () {
                const input = document.getElementById("manualOrderId");
                if (input && input.value.trim()) {
                    callVerifyAPI(input.value.trim());
                }
            });
        }

        // Enter key on manual input
        const input = document.getElementById("manualOrderId");
        if (input) {
            input.addEventListener("keypress", function (e) {
                if (e.key === "Enter") callVerifyAPI(this.value.trim());
            });
        }
    });

    /* ── Start Camera Scanner ────────────────────────────────────── */
    function startScanner() {
        if (isRunning) return;

        scanner = new Html5Qrcode(READER_ID);
        const config = {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0,
        };

        scanner
            .start(
                { facingMode: "environment" },  // rear camera
                config,
                onScanSuccess,
                null  // suppress verbose errors
            )
            .then(function () {
                isRunning = true;
                toggleButtons(true);
            })
            .catch(function (err) {
                showError("Camera error: " + err + "\nTry using HTTPS or allow camera permission.");
            });
    }

    /* ── Stop Camera Scanner ─────────────────────────────────────── */
    function stopScanner() {
        if (!scanner || !isRunning) return;
        scanner.stop().then(function () {
            isRunning = false;
            toggleButtons(false);
        });
    }

    /* ── QR Scan Callback ────────────────────────────────────────── */
    function onScanSuccess(decodedText) {
        const now = Date.now();

        // Debounce: ignore repeated scans within cooldown
        if (decodedText === lastScanned && now - lastTime < COOLDOWN_MS) return;
        lastScanned = decodedText;
        lastTime    = now;

        // Pause scanner while processing
        stopScanner();

        // Parse QR content → "ORDER_ID:1025" or plain "1025"
        callVerifyAPI(decodedText);
    }

    /* ── Call Django verify endpoint ────────────────────────────── */
    function callVerifyAPI(rawValue) {
        const outputDiv = document.getElementById(OUTPUT_ID);
        outputDiv.innerHTML = renderLoading();

        const url = VERIFY_URL + "?order_id=" + encodeURIComponent(rawValue.trim());

        fetch(url, {
            method: "GET",
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "Accept":           "application/json",
            },
            credentials: "same-origin",
        })
        .then(function (res) { return res.json(); })
        .then(function (data) { renderBill(data); })
        .catch(function (err) { showError("Network error: " + err.message); });
    }

    /* ── Render Bill Details ────────────────────────────────────── */
    function renderBill(data) {
        const status = data.status || "ERROR";

        /* ── Status banner config ── */
        const banners = {
            ALLOW: {
                bg:    "#14532d",
                border:"#22c55e",
                color: "#4ade80",
                icon:  "✅",
                title: "ALLOW EXIT",
                sub:   data.message || "Payment verified.",
            },
            DENY: {
                bg:    "#450a0a",
                border:"#ef4444",
                color: "#f87171",
                icon:  "❌",
                title: "DO NOT ALLOW EXIT",
                sub:   data.message || "Payment not completed.",
            },
            ALREADY_VERIFIED: {
                bg:    "#431407",
                border:"#f59e0b",
                color: "#fbbf24",
                icon:  "⚠️",
                title: "ALREADY VERIFIED",
                sub:   data.message || "This QR was scanned before.",
            },
            NOT_FOUND: {
                bg:    "#1c1917",
                border:"#78716c",
                color: "#a8a29e",
                icon:  "⛔",
                title: "ORDER NOT FOUND",
                sub:   data.message || "Invalid QR code.",
            },
            ERROR: {
                bg:    "#1c1917",
                border:"#78716c",
                color: "#a8a29e",
                icon:  "⛔",
                title: "ERROR",
                sub:   data.message || "Unknown error.",
            },
        };
        const b = banners[status] || banners["ERROR"];

        /* ── Build HTML ── */
        let itemsRows = "";
        if (data.items && data.items.length > 0) {
            data.items.forEach(function (item, i) {
                itemsRows += `
                <tr style="background:${i % 2 === 0 ? "rgba(255,255,255,0.03)" : "transparent"}">
                    <td style="${tdStyle}">${escHtml(item.product_name)}</td>
                    <td style="${tdStyle};text-align:center">${item.quantity}</td>
                    <td style="${tdStyle};text-align:right">₹${item.unit_price}</td>
                    <td style="${tdStyle};text-align:right;font-weight:700">₹${item.subtotal}</td>
                </tr>`;
            });
        } else {
            itemsRows = `<tr><td colspan="4" style="${tdStyle};text-align:center;color:#6b7280">No items found</td></tr>`;
        }

        const html = `
        <!-- ── Status Banner ── -->
        <div style="
            background:${b.bg}; border:2px solid ${b.border}; border-radius:14px;
            padding:18px 20px; margin-bottom:16px; text-align:center">
            <div style="font-size:2.5rem; margin-bottom:6px">${b.icon}</div>
            <div style="font-size:1.4rem; font-weight:900; color:${b.color};
                        letter-spacing:1.5px; font-family:sans-serif">
                ${b.title}
            </div>
            <div style="font-size:13px; color:${b.color}; opacity:0.8; margin-top:4px">
                ${escHtml(b.sub)}
            </div>
        </div>

        ${data.order_id ? `
        <!-- ── Transaction Details ── -->
        <div style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.1);
                    border-radius:12px; padding:14px; margin-bottom:14px">
            <div style="font-size:11px; font-weight:700; letter-spacing:0.8px;
                        color:#6b7280; text-transform:uppercase; margin-bottom:10px">
                Transaction Details
            </div>
            <div style="${gridStyle}">
                ${metaRow("Order #",         data.order_number || data.order_id)}
                ${metaRow("Customer",        data.customer_name)}
                ${metaRow("Phone",           data.customer_phone)}
                ${metaRow("Date",            data.created_at)}
                ${metaRow("Payment Status",  data.payment_status)}
                ${metaRow("Payment Method",  data.payment_method)}
                ${metaRow("Transaction ID",  data.transaction_id)}
                ${data.verified_at ? metaRow("Verified At", data.verified_at) : ""}
            </div>
        </div>

        <!-- ── Items Table ── -->
        <div style="border:1px solid rgba(255,255,255,0.1); border-radius:12px; overflow:hidden; margin-bottom:14px">
            <div style="background:rgba(255,255,255,0.06); padding:10px 14px;
                        font-size:11px; font-weight:700; letter-spacing:0.8px; color:#6b7280; text-transform:uppercase">
                Purchased Items
            </div>
            <table style="width:100%; border-collapse:collapse; font-size:13px">
                <thead>
                    <tr style="background:rgba(255,255,255,0.04)">
                        <th style="${thStyle}; text-align:left">Product</th>
                        <th style="${thStyle}; text-align:center">Qty</th>
                        <th style="${thStyle}; text-align:right">Unit Price</th>
                        <th style="${thStyle}; text-align:right">Subtotal</th>
                    </tr>
                </thead>
                <tbody>${itemsRows}</tbody>
                <tfoot>
                    <tr style="background:rgba(255,255,255,0.06)">
                        <td colspan="3" style="${tdStyle}; font-weight:800; font-size:14px">
                            TOTAL PAID
                        </td>
                        <td style="${tdStyle}; text-align:right; font-weight:900;
                                   font-size:1.2rem; color:#3b82f6">
                            ₹${data.total_amount}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>

        <!-- ── Scan Again Button ── -->
        <button onclick="document.getElementById('${OUTPUT_ID}').innerHTML='';
                         document.getElementById('${READER_ID}').innerHTML='';
                         startScanner()"
            style="width:100%; padding:10px; border-radius:10px;
                   background:rgba(59,130,246,0.15); border:1px solid rgba(59,130,246,0.3);
                   color:#93c5fd; font-size:13px; font-weight:700; cursor:pointer">
            ↩ Scan Next Customer
        </button>` : ""}
        `;

        document.getElementById(OUTPUT_ID).innerHTML = html;
    }

    /* ── Helpers ─────────────────────────────────────────────────── */
    const thStyle   = "padding:8px 12px; font-size:11px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase; color:#6b7280; border:none";
    const tdStyle   = "padding:9px 12px; border-top:1px solid rgba(255,255,255,0.05); color:#e2e8f0; font-size:13px";
    const gridStyle = "display:grid; grid-template-columns:1fr 1fr; gap:8px";

    function metaRow(label, value) {
        if (!value || value === "N/A") return "";
        return `
        <div>
            <div style="font-size:10px; color:#6b7280; text-transform:uppercase; letter-spacing:0.4px">
                ${label}
            </div>
            <div style="font-size:13px; font-weight:600; color:#e2e8f0; margin-top:2px">
                ${escHtml(String(value))}
            </div>
        </div>`;
    }

    function renderLoading() {
        return `<div style="text-align:center; padding:2rem; color:#6b7280; font-size:14px">
            <div style="font-size:2rem; margin-bottom:8px">⏳</div>
            Verifying order...
        </div>`;
    }

    function showError(msg) {
        document.getElementById(OUTPUT_ID).innerHTML = `
        <div style="background:#450a0a; border:1px solid #ef4444; border-radius:12px;
                    padding:16px; color:#f87171; font-size:13px; text-align:center">
            ⛔ ${escHtml(msg)}
        </div>`;
    }

    function toggleButtons(scanning) {
        const start = document.getElementById("startScanBtn");
        const stop  = document.getElementById("stopScanBtn");
        if (start) start.style.display = scanning ? "none" : "";
        if (stop)  stop.style.display  = scanning ? "" : "none";
    }

    function escHtml(str) {
        if (str == null) return "";
        return String(str)
            .replace(/&/g,  "&amp;")
            .replace(/</g,  "&lt;")
            .replace(/>/g,  "&gt;")
            .replace(/"/g,  "&quot;");
    }

    /* Expose startScanner globally so the Scan Again button can call it */
    window.startScanner = startScanner;
    window.callVerifyAPI = callVerifyAPI;

})();
