# Amritansh Kaushik: website backend (Python)

One small Flask app that serves the website and gives it an API.

| What | Where |
|---|---|
| Website (HTML, CSS, JS) | `site/` |
| Server and API | `app.py` |
| Facts used by the API and the AI assistant | `data/profile.json` |
| Database (visitor book, visit counter, contact messages) | `data/messages.db`, created on first run |
| Admin page (messages and visitor book) | `site/admin.html`, open `/admin.html` |
| Tests | `test_app.py` |

## Run it on your computer

```
pip install -r requirements.txt
python app.py          # on Windows: py app.py
```

Open http://127.0.0.1:8000. The visitor book, the page-visit counter and the built-in assistant commands work straight away.

## Settings

Copy `.env.example` to `.env` and fill in only what you need. Never share or upload `.env`.

| Setting | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Switches on the Claude assistant. Create the key in the Anthropic Console and set a monthly spend limit there first. The key stays on the server and never reaches the website. |
| `ADMIN_TOKEN` | A long random password. Needed to delete visitor-book entries and to read contact messages. Make one with `python -c "import secrets; print(secrets.token_urlsafe(32))"`. |
| `TRUST_PROXY=1` | Set this on Render, Railway, nginx and similar, so each visitor's real address is used for the spam limits. |
| `ALLOWED_ORIGINS` | Only if the website is hosted on a different address than this server. |
| `SIGN_PER_HOUR`, `VISIT_PER_HOUR`, `CHAT_PER_MIN`, `CONTACT_PER_HOUR` | Spam limits per visitor address. |
| `NTFY_TOPIC`, `SMTP_*`, `NOTIFY_*` | Alerts to you, see the section below |
| `UTC_OFFSET_MIN` | Decides what "Today" means in the visitor stats. 330 is India time. |

## Alerts: get notified when someone opens your site

The server can alert you when (a) someone opens the website, (b) someone signs the visitor book, (c) someone sends a contact message. Choose one or both in `.env`:

**Phone push (free, easiest):**
1. Install the **ntfy** app on your phone.
2. Pick a long random topic name, for example `amritansh-k8s2n7x4q9v1z`. The name acts like a password: anyone who knows it can read your alerts.
3. In the app, subscribe to that topic. In `.env` write `NTFY_TOPIC=amritansh-k8s2n7x4q9v1z`.

**Email:** fill `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `NOTIFY_EMAIL_TO`. For Gmail use `smtp.gmail.com`, port 587 and an App Password (not your normal password).

Details:
* "Website opened" alerts are limited to one per 10 minutes (`NOTIFY_VISIT_GAP_MIN`). Set `NOTIFY_VISITS=0` to be alerted only for messages and signatures.
* Alerts carry only the visitor's name, city and the first words of a message. They never carry an email address, IP address or browser details. Read the full contact message on `/admin.html`.
* Alerts work only while the server is running online. On your own computer they work only while `python app.py` is running.
* Alerts through ntfy.sh pass through that service. Self-hosting is possible with `NTFY_SERVER`.

## Contact form and admin page

The site has a contact form (name, email, message). Messages are stored in the database and shown only to you. Open `https://YOUR-SITE/admin.html`, enter `ADMIN_TOKEN`, and you can read messages with the sender's email and delete messages or visitor-book entries.

## Visitor book

Visitors type a name (city and message are optional). The list at the bottom of the page shows who signed and when, newest first, with the number of page visits, visits today and signatures.

* **Page visits** is a plain number per day. The server does not store addresses or browser details, and a browser is counted once per session.
* **Signed** entries are public. The form warns visitors not to write phone numbers or emails. Links in a name, city or message are rejected.
* A visitor can only see who chose to sign. The site cannot name people who just opened the page.

Delete a bad entry (use the id shown by `GET /api/visitors`):

```
curl -X DELETE http://127.0.0.1:8000/api/visitors/3 -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## API

| Method and path | Purpose |
|---|---|
| `GET /api/health` | Server status and whether the AI is on |
| `GET /api/profile`, `/api/skills`, `/api/sports` | Data from `data/profile.json` |
| `POST /api/visit` | Adds one page visit |
| `GET /api/visitors?limit=12&offset=0` | Counts and the list of signed visitors |
| `POST /api/visitors` | Sign the book. JSON: `name`, optional `city`, `message` |
| `DELETE /api/visitors/<id>` | Admin only |
| `POST /api/chat` | The assistant. JSON: `{"messages":[{"role":"user","content":"..."}]}` |
| `POST /api/contact` | Stores a contact message (name, email, message). Used by the contact form |
| `GET /api/messages`, `DELETE /api/messages/<id>` | Admin only |

```
curl -X POST http://127.0.0.1:8000/api/visitors -H "Content-Type: application/json" \
     -d '{"name":"Riya","city":"Delhi","message":"Nice site"}'
curl http://127.0.0.1:8000/api/visitors
```

Errors are JSON like `{"error":"validation_failed","message":"...","fields":{...}}`.

## Updating the website

Edit the files in `site/` and refresh the browser. For facts the assistant uses (skills, internship, sports), also edit `data/profile.json` and restart the server.

## Put it online

1. Use a host that runs Python: Render, Railway, PythonAnywhere or your own server.
2. Install with `pip install -r requirements.txt gunicorn` and start with `gunicorn wsgi:app` (on Windows use `waitress`: `waitress-serve wsgi:app`).
3. Add the settings above as environment variables on the host, with `TRUST_PROXY=1`.
4. The database is a file. Choose a host with a persistent disk, or set `DB_PATH` to a folder that survives restarts, and back up `data/messages.db` now and then. On free hosts whose disk is wiped on restart, the visitor book will reset.
5. Run one server process (or one worker): the spam limits are kept in memory.

### Ready-made deploy files (not tested from here)

* `render.yaml`: on Render choose New, Blueprint, pick your GitHub repo. It asks for `ADMIN_TOKEN`, `NTFY_TOPIC`, `ANTHROPIC_API_KEY`. The free plan has no persistent disk, so the visitor book and messages reset whenever the service restarts. For permanent data use a paid disk or a hosted database.
* `Dockerfile`, Google Cloud Run: `gcloud run deploy amritansh-website --source . --region asia-south1 --allow-unauthenticated --set-env-vars TRUST_PROXY=1` then add secrets in the Cloud Run console. Needs a billing account. Cloud Run's disk is temporary too, so keep `--max-instances 1` and treat the data as resettable, or move the data to a database.
* `Procfile`: for Railway, Heroku and similar hosts.

After it is online, open Google Search Console, add the site URL, verify it, and use "Request indexing" so Google lists it.

## Check that it works

```
python -m unittest -v
```

## Safety notes

* Only `site/` is served. `.env`, `app.py`, `data/` and hidden files return 404.
* Page content is shown with `textContent`, so a visitor cannot inject HTML. The server also sends a strict Content-Security-Policy.
* If an API key ever appears in a chat, a screenshot or a website file, delete it in the Anthropic Console and create a new one.
* The visitor book and contact messages hold other people's names. Delete entries on request and do not share the database.
