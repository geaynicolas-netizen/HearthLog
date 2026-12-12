# Hearthlog

A shared household database and dashboard (object types, classes and properties, like a small M-Files).

## Run it on Supabase

1. In Supabase, SQL Editor: run `supabase/schema.sql`, then `supabase/docs.sql`, `supabase/calendar.sql`, `supabase/phase2.sql` and `supabase/households.sql`, in this order. (An older setup can also run `supabase/cleanup.sql` once, to remove two unused leftovers.) Once `households.sql` has run, the first three files and `phase2.sql` refuse to run again, because they would undo the separation of households.
2. In Supabase, Authentication, URL Configuration: set **Site URL** to the address where Hearthlog is hosted (for example the GitHub Pages address) and add it under **Redirect URLs**.
3. Open `index.html` from that address and create an account. A new account chooses **Create a new household** (and becomes its admin) or **Ask to join an existing household** with the household's join code (and waits until an admin of that household gives them a role in Settings, Access).
4. Make yourself a system admin, once, in the SQL Editor (with your own email; never put it in a file in this repo):
   `insert into system_admins (user_id) select id from auth.users where email = '<your email>' on conflict do nothing;`
5. To bring data over from the claude.ai version: there, Settings, Backup, **Export**. Here, Settings, Backup, **Import an export file**.

## Households and admins

Every account belongs to one **household** and sees only that household's data: its structure, objects, people, calendar connection and files. This is enforced by the database's access rules, not only by the app.

- **Household admins** (role Admin in `members`) run their own household: structure, people and their roles, the household's name and its **join code** (Settings, Access; "New code" makes the old one stop working).
- **System admins** (table `system_admins`, added by hand in the SQL Editor only) manage households: they can see every household, its members and modules, and change which modules a household has (`household_modules`). They do not see what is inside a household.
- **Modules**: a household uses only the modules listed for it in `household_modules`. Contacts and Documentation (System modules) are always there. A new household starts with only those; the first household (everything that existed before `households.sql`) keeps every module.

`households.sql` moved everything that existed into the first household, "Our household" (rename it in Settings, Access). Run it after pushing the app that knows about households; then deploy the `gcal` function again (each household has its own Google Calendar connection).

## Where things are stored (phase 2)

- **Shared structure and objects**: in their own tables, one row per object type, class, property ... and one row per object (`objects`). Each row keeps the whole record in the column `data`; the main fields (title, ID, class, category, created) are shown as columns, so they can be read and filtered in Supabase's Table Editor. Filter `objects` by `collection` (knowledge, family, recipes, garage, avatars, fish, contacts).
- **Personal data** (each person's journey, notes, settings): in `docs`, one row per person and document. Only its owner can read it.
- **Attached files**: in Supabase Storage, private bucket `files`. A file opens through a link that works for one hour.
- **Backup**: Settings, Backup, **Export** saves everything to a file on your computer. Keep a copy somewhere safe. Supabase's free plan does not keep automatic backups.

Family members are Person objects with **Family member** ticked: tick it on any contact to show them on Fellowship. Run `supabase/family.sql` once after `phase2.sql` to move members from the old family list.

Recipes are Recipe objects, like every other object: their category, time, ingredients and method are properties of the Recipe class, so they show on the Metadata Card and in Knowledge. Run `supabase/recipes.sql` once after `phase2.sql` to move recipes from the old recipe list.

`phase2.sql` moves the data from `docs` into the tables once; the old `docs` rows stay as a safety copy and the app no longer writes them. Before `phase2.sql` has run, the app keeps using `docs` as in phase 1.

## Google Calendar

Each household shares one Google Calendar. An admin of the household connects it once; after that every signed-in device (the tablet too) shows it, and admins and editors can add events to it. The Google keys stay on the server (Supabase), never in a browser.

One-time setup:

1. **Supabase, SQL Editor**: run `supabase/calendar.sql`.
2. **Google Cloud Console** (console.cloud.google.com), with the Google account that owns the family calendar:
   - Create a project (any name, for example "Hearthlog").
   - APIs & Services, Library: enable **Google Calendar API**.
   - OAuth consent screen: User type **External**, app name "Hearthlog", your email. Under Test users, add the Google account you will connect. (In "Testing" mode Google asks to connect again every 7 days; press **Publish app** to avoid that. Google may show an "unverified app" warning for a family app: choose Advanced, continue.)
   - Credentials, Create credentials, **OAuth client ID**, type **Web application**. Under Authorized redirect URIs add
     `https://mbezgmuqkexiexjftenv.supabase.co/functions/v1/gcal`
     Copy the **Client ID** and **Client secret**.
3. **Supabase, Edge Functions**:
   - Secrets: add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` with the two values. (Never put them in this repo.)
   - Deploy a new function named **gcal** with the code from `supabase/functions/gcal/index.ts` (the dashboard editor works; or `supabase functions deploy gcal --no-verify-jwt`).
   - In the function's settings, switch **Verify JWT** (Enforce JWT verification) **off**. Google's return to the function carries no Hearthlog sign-in; the function checks the sign-in itself.
4. In Hearthlog, as an admin: Calendar, **Connect Google Calendar**, choose the family Google account, Allow. You come back to Hearthlog and the **Calendars** window opens. **Disconnect** is next to the status line.

### Several calendars (personal and household)

The connected Google account can show more than its own calendar:

- **Household calendar**: use the "Family" calendar of a Google family group, or create one in Google Calendar (Other calendars, +, Create new calendar, "Household") and share it with the other adult with "Make changes to events". No new Google account is needed.
- **Someone else's personal calendar**: they open their Google Calendar settings, choose their calendar, "Share with specific people", and add the connected account. "See all event details" shows their events; "See only free/busy" shows only "Busy" blocks (good for private calendars, since the tablet is seen by everyone).

Then in Hearthlog, Calendar, **Calendars** (admins): tick the calendars to show, write whose each one is (for example a name, or "Household"), and mark where new events go. Every device then shows them in their own colours, with buttons to show everyone or one calendar. When adding an event you can choose the calendar.

