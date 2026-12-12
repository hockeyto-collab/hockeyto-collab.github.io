/* The browser prepares a message only. The writer chooses their mail app and sends it. */
(() => {
  'use strict';
  const address = 'hockeyto@gmail.com';
  const clean = value => {
    const text = String(value ?? '').trim();
    return text.toWellFormed ? text.toWellFormed() : text.replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
  };
  const line = value => clean(value).replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, ' ').trim();
  const make = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const button = (text, action, cls = 'btn ivory small') => {
    const b = make('button', text, cls);
    b.type = 'button';
    b.onclick = action;
    return b;
  };
  const mailLink = (subject, body) =>
    'mailto:' + address + '?subject=' + encodeURIComponent(subject) +
    '&body=' + encodeURIComponent(body.replace(/\r\n?|\n/g, '\r\n'));

  window.prepareLetter = function prepareLetter(draft = {}) {
    const popup = document.getElementById('popup');
    const panel = document.getElementById('popBody');
    const files = Array.from(draft.files || []);
    const title = line(draft.title);
    const byline = line(draft.byline);
    const text = clean(draft.text);
    const photoText = clean(draft.photoText);
    const hasFiles = files.length > 0;
    const hasText = Boolean(text || photoText);
    const inquiry = !hasText && !hasFiles;
    const subject = inquiry ? '[디어 시니어 문의]' :
      '[디어 시니어 원고] ' + (Array.from(title).slice(0, 90).join('') || '제목 없는 원고');
    const body = [
      title, draft.realName && '실명  '+line(draft.realName), draft.contact && '연락처  '+line(draft.contact), byline && '필명  ' + byline, text,
      photoText && '사진에서 읽은 글\n' + photoText,
      hasFiles && '함께 보내는 사진과 문서가 ' + files.length + '개 있습니다.',
      inquiry && '안녕하세요. 디어 시니어에 관해 문의드립니다.'
    ].filter(Boolean).join('\n\n');
    const full = body.length < 1700 ? mailLink(subject, body) : '';
    const long = !full || full.length > 1700;
    const href = long ? mailLink(subject, '안녕하세요. 디어 시니어 편집자님께 원고를 보냅니다.') : full;
    const section = make('div');
    const status = make('p', '', 'hint');
    status.setAttribute('role', 'status');
    status.hidden = true;
    const manual = make('textarea');
    manual.readOnly = true;
    manual.rows = 4;
    manual.hidden = true;
    const show = msg => {
      status.textContent = msg;
      status.hidden = false;
    };
    function copy(label, value) {
      return button(label + ' 복사', async () => {
        try {
          await navigator.clipboard.writeText(value);
          manual.hidden = true;
          show(label + (label === '주소' ? '를' : '을') + ' 복사했습니다. 메일에 붙여 넣어 주세요.');
        } catch {
          manual.hidden = false;
          manual.setAttribute('aria-label', label + ' 직접 복사');
          manual.value = value;
          manual.focus();
          manual.select();
          show('선택된 내용을 길게 눌러 복사하거나 컴퓨터에서 복사 단축키를 눌러 주세요.');
        }
      });
    }
    const recipient = make('div', null, 'labelRow');
    recipient.append(make('strong', address), copy('주소', address));
    section.append(recipient);
    section.append(make('p', subject, 'hint'));
    if (long) {
      section.append(make('p', '긴 원고는 메일에 자동으로 들어가지 않습니다. ‘본문 복사’를 누르고 메일에 붙여 넣거나 아래 파일을 첨부해 주세요.', 'status'));
    }
    if (hasFiles) {
      const names = files.map(f => line(f.name)).join(', ');
      section.append(make('p', '사진과 문서 ' + files.length + '개는 자동으로 첨부되지 않습니다. 메일 앱의 첨부 버튼으로 원본이나 내려받은 ZIP 파일을 직접 추가해 주세요.\n' + names, 'status'));
    }
    if (!inquiry) {
      const tools = make('div', null, 'popActions');
      if (hasText) tools.append(copy('본문', body));
      const download = button(hasFiles ? '원고와 첨부파일 받기 (ZIP)' : '원고 받기 (TXT)', async () => {
        download.disabled = true;
        try {
          const blob = hasFiles
            ? await window.packStory({ title, text, photoText, byline, files, contact:[line(draft.realName),line(draft.contact)].filter(Boolean).join(' · ') })
            : new Blob(['\uFEFF', body.replace(/\r\n?|\n/g, '\r\n')], {type:'text/plain;charset=utf-8'});
          const a = make('a');
          const url = URL.createObjectURL(blob);
          a.href = url;
          a.download = '디어시니어_원고.' + (hasFiles ? 'zip' : 'txt');
          section.append(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 60000);
          show('기기의 다운로드 목록에서 파일을 찾아 메일에 첨부해 주세요.');
        } catch {
          show('파일을 만들지 못했습니다. 글은 복사하고 사진과 문서는 직접 첨부해 주세요.');
        } finally {
          download.disabled = false;
        }
      });
      tools.append(download);
      section.append(tools);
    }
    section.append(status, manual);
    const launch = make('a', '메일 앱 열기', 'btn primary');
    launch.href = href;
    const actions = make('div', null, 'popActions');
    actions.append(launch, button('돌아가기', () => popup.close(), 'btn ivory'));
    section.append(actions, make('p', '메일 앱에서 내용을 확인하고 ‘보내기’를 눌러야 편집자에게 전달됩니다. 앱이 열리지 않으면 위 주소를 복사해 평소 쓰는 메일에서 보내 주세요.', 'hint'));
    document.getElementById('popTitle').textContent = inquiry ? '편집자에게 문의하기' : '편집자에게 원고 보내기';
    panel.replaceChildren(section);
    popup.addEventListener('close', () => { if (!popup.open) section.remove(); }, { once:true });
    if (!popup.open) popup.showModal();
    popup.scrollTop = 0;
  };
})();
