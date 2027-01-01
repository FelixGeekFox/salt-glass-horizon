# Guild artwork and content

`wayfarers-guild-data.json` at the site root supplies local profiles, locations, quests, destinations, archive collections, image metadata and advice. The page uses native expandable cards and an accessible image dialog. Add approved art to `art` with its path, accurate alt text and native dimensions. Optional `full` provides an original file for the expanded viewer.

`experience-sources.json` distinguishes checksum-verified Drive artwork from newly generated artwork. The pre-existing `source-manifest.json`, homepage card and wiki button remain unchanged.

Add verified community URLs as `communityPost` on a quest. Add a verified existing comic-reader URL as `reader` on an archive item; do not create a link until the comic exists in the reader manifest. Galleries accept image keys. Resource links may set `download: true` only for actual files. Missing source material stays explicitly pending.

Ygarr and Tiandra are local Guild profiles, not global character-directory additions. The World Guide entry in `wiki/entries.json` makes the Guild discoverable through existing wiki search. Crossover destinations must retain visible crossover labels.

Felix's exact advice quote is labelled separately from playful dialogue written for the interface. Do not turn the latter into character biography or shared canon.
