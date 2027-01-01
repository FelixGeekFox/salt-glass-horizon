import copy
import json
import tempfile
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from unittest.mock import patch
import guild_feed as feed


class GuildFeedTests(unittest.TestCase):
    def setUp(self):
        self.post = dict(id='abc123', title="Wayfarer's Guild: Test <&>",
                         author='VerifiedAuthor', subreddit='PromptPunks',
                         permalink='/r/PromptPunks/comments/abc123/test/', created_utc=1700000000)

    def listing(self, post):
        return dict(kind='Listing', data=dict(children=[dict(kind='t3', data=post)]))

    def test_case_and_apostrophe(self):
        for title in ["Wayfarer's Guild: Test", 'WAYFARER’S GUILD: Test']:
            p = dict(self.post, title=title)
            self.assertEqual(len(feed.parse_posts(self.listing(p), 'verifiedauthor')), 1)

    def test_reject_nonmatching_or_unsafe(self):
        for updates in [dict(author='SomeoneElse'), dict(title='Other title'),
                        dict(title="🧭 Wayfarer's Guild"), dict(title='Wayfarers Guild'),
                        dict(subreddit='Other'), dict(permalink='https://evil.example/'),
                        dict(permalink='/r/Other/comments/abc123/test/'),
                        dict(id='wrong'), dict(created_utc=None), dict(created_utc=99999999999)]:
            self.assertEqual(feed.parse_posts(self.listing(dict(self.post, **updates)), 'VerifiedAuthor'), [])
        self.assertEqual(feed.parse_posts(self.listing(self.post), ''), [])

    def test_last_good_and_stable_identity(self):
        posts = feed.parse_posts(self.listing(self.post), 'VerifiedAuthor')
        self.assertEqual(feed.merge_posts(posts, []), posts)
        changed = dict(posts[0], url='https://www.reddit.com/r/PromptPunks/comments/abc123/new_slug/')
        self.assertEqual(feed.merge_posts(posts, [changed]), posts)
        self.assertEqual(feed.merge_posts(posts, posts), posts)

    def test_blocked_and_empty_preserve_posts(self):
        data = dict(source=dict(author='VerifiedAuthor', authorEvidence='verified', status='verified'), posts=[self.post])
        with patch('urllib.request.urlopen', side_effect=OSError):
            feed.refresh(data)
        self.assertEqual(data['posts'], [self.post])
        self.assertEqual(data['source']['status'], 'blocked')
        from io import StringIO
        with patch('urllib.request.urlopen', return_value=StringIO('{"kind":"Listing","data":{"children":[]}}')):
            feed.refresh(data)
        self.assertEqual(data['posts'], [self.post])
        self.assertEqual(data['source']['status'], 'empty')

    def test_rss_html_escape_dates_and_idempotence(self):
        posts = feed.parse_posts(self.listing(self.post), 'VerifiedAuthor')
        posts.append(dict(id='seed', title='Undated seed', url='https://www.reddit.com/r/PromptPunks/comments/seed/test/', published=None))
        data = dict(source=dict(status='blocked'), posts=posts,
                    board=dict(postId='abc123', title=self.post['title'], poster=None))
        with tempfile.TemporaryDirectory() as tmp, patch.object(feed, 'ROOT', Path(tmp)):
            page = Path(tmp) / 'wayfarers-guild.html'
            page.write_text('<head></head><div class="guild-grid" data-guild-quests></div>', encoding='utf-8')
            feed.render(data)
            first = page.read_bytes()
            feed.render(data)
            self.assertEqual(first, page.read_bytes())
            self.assertIn(b'&lt;&amp;&gt;', first)
            xml = ET.parse(Path(tmp) / 'guild-challenges.xml')
            items = xml.findall('./channel/item')
            self.assertEqual(items[0].findtext('title'), self.post['title'])
            self.assertEqual(items[0].findtext('guid'), 'reddit:t3_abc123')
            self.assertIsNotNone(items[0].find('pubDate'))
            self.assertIsNone(items[1].find('pubDate'))
            self.assertEqual(first.count(b'<article '), 1)
            self.assertNotIn(b'Subscribe via RSS', first)
            self.assertNotIn(b'Automatic checks', first)
            self.assertNotIn(b'Undated seed', first)
            self.assertIn(b'Undated seed', (Path(tmp) / 'guild-challenges.xml').read_bytes())


if __name__ == '__main__':
    unittest.main()
