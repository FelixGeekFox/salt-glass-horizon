# Guild challenge feed

`data/guild-challenges.json` is the single curated source. Run
`python scripts/guild_feed.py` to regenerate the static RSS and the marked section
of `wayfarers-guild.html`. No JavaScript or Reddit embedding is needed to read it.
The visible board is manually pinned by `board.postId` to A Portal Home.
Scheduled discovery may add RSS entries but must never add visible cards.
Starter prompts and random quest selection are removed. A poster is included
only when its exact approved source is available.

The scheduled workflow checks the latest 100 public r/PromptPunks posts every six
hours. This bounded window is not a historical backfill. It only accepts the
verified seed author AND a case-insensitive title beginning `Wayfarer's Guild`
(curly apostrophes also accepted), in the same subreddit, with a valid canonical
permalink and factual Reddit creation timestamp. The manually supplied seed is
pinned despite its different title prefix. Its author and exact title were
verified using Reddit's public oEmbed endpoint; the response contained no
publication timestamp, so the seed has no fabricated RSS date.

Blocked, malformed and empty responses never delete curated links. The status
shown on the board distinguishes verified discovery, no matches, and blocked
access. oEmbed verification alone does not establish successful discovery.
No post bodies, embedded HTML, account-owner attribution or credentials are
published. Dates appear only when supplied by Reddit metadata. GUIDs use Reddit
post IDs and existing canonical links remain stable.

GitHub's normal Pages build is explicitly requested after each workflow because
commits using GITHUB_TOKEN do not themselves trigger Pages. The workflow uses
only contents/write and pages/write. A concurrent edit is rebased; conflicts fail
without force-pushing. Review failed Actions runs, and add missed links manually
if Reddit remains blocked. Run the parser/render tests with
`python -m unittest discover -s scripts -p 'test_*.py'`.
