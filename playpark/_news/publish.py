"""Run from playpark/ with current news-list.json and a UTF-8 public issue.
python3 _news/publish.py /path/to/issue.json
Publish news-YYYY-MM-DD.html, news.html and news-list.json in one commit.
"""
from pathlib import Path
from html import escape as esc
from urllib.parse import urlsplit
from datetime import date
import json, sys, re

def check(valid, msg):
    if not valid:
        raise ValueError(msg)

def day(s):
    check(re.fullmatch(r'\d{4}-\d{2}-\d{2}', s), 'Invalid day')
    return date.fromisoformat(s)

def validate(obj, fields):
    check(type(obj) is dict and set(obj)==set(fields.split()), 'Check public fields')
    for k,v in obj.items():
        if k=='items': continue
        check(type(v) is str and v.strip() and len(v)<1600, 'Check '+k)

def render(issue, past):
    validate(issue, 'date title lead items')
    items=issue['items']
    check(type(items) is list and 1<=len(items)<=10, 'Expected 1 to 10 verified items')
    d=issue['date']
    dt=day(d)
    prefix='https://hockeyto-collab.github.io/playpark/'
    stamp=f'{dt.year}년 {dt.month}월 {dt.day}일 {"월화수목금토일"[dt.weekday()]}요일'
    filename='news-'+d+'.html'
    permalink=prefix+filename
    title=esc(issue['title'])
    lead=esc(issue['lead'])
    heading='파크골프 트렌드 TOP 10' if len(items)==10 else '파크골프 주요 소식'
    cards=[]
    seen=set()
    for n, row in enumerate(items,1):
        validate(row,'region topic title body tip source url')
        u=urlsplit(row['url'])
        check(u.scheme in ('https','http') and u.hostname and not u.username and row['url'] not in seen, 'Check source URL')
        seen.add(row['url'])
        a={k:esc(v) for k,v in row.items()}
        cards.append(f"""<article id="item-{n}" aria-labelledby="story-{n}">
 <div class="location"><b>{n:02}</b><span>{a['region']}</span><span>{a['topic']}</span></div>
 <h2 id="story-{n}">{a['title']}</h2>
 <p>{a['body']}</p>
 <p class="tip"><strong>동호회 팁</strong> {a['tip']}</p>
 <div class="source"><span>{a['source']}</span><a href="{a['url']}" target="_blank" rel="noopener noreferrer" aria-label="{a['source']} 원문 보기, 새 창">원문 보기</a></div>
</article>""")
    check(isinstance(past,list), 'Archive required')
    for rec in past:
        validate(rec, 'date title')
        check(day(rec['date'])<=dt,'A newer issue exists')
    records={r['date']:r for r in past}
    records[d]={'date':d, 'title':issue['title']}
    archive=[records[k] for k in sorted(records, reverse=True)]
    html=f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | {stamp} · 플레이파크 매거진</title>
<meta name="description" content="{lead}"><link rel="canonical" href="{permalink}">
<meta property="og:title" content="{title} | {dt.month}월 {dt.day}일 {heading}"><meta property="og:type" content="article">
<meta property="og:description" content="{lead}"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="플레이파크 매거진">
<meta property="og:url" content="{permalink}"><meta property="og:image" content="{prefix}media/ball.webp">
<link rel="stylesheet" href="style.css?v=261216r3"><link rel="stylesheet" href="news.css?v=1"><script defer src="news.js?v=1"></script></head>
<body class="daily" data-day="{d}"><a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="news-head"><div class="news-wrap">
 <a href="./" class="news-logo" aria-label="플레이파크 매거진 홈"><img src="media/logo.webp" width="586" height="175" alt="PlayPark"><span>매거진</span></a>
 <div class="news-tools"><button type="button" id="enlarge" aria-pressed="false">큰 글씨</button><button type="button" id="share">공유</button></div>
</div></header>
<div class="news-wrap"><div id="copy-status" role="status"></div>
<main id="main">
 <div class="news-deck"><div class="news-date"><time datetime="{d}">{stamp}</time><a href="#editions">날짜별 뉴스</a></div>
 <h1>{heading}</h1><p>{lead}</p></div>
 {''.join(cards)}
</main>
<section id="editions" aria-labelledby="dates"><h2 id="dates">날짜별 뉴스</h2>
 <a href="news.html" class="recent">최신 뉴스 보기</a>
 <div id="history"><a href="{filename}"><time>{d.replace('-','. ')}</time>{title}</a></div>
</section>
<footer class="news-foot"><a href="./">매거진 홈</a><a href="#main">맨 위로</a></footer></div>
</body></html>
"""
    return {filename:html, 'news.html':html, 'news-list.json':json.dumps(archive,ensure_ascii=False,indent=1)+'\n'}

if __name__=='__main__':
    read=lambda p:json.loads(Path(p).read_text(encoding='utf-8'))
    for path, body in render(read(sys.argv[1]),read('news-list.json')).items():
        Path(path).write_text(body,encoding='utf-8')
        print(path)
