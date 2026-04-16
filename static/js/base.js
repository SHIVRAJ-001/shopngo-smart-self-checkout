// ── Mobile menu toggle ──────────────────────────────────────────────────────
function toggleMobMenu(){
  const m = document.getElementById('mobMenu');
  m.classList.toggle('open');
}
// Close mobile menu on link click
document.querySelectorAll('.mob-link').forEach(function(a){
  a.addEventListener('click', function(){ document.getElementById('mobMenu').classList.remove('open'); });
});

// ── Auto-dismiss flash messages ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function(){
  setTimeout(function(){
    document.querySelectorAll('.flash-msg[data-auto]').forEach(function(el){
      el.style.transition = 'opacity 0.4s, transform 0.4s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(100%)';
      setTimeout(function(){ el.remove(); }, 400);
    });
  }, 4500);
});

// ── Payment method selection ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', function(){
  document.querySelectorAll('.pay-opt').forEach(function(el){
    el.addEventListener('click', function(){
      document.querySelectorAll('.pay-opt').forEach(function(o){ o.classList.remove('selected'); });
      el.classList.add('selected');
      var r = el.querySelector('input[type=radio]');
      if(r) r.checked = true;
    });
  });
});