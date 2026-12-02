import {validationContactProblem} from '../../shared/kioskContact'
import {intakeBranch} from '../../shared/repairIntake'
/**
 * The customer kiosk web page (served at /kiosk). One self-contained HTML page
 * with plain JavaScript, so it runs in Safari on any iPad with nothing to install.
 *
 * Screens: pairing code → store logo (idle) → sign-up form → thank you → logo.
 */
export const kioskPageHtml = /* html */ `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Kiosk">
<meta name="theme-color" content="#9b0c23">
<title>Welcome</title>
<style>
  :root { --red:#c8102e; --red-dark:#9b0c23; --text:#1c1f26; --muted:#646a75; --border:#c9cdd4; --bg:#f6f7f9; }
  * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  html, body { margin:0; height:100%; background:#fff; color:var(--text);
    font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif; overscroll-behavior:none; }
  body { display:flex; flex-direction:column; user-select:none; -webkit-user-select:none; }
  .screen { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:32px; text-align:center; }
  [hidden] { display:none !important; }
  .bar { height:10px; background:linear-gradient(90deg, var(--red-dark), var(--red)); flex:none; }

  /* Idle */
  #logo { max-width:min(70vw, 640px); max-height:45vh; object-fit:contain; }
  #storeName { font-size:clamp(40px, 7vw, 72px); font-weight:800; color:var(--red-dark); margin:0; letter-spacing:-1px; }
  #welcome { font-size:clamp(20px, 3vw, 30px); color:var(--muted); margin-top:28px; max-width:800px; }

  /* Pairing */
  #pair h1 { font-size:28px; margin:0 0 8px; }
  #code { font-size:clamp(64px, 12vw, 120px); font-weight:800; letter-spacing:8px; color:var(--red-dark); margin:24px 0; font-variant-numeric:tabular-nums; }
  .hint { color:var(--muted); font-size:18px; max-width:620px; line-height:1.5; }

  /* Form */
  #form { justify-content:flex-start; padding-top:3vh; overflow-y:auto; -webkit-overflow-scrolling:touch; }
  .card { width:min(720px, 100%); text-align:left; }
  .card h1 { font-size:clamp(28px, 4vw, 38px); margin:0 0 6px; }
  .card .sub { color:var(--muted); font-size:18px; margin:0 0 24px; }
  .grid2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .grid3 { display:grid; grid-template-columns:2fr 1fr 1fr; gap:16px; }
  .opt { font-weight:400; color:var(--muted); font-size:14px; }
  .req { color:var(--red); }
  .verification .req { display:none; }
  .tax-box { border:2px solid var(--border); border-radius:14px; padding:8px 16px; margin:4px 0 12px; }
  .tax-box.on { border-color:var(--red); background:#fff8f9; padding-bottom:14px; }
  .tax-box > label.check { margin:0; }
  input[type=date] { display:block; width:100%; margin-top:5px; font-size:22px; padding:10px 14px; border-radius:12px;
    border:2px solid var(--border); background:#fff; color:var(--text); min-height:52px; -webkit-appearance:none; }
  .card-note { display:flex; gap:12px; align-items:flex-start; background:#fff4d6; border:2px solid #f0c24b; border-radius:12px;
    padding:12px 14px; font-size:18px; font-weight:600; color:#4a3700; }
  .card-note .icon { font-size:28px; line-height:1; }
  #thanksCard { margin-top:18px; max-width:620px; text-align:left; }
  label { display:block; font-size:16px; font-weight:600; margin-bottom:12px; color:var(--text); }
  input[type=text], input[type=tel], input[type=email] {
    display:block; width:100%; margin-top:5px; font-size:22px; padding:12px 14px; border-radius:12px;
    border:2px solid var(--border); background:#fff; color:var(--text); -webkit-appearance:none; user-select:text; -webkit-user-select:text; }
  input:focus { outline:none; border-color:var(--red); box-shadow:0 0 0 4px #fdecee; }
  .check { display:flex; align-items:center; gap:14px; font-weight:500; font-size:18px; padding:8px 0; }
  .check input { width:30px; height:30px; accent-color:var(--red); flex:none; }
  .privacy { font-size:14px; color:var(--muted); line-height:1.5; margin:8px 0 20px; }
  .error { color:var(--red); font-size:18px; font-weight:600; min-height:26px; margin-bottom:8px; }
  .buttons { display:flex; gap:16px; }
  button { font:inherit; font-size:24px; font-weight:700; padding:18px 28px; border-radius:14px; border:2px solid var(--border); background:#fff; color:var(--text); }
  button.primary { flex:1; background:linear-gradient(var(--red), var(--red-dark)); color:#fff; border-color:var(--red-dark); }
  button:disabled { opacity:.5; }

  /* Thanks */
  #thanks .tick { width:120px; height:120px; border-radius:50%; background:#1a7f37; color:#fff; font-size:72px; line-height:120px; margin-bottom:24px; }
  #thanks h1 { font-size:clamp(36px, 6vw, 56px); margin:0; }
  #thanks p { font-size:22px; color:var(--muted); }

  #offline { position:fixed; left:0; right:0; bottom:0; background:#ffb020; color:#3b2a00; text-align:center; padding:10px; font-size:16px; font-weight:600; }
  #kioskName { position:fixed; right:14px; bottom:10px; font-size:12px; color:#b5b9c0; }
  @media (max-width:600px) { .grid2, .grid3 { grid-template-columns:1fr; gap:0; } }
</style>
</head>
<body>
<div class="bar"></div>

<section id="pair" class="screen" hidden>
  <h1>Set up this customer kiosk</h1>
  <div class="hint">On a till, open <b>Settings → Customer Kiosk</b>, choose <b>Pair a kiosk</b> and enter this code:</div>
  <div id="code">······</div>
  <div class="hint">The code changes every 10 minutes. Tip: use <b>Guided Access</b> on the iPad (triple-click the side or home button) to lock it to this page.</div>
</section>

<section id="idle" class="screen" hidden>
  <img id="logo" alt="" hidden>
  <h1 id="storeName"></h1>
  <div id="welcome"></div>
</section>

<section id="form" class="screen" hidden>
  <form class="card" id="signup" autocomplete="off" novalidate>
    <h1 id="formTitle">Welcome! Tell us about you</h1>
    <p class="sub" id="formSub">Your details will be added to your purchase.</p>
    <div class="grid2">
      <label>First name <span class="req">*</span><input type="text" id="firstName" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="60" autocomplete="given-name"></label>
      <label>Last name <span class="req">*</span><input type="text" id="lastName" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="60" autocomplete="family-name"></label>
    </div>
    <label>Business name <span class="opt">(optional)</span><input type="text" id="company" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="100" autocomplete="organization"></label>
    <label>Street address <span class="req">*</span><input type="text" id="street" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="120" autocomplete="street-address"></label>
    <label>Address line 2 <span class="opt">(optional)</span><input type="text" id="street2" maxlength="120"></label>
    <label>Mobile <span class="opt" id="mobileRequirement">(optional)</span><input type="tel" id="mobile" maxlength="30"></label>
    <div class="grid3">
      <label>City <span class="req">*</span><input type="text" id="city" autocapitalize="words" autocorrect="off" spellcheck="false" maxlength="60" autocomplete="address-level2"></label>
      <label>State <span class="req">*</span><input type="text" id="state" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40" autocomplete="address-level1"></label>
      <label>ZIP <span class="req">*</span><input type="text" id="zip" inputmode="numeric" autocorrect="off" maxlength="12" autocomplete="postal-code"></label>
    </div>
    <div class="grid2">
      <label>Phone <span class="req">*</span><input type="tel" id="phone" inputmode="tel" autocorrect="off" maxlength="30" autocomplete="tel"></label>
      <label>Email <span class="opt" id="emailRequirement">(required)</span><input type="email" id="email" inputmode="email" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="100" autocomplete="email"></label>
    </div>
    <label class="check" id="marketingChoice"><input type="checkbox" id="okToEmail"> Yes, email me receipts, news and offers</label>
    <div class="tax-box" id="taxBox">
      <label class="check"><input type="checkbox" id="taxExempt"> I'm tax exempt</label>
      <div id="taxFields" hidden>
        <div class="grid2">
          <label>Farm Tax ID <span class="req">*</span><input type="text" id="taxExemptId" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40"></label>
          <label>Expiration date <span class="req">*</span><input type="date" id="taxExemptExpires"></label>
        </div>
        <div class="card-note"><span class="icon">🪪</span><span>Please hand your tax-exempt card to the cashier so they can make a copy of it.</span></div>
      </div>
    </div>
    <div class="tax-box" id="verificationTax" hidden>
      <h2>Tax exemption</h2>
      <p id="verificationTaxStatus"></p>
      <p id="verificationTaxId"></p>
      <p id="verificationTaxExpiry"></p>
      <p><b>Please tell the cashier if your tax-exempt status or details need to be updated. Only the cashier can change this information.</b></p>
    </div>
    <div class="privacy" id="privacy"></div>
    <div class="error" id="error"></div>
    <div class="buttons">
      <button type="button" id="cancelBtn">Cancel</button>
      <button type="button" id="editBtn" hidden>Update details</button>
      <button type="button" class="primary" id="confirmBtn" hidden>Accept details</button>
      <button type="submit" class="primary" id="submitBtn">Submit</button>
    </div>
  </form>
</section>

<section id="repair" class="screen" hidden style="justify-content:flex-start;overflow:auto;text-align:left">
<form id="repairForm" class="card" style="width:100%;max-width:760px"><h1>Tell us about your repair</h1><p id="repairUnit"></p><p>Please answer below. If you do not know, say “Not sure”. Staff will review your answers; this does not approve an estimate.</p><div id="repairQuestions"></div><p id="repairError" role="alert" style="color:#b00020"></p><button id="repairSubmit" class="primary" type="submit">Send answers</button><button id="repairCancel" type="button">Cancel</button></form></section>
<section id="thanks" class="screen" hidden>
  <div class="tick">✓</div>
  <h1 id="thanksTitle">Thank you!</h1>
  <p>You're all set. Please let the staff member know.</p>
  <div class="card-note" id="thanksCard" hidden><span class="icon">🪪</span><span>Don't forget to hand your tax-exempt card to the cashier so they can copy it.</span></div>
</section>

<div id="offline" hidden>Reconnecting to the store system…</div>
<div id="kioskName"></div>

<script>
(function () {
  var TOKEN_KEY = 'diamondpos_kiosk_token';
  var token = null;
  try { token = localStorage.getItem(TOKEN_KEY); } catch (e) {}
  var es = null, sessionId = null, storeName = 'our store', thanksTimer = null, formTimer = null, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  var FIELDS = ['mobile','street2','firstName', 'lastName', 'company', 'street', 'city', 'state', 'zip', 'phone', 'email', 'taxExemptId', 'taxExemptExpires'];
  var REQUIRED = [['firstName', 'first name'], ['lastName', 'last name'], ['street', 'street address'], ['city', 'city'],
    ['state', 'state'], ['zip', 'ZIP code'], ['phone', 'phone number'], ['email', 'email']];
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function syncTax() {
    var on = $('taxExempt').checked;
    $('taxFields').hidden = !on;
    $('taxBox').className = on ? 'tax-box on' : 'tax-box';
    $('taxExemptExpires').min = todayIso();
  }

  function show(id) {
    if(id!=='form'){['verificationTaxStatus','verificationTaxId','verificationTaxExpiry'].forEach(function(f){$(f).textContent='';});$('verificationTax').hidden=true;if(id!=='repair')clearTimeout(formTimer);FIELDS.forEach(function(f){$(f).value='';});$('okToEmail').checked=false;$('taxExempt').checked=false;}
    ['pair', 'idle', 'form', 'repair', 'thanks'].forEach(function (s) { $(s).hidden = s !== id; });
    if(id!=='repair'){$('repairQuestions').innerHTML='';$('repairUnit').textContent='';$('repairError').textContent='';}
    if (id !== 'form' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function api(method, path, body) {
    return fetch(path, {
      method: method,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.error || 'Something went wrong'); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function forgetToken() {
    token = null;
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    if (es) { es.close(); es = null; }
  }

  // ---------- Pairing ----------
  function startPairing() {
    show('pair');
    $('kioskName').textContent = '';
    api('POST', '/kiosk/api/pair-request').then(function (j) {
      $('code').textContent = j.code.slice(0, 3) + ' ' + j.code.slice(3);
      pollPairing(j.code);
    }).catch(function () { setTimeout(startPairing, 5000); });
  }
  function pollPairing(code) {
    setTimeout(function () {
      api('GET', '/kiosk/api/pair-status/' + code).then(function (j) {
        if (j.paired) {
          token = j.token;
          try { localStorage.setItem(TOKEN_KEY, token); } catch (e) {}
          start();
        } else if (j.expired) startPairing();
        else pollPairing(code);
      }).catch(function () { pollPairing(code); });
    }, 2000);
  }

  // ---------- Branding + live connection ----------
  function loadInfo() {
    return api('GET', '/kiosk/api/info?token=' + encodeURIComponent(token)).then(function (j) {
      storeName = j.storeName || storeName;
      document.title = storeName;
      $('storeName').textContent = storeName;
      $('welcome').textContent = j.welcome || '';
      $('kioskName').textContent = j.kioskName || '';
      $('privacy').textContent = 'Your details are kept by ' + storeName +
        ' to record your purchases, send receipts and contact you about your orders. We only send marketing emails if you tick the box. You can ask us to see or correct your details at any time.';
      var logo = $('logo');
      if (j.hasLogo) { logo.src = '/kiosk/logo?v=' + Date.now(); logo.hidden = false; $('storeName').hidden = true; }
      else { logo.hidden = true; $('storeName').hidden = false; }
    });
  }

  function connect() {
    if (es) es.close();
    es = new EventSource('/kiosk/api/events?review=2&intake=2&token=' + encodeURIComponent(token));
    es.onopen = function () { $('offline').hidden = true; };
    es.onmessage = function (e) { try { handle(JSON.parse(e.data)); } catch (x) {} };
    es.onerror = function () {
      $('offline').hidden = false;
      // The browser retries by itself; if the server refused us (e.g. unpaired) start over
      if (es && es.readyState === 2) setTimeout(start, 5000);
    };
  }

  function handle(ev) {
    if (ev.type === 'form') openForm(ev.sessionId);
    else if (ev.type === 'idle') { sessionId = null; FIELDS.forEach(function(f){$(f).value='';}); show('idle'); }
    else if (ev.type === 'thanks') showThanks(ev.firstName, ev.taxExempt);
    else if (ev.type === 'branding') loadInfo();
    else if (ev.type === 'unpaired') { forgetToken(); startPairing(); }
  }

  function start() {
    if (!token) return startPairing();
    loadInfo().then(function () {
      if (!$('thanks').hidden || !$('form').hidden) return connect();
      show('idle');
      connect();
    }).catch(function (e) {
      if (e.status === 401) { forgetToken(); startPairing(); }
      else { $('offline').hidden = false; setTimeout(start, 5000); }
    });
  }

  // ---------- Sign-up form ----------
  var validationContactProblem = ${validationContactProblem.toString()};
  function editContact(){FIELDS.forEach(function(f){$(f).readOnly=false;});$('editBtn').hidden=true;$('confirmBtn').hidden=true;$('submitBtn').hidden=false;$('submitBtn').textContent='Save updated details';}
  var verification = false;
  function openForm(id) {
    if (sessionId === id && (!$('form').hidden||!$('repair').hidden)) return;
    sessionId = id;
    clearTimeout(thanksTimer);
    FIELDS.forEach(function (f) { $(f).value = ''; $(f).style.borderColor = ''; });
    $('okToEmail').checked = false;
    $('taxExempt').checked = false;
    syncTax();
    $('error').textContent = '';
    busy = false;
    $('submitBtn').disabled = false;
    $('submitBtn').textContent='Submit';$('confirmBtn').disabled=false;
    show('idle');
    formTimer=setTimeout(function(){if(sessionId===id){sessionId=null;show('idle');api('POST','/kiosk/api/cancel',{token:token,sessionId:id}).catch(function(){});}},5*60*1000);
    api('GET','/kiosk/api/session?token='+encodeURIComponent(token)+'&sessionId='+encodeURIComponent(id)).then(function(j){
      if(sessionId!==id)return;
      if(j.mode==='repair'){openRepair(j.repair);return;}
      verification=j.mode==='verify';$('mobile').required=verification;$('email').required=true;$('mobileRequirement').textContent=verification?'(required)':'(optional)';
      $('signup').className=verification?'card verification':'card';
      $('formTitle').textContent=verification?'Please verify your details':'Welcome! Tell us about you';
      $('formSub').textContent=verification?'Check your information below. Accept it as shown or choose Update details.':'Your details will be added to your purchase.';
      $('marketingChoice').hidden=verification;$('taxBox').hidden=verification;
      $('verificationTax').hidden=!verification;
      var tax=j.taxExemption;
      $('verificationTaxStatus').textContent=tax ? 'Tax exempt: '+(tax.taxExempt?'Yes':'No') : 'Tax exemption: please check with the cashier';
      $('verificationTaxId').textContent=tax&&tax.taxExempt?'Exemption ID: '+(tax.taxExemptId||'Not on file'):'';
      $('verificationTaxExpiry').textContent=tax&&tax.taxExempt?'Expiration: '+(tax.taxExemptExpires||'Not on file')+(tax.taxExemptExpires&&tax.taxExemptExpires<todayIso()?' — EXPIRED; please see the cashier':''):'';
      $('confirmBtn').hidden=!verification;$('editBtn').hidden=!verification;$('submitBtn').hidden=verification;
      FIELDS.forEach(function(f){$(f).readOnly=verification;if(verification && j.contact){var key=f==='state'?'region':f==='zip'?'postcode':f;$(f).value=j.contact[key] || '';}});
      if(verification){var problem=validationContactProblem(j.contact||{});if(problem){editContact();$('formSub').textContent=problem;}}
      show('form');
    }).catch(function(){if(sessionId===id){sessionId=null;show('idle');}});

  }

  function showThanks(firstName, taxExempt) {
    sessionId = null;
    FIELDS.forEach(function(f){$(f).value='';});
    $('thanksTitle').textContent = firstName ? 'Thank you, ' + firstName + '!' : 'Thank you!';
    $('thanksCard').hidden = !taxExempt;
    show('thanks');
    clearTimeout(thanksTimer);
    thanksTimer = setTimeout(function () { show('idle'); }, taxExempt ? 9000 : 5000);
  }


  var repairQuestions=[];
  var intakeBranch = ${intakeBranch.toString()};
  function openRepair(data){
    repairQuestions=data.questions;show('repair');$('repairUnit').textContent=data.number+' — '+data.unitLabel;
    $('repairSubmit').disabled=false;$('repairCancel').disabled=false;$('repairError').textContent='';
    repairQuestions.forEach(function(q){var label=document.createElement('label');label.textContent=q.label+(q.required?' *':'');label.style.display='block';label.style.marginBottom='18px';var input;
      if(q.type==='text'){input=document.createElement('textarea');input.rows=3;input.maxLength=2000;}
      else{input=document.createElement('select');var blank=document.createElement('option');blank.value='';blank.textContent='Choose…';input.appendChild(blank);(q.type==='yesno'?['Yes','No','Not sure']:q.choices).forEach(function(value){var o=document.createElement('option');o.value=value;o.textContent=value;input.appendChild(o);});}
      label.id='repair-label-'+q.id;input.addEventListener('change',function(){updateRepairBranch(true);});input.id='repair-q-'+q.id;input.required=q.required;input.style.width='100%';input.style.display='block';input.style.fontSize='20px';input.style.padding='12px';label.appendChild(input);if(q.endOn&&q.endOn.length){var hint=document.createElement('small');hint.textContent='Selecting '+q.endOn.join(' or ')+' submits your answers immediately.';hint.style.display='block';hint.style.fontSize='15px';label.appendChild(hint);}$('repairQuestions').appendChild(label);
    });
    updateRepairBranch(false);
  }
  function updateRepairBranch(auto){
    var answers={};repairQuestions.forEach(function(q){answers[q.id]=$('repair-q-'+q.id).value;});
    var branch=intakeBranch(repairQuestions,answers),visible={};branch.questions.forEach(function(q){visible[q.id]=true;});
    repairQuestions.forEach(function(q){var input=$('repair-q-'+q.id);$('repair-label-'+q.id).hidden=!visible[q.id];input.disabled=busy||!visible[q.id];input.required=!!visible[q.id]&&q.required;if(!visible[q.id])input.value='';});
    if(auto&&branch.finished&&branch.questions.every(function(q){return !q.required||$('repair-q-'+q.id).value.trim();}))submitRepair();
  }
  function submitRepair(){
    if(busy||!sessionId)return;var id=sessionId,all={};repairQuestions.forEach(function(q){all[q.id]=$('repair-q-'+q.id).value;});var answers={};intakeBranch(repairQuestions,all).questions.forEach(function(q){answers[q.id]=all[q.id];});busy=true;$('repairSubmit').disabled=true;$('repairCancel').disabled=true;repairQuestions.forEach(function(q){$('repair-q-'+q.id).disabled=true;});$('repairError').textContent='';
    api('POST','/kiosk/api/repair-submit',{token:token,sessionId:id,answers:answers}).then(function(){if(sessionId===id)showThanks('',false);}).catch(function(e){if(sessionId===id){busy=false;$('repairSubmit').disabled=false;$('repairCancel').disabled=false;updateRepairBranch(false);$('repairError').textContent=e.message;}});
  }
  $('repairForm').addEventListener('submit',function(e){e.preventDefault();submitRepair();});
  $('repairCancel').addEventListener('click',function(){if(busy)return;var id=sessionId;sessionId=null;show('idle');if(id)api('POST','/kiosk/api/cancel',{token:token,sessionId:id}).catch(function(){});});

  $('signup').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy || !sessionId) return;
    var submittingId=sessionId;
    var data = { token: token, sessionId: sessionId, okToEmail: $('okToEmail').checked, taxExempt: $('taxExempt').checked };
    FIELDS.forEach(function (f) { data[f] = $(f).value.trim(); $(f).style.borderColor = ''; });
    data.region=data.state;data.postcode=data.zip;
    var missing = (verification ? [['mobile','mobile phone number'],['email','email address']] : REQUIRED).filter(function (r) { return !data[r[0]]; });
    if (data.taxExempt && !data.taxExemptId) missing.push(['taxExemptId', 'Farm Tax ID']);
    if (data.taxExempt && !data.taxExemptExpires) missing.push(['taxExemptExpires', 'expiration date']);
    var fail = function (ids, msg) {
      ids.forEach(function (id) { $(id).style.borderColor = '#c8102e'; });
      $('error').textContent = msg;
    };
    if (missing.length) return fail(missing.map(function (m) { return m[0]; }),
      'Please fill in: ' + missing.map(function (m) { return m[1]; }).join(', ') + '.');
    if(verification){var problem=validationContactProblem(data);if(problem)return fail(['mobile','email'],problem);}
    if (data.phone && data.phone.replace(/\\D/g, '').length < 7) return fail(['phone'], 'Please check your phone number.');
    if (data.email && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(data.email)) return fail(['email'], 'Please check your email address.');
    if (data.taxExempt && data.taxExemptExpires < todayIso())
      return fail(['taxExemptExpires'], 'That Farm Tax ID has expired. Please see the cashier about your exemption.');
    busy = true;
    $('submitBtn').disabled = true;
    $('error').textContent = '';
    api('POST', '/kiosk/api/submit', data).then(function (j) {
      if(sessionId===submittingId)showThanks(j.firstName, j.taxExempt);
    }).catch(function (err) {
      if(sessionId!==submittingId)return;
      busy = false;
      $('submitBtn').disabled = false;
      $('error').textContent = err.message;
    });
  });

  $('editBtn').addEventListener('click',editContact);
  $('confirmBtn').addEventListener('click',function(){
    if(busy||!sessionId)return;var problem=validationContactProblem({mobile:$('mobile').value,email:$('email').value});if(problem){editContact();$('error').textContent=problem;return;}var confirmingId=sessionId;busy=true;$('confirmBtn').disabled=true;
    api('POST','/kiosk/api/submit',{token:token,sessionId:confirmingId,confirm:true}).then(function(j){if(sessionId===confirmingId)showThanks(j.firstName,false);}).catch(function(e){if(sessionId===confirmingId){busy=false;$('confirmBtn').disabled=false;$('error').textContent=e.message;}});
  });

  $('taxExempt').addEventListener('change', function () {
    syncTax();
    if ($('taxExempt').checked) setTimeout(function () { $('taxExemptId').focus(); }, 50);
  });

  $('cancelBtn').addEventListener('click', function () {
    var id = sessionId;
    sessionId = null;
    FIELDS.forEach(function(f){$(f).value='';});
    show('idle');
    if (id) api('POST', '/kiosk/api/cancel', { token: token, sessionId: id }).catch(function () {});
  });

  // Stop pinch-zoom / double-tap zoom on iPad
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  var lastTouch = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    if (now - lastTouch < 350 && e.target.tagName !== 'INPUT') e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  start();
})();
</script>
</body>
</html>`
