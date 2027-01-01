"""Curated, append-only Reddit links. No post bodies or credentials are fetched."""
import argparse
import json
import re
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import format_datetime
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://felixgeekfox.github.io/salt-glass-horizon/'
START = '<!-- guild-feed:start -->'
END = '<!-- guild-feed:end -->'


def parse_posts(payload, author):
    if not isinstance(payload, dict) or payload.get('kind') != 'Listing':
        raise ValueError('Expected Reddit Listing')
    children = payload['data']['children']
    if not isinstance(children, list):
        raise ValueError('Expected children')
    accepted = {}
    for child in children:
        p = child.get('data', {})
        title = p.get('title', '')
        if (child.get('kind') != 't3' or not isinstance(title, str)
                or not title.replace('’', "'").casefold().startswith("wayfarer's guild")
                or not author or p.get('author', '').casefold() != author.casefold()
                or p.get('subreddit', '').casefold() != 'promptpunks'):
            continue
        post_id = p.get('id', '')
        path = p.get('permalink', '')
        if not re.fullmatch('[a-z0-9]+', post_id) or not re.fullmatch(
                rf'/r/PromptPunks/comments/{post_id}/[a-zA-Z0-9_-]+/', path, re.I):
            continue
        stamp = p.get('created_utc')
        if isinstance(stamp, bool) or not isinstance(stamp, (int, float)):
            continue
        if not 1136073600 <= stamp <= datetime.now(timezone.utc).timestamp():
            continue
        accepted[post_id] = dict(id=post_id, title=title,
            url='https://www.reddit.com' + path,
            published=datetime.fromtimestamp(stamp, timezone.utc).isoformat())
    return list(accepted.values())


def merge_posts(existing, discovered):
    merged = {p['id']: p for p in existing}
    for p in discovered:
        # Keep stable links and GUIDs even when Reddit changes a title slug.
        if p['id'] in merged:
            p = dict(p, url=merged[p['id']]['url'])
        merged[p['id']] = p
    return sorted(merged.values(), key=lambda p: (p['published'] or '', p['id']), reverse=True)


def refresh(data):
    try:
        if not data['source'].get('author') or not data['source'].get('authorEvidence'):
            raise ValueError('Author verification required')
        req = urllib.request.Request('https://www.reddit.com/r/PromptPunks/new.json?limit=100&raw_json=1',
            headers={'User-Agent': 'SaltGlassHorizonGuildFeed/1.0 (public challenge links)'})
        with urllib.request.urlopen(req, timeout=30) as response:
            payload = json.load(response)
        posts = parse_posts(payload, data['source']['author'])
        if posts:
            data['posts'] = merge_posts(data['posts'], posts)
            data['source']['status'] = 'verified'
            print('Verified matching posts; curated links retained and merged.')
        else:
            data['source']['status'] = 'empty'
            print('No qualifying posts returned; all curated links retained.')
    except Exception as error:
        data['source']['status'] = 'blocked'
        # Do not print server response bodies, headers or credentials.
        print('Discovery unavailable (' + type(error).__name__ + '); curated links retained.')


def render(data):
    ET.register_namespace('atom', 'http://www.w3.org/2005/Atom')
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    for key, value in [('title', 'Wayfarer’s Guild Challenges'),
                       ('link', BASE + 'wayfarers-guild.html#latest-challenges'),
                       ('description', 'Challenge links from r/PromptPunks. Open each post on Reddit to participate.'),
                       ('language', 'en')]:
        ET.SubElement(channel, key).text = value
    ET.SubElement(channel, '{http://www.w3.org/2005/Atom}link',
                  href=BASE + 'guild-challenges.xml', rel='self', type='application/rss+xml')
    for p in data['posts']:
        item = ET.SubElement(channel, 'item')
        ET.SubElement(item, 'title').text = p['title']
        ET.SubElement(item, 'link').text = p['url']
        ET.SubElement(item, 'guid', isPermaLink='false').text = 'reddit:t3_' + p['id']
        if p['published']:
            dt = datetime.fromisoformat(p['published'])
            ET.SubElement(item, 'pubDate').text = format_datetime(dt)
    ET.indent(rss)
    (ROOT / 'guild-challenges.xml').write_bytes(ET.tostring(rss, encoding='utf-8', xml_declaration=True) + b'\n')
    status = {
        'verified': 'Automatic discovery has verified matching posts. Previously listed challenges stay available between checks.',
        'empty': 'The latest check found no matching posts. Previously listed challenges remain available.',
        'blocked': 'Automatic checks are scheduled, but Reddit is currently unavailable to the updater. Curated challenge links remain available.'
    }[data['source']['status']]
    # Visible board selection is manual. Discovery updates RSS, never this selection.
    board = data['board']
    selected = next(p for p in data['posts'] if p['id'] == board['postId'])
    poster = board.get('poster')
    art = ''
    if poster:
        src = poster['src']
        if not re.fullmatch(r'assets/wayfarers-guild/[a-z0-9-]+\.(png|jpg|webp)', src):
            raise ValueError('Poster must be a local approved Guild asset')
        art = (f'<figure class="guild-art"><a href="{escape(src, quote=True)}" aria-label="View full A Portal Home poster">'
               f'<img src="{escape(src, quote=True)}" alt="{escape(poster["alt"], quote=True)}" '
               f'width="{int(poster["width"])}" height="{int(poster["height"])}" loading="lazy"></a></figure>')
    card = ('<article class="guild-card guild-challenge" id="a-portal-home">' + art
            + '<div class="guild-card-body"><h3>' + escape(board['title']) + '</h3>'
            + '<a class="guild-button" href="' + escape(selected['url'], quote=True)
            + '">Open the challenge on Reddit</a></div></article>')
    block = '\n'.join([START,
        '<section id="latest-challenges" aria-labelledby="latest-challenges-title">',
        '<h3 id="latest-challenges-title" class="sr-only">Current Guild Challenge</h3>',
        card,
        '<p><a class="guild-button" href="guild-challenges.xml">Subscribe via RSS</a></p>',
        '<p class="guild-note">' + status + '</p>', '</section>', END])
    page = ROOT / 'wayfarers-guild.html'
    html = page.read_text(encoding='utf-8')
    if START not in html:
        html = html.replace('<div class="guild-grid" data-guild-quests></div>',
            '<div class="guild-grid" data-guild-quests></div>\n' + START + END)
    if html.count(START) != 1 or html.count(END) != 1:
        raise ValueError('Quest Board insertion markers missing or duplicated')
    html = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda _: block, html, flags=re.S)
    if 'rel="alternate" type="application/rss+xml"' not in html:
        html = html.replace('</head>', '  <link rel="alternate" type="application/rss+xml" title="Wayfarer’s Guild Challenges" href="guild-challenges.xml">\n</head>')
    page.write_text(html, encoding='utf-8')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--refresh', action='store_true')
    args = parser.parse_args()
    path = ROOT / 'data/guild-challenges.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    if args.refresh:
        refresh(data)
    render(data)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
