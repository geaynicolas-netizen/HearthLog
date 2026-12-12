# Hearthlog

A shared household database and dashboard (object types, classes and properties, like a small M-Files).

## Run it on Supabase

1. In Supabase, SQL Editor: run `supabase/schema.sql`, then `supabase/docs.sql`, `supabase/calendar.sql`, `supabase/phase2.sql`, `supabase/households.sql` and `supabase/shared-structure.sql`, in this order. (An older setup can also run `supabase/cleanup.sql` once, to remove two unused leftovers.) Once `households.sql` has run, the first three files and `phase2.sql` refuse to run again, because they would undo the separation of households.
2. In Supabase, Authentication, URL Configuration: set **Site URL** to the address where Hearthlog is hosted (for example the GitHub Pages address) and add it under **Redirect URLs**.
3. Open `index.html` from that address and create an account. A new account chooses **Create a new household** (and becomes its admin) or **Ask to join an existing household** with the household's join code (and waits until an admin of that household gives them a role in Settings, Access).
4. Make yourself a system admin, once, in the SQL Editor (with your own email; never put it in a file in this repo):
   `insert into system_admins (user_id) select id from auth.users where email = '<your email>' on conflict do nothing;`
5. To bring data over from the claude.ai version: there, Settings, Backup, **Export**. Here, Settings, Backup, **Import an export file**.

## Households and admins

Every account belongs to one **household** and sees only that household's data: its objects, people, calendar connection and files. The **structure** (object types, classes, properties, value lists, workflows, NACLs) is one shared set that every household uses. This is enforced by the database's access rules, not only by the app.

- **Household admins** (role Admin in `members`) run their own household: All objects, Backup, people and their roles, the household's name and its **join code** (Settings, Access; "New code" makes the old one stop working).
- **System admins** (table `system_admins`, added by hand in the SQL Editor only) manage households: they can see every household, its members and modules, and change which modules a household has (`household_modules`). They do not see what is inside a household.
- **System admin page**: `admin.html` (for example `https://songlessnic.github.io/HearthLog/admin.html`). Sign in with the system admin account: it lists every household with its people (name, email, role) and its modules, which you turn on or off; you can also rename a household. A system admin account that belongs to no household is sent there automatically when it opens Hearthlog. Run `supabase/admin.sql` once (after `households.sql`) so the page can show email addresses. If Google sign-in is used on that page, add the `admin.html` address under Supabase, Authentication, URL Configuration, **Redirect URLs** (or `https://songlessnic.github.io/HearthLog/**` for every page).
- **Shared structure**: `supabase/shared-structure.sql` (run once, after `households.sql`) copies the first household's structure into one shared set and lets only system admins change it: on the system admin page, **Structure** in its left menu (it shows `index.html?structure`, which shows only the structure editor and no household's objects). Households no longer see Settings, Database. Which Knowledge category a class's objects are shown in stays each household's own. A class belongs to a module (cooking, fishing ...), the same in every household. NACLs name roles only. **Modules** (admin page, Modules): each module's name, focus, icon and page background are set there and are the same for every household; in Settings, Professions people only switch the allowed modules on or off. A system admin can also **lock** a module there: it then disappears from Hearthlog for every household and cannot be turned on (System modules cannot be locked). The **look** (icons and colours) is shared the same way: one set for everyone, changed on the system admin page, **Page Assets** (Icons, Colours); it starts as the first household's admins' choice. Each person still picks their own background. After an update that adds a module or built-in properties, open Database once so they are saved.
- **Modules**: a household uses only the modules listed for it in `household_modules`. Contacts and Documentation (System modules) are always there. A new household starts with only those; the first household (everything that existed before `households.sql`) keeps every module. A household's own admins turn modules on or off for their household with the switches in Settings, Professions (after `supabase/household-modules.sql` has run). The admin page's Households list shows, per household, which modules are active; there it is read only. Other members switch only the modules that are on, for themselves.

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


### Your own calendar (each person)

Next to the household calendar, everyone can see their own Google Calendar. Calendar, **Show my Google Calendar**: Google suggests the account you signed in with; press Allow. Your own calendars then show only to you, on top of the household calendar; a calendar that is also a household calendar shows once. **Hide my calendar** stops it (nothing is deleted in Google).

- Setup: run `supabase/personal-calendar.sql` once (after `households.sql`), then deploy the `gcal` function again. It uses the same Google Cloud project and keys as the household calendar.
- While that Google Cloud project is in "Testing" mode, add every person's Google account under OAuth consent screen, **Test users** (up to 100). Before households outside the family use it, Google has to review the app (calendar access is a "sensitive" permission): it asks for the privacy page and a short video.
- **Admins**: if your own Google account should also be the household calendar, press **Use my Google account for the household**, then tick in **Calendars** which of your calendars everyone sees. The others stay only yours.

## Invite family members

In Settings, Household, Family members, an admin presses **Invite Family Member** and types an email address. Hearthlog emails that person a link and the household's join code. The link signs them in; they choose a password and press **Join**, and their request waits in Settings, Access until an admin gives them a role. (Someone who already has an account just gets told the join code.)

One-time setup:

1. **Supabase, Edge Functions**: deploy a new function named **invite** with the code from `supabase/functions/invite/index.ts` (the dashboard editor works; or `supabase functions deploy invite --no-verify-jwt`). In its settings, switch **Verify JWT** **off**, like gcal: the function checks the sign-in itself and lets only household admins in. It needs no secrets.
2. **Supabase, Authentication, Email Templates, Invite user**: Subject `You're invited to {{ .Data.household_name }} on Hearthlog`, and as the message:

   ```html
   <h2>Join {{ .Data.household_name }} on Hearthlog</h2>
   <p>{{ .Data.invited_by }} invited you to join the household on Hearthlog, the family's shared notes, calendar and lists.</p>
   <p><a href="{{ .ConfirmationURL }}">Accept the invitation</a></p>
   <p>The household's join code is <strong>{{ .Data.household_code }}</strong>, if you are asked for it.</p>
   ```
3. **Supabase, Authentication, URL Configuration**: the Hearthlog address must be under **Redirect URLs** (it already is if email sign-in works).

Supabase's built-in email sends only a few emails per hour. That is enough for a family; for more, set up your own email server under Authentication, SMTP Settings.

## Sign in with Google

The sign-in screen has **Continue with Google** next to email and password. A new Google account then chooses to create or join a household, like any new account. An existing account with the same email is linked to it automatically, so it keeps its household and role.

One-time setup (use a **separate** Google Cloud project from the calendar one: plain sign-in only asks for name and email, so it can be opened to everyone without Google's review):

1. **Google Cloud Console**: create a project (for example "Hearthlog sign-in"). OAuth consent screen: User type **External**, app name "Hearthlog", your email, the privacy page address (`.../privacy.html`); scopes: only email, profile and openid. Press **Publish app**.
2. Credentials, Create credentials, **OAuth client ID**, type **Web application**. Under Authorized redirect URIs add
   `https://mbezgmuqkexiexjftenv.supabase.co/auth/v1/callback`
   Copy the **Client ID** and **Client secret**.
3. **Supabase, Authentication, Sign In / Providers, Google**: switch it on and paste the two values (they stay in Supabase, never in this repo). Save.
4. **Supabase, Authentication, URL Configuration**: the Hearthlog address must be under **Redirect URLs** (it already is if email sign-in works).
