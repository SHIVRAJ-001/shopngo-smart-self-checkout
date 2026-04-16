// Checkout Page JavaScript

function selectPay(el, val) {
  document.querySelectorAll('.pay-opt').forEach(function(o){ o.classList.remove('selected'); });
  el.classList.add('selected');
  el.querySelector('input').checked = true;
}