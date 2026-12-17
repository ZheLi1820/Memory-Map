# Memory Map

Memory Map is a place-based journal for the TC5003 final project. Save a sentence, photograph, video, or recording at a geographic coordinate. In daylight, returning to a place grows a watercolor mark. In Star Chart, those same locations become white points connected by nearby straight lines. **Memory Map** is the team's working title.

## Run it

Open **index.html** in a current desktop browser. Keep the entire folder together. The downloaded site includes its map data, fonts, and icons and works without internet access.

For a stable local address and microphone permissions, you can also serve the folder with Python. From this folder, run the following command and open [the local website](http://localhost:8000/). Python is an optional file server. The website itself runs entirely in the browser.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

### Opening and city selection

Every launch starts with the grayscale world map and the original opening lines, “The world is full of places. Which ones are part of your story?” The two buttons lead to separate local journals.

- **Start in New York** goes straight to the daylight map centered on Manhattan. Once the map is visible, the chapter title **New York, Slowly Becoming Mine** appears over it. It stays until the presenter interacts. The first classroom visit starts with zero memories, so the audience can see the first saved location light up. Later visits reopen Manhattan with the classroom entries already saved. Reload the page and choose the demo again to replay the opening.
- **Choose my city** lets a new user enter their own city. For a returning user, this button reads **Open my map** and opens their saved personal journal. From the New York map, **Open my own map** also leads to the personal journal. The New York chapter title belongs to the classroom presentation.
- **Explore the sample journal** opens the separate, prefilled collaboration example with Alex, Sam, and Jordan. Saving a classroom memory leaves the personal journal and the collaboration example independent.

For a personal journal, only a display name and current city or region are required. Selecting an indexed place centers the camera there. An unrecognized region can still be saved as profile text. Use Places search or pan to set the map position. The first-memory prompt can be skipped.

Choose **Explore the sample journal** on the profile setup screen, or visit **People** inside a personal journal, to try collaboration. The fictional journal and the personal journal use separate IndexedDB records. Switching sample members is intentional. Everyone with access to this browser profile can inspect its local storage.

## A five-minute classroom demonstration

1. From the world opening, choose **Start in New York**. Let the chapter title appear over Manhattan, then search Places for **Washington Square Park**. Enter a sentence and save. Select the marker, choose **Add memory here**, and save another entry with a different occurrence date and emotion. The place now has one geographic anchor, two memories, and two recorded days.
2. Switch to **Star Chart**, expand or collapse the floating navigation dock, and scrub the map timeline. Apply an emotion filter, then clear it. The presentation changes while the stored coordinates stay fixed.
3. Open **People → Open collaboration sample → Enter as Alex**. A fresh sample starts with 12 memories at six New York places. **Our Map** initially contains five shared events with Sam. Open the fountain memory at Washington Square Park to see the common event and individual perspectives.
4. In the sample, add another memory at Washington Square Park. In **More options**, choose **Collaborators Only** and invite Sam. Switch to Sam using **Sample journal → Sam**, then open **People → Notifications** and accept. Our Map now includes the new event. Add a perspective and private note, then switch back to Alex to inspect the difference. Jordan can be used to demonstrate friend requests.
5. Open **Year in review**, choose **2026** in the sample journal, and step through its six chapters. Scrub the replay, compare visits, review the palette, and preview the map export. In **My profile**, select meaningful places and save a constellation emblem.

## Map controls

The daylight map and Star Chart fill the viewport. The left navigation dock expands to show labels. On a phone, **Browse** opens the dock; the magnifying glass opens search. The two top switches independently select the journal scope and the map presentation. The location button returns to the journal’s starting region; it works offline.

**Add memory** opens a floating editor. Expand it for writing or pick a visible point on the map while editing. The timeline button reveals or hides playback, date scrubbing, and Today. Collapsing a control keeps the current date, filters, map center, and draft.

## Website features

| Area | Where to use it |
| --- | --- |
| Map | Pan, zoom, search offline places, enter latitude and longitude, or choose a custom point. Keyboard arrows pan the map. Plus and minus zoom. Enter chooses the center. Close points group at low zoom. My Map / Our Map and Map / Star Chart are independent. |
| Create and manage | The floating editor expands for longer writing and preserves the draft. A location, occurrence date, and at least one text or media detail are required. Add a title, emotion, color, people, tags, milestone, collections, or capsule date. Edit, favorite, undo a save, delete, and restore from Recently Deleted for 30 days. |
| Color and motion | Record count sets pigment size. Distinct occurrence dates set saturation. Saved colors follow custom color, emotion, photo color, profile color, then the default. Editing the emotion palette affects future saves. Milestones have an interrupted ring and brief glint. Shared participants orbit a fixed anchor. Reduced-motion settings suppress continuous motion and allow manual replay steps. |
| Media and sound | Attach local photos, videos, music, and audio files, or record voice with microphone permission. Inspect and remove attachments before saving. Media details have native playback controls. The sound button enables previews on hover and on the timeline. Mute stops playback. |
| Browse and find | Map, Calendar, Timeline, Emotions, People, and Collections use the current filters. Combine title/text, place/city/country, inclusive dates, person, emotion, tag, collection, and shared member. Calendar dots and cards use occurrence dates. |
| Collections | Create a title, cover, and description. Include a memory in several collections. Open the dedicated map or list. Favorites and Milestones are automatic collections. In the sample, invite a friend to co-manage a collection. Each entry still has its own visibility checks. |
| Friends and Our Map | In the local sample, search members, request friendship, accept or decline, invite collaborators, contribute text/media, comment, react, and inspect relationship counts. Free-text people tags stay separate from invitations. An accepted shared event contributes one memory to the map. |
| Privacy | Memory, place, and map each have Only Me, Selected Friends, All Friends, and Collaborators Only settings. All applicable scopes must allow another member to read an event. Owners can edit, trash, and restore the base event. Participants can add common contributions and edit their own perspectives and notes. Private notes are omitted from other member views and exports. |
| Profile and review | My Journey, My Emotions, My Connections, and My History summarize personal and accepted shared records. The annual review includes return visits, same-place comparisons, month-by-month emotions, tied leaders, collaborators, a private future-self letter, and a downloadable map image. |
| Additional features | Set a future unlock date in the editor for a Time Capsule. Profile includes Memory Jar, Memory Postcard, Memory Book with browser print/PDF, Revisit Reminder, Map Snapshot, and a saved constellation emblem. Then & Now comparisons and A Letter to Myself are in the annual review. Anniversaries and due reminders appear in the open app. |

## How the JavaScript works

Follow one save through the project. **openEditor** creates a draft object. **saveEditor** validates the form and constructs a memory. **commit** stores the revised journal in one IndexedDB transaction. **refresh** updates the active view. **updateMarkers** groups eligible events by place and redraws their marks.

| Course concept | Example in this project |
| --- | --- |
| Variables | The camera holds latitude, longitude, and zoom. The historical cutoff holds a local calendar date. Both can change without rewriting a memory. |
| Arrays | Each journal has arrays of places, memories, and collections. Each memory has arrays of attachments, tags, and related people. |
| Objects | A place stores its ID, name, coordinates, city, and country. A memory points to that ID and stores its own date, content, and color. Two visits can reference one place. |
| Functions | **eligible** applies scope, visibility, filters, and date. **statistics** counts eligible events and distinct places or dates. **project** converts geographic coordinates to screen positions. |
| Loops | The atlas loops over geographic shapes and visible markers. The report groups records by occurrence month. A constellation loop connects nearby nodes while avoiding cycles. |
| Event handlers | Submitting the editor saves a memory. Dragging the time slider updates the cutoff. Clicking a marker opens its place list. A shared click handler routes labeled buttons to their actions. |
| Conditional logic | A photo-only memory can save with empty text. An unaccepted invitation cannot enter Our Map. Multiple entries on the same date grow the wash while leaving the count of distinct days unchanged. |

The app keeps its numeric and color rules in readable JavaScript and its type, spacing, and theme styles in CSS. Statistics are derived from the records. The sample fixture supplies input for the walkthrough and tests.

## Files

| File or directory | Responsibility |
| --- | --- |
| index.html | Opening screen, navigation, map, editor container, timeline, and dialogs |
| style.css | Celestial typography, daylight/night themes, responsive layout, masks, motion, and print styles |
| journal.js | State, persistence, shared form helpers, media handling, filters, and statistics |
| atlas.js | Offline place search, projection, drawing, gesture handling, markers, and constellation edges |
| script.js | Startup, navigation, profile setup, creation, detail panels, playback, and map timeline |
| views.js | Calendar, timeline cards, emotions, people, collections, profile, and annual report |
| social.js | Sample members, invitations, permissions, shared content, notes, requests, and notifications |
| keepsakes.js | Emblem tracing, emblem visibility, memory postcards, and printable memory books |
| sw.js | Caches public application assets for a subsequent offline visit to the hosted site |
| assets/ | Geographic data arrays, sample fixture, independent icon and watercolor masks, textures, bundled UI fonts, and font license |

The scripts use ordinary deferred script tags. The map is drawn locally. Photon is the only external place lookup and needs no API key, package installation, or build step.

## Geographic coverage and asset credits

- **Worldwide place search.** In **Places**, type at least three characters. Suggestions from Photon use the approximate map center to favor nearby places at city zoom. Include a city after a comma to search globally, for example **Musée d'Orsay, Paris**. Click a result to center the map and use the location in the editor. Coverage depends on indexed names. Offline results, coordinates and map picking remain available. **My Memories** searches stay on the device. [Photon public service](https://github.com/komoot/photon#demo-server)
- **Street maps outside New York.** On GitHub Pages or the local HTTP preview, country and city views (zoom 4 and above) request visible OpenStreetMap tiles. Searching for Spain opens an overview. Zoom in or select Madrid, Spain to see local streets. The night view dims these streets under the memory stars. New York keeps its bundled artwork. The opening, offline map, annual illustrations and exports use bundled geography. Opening the downloaded HTML directly also uses the bundled basemap. Searches and tile requests need no API key. Photon receives the query and optional location bias. The tile server receives the visible tile coordinates. Public services may be unavailable or rate-limited. Tiles use the browser's normal HTTP cache and are not downloaded in bulk. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/)

- **Global overview and place index.** Generalized country outlines and 7,342 populated-place records are bundled from Natural Earth. The search also recognizes saved places, a short New York landmark list, named Manhattan streets, and coordinate pairs. Coordinates and boundaries are approximate. [Natural Earth data](https://github.com/nvkelso/natural-earth-vector) · [Public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)
- **New York detail.** Borough outlines, surrounding county shorelines, and road centerlines provide the detailed Manhattan demonstration. Hudson County roads and generalized Brooklyn and Queens waterfront roads provide context on both sides of Manhattan. The additional waterfront lines are display geometry. Country data and city labels provide the overview elsewhere. Worldwide street addresses, routing, and a comprehensive point-of-interest database remain outside this offline edition. [NYC borough GeoJSON source](https://github.com/dwillis/nyc-maps/blob/master/boroughs.geojson) · [2024 Census road files](https://www2.census.gov/geo/tiger/TIGER2024/ROADS/) · [2023 Census cartographic boundaries](https://www2.census.gov/geo/tiger/GENZ2023/shp/)
- **Parks, water and road hierarchy.** The bundled `assets/nycDetails.js` contains simplified NYC Parks property polygons in the demo area, selected Manhattan inland water bodies, and Census primary and secondary road lines around New York Harbor. Named Manhattan avenues and major cross streets also receive a wider stroke. Park color is clipped to the shoreline. Small gardens and playgrounds share the park tint. This detail covers the New York demonstration area. [NYC Parks Properties](https://data.cityofnewyork.us/Recreation/Parks-Properties/enfh-gkve) · [Census primary and secondary roads](https://www2.census.gov/geo/tiger/TIGER2024/PRISECROADS/) · [Census area water](https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/)
- **How to read the two maps.** One memory makes a small, feathered wash. Recording another memory at the same place expands the footprint and adds overlapping pigment. Different recorded dates increase saturation. Both effects have upper limits so nearby places remain legible. The map, annual replay and map snapshots reuse the same three handoff masks. In Star Chart, quieter streets and riverbanks frame white stars at recorded places. The thin brighter lines join eligible places using the existing proximity rule. With no memories the chart shows geography alone.
- **Design assets.** The latest approved project handoff supplies 31 independent icon masks, three watercolor masks, a halo, a glint, and two grain textures. The site draws geography, markers, lines, and controls independently. The six approved motion references guided the timing and geometry.
- **Typography.** Source Sans 3 Regular and Bold are bundled with Adobe's SIL Open Font License in assets/fonts/LICENSE.md. Display headings request the approved Perpetua Titling MT from the viewer's device. The browser supplies its serif fallback where Perpetua is unavailable. Exact cross-device display typography would require a distributable webfont license. [Adobe Source Sans](https://github.com/adobe-fonts/source-sans)

## Reading your year

Choose **Year in review**, select a year, and use **Next** or **Previous** to move between the six chapters. The opening constellation and the first memory use the selected person's authorized records. The second chapter starts with a gray atlas. Play the recorded dates, pause, or drag the date control backward to remove later memories from the picture. Each date updates the watercolor, places, counts and memory captions together. With reduced motion enabled, **Step replay** advances one recorded date at a time. The last chapter saves a private letter for that person and year and offers the annual map export preview.

The profile's emotion distribution counts explicit emotion labels. Its separate watercolor palette shows saved memory colors and their counts, including custom colors. **Add media** in the editor opens the device's file picker. Each chosen attachment appears in the preview with its filename and a removal control.

## Storage, scope, and limitations

Personal entries, uploads, saved emblems, letters, and sample edits stay in this browser for this site address. Opening the downloaded file, using localhost, and using GitHub Pages can each give you a separate journal. Clearing browser data removes that browser's journal. The app saves events and attachments together and checks for conflicting writes from another tab. A failed save leaves the draft on screen. Drafts last for the open editing session.

The collaboration experience is a **local simulation using fictional members**. Switching actors demonstrates visibility rules and ownership. Actual authentication, remote invitations, cross-device synchronization, server-enforced private notes, and secure shared storage remain future service work. A future networked version must enforce those rules before sending data to a client. Time capsules use the device clock. Reminders run while the journal is open. Media capacity and playable formats depend on browser storage and codec support.

Layout and animation values follow the approved direction using the handoff's proposed starting parameters. Geography, density, viewport, and reduced-motion preference affect the result. Revisit counts use distinct recorded dates. Country and city counts use known place metadata. A point with unknown city information adds a place without inventing a city.

## Verification

See the [final submission QA report](FINAL_QA_REPORT.md) for the feature checklist, verified fixes, approved local-only scope and deployment limits.

Browser checks exercised the normal interface in Chromium at desktop and phone viewport sizes. They covered onboarding, text-only and media-only saves, voice recording using a test microphone, photo-color extraction, draft expansion, storage across reloads, filters and cutoff dates, save/undo, historical date and place edits, 30-day recovery expiry, conflicting tab saves, annual scrubbing, emblem saving, postcard PNG download, shared collection editing, actor switching, invitations, and deny-by-scope visibility. The 2-, 5-, and 10-member orbit checks verified the satellite cap and overflow label. The local-file launch and a hosted offline reload both passed. The browser made zero external runtime requests in the scripted walkthroughs.

In the expanded fictional sample, Alex has **12 memories at 6 New York places across 12 dates**, with 5 places recorded on multiple dates. Our Map has 5 shared events. The October 12, 2026 cutoff includes 9 events, and the joy filter includes 3. Washington Square Park has 3 memories. Trace a constellation from up to 6 distinct locations. The sample adds its new events once when opened, retaining earlier edits, private notes, deletions and sharing preferences. These baseline counts apply to a fresh sample. Personal and classroom journals have separate storage keys.

The floating layout was checked in Chromium from 320 × 568 to 1440 × 900, including tablet and landscape sizes. The map canvas retained the full viewport when the navigation and editor opened. Checks also covered location reset, day/night transitions, accessible entry to the phone search, and PNG export from both a local file and an offline cached project subpath.

### Final acceptance pass

The final checks ran against the function requirements and handoff acceptance checklist in isolated Chromium profiles. The fixtures and test recordings were kept separate from the user's journals.

| Area | Observed result |
| --- | --- |
| Onboarding, map and sound | Choosing Paris, the New York classroom entry, coordinate search, keyboard panning, zoom, day/night anchor alignment, filtering and both timelines worked. Audio stayed silent before consent. Hover started playback after consent, leaving the point stopped the preview, and zoom stayed silent. |
| Creation and memory management | Text, photo-only, audio-only and video-only saves worked. Tests covered photo color, a virtual microphone recording, draft expansion, historical date and place edits, favorites, undo, trash, restore and 30-day expiry. Media blobs remained available after reload. Save and Cancel remained reachable with More options expanded on the phone viewport. A portrait overlap between map controls and the editor header was corrected. Zoom, Close and Save passed hit tests in 16 viewport, editor and timeline combinations. |
| Collaboration and access | Accepted and declined friend requests, memory and collection invitations, shared contributions, comments and reactions were exercised. Actor switching kept Alex's note private. Tightening a location permission blocked Sam's access to the event. |
| Browsing and profile | Calendar, timeline, emotions, people, collections, profile and annual pages fit widths from 320 to 1440 CSS pixels. Filters intersected across date, place, emotion, tag, person and collection. Saved colors survived an emotion palette edit. |
| Annual chapters and keepsakes | Checked all six chapters, twelve-date playback, reverse scrubbing, pause/resume, reduced-motion stepping, same-place photo comparison, private letter saving, five-point emblem generation, postcard and map PNG downloads, book preview, jar, anniversary and revisit reminders. |
| Upgrade and offline storage | A simulated older sample retained edited text, prior deletions, privacy settings, private notes and its letter through upgrade. Reopening it did not add the new events twice or resurrect subsequently deleted events. Two-tab write conflicts were detected. Cache refresh and offline reload retained saved memories. A local repository-subpath server also passed offline PNG export. |

Physical devices, assistive technology, Safari, Firefox, real microphone quality and the operating system print dialog remain unverified. The repository-subpath check used a local HTTP server. A live GitHub Pages deployment was outside this pass.

## Publish on GitHub Pages

1. Put the **contents** of this website folder in the root of the team's repository, or put them together inside its docs folder. Keep index.html at the top of the chosen publishing folder.
2. Commit and push the files. Open **Settings → Pages → Build and deployment** in GitHub.
3. Choose **Deploy from a branch**, select the branch, choose **/(root)** or **/docs**, and save.
4. Open the published HTTPS address. Test a personal save, reload, then try the sample and microphone permission. All asset paths are relative, including under a repository subpath.

After the hosted site's first successful cache installation, the application can reload offline. Reload the same preview address while online to pick up edited files. The service worker revalidates application files with the server and caches successful responses for offline use. Updating the preview preserves the journal in IndexedDB. When adding or removing distributed files, update the public file list and cache version in sw.js. An existing tab running the earlier cache-first worker may need one additional reload after the new worker activates. [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)


