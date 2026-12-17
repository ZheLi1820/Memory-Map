# Memory Map · Final functional QA report

**Country-view follow-up.** In Edge on local HTTP, selecting Spain rendered live OpenStreetMap overview tiles at zoom 4. Zooming in loaded zoom 5 tiles. Selecting Madrid, Spain centered the map on Madrid and rendered street tiles at zoom 13. The initial New York daylight view used the bundled map.

**Worldwide street map update.** An isolated Edge browser session on local HTTP verified the original New York day and night views made no tile requests. From New York, a live Photon search for “Musée d'Orsay, Paris” centered the map on the museum. The browser rendered real 256-pixel OpenStreetMap tiles. A subsequent search for “Tour Eiffel” used the Paris camera position and returned the Eiffel Tower first. Selecting it populated the editor. Paris tiles remained visible in Star Chart. Simulating the offline browser flag restored bundled geography, Paris city search and arbitrary map-point selection. Restoring the online flag and selecting “Paris, France” displayed street tiles again. These checks cover the local updated build. The entries below describe the earlier releases.

**New York search update.** After the original offline review below, the team approved Photon for online place-name suggestions. An isolated Edge session tested The Dakota and The Ansonia against the live service through the application search field. Both selections centered the existing map and populated the editor. A saved result remained searchable with the browser offline flag set. An induced service failure preserved offline atlas results. Coordinate search and map picking passed. This update was tested locally, not on the public deployment.

**Submission verdict — ready for the approved personal, offline classroom demonstration.** The main journey from recording a memory to finding it in the map, calendar and annual report passed. Collaboration works as a persistent fictional journal on one device. Production multi-user use and worldwide street-level search remain outside this delivery.

## Basis and method

Reviewed both files in [Function_Requirement](../Function_Requirement/), including sections 01–15 of [Fianl_function.txt](../Function_Requirement/Fianl_function.txt) and all seven pages of [Memory_Map_Wireframes_v1.pdf](../Function_Requirement/Memory_Map_Wireframes_v1.pdf). The PDF covers product structure, alternative home layouts, creation, search/sharing, annual chapters, numerical test cases and the demo plan. Applied the approved [handoff](../Design_Reference/Memory_Map_Handoff/README.md), including the interactions, data rules, motion and acceptance criteria. The approved floating navigation supersedes the two draft homepage alternatives.

Tests used isolated browser profiles with personal, classroom and fictional journals. Checks combined user controls, form submissions, persistent storage reads, rendered marker and card measurements, file downloads, and assertions against the same application functions used by the controls. Targeted cases injected disposable records to reproduce historical dates, expired deletions, crowded orbits, legacy data and unavailable years. Those cases verify the named behavior; they do not represent additional user-created entries on the real site.

**Status key**

| Code | Classification | How to read it |
| --- | --- | --- |
| F | Fully implemented and working | Verified for the stated local scope and tested environment. |
| P | Partially implemented | The delivered behavior covers part of the broader requirement. |
| I | Implemented but needs improvement | Available, with a reproducible or identifiable edge limitation. |
| N | Not implemented | The specific behavior has no corresponding workflow. |
| E | Requires an external service or backend | Applies to the production version of a capability. Its local demonstration has a separate rating. |

## Required feature checklist

| Requirement | Status | Behavior and evidence |
| --- | --- | --- |
| 01 · Coordinate-based journal, progressive personal map | F | An empty journal started without memory marks. Saving added an anchor, subsequent records grew it, and refresh restored the journal. |
| 02 · Opening, classroom route and personal route | F | Original world-map question appeared. Classroom entry centered Manhattan. Personal onboarding centered an indexed Paris selection. Journals retained separate data. |
| Nickname and current region; avatar, hometown, arrival date, moving reason, first impression, initial/current emotions and personal color | F | Filled the profile including an image. Edge retained the field values, avatar blob and a saved memory across browser-process restart. |
| Centering arbitrary free-text regions | I | Indexed places center correctly. An unrecognized region can remain profile text without a geographic match. Use an offered place or coordinates for the demonstration. |
| Guided questions, skip and later inspiration | F | Exercised the first-run skip and the inspiration action leading back to place selection. Prompt text is drawn from the supplied question set. |
| 03 · Global map, pan, zoom, location reset, existing and arbitrary named locations | F | Tested the bundled atlas, keyboard pan, zoom, coordinate search, custom naming, selecting a known landmark and clicking the labels for Bryant Park and Grand Central Terminal. |
| Worldwide Google Maps-like streets, address and POI coverage | P | Countries and the populated-place index work offline. Detailed streets and a curated landmark index cover the New York demonstration area. Unindexed addresses cannot be resolved. Extending coverage requires more licensed offline data or an approved provider. |
| My Map / Our Map and independent day/night switch | F | My Map showed accessible own and accepted shared events. Our Map returned five shared events for Sam in the sample. Switching day/night preserved projected positions. |
| Star Chart, categories, nearby connections and participant rings | F | Empty chart had no stars. People, Emotions, Collections and All memories returned their expected subsets. Filtering dimmed nonmatches and recomputed connections. Checked stable anchors, a five-edge sample forest, and satellite/overflow behavior at 2, 5 and 10 participants. |
| 04 · Required place, occurrence date and at least one content item; optional title and description | F | Empty save was rejected and the draft remained. Text-only and each media-only route saved. Historical dates were retained. Preview titles truncate; mobile detail retained the complete user-defined title. |
| Photo, video, uploaded audio/music and direct voice recording | F | Stored a real generated image, a browser-recorded video and a recording from a virtual microphone. Reopened the stored blobs after reload. Tested uploaded WAV playback separately. Compatible music uses the same audio attachment path. |
| Emotion, custom color, tags, free person names, milestone, collection membership, privacy and invitations | F | Edited emotion/custom color, set a milestone, combined name/tag/collection filters, assigned one memory to two collections and invited a sample collaborator. A free person tag leaves the participant list unchanged. Personal saves use Only Me. |
| Editor expand/collapse, attachment preview/removal, save, cancel and undo | F | Expanded a populated draft, removed a selected image, saved and undid the transaction. Save, Close and zoom remained reachable in 16 viewport/editor/timeline combinations. |
| 05 · Saved color priority and editable emotion palette | F | Verified custom over emotion, emotion on saved records, photo extraction, profile fallback and historical colors after palette edits. Default fallback comes from the journal color rule. |
| Photo dominant-color coverage | I | The extractor counts sufficiently opaque, chromatic pixels. A gray or transparent image with no qualifying pixels falls through to profile/default. Changing that visual result needs team approval. |
| First pigment, repeat size, distinct-day saturation, mixed hues, milestone and shared orbit | F | The same anchor accumulated differently colored records; counts increased the footprint to its cap. Distinct dates determine saturation independently of attachment count. Checked milestone state and shared participant caps. |
| Save feedback and map focus | F | First/repeat saves persisted and updated visible records and statistics. The app brings an offscreen saved location into view; a visible location retains its camera position. Undo removed the saved change. |
| 06 · Historical additions, timeline cutoff, play/pause, Today, anniversaries | F | Backdated records entered the correct year. Scrubbing added/removed later marks, with correct counts and date-specific audio. Profile showed a shared anniversary and the in-app anniversary notice. Reminders require an open application. |
| 07 · Friend search, requests, accept/decline, collaborator invitations and inbox | F, local sample | Filtered member names, sent a request, tested acceptance and decline, and accepted a memory invitation as its recipient. Acceptance updated event membership and the shared map. |
| Common event, participant text and shared photo/video/audio contributions | F, local sample | A second actor added text and attachment blobs of all three media types; switching back exposed the same contribution. Shared-attachment transport and underlying media playback were checked separately. |
| Individual text/emotion/color, personal notes and visibility | F, local sample | Saved a perspective and note, switched actors and checked the detail panel. An Only Me perspective and the author's private note were absent from the other actor's view. |
| Place/map/event privacy, owner management, participant filters and colors | F, local sample | Exercised Only Me, Selected Friends, All Friends and Collaborators Only. Revoking a place blocked even direct detail access. Checked the selected-member count, actor-specific colors and shared orbits. Owner-only editing/deletion is the adopted rule for the wireframe's open policy question. |
| Reactions, comments, notices, shared anniversaries and relationship statistics | F, local sample | Posted a reaction/comment, observed shared content as a different member, used invitation notifications, checked Sam's five shared events and a dated anniversary. |
| Real accounts, remote friends, invitation delivery, cloud media and enforceable private notes | E | All actors and permissions use one browser's data. A person with access to that profile can switch actors or inspect storage. Cross-device enforcement requires authentication, authorized storage and a backend. |
| 08 · Click/touch playback, hover fades, timeline-linked audio, mute and silent zoom | F | Media elements retain playback controls and video sound depends on the file and mute state. Verified consent-gated hover, playback/fade-in, pointer leave, date-specific source selection, mute and no zoom-triggered playback. Acoustic fidelity and individual hardware/codecs were not measured. |
| 09 · Map, calendar, timeline, emotion, people and collection browsing | F | Rendered all six views. Calendar selected-day cards matched the selected date. Chronological records, emotion filtering, tagged people and dedicated collection views use the eligible event set. |
| 10 · Places / My Memories search and combined filters | F | Tested city, coordinates, map labels and memory text search. Asserted intersecting keyword, location, inclusive date, person, emotion, tag and collection conditions, empty sets, day/night response and clear/reset. City/country matching uses known place metadata. |
| 11 · Custom collection name, cover, description, multiple membership and filtered map/list | F | Created two covered collections containing the same event, inspected the displayed covers and filtered the map to one memory. |
| Automatic, shared and co-managed collections | F, sharing local | Favorites and Milestones derive from stored flags. Accepted a collection invitation, edited the description as Sam and read the edit as Alex. Per-record access still applies. Remote sharing has status E above. |
| 12 · My Journey, My Emotions, My Connections, My History | F | Compared totals with known event/place/city/country/day data. Verified the palette count after correction, emotion meter, collaborator count, first memory, repeat-place data, milestones and monthly history using the sample and date fixtures. |
| 13 · Annual title/constellation, chronology and geographic totals | F | Exercised all six chapters. Played, paused, resumed and reverse-scrubbed twelve dates; reduced-motion mode stepped manually. Annual counts excluded other years. Selected and displayed year now stay in sync. |
| Annual repeat places, most recorded days, monthly emotions, happiest places, palette, shared counts, letter and export | F | Used a two-date same-place photo pair, sample records and the PDF numerical fixture. Return counts use distinct dates; tied leaders are retained by the statistics rule. The private letter saved for its actor/year. The privacy preview generated a PNG download. |
| 14 · Edit title/text/date/location, emotion/color, attachments, people and visibility; favorite, trash, undo, 30-day restore | F | Exercised the shared editor and tested historical date/place changes, content/attachment handling, custom color and favorite state. Trash excluded an event from active totals. Restore reinstated it. Expired entries and their private notes were pruned; a stale tab could not overwrite a newer revision. |

## Optional feature pool · section 15

| Feature | Status | Test or boundary |
| --- | --- | --- |
| Time Capsule | F, local | Future-dated unlock excluded the record from live views. Eligibility uses the device date on the next evaluation; durable secrecy would require server enforcement. |
| Memory Postcard | F | Generated the selected memory's postcard and downloaded a PNG. |
| Memory Jar | F | Opened a past eligible memory from the jar. |
| Then & Now | F | Two dated photos at one place produced a two-image comparison. Text/emotion comparison covers records without a qualifying photo pair. |
| A Letter to Myself | F | Saved the year-specific text and verified the actor/year key. |
| Memory Snapshot | F | Map preview and PNG export worked, including offline under a repository subpath. |
| Memory Book | F, preview | The printable book included four test entries. PDF generation uses the browser print dialog; physical printing and OS-level PDF output were not certified. |
| Revisit Reminder | F, local | Saved a place and due date and checked the due-reminder state. Background push while the site is closed would need additional infrastructure. |
| Memory Constellation | F | Selected five places, traced/skipped the animation, saved the normalized five-point emblem and exited by keyboard. |

## Wireframe and handoff differences

- **N — direct drill-down from every annual number.** PDF pages 5 and 7 propose opening underlying records from a statistic or repeat-place summary. The current report has comparisons and replay captions; individual records are available through the map and browsing views. Adding targets to the approved report requires an interaction decision.
- **N — automatic skipping of empty annual chapters.** Page 5 proposes skipping them. The approved six-chapter implementation keeps navigation stable and shows empty states. The unconfirmed manual same-day visit counter on page 6 is also absent; the adopted unit is distinct recorded dates.
- **P — attachment progress and retry presentation.** Local preview, removal, validation and retry after a failed save exist. There is no per-file transfer progress bar or remote upload queue. The browser handles local file selection. Some editor errors use the form's shared error message rather than a separate message beside each field.
- **P — search/build coverage.** A world overview and an international city index are bundled. Arbitrary worldwide street or business searches exceed that index. The two layout alternatives on PDF page 2 are historical design options.

## Numerical regression evidence

| Scenario | Expected and observed |
| --- | --- |
| Fresh Alex sample | 12 memories, 6 places, 12 occurrence dates, 5 repeat places, 1 city and 1 country. Five accepted shared events. |
| PDF page 6, 2026 only | The December 2025 event was excluded. Two January 12 records at A, April 18 at A and April 18 at B produced 4 events, 2 places, 1 repeat place and 2 distinct dates at A. |
| Edit, delete and restore | Moving the April A event to 2025 gave 3 events, 2 places, 0 repeats. Deleting the B event gave 2 events, 1 place, 1 recorded day. Restoring it returned 3 events, 2 places and 2 days. |
| Rendered lifecycle | In a clean journal the sequence first save → repeat save → move to another place → trash → restore produced visible pin counts **1, 1, 2, 1, 2**. Profile memory/place totals were **1/1, 2/1, 2/2, 1/1, 2/2**. The wash deepened on the second date and returned to single-record size at the original place after the move. Annual captions matched. |
| First save and subsequent changes | An empty classroom had no pins. Creating a record added one, undo returned the count to zero. Returning to Washington Square Park produced three sample records at one fixed anchor. |

## Bugs found, fixes and retests

| Reproduction | Fix | Retest |
| --- | --- | --- |
| Start annual playback, then return to Map. The hidden annual timer continued. | Stop annual playback when refreshing a nonannual view. | Timer cleared immediately. Play/pause, navigation and all six chapters passed. |
| The retained report year is absent from the current journal's available years. The dropdown showed 2026 while calculations still used the stale year. | Resolve the available year before computing records, dates and counters. Reset the cutoff when falling back. | Forced an unavailable year. The filter and dropdown both used 2026; cross-year exclusions still passed. |
| Two dates at one location have different recordings. Scrubbing to the later date selected the older attachment. | Timeline preview selects eligible media for the occurrence date. Place hover retains its own selection rule. | Compared the actual selected blob URL to the later recording. Consent, hover, mute, zoom and offline regression checks passed. |
| Sample palette counted identical ochre values separately as two records and one record because the hex strings used different letter cases. | Normalize the grouping key when calculating palette counts. Stored colors stay intact. | Personal statistics produced one ochre entry with count 3. Annual chapters use the same statistics function and passed replay regression. |
| README classroom script described the old three-event sample. | Updated the walkthrough and linked this report. | Compared the written counts to the fresh fixture. |

## Technical and deployment assessment

- **Runtime and assets.** No uncaught JavaScript errors in the instrumented regression runs. All 59 public cache entries had successful, nonempty responses. Entry-document script/style links resolved, all 38 bundled PNGs passed file verification, and both UI fonts had WOFF2 headers. A static check resolved 59 distinct literal action names to handlers. Dynamic routes were exercised separately. External documentation/credit destinations were outside the runtime link check.
- **Browsers and layouts.** Full regression in desktop Chrome/Chromium on Windows. Supplementary Edge tests included a cold restart, optional profile fields, avatar blob, calendar and covered collections. Layout checks covered 320–1440 CSS-pixel widths, portrait/landscape controls, long titles, and label-to-location selection. Both browsers use Chromium. Safari, Firefox, physical mobile devices, screen readers and live microphone quality remain unverified.
- **Persistence.** IndexedDB retained events and blobs on reload, offline reload and a cold restart at the same origin. The simulated previous sample upgrade preserved edits, deletions, privacy and private notes. Separate classroom/personal/sample keys and two-tab conflict handling passed. Device quotas, private browsing, a cleared browser profile or switching origins can affect availability.
- **GitHub Pages.** Ready for static hosting with relative paths. The app launched from a local file and from HTTP, and a local Pages-style repository subpath passed service-worker installation, offline reload and offline snapshot download. First load must populate the cache. A real GitHub deployment, production HTTPS microphone permission and target-device codecs remain to be checked. No runtime library, map API, framework or backend was added.
- **Changes made in this pass.** Functional fixes are confined to journal.js, script.js and views.js. Documentation changes are in README.md and this report. The tests used isolated data. No stylesheet, design asset or map drawing code changed.

## Submission priorities

1. **Rehearse once in the presentation browser.** Use Start in New York for the empty classroom map, the fictional Alex sample for collaboration, and 2026 for its annual replay. Existing local entries affect the classroom and sample totals.
2. **On the actual Pages URL**, verify one save/reload, a second offline visit, one microphone permission prompt and one PNG download. Use the same origin throughout. This is the remaining deployment acceptance step.
3. **For assessment**, identify the map as a bundled offline atlas and the social journal as a local simulation. If the rubric requires worldwide address lookup, real cross-device accounts or annual statistic drill-down, agree on scope before implementing or changing the approved interface.
