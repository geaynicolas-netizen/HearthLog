# Hearthlog

Hearthlog is a shared household database and dashboard for one family (2 adults, 2 kids). It is built like a small M-Files: everything is an object with a class, and the class decides which properties the object has. Each family member uses it on their own phone and computer, signed in with their own profile (own account). A shared household tablet is only an idea for now: if one is added, it would get a "Household" account of its own (and maybe later a quick "who's using it" switch with a PIN).

It started as a single-file claude.ai artifact (`index.html`, about 7,000 lines, plain HTML/CSS/JS, no framework). It is now being moved to **Supabase (Postgres)**, hosted on **GitHub Pages** from this repo. Keep the artifact version working until the Supabase version is ready; the family switches over only then.

## Terms (use them exactly)

- **mdc**: the Metadata Card, the dialog that opens when an object is edited or created. Never call it "edit dialog".
- **OT**: object type. Every class belongs to exactly one OT.
- **Class**: decides which properties an object has. Every class has an OT and a workflow.
- **Property**: a field. It shows on an mdc **only** if it is linked to the object's class (`class_properties`). An unlinked property never appears.
- **Module**: a profession (Cooking, Fishing, Documentation, School, Contacts ...). A class can belong to a module.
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
- Required professions: **Contacts** and **Documentation** exist in every household, are listed first, show a small white lock, and cannot be deleted.
- System properties on every object: Title, Date created, Date modified, GUID, ID, Created by. There is no Status property and no Owner property ("Created by" is the owner).

## Design

- Never use fully black text.
- Calm pastel look: rounded cards, light borders, soft shadows. Buttons are pastel; icons are the hand-drawn grey style with a small cloud and sparkles.
- Units are metric. Dates and times follow the user's locale (Finland).
- Touch first: tap targets of at least about 40 px, because of phones (and a possible tablet). Anything shown on hover must also work on tap.
- "Calendar" means Google Calendar.

## How the Supabase version runs (phase 1)

- `index.html` is the same file as the claude.ai artifact. Its first script loads `supabase-adapter.js` only when it is not running inside claude.ai.
- `supabase-adapter.js` provides the claude.ai calls the app expects (`claude.use('db')`, `use('user')`, `use('downloads')`) on top of Supabase: email and password sign-in, roles in `members`, and the app's documents in the `docs` table (one row per path, live updates). New people wait as "pending" until an admin gives them a role.
- Google Calendar: `use('gcal')` talks to the edge function `supabase/functions/gcal` (one household Google account, connected by an admin; tokens and the chosen calendars in table `gcal_connection`, which only the function can read). The admin picks which of that account's calendars to show (Calendar, Calendars): each has a label (whose it is), a colour, and one is the default for new events; free/busy-only calendars show as "Busy". It accepts the same `callTool('Google Calendar', 'list_events' | 'create_event', ...)` input as the claude.ai connector. Setup steps are in README.md.
- Not available outside claude.ai yet: Google Drive and the Claude features (`use('mcp')`, `use('sample')` return nothing).
- Data was moved with Settings, Backup: Export (in the artifact) and Import (in the Supabase version, admins only). The import swaps the old account id for the new one.
- Phase 2: move from `docs` to the relational tables in `schema.sql`.

## Data model (Supabase)

See `supabase/schema.sql`. In short:

- Structure: `object_types`, `classes`, `properties`, `class_properties` (with `required` and `hidden` per class), `value_lists`, `value_list_items`, `workflows`, `nacls`, `modules`, `categories`.
- Objects: `objects` (`num` is the ID), `property_values` (one JSON value per object and property), `files` (contents in Supabase Storage).
- People: `members` with role `admin`, `editor` or `viewer`. The first user to sign in becomes admin.
- Personal data (Journey, notes, page assets, settings): `user_docs`, one row per user and document; only its owner can read it.
- Access: everyone signed in reads; admins change structure; admins and editors change objects.

## Pages (for orientation)

- **Fellowship**: household overview with family members.
- **Journey**: Daily/Weekly/Monthly/Yearly entries (stored as Periodic Task objects with an Interval), To-Do entries (To-Do objects with Due date and Done), notes (Note class) and shopping lists (Shopping list class, Items checklist).
- **Calendar**: Google Calendar month/week/day view; side boxes for upcoming events, birthdays (next 5, contacts with the birthday toggle on, no duplicates) and sports events.
- **Knowledge**: category tree of objects. To-Do and Periodic Task objects are not shown here.
- **Professions**: one page per profession (Cooking, Fishing, Engineering, Documentation, Contacts, School, Pokédex ...).
- **Settings**: Household, Units, Professions, Page Assets, Database (Structure, Classes, Properties, Value lists, Workflows, Modules, NACLs, All objects), Backup, Access.

## Working here

- Test changes in a browser before calling them done (Playwright is fine). Check the console for errors.
- Keep changes small and explain them in plain language; the owner is not a developer.
- Do not commit secrets. The Supabase anon key may be in the app; the service_role key and the database password must never be in the repo.
