# profile-media-tap-20261218 (candidate, not released)
Patches live main 52634786 (build 20261218320000-payout3) -> build 20261218360000-mediatap.
Changed shipped files: index-WguBc3sX.js, app-version.json only.
- No long-press menu/selection on media tiles and viewer image (contextmenu + drag blocked, user-select/touch-callout none, draggable=false). Hold-to-select and hold-to-reorder removed.
- Tap opens viewer; whole photo (contain) is default; "Fill the screen" toggle kept.
- Owner viewer actions: Edit caption, Comments, Likes, Share, Archive/Show on profile, Delete.
- Archive = media_posts.visibility 'archived' (existing CHECK value + column grant + own-row UPDATE policy). No schema/RLS change. Archived tiles stay visible to the owner, greyed; hidden from public view.
- Hint under grid heading, EN + es-CO.
- Filter chips by source (Event flyers, Business ads, Professional ads, Homes, Jobs), shown only when items exist. Uses media_posts.topic and identity.
Re-apply: python3 apply_mediatap.py <main index-WguBc3sX.js> <out>. Tests: tests/ (Playwright, mocked backend, serve the tree on 127.0.0.1:4181).
