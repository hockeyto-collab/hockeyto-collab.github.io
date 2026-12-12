'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const editor = $('editor'), body = $('text'), button = $('dictate');
  const label = $('dictateName'), status = $('voiceStatus');
  if (!editor || !body || !button || !label || !status) return;

  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const fallback = '휴대폰에서는 본문을 누른 뒤 키보드에 마이크가 보이면 눌러서 말씀해 보세요.';
  const errors = {
    'not-allowed': '마이크 사용이 허용되지 않았습니다. 기기와 브라우저에서 이 사이트의 마이크 사용을 허용한 뒤 다시 시도해 주세요.',
    'service-not-allowed': '이 브라우저에서는 음성 인식 서비스를 사용할 수 없습니다.',
    'audio-capture': '마이크를 사용할 수 없습니다. 마이크가 연결되어 있는지 확인해 주세요.',
    'network': '음성 인식 서비스에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',
    'language-not-supported': '이 브라우저에서는 한국어 음성 입력을 지원하지 않습니다.',
    'no-speech': '목소리가 들리지 않았습니다. 다시 시작하고 마이크 가까이에서 말씀해 주세요.'
  };
  let current = null, asking = false;
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-controls', 'voiceStatus');

  function show(text) {
    status.hidden = !text;
    status.textContent = text;
  }
  function end(note, abort = true) {
    const s = current;
    current = null; // Reject any queued callbacks before stopping the microphone.
    asking = false;
    if (s) {
      clearTimeout(s.timer);
      if (abort) { try { s.rec.abort(); } catch {} }
    }
    label.textContent = '말로 글쓰기';
    button.setAttribute('aria-pressed', 'false');
    show(note || '');
  }
  function ready() {
    return editor.open && !document.hidden && !document.querySelector('dialog[open]:not(#editor)');
  }
  function isCurrent(s) {
    if (s !== current) return false;
    if (!ready()) { end(); return false; }
    return true;
  }
  function begin() {
    if (!asking || !ready()) return end();
    asking = false;
    button.focus();
    try {
      const rec = new Speech();
      const s = {rec, finalSlots: new Set(), stopping: false, timer: null};
      current = s;
      rec.lang = 'ko-KR';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      label.textContent = '말하기 멈추기';
      button.setAttribute('aria-pressed', 'true');
      show('마이크를 준비하고 있습니다. 권한 요청이 뜨면 허용해 주세요.');
      rec.onstart = () => {
        if (isCurrent(s) && !s.stopping) show('듣고 있습니다. 편하게 말씀해 주세요. 인식한 글은 본문 끝에 붙습니다.');
      };
      rec.onresult = event => {
        if (!isCurrent(s)) return;
        const pending = [], final = [];
        // Results can include previously committed text as well as partial hypotheses.
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i], words = result[0]?.transcript?.trim();
          if (!words || s.finalSlots.has(i)) continue;
          if (!result.isFinal) { pending.push(words); continue; }
          s.finalSlots.add(i);
          final.push(words);
        }
        if (final.length) {
          const space = body.value && !/\s$/.test(body.value) ? ' ' : '';
          body.value += space + final.join(' ');
          body.scrollTop = body.scrollHeight;
          body.dispatchEvent(new Event('input', {bubbles: true}));
        }
        if (!s.stopping && isCurrent(s)) show(pending.length ? '듣는 중 · ' + pending.join(' ') : '계속 듣고 있습니다. 다 쓰셨다면 ‘말하기 멈추기’를 눌러 주세요.');
      };
      rec.onerror = e => {
        if (!isCurrent(s)) return;
        if (e.error === 'aborted') return end('음성 입력을 멈췄습니다.');
        end((errors[e.error] || '음성 입력을 시작하지 못했습니다.') + ' ' + fallback);
      };
      rec.onend = () => {
        if (isCurrent(s)) end(s.finalSlots.size ? '음성 입력을 마쳤습니다. 본문에 적힌 내용을 확인해 주세요.' : errors['no-speech'], false);
      };
      rec.start();
    } catch {
      end('마이크를 시작하지 못했습니다. ' + fallback);
    }
  }
  function ask() {
    asking = true;
    show('말씀하신 내용은 본문 끝에 추가됩니다. 음성 인식을 위해 브라우저가 외부 서비스로 음성을 보낼 수 있습니다. 디어 시니어는 녹음 파일을 저장하지 않습니다.');
    const actions = document.createElement('span');
    actions.className = 'popActions';
    for (const [text, kind, fn] of [
      ['동의하고 시작', 'primary', begin],
      ['취소', 'ivory', () => { end(); button.focus(); }]
    ]) {
      const action = document.createElement('button');
      action.type = 'button';
      action.className = 'btn small ' + kind;
      action.textContent = text;
      action.onclick = fn;
      actions.append(action);
    }
    status.append(actions);
  }
  button.addEventListener('click', () => {
    const s = current;
    if (s) {
      if (s.stopping) return;
      s.stopping = true;
      label.textContent = '마무리 중';
      show('마지막으로 하신 말씀을 글로 옮기고 있습니다.');
      // An intentional stop may still deliver one last final result.
      s.timer = setTimeout(() => { if (isCurrent(s)) end('음성 입력을 멈췄습니다. 마지막 문장을 확인해 주세요.'); }, 4500);
      try { s.rec.stop(); } catch { end('음성 입력을 멈췄습니다.'); }
      return;
    }
    if (asking || !ready()) return end();
    if (!Speech || window.isSecureContext === false) {
      show('이 환경에서는 말로 글쓰기를 사용할 수 없습니다. ' + fallback);
      body.focus();
      return;
    }
    ask();
  });
  function interrupt() {
    if (current || asking) end(current ? '음성 입력을 멈췄습니다. 본문에 옮긴 글은 그대로 남아 있습니다.' : '');
  }
  editor.addEventListener('click', e => {
    if (!button.contains(e.target) && !status.contains(e.target) && e.target.closest('button,a,input[type="file"]')) interrupt();
  }, true);
  editor.addEventListener('cancel', interrupt);
  editor.addEventListener('close', () => end());
  document.addEventListener('visibilitychange', () => { if (document.hidden) interrupt(); });
  for (const type of ['pagehide', 'beforeunload', 'hashchange', 'popstate']) window.addEventListener(type, interrupt);
  new MutationObserver(records => {
    for (const {target, oldValue} of records) {
      if (target === editor && oldValue !== null) end();
      else if (target !== editor && target.matches('dialog[open]')) interrupt();
    }
  }).observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open'], attributeOldValue: true});
})();
