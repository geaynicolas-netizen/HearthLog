# Hearthlog

Hearthlog is a shared household database and dashboard, built for one family (2 adults, 2 kids) first. It is meant to serve **several households** later (each with its own data, kept apart by the database), possibly public, with households paying per module. It is built like a small M-Files: everything is an object with a class, and the class decides which properties the object has. Each family member uses it on their own phone and computer, signed in with their own profile (own account). A shared household tablet is only an idea for now: if one is added, it would get a "Household" account of its own (and maybe later a quick "who's using it" switch with a PIN).

It started as a single-file claude.ai artifact (plain HTML/CSS/JS, no framework). It now runs on **Supabase (Postgres)**, hosted on **GitHub Pages** from this repo, and is split into several files (see "Files" below). The claude.ai artifact is frozen: it cannot run the split files and is no longer updated.

## Files

- `admin.html`: the system admin page (households, their people and modules, and, in its left menu, Structure, Page Assets and Modules: the shared structure, look and module editor); standalone, it uses `supabase-adapter.js` for sign-in.
- `index.html`: a small shell. It loads `supabase-adapter.js`, then fetches the parts fresh (so no device keeps stale copies after an update) and starts them.
- `css/app.css`: all styling. (A few small style additions still live in the code, next to what they style.)
- `html/pages.html`: the page layout: menu, pages, dialogs.
- `js/*.js`: the code, one file per area (`core`, `structure`, `mdc`, `knowledge`, `calendar`, `fellowship`, `journey`, `sharing`, one per profession ...). They are **one program**: `index.html` joins them in the order of its `CODE` list and runs them together, so they share all names, exactly as when they were one file. Keep that order; a new file must be added to `CODE`. In the browser's developer tools the code shows as `hearthlog.js`, with a `// ===== js/<file>.js =====` line where each file starts.
- `modules/<key>/`: one folder per module. `module.json` says what it is: `key`, `name`, `focus`, `system`, `class` (the class whose objects count as skill: person, recipe, fish, document) and `match` (old profession names it stands for, used once for professions saved before modules existed). `module.js` draws the page and calls `registerModule(key, {mount(host, profession)})`. A profession stores its module in `module`; `js/modules.js` holds the register. A new module is a new folder plus its line in `CODE` in `index.html`. A module can add the properties and value lists its classes need (`STRUCT_HOOKS`, `BUILTIN_PROPS`) and redraw when objects change (`refresh` in `registerModule`), and keep their own data in the database once it is ready (`DB_HOOKS.push((db, user) => ...)`). For now modules still use the base app's shared names; the next step is a small fixed set of functions they may use, so they can be added or removed without touching anything else.
- Test locally through a small web server (for example `python3 -m http.server`), not by opening the file: the parts are fetched.

## Terms (use them exactly)

- **mdc**: the Metadata Card, the dialog that opens when an object is edited or created. Never call it "edit dialog".
- **OT**: object type. Every class belongs to exactly one OT.
- **Class**: decides which properties an object has. Every class has an OT and a workflow.
- **Property**: a field. It shows on an mdc **only** if it is linked to the object's class (`class_properties`). An unlinked property never appears.
- **Module**: one profession page (Cooking, Fishing, School, Contacts, Documentation ...). **A profession = a module.** Each module lives in its own folder `modules/<key>/` and must stay self-contained: the base app never refers to a module by name. A class can belong to a module. The aim is that households can later buy modules one by one.
- **System module**: a module the base app needs (Contacts, Documentation). It is in every profile, is tagged "System module", shows a small white lock, and cannot be removed or changed to another module.
- **Professions**: just "professions". There is no primary or secondary profession.
- **ID**: the 5-digit running number of an object, shown as `00001`. OTs, classes and properties have their own running IDs (1, 2, 3 ...). IDs are never reused.
- **GUID**: always the 8-4-4-4-12 form. The GUID is internal; show the ID to people, and the GUID only in a tooltip or in system properties.

## Rules

- **Never create anything unless Save or Create is pressed.** A new object is a draft until then; Cancel leaves nothing behind.
- Every remove or delete asks for confirmation in a proper in-app prompt (no browser `confirm()` or `alert()`).
- Object data lives only in the database. No object data is kept in the browser.
- Never overwrite the shared structure before it has loaded. (A past bug wiped the user's property links this way; see `dbPush` and the `gotS` guard.)
- No one-time migrations that rely on browser flags to decide what to delete or reset. They re-ran on other devices and destroyed data.
- No sample or example data anywhere: no sample events, recipes, fish, professions or contacts.
- Built-ins cannot be removed: the Document OT and class, Note, Shopping list, Task OT with Periodic Task and To-Do, and the properties the app needs (Interval, Done, Items, Due date, Birthday ...). Remove buttons for them are disabled with a tooltip saying why.
- System modules (**Contacts**, **Documentation**) exist in every profile, are listed first, and cannot be deleted. Which modules are System modules is set in their `module.json` (`"system": true`).
- System properties on every object: Title, Date created, Date modified, GUID, ID, Created by. There is no Status property and no Owner property ("Created by" is the owner).

## Design

- Never use fully black text.
- Calm pastel look: rounded cards, light borders, soft shadows. Buttons are pastel; icons are the hand-drawn grey style with a small cloud and sparkles.
- Units are metric. Dates and times follow the user's locale (Finland).
- Touch first: tap targets of at least about 40 px, because of phones (and a possible tablet). Anything shown on hover must also work on tap.
- "Calendar" means Google Calendar.

## How the Supabase version runs (phase 1)

- `index.html` loads `supabase-adapter.js` first (only when it is not running inside claude.ai).
- `supabase-adapter.js` provides the claude.ai calls the app expects (`claude.use('db')`, `use('user')`, `use('downloads')`) on top of Supabase: email and password sign-in, roles in `members`, and the app's documents in the `docs` table (one row per path, live updates). `index.html` starts the app only once sign-in is done (`window.HEARTHLOG_READY`).
- Households (`supabase/households.sql`): every account belongs to exactly one household and sees only its data. A new account chooses "Create a new household" (becomes its admin; `create_household`) or "Ask to join an existing household" with the household's join code (`request_join`; waits as "pending" until an admin of that household gives a role). The adapter sends `household_id` with every write and exposes the household as `window.HEARTHLOG_HOUSEHOLD` ({id, name, code, modules, systemAdmin}). When another account signs in on the same browser, the local `hearthbook-` copies are removed first, so nothing of one household leaks into another.
- Two kinds of admin: **household admins** (role admin in `members`) run their household; **system admins** (table `system_admins`, added only by hand in the SQL Editor, never from the app) manage households and their modules (`household_modules`) but cannot read what is inside a household. The system admin page is `admin.html` (separate from the app, not part of Settings): it sets `window.HEARTHLOG_ADMIN`, so the adapter lets only system admins in and needs no household; it lists households, people (emails via `admin_member_emails()` in `supabase/admin.sql`) and modules (read from index.html's CODE list and each module.json). A system admin without a household who opens index.html is sent to admin.html.
- Google Calendar: `use('gcal')` talks to the edge function `supabase/functions/gcal` (one Google account per household, connected by one of its admins; tokens and the chosen calendars in table `gcal_connection`, one row per household, which only the function can read). The admin picks which of that account's calendars to show (Calendar, Calendars): each has a label (whose it is), a colour, and one is the default for new events; free/busy-only calendars show as "Busy". It accepts the same `callTool('Google Calendar', 'list_events' | 'create_event', ...)` input as the claude.ai connector. Setup steps are in README.md.
- Each person can also show their own Google Calendar (only to them): `use('gcal').myConnect()`, keys in table `gcal_personal` (only the function reads it; `supabase/personal-calendar.sql`). The function's `list` returns household events and the person's own (`mine: true`). An admin can make their own Google account the household's (`useMine`). A Google key is revoked only when no other connection uses it.
- Invite by email: Settings, Household, Family members, **Invite Family Member** (admins). `use('invite').send(email)` calls the edge function `supabase/functions/invite`, which checks the caller is a household admin and sends Supabase's "Invite user" email with `household_name`, `household_code` and `invited_by` in the user's metadata (template in README). The invited person lands on a "Join <household>" screen in the adapter (choose a password, then `request_join` with that code; pending until an admin gives a role).
- Sign-in: email and password, or **Continue with Google** (Supabase Auth Google provider, its own Google Cloud project with only email/profile; see README).
- Google Drive and the Claude features (chat, recipe finder, icon and background generation) were removed. `use('mcp')` and `use('sample')` return nothing outside claude.ai.
- Files: `use('assets')` stores attached files in Supabase Storage (private bucket `files`, phase 2 only). Their link is `sbfile:<path>`; the app asks `assets.resolve()` for a one-hour link when a file is opened or previewed.
- Data was moved with Settings, Backup: Export (in the artifact) and Import (in the Supabase version, admins only). The import swaps the old account id for the new one.
- Phase 2 (`supabase/phase2.sql`, done): structure and objects are one row each in their own tables. The app still reads and writes whole documents; `supabase-adapter.js` turns them into rows and writes only the rows that changed since what the device last knew, so people editing different objects no longer overwrite each other. Personal data stays in `docs`. Before phase2.sql has run, the adapter uses `docs`.

## Data model (Supabase)

See `supabase/phase2.sql` (structure and objects). `schema.sql` holds only `members` and the role helpers; `cleanup.sql` removes leftovers of the first setup. In short:

- Every row keeps the app's whole record in `data` (jsonb); main fields are generated columns (`name`, `num`, `title`, `class`, `category`, `created`, `created_by`) for reading in the Table Editor. Never write those columns; write `data`.
- Structure: `object_types`, `classes`, `properties`, `value_lists`, `workflows`, `nacls`, `db_icons` (one row per entry, `sort` = position in the app's list). Knowledge categories: `categories`.
- Objects: `objects`, key (`collection`, `grp`, `id`). `collection` is the app list (knowledge, avatars, garage, fish, contacts); `grp` is the profession for fish and contacts. `num` is the ID. `knowledge` is the main list: every object made through a class (Person, Document, Note, To-Do, Recipe ...).
- Recipes are Recipe objects (in `knowledge`); their fields are properties of the Recipe class (Recipe category, Total time, Difficulty, Kid friendly, Servings, Ingredients, Method), made by the Cooking module (`STRUCT_HOOKS`, `BUILTIN_PROPS`). `supabase/recipes.sql` moved the old list; the old `recipes` rows stay as a safety copy and are not read. The week plans and shopping ticks belong to the household (document `objects/kitchen`, kept as the `collections` row's `extra`; admins and editors change it, live for everyone); each person's favorites (the heart on a recipe; the Favorites filter) are theirs (`data/users/<id>/kitchen-saved` in `docs`). Nothing is kept in the browser: an older browser copy (`hearthbook-kitchen-v1`) is added once to what the database lacks (never replacing anything) and removed after it is saved.
- Family members are Person objects with **Family member** = yes (in `knowledge`); "Role in household" (a choice from the value list "Household role": Parent, Child, Guest) and "Notes" are properties of Person, the avatar colour is kept on the object (`data.fam`). There is no separate family list any more (`supabase/family.sql` moved the old one; the old `family` rows stay as a safety copy and are not read).
- `collections`: one row per document that exists, plus values that are not lists (the next object ID, `numSeq`).
- People: `members` with role `admin`, `editor`, `viewer` or `pending`, and their `household_id`. Households: `households` (name, join code).
- Personal data (Journey, notes, page assets, settings) and each person's own calendar boxes: `docs` (`data/users/<id>/...`, `calendars/<id>`); only the owner reads them.
- Access: everyone in a household reads its data; its admins change structure; its admins and editors change objects. Every shared table has `household_id` (filled by the database, part of the key: built-in classes and properties have the same GUID in every household). Never re-run schema.sql, docs.sql or phase2.sql after households.sql (they stop by themselves).
- Shared structure (`supabase/shared-structure.sql`): the structure tables' rows are kept under one fixed id (`hl_shared()`, a hidden households row with `shared_structure` true) that every household reads; only system admins write them, from admin.html, **Structure** (`index.html?structure` in a frame, "structure mode": the adapter reads and writes nothing but the structure). Each household's old structure rows stay as a safety copy and are not read. Households have no Settings, Database; their admins keep All objects and Backup. `canStruct()` (js/core.js) says whether this screen may change the structure. A class's Knowledge category is the household's own (`K.clsCats`, `clsCat(k)`); a class's `module` is a module key. NACLs name roles only. The look (icons and colours) is shared too: the document `structure/look` (only the `collections` row's `extra` under the shared id), read by everyone, written only by system admins (admin page, Page Assets: Icons, Colours; `lookPush`/`lookListen` in js/sharing.js). Households' Page Assets keeps Background only (still personal). Modules' name, focus, icon and page background are shared the same way: `structure/modules` ({mods: {key: {...}}, locked: [keys]}, `MODDEF`, `MODLOCK`; a module the system admin locks there is gone from every household: `moduleAllowed` is false and Settings, Professions leaves it out; `applyModDefs` in js/modules.js, `modsPush`/`modsListen` in js/sharing.js), edited on the admin page, Modules (Settings, Professions in structure mode); households' Settings, Professions keeps only the on/off switches.
- Modules per household: `household_modules`. System modules are always allowed; `moduleAllowed(key)` in `js/modules.js` decides what the app offers. The household's admins change it for their own household (`supabase/household-modules.sql`; the switch in Settings, Professions calls `use('user').setModule(key, on)`; locking asks first). The admin page's Households shows each household's modules as a read-only list (Module, Active); system admins only lock a module for everyone (Modules). Other members' switches only show or hide an allowed module for themselves.

## Pages (for orientation)

- **Fellowship**: household overview with family members.
- **Journey**: Daily/Weekly/Monthly/Yearly entries (stored as Periodic Task objects with an Interval), To-Do entries (To-Do objects with Due date and Done), notes (Note class) and shopping lists (Shopping list class, Items checklist).
- **Calendar**: Google Calendar month/week/day view; side boxes for upcoming events, birthdays (next 5, contacts with the birthday toggle on, no duplicates) and sports events.
- **Knowledge**: category tree of objects. To-Do and Periodic Task objects are not shown here.
- **Professions**: one page per profession, each showing its module (Cooking, Fishing, Vehicles, Banking, Health, Documentation, Contacts, School ...).
- **Settings**: Household, Units, Professions, Page Assets, Database (Structure, Classes, Properties, Value lists, Workflows, Modules, NACLs; only before the structure is shared, otherwise on the system admin side), All objects, Backup, Access.

## Working here

- Test changes in a browser before calling them done (Playwright is fine). Check the console for errors.
- Keep changes small and explain them in plain language; the owner is not a developer.
- Do not commit secrets. The Supabase anon key may be in the app; the service_role key and the database password must never be in the repo.
