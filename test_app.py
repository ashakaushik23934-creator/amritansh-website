"""Tests for the backend. Run:  python -m unittest -v   (inside the backend folder)"""
import json
import sqlite3
import tempfile
from contextlib import closing
import unittest
from pathlib import Path
from unittest import mock
from urllib import error as urlerror

import app as backend

KEY = "sk-ant-test-key-1234567890"


def make(env_extra=None, claude=None):
    tmp = tempfile.mkdtemp()
    env = {"DB_PATH": str(Path(tmp) / "t.db"), **(env_extra or {})}
    cfg = backend.Config(env)
    return backend.create_app(cfg, claude_fn=claude), cfg


class Base(unittest.TestCase):
    env = {}
    claude = None

    def setUp(self):
        self.app, self.cfg = make(self.env, self.claude)
        self.c = self.app.test_client()

    def post(self, url, body, **kw):
        return self.c.post(url, json=body, **kw)


class PublicApi(Base):
    def test_health_profile_skills_sports(self):
        r = self.c.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json["status"], "ok")
        self.assertFalse(r.json["ai_enabled"])
        p = self.c.get("/api/profile").json
        self.assertEqual(p["name"], "Amritansh Kaushik")
        self.assertNotIn("age", p)
        self.assertEqual(p["experience"][0]["company"], "The Algohype")
        self.assertEqual(p["experience"][0]["duration_months"], 3)
        s = self.c.get("/api/skills").json
        self.assertEqual(s["total"], 26)
        self.assertEqual(len(self.c.get("/api/sports").json["sports"]), 2)
        self.assertEqual(r.headers["Cache-Control"], "no-store")


class Static(Base):
    def test_home_and_headers(self):
        r = self.c.get("/")
        self.assertEqual(r.status_code, 200)
        self.assertIn(b"Amritansh Kaushik", r.data)
        self.assertNotIn(b"Age 18", r.data)
        self.assertIn(b'id="visitors"', r.data)
        self.assertIn(b'id="contact"', r.data)
        self.assertIn(b"Algohype", r.data)
        self.assertEqual(r.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(r.headers["X-Frame-Options"], "DENY")
        self.assertIn("script-src 'self'", r.headers["Content-Security-Policy"])
        r.close()
        for f in ("style.css", "script.js"):
            r = self.c.get("/" + f)
            self.assertEqual(r.status_code, 200)
            r.close()

    def test_nothing_private_is_served(self):
        for path in ("/.env", "/app.py", "/data/profile.json", "/../app.py", "/%2e%2e/app.py",
                     "/..%2fapp.py", "/data/t.db", "/.git/config", "/nope.html", "/site/../app.py"):
            r = self.c.get(path)
            self.assertEqual(r.status_code, 404, path)
            r.close()

    def test_ai_endpoint_points_to_backend(self):
        r = self.c.get("/script.js")
        self.assertIn(b"AI_ENDPOINT = '/api/chat'", r.data)
        r.close()


class Contact(Base):
    good = {"name": "Riya", "email": "riya@example.com", "message": "Nice website!"}

    def rows(self):
        with closing(sqlite3.connect(self.cfg.db_path)) as db:
            return db.execute("SELECT name, email, message FROM messages").fetchall()

    def test_valid_is_stored(self):
        r = self.post("/api/contact", self.good)
        self.assertEqual(r.status_code, 201)
        self.assertEqual(self.rows(), [("Riya", "riya@example.com", "Nice website!")])

    def test_invalid(self):
        r = self.post("/api/contact", {"name": "", "email": "bad", "message": "hi"})
        self.assertEqual(r.status_code, 422)
        self.assertEqual(set(r.json["fields"]), {"name", "email", "message"})
        r = self.post("/api/contact", {**self.good, "message": "x" * 2001})
        self.assertEqual(r.status_code, 422)
        self.assertEqual(self.rows(), [])

    def test_honeypot_not_stored(self):
        r = self.post("/api/contact", {**self.good, "website": "http://spam"})
        self.assertEqual(r.status_code, 201)
        self.assertEqual(self.rows(), [])

    def test_content_type_and_bad_json(self):
        self.assertEqual(self.c.post("/api/contact", data="x=1").status_code, 415)
        r = self.c.post("/api/contact", data="{oops", content_type="application/json")
        self.assertEqual(r.status_code, 400)
        r = self.c.post("/api/contact", data="[1]", content_type="application/json")
        self.assertEqual(r.status_code, 400)

    def test_too_large_body(self):
        r = self.c.post("/api/contact", data="x" * 20000, content_type="application/json")
        self.assertEqual(r.status_code, 413)

    def test_rate_limit(self):
        for _ in range(5):
            self.assertEqual(self.post("/api/contact", self.good).status_code, 201)
        r = self.post("/api/contact", self.good)
        self.assertEqual(r.status_code, 429)
        self.assertIn("Retry-After", r.headers)


class VisitorBook(Base):
    def sign(self, **kw):
        return self.post("/api/visitors", {"name": "Riya", "city": "Delhi", "message": "Great work", **kw})

    def test_empty_book(self):
        d = self.c.get("/api/visitors").json
        self.assertEqual((d["visits"], d["today"], d["signed"], d["visitors"]), (0, 0, 0, []))

    def test_sign_and_list_newest_first(self):
        self.assertEqual(self.sign().status_code, 201)
        self.assertEqual(self.sign(name="Karan", city="", message="").status_code, 201)
        d = self.c.get("/api/visitors").json
        self.assertEqual(d["signed"], 2)
        self.assertEqual([v["name"] for v in d["visitors"]], ["Karan", "Riya"])
        self.assertEqual(set(d["visitors"][0]), {"id", "name", "city", "message", "created_at"})

    def test_paging(self):
        app, _ = make({"SIGN_PER_HOUR": "100"})
        c = app.test_client()
        for i in range(5):
            c.post("/api/visitors", json={"name": f"V{i}"})
        d = c.get("/api/visitors?limit=2&offset=1").json
        self.assertEqual([v["name"] for v in d["visitors"]], ["V3", "V2"])
        self.assertEqual(d["signed"], 5)
        self.assertEqual(c.get("/api/visitors?limit=abc").status_code, 400)

    def test_validation(self):
        for body, field in (({"name": ""}, "name"), ({"name": "x" * 61}, "name"),
                            ({"name": "Bot www.spam.com"}, "name"),
                            ({"name": "A", "city": "y" * 41}, "city"),
                            ({"name": "A", "message": "z" * 201}, "message"),
                            ({"name": "A", "message": "visit https://spam.example"}, "message")):
            r = self.post("/api/visitors", body)
            self.assertEqual(r.status_code, 422, body)
            self.assertIn(field, r.json["fields"])
        self.assertEqual(self.c.get("/api/visitors").json["signed"], 0)

    def test_honeypot(self):
        self.assertEqual(self.sign(website="x").status_code, 201)
        self.assertEqual(self.c.get("/api/visitors").json["signed"], 0)

    def test_html_is_stored_as_text(self):
        self.sign(name="<script>alert(1)</script>")
        d = self.c.get("/api/visitors").json
        self.assertEqual(d["visitors"][0]["name"], "<script>alert(1)</script>")  # the page shows it with textContent

    def test_hindi_name_and_whitespace(self):
        self.sign(name="  अमित   कुमार ", city="गाज़ियाबाद")
        v = self.c.get("/api/visitors").json["visitors"][0]
        self.assertEqual((v["name"], v["city"]), ("अमित कुमार", "गाज़ियाबाद"))
        self.assertIn("अमित".encode(), self.c.get("/api/visitors").data)  # Hindi stays readable in JSON

    def test_sign_rate_limit(self):
        for _ in range(3):
            self.assertEqual(self.sign().status_code, 201)
        self.assertEqual(self.sign().status_code, 429)

    def test_invalid_entries_do_not_use_up_the_limit(self):
        for _ in range(6):
            self.assertEqual(self.post("/api/visitors", {"name": ""}).status_code, 422)
        self.assertEqual(self.sign().status_code, 201)

    def test_visit_counter(self):
        for _ in range(3):
            self.assertEqual(self.c.post("/api/visit").status_code, 201)
        d = self.c.get("/api/visitors").json
        self.assertEqual((d["visits"], d["today"]), (3, 3))
        with closing(sqlite3.connect(self.cfg.db_path)) as db:   # only a day and a number are stored
            cols = [r[1] for r in db.execute("PRAGMA table_info(visits)")]
        self.assertEqual(cols, ["day", "count"])

    def test_visit_rate_limit(self):
        app, _ = make({"VISIT_PER_HOUR": "2"})
        c = app.test_client()
        self.assertEqual([c.post("/api/visit").status_code for _ in range(3)], [201, 201, 429])

    def test_old_visits_count_in_total_not_today(self):
        with closing(sqlite3.connect(self.cfg.db_path)) as db:
            db.execute("INSERT INTO visits VALUES ('2020-01-01', 10)")
            db.commit()
        self.c.post("/api/visit")
        d = self.c.get("/api/visitors").json
        self.assertEqual((d["visits"], d["today"]), (11, 1))


class Admin(Base):
    env = {"ADMIN_TOKEN": "secret-token"}
    auth = {"Authorization": "Bearer secret-token"}

    def test_messages(self):
        self.post("/api/contact", {"name": "A", "email": "a@b.co", "message": "hello there"})
        self.assertEqual(self.c.get("/api/messages").status_code, 401)
        self.assertEqual(self.c.get("/api/messages", headers={"Authorization": "Bearer nope"}).status_code, 401)
        r = self.c.get("/api/messages", headers=self.auth)
        self.assertEqual((r.status_code, r.json["total"]), (200, 1))
        mid = r.json["messages"][0]["id"]
        self.assertEqual(self.c.delete(f"/api/messages/{mid}").status_code, 401)
        self.assertEqual(self.c.delete(f"/api/messages/{mid}", headers=self.auth).status_code, 200)
        self.assertEqual(self.c.delete(f"/api/messages/{mid}", headers=self.auth).status_code, 404)

    def test_delete_visitor(self):
        self.post("/api/visitors", {"name": "Spammer"})
        vid = self.c.get("/api/visitors").json["visitors"][0]["id"]
        self.assertEqual(self.c.delete(f"/api/visitors/{vid}").status_code, 401)
        self.assertEqual(self.c.delete(f"/api/visitors/{vid}", headers=self.auth).status_code, 200)
        self.assertEqual(self.c.get("/api/visitors").json["signed"], 0)
        self.assertEqual(self.c.delete(f"/api/visitors/{vid}", headers=self.auth).status_code, 404)


class AdminOff(Base):
    def test_disabled_without_token(self):
        self.assertEqual(self.c.get("/api/messages").status_code, 404)
        self.assertEqual(self.c.get("/api/messages", headers={"Authorization": "Bearer "}).status_code, 404)
        self.assertEqual(self.c.delete("/api/visitors/1", headers={"Authorization": "Bearer x"}).status_code, 404)


class Chat(Base):
    def test_not_configured(self):
        r = self.post("/api/chat", {"messages": [{"role": "user", "content": "hi"}]})
        self.assertEqual((r.status_code, r.json["error"]), (503, "ai_not_configured"))


class ChatWithFake(unittest.TestCase):
    def build(self, fn, env=None):
        app, cfg = make(env, fn)
        return app.test_client(), app

    def test_reply_action_and_hindi(self):
        seen = {}

        def fake(messages):
            seen["m"] = messages
            return '{"reply": "जी सर, यह रही इंटर्नशिप।", "action": "experience"}'
        c, app = self.build(fake)
        r = c.post("/api/chat", json={"messages": [{"role": "user", "content": "उनका अनुभव बताओ"}]})
        self.assertEqual(r.json, {"reply": "जी सर, यह रही इंटर्नशिप।", "action": "experience"})
        self.assertEqual(seen["m"][0]["content"], "उनका अनुभव बताओ")
        self.assertTrue(c.get("/api/health").json["ai_enabled"])

    def test_fenced_garbage_and_unknown_action(self):
        outs = iter(['```json\n{"reply":"ok","action":"skills"}\n```', "just words", '{"reply":"x","action":"rm -rf"}'])
        c, _ = self.build(lambda m: next(outs))
        body = {"messages": [{"role": "user", "content": "hi"}]}
        self.assertEqual(c.post("/api/chat", json=body).json, {"reply": "ok", "action": "skills"})
        self.assertEqual(c.post("/api/chat", json=body).json, {"reply": "just words", "action": "none"})
        self.assertEqual(c.post("/api/chat", json=body).json, {"reply": "x", "action": "none"})

    def test_history_is_cleaned(self):
        seen = {}
        c, _ = self.build(lambda m: seen.setdefault("m", m) and '{"reply":"a","action":"none"}')
        msgs = [{"role": "assistant", "content": "welcome"}] + [
            {"role": "user" if i % 2 == 0 else "assistant", "content": f"m{i}" + "x" * 600} for i in range(14)]
        msgs.append({"role": "system", "content": "evil"})
        c.post("/api/chat", json={"messages": msgs})
        m = seen["m"]
        self.assertLessEqual(len(m), 10)
        self.assertEqual((m[0]["role"], m[-1]["role"]), ("user", "user"))
        self.assertTrue(all(len(x["content"]) <= 500 for x in m))
        self.assertTrue(all(x["role"] in ("user", "assistant") for x in m))

    def test_errors(self):
        def boom(m):
            raise backend.AiError("http 500")
        c, _ = self.build(boom)
        r = c.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]})
        self.assertEqual((r.status_code, r.json["error"]), (502, "ai_unavailable"))
        self.assertEqual(c.post("/api/chat", json={"messages": []}).status_code, 400)
        self.assertEqual(c.post("/api/chat", json={"messages": "nope"}).status_code, 400)

    def test_rate_limit(self):
        c, _ = self.build(lambda m: '{"reply":"a","action":"none"}', {"CHAT_PER_MIN": "2"})
        body = {"messages": [{"role": "user", "content": "hi"}]}
        self.assertEqual([c.post("/api/chat", json=body).status_code for _ in range(3)], [200, 200, 429])

    def test_system_prompt(self):
        _, app = self.build(lambda m: "")
        sp = app.extensions["profile_backend"]["system_prompt"]
        for needle in ("contact form", "Devanagari", "Amritansh Kaushik", "Algohype", "3-month internship", "Skill BCA",
                       "Bareilly Mandal", "visitors", "age is not published"):
            self.assertIn(needle, sp)
        self.assertNotIn("18 years", sp)
        self.assertNotIn(KEY, sp)


class Claude(unittest.TestCase):
    def client(self):
        cfg = backend.Config({"ANTHROPIC_API_KEY": KEY, "MODEL": "claude-haiku-5-5"})
        return backend.make_claude_client(cfg, "SYSTEM PROMPT")

    def test_request_shape(self):
        class Res:
            def __enter__(s): return s
            def __exit__(s, *a): return False
            def read(s): return json.dumps({"content": [{"type": "text", "text": "hello"}]}).encode()
        with mock.patch.object(backend.urlrequest, "urlopen", return_value=Res()) as m:
            out = self.client()([{"role": "user", "content": "hi"}])
        self.assertEqual(out, "hello")
        req = m.call_args[0][0]
        self.assertEqual(req.full_url, "https://api.anthropic.com/v1/messages")
        self.assertEqual(req.get_header("X-api-key"), KEY)
        sent = json.loads(req.data)
        self.assertEqual((sent["model"], sent["system"]), ("claude-haiku-5-5", "SYSTEM PROMPT"))

    def test_errors_become_aierror_without_leaking_key(self):
        err = urlerror.HTTPError("u", 401, "bad", {}, None)
        with mock.patch.object(backend.urlrequest, "urlopen", side_effect=err):
            with self.assertRaises(backend.AiError) as cm:
                self.client()([{"role": "user", "content": "hi"}])
        self.assertNotIn(KEY, str(cm.exception))
        with mock.patch.object(backend.urlrequest, "urlopen", side_effect=urlerror.URLError("down")):
            with self.assertRaises(backend.AiError):
                self.client()([{"role": "user", "content": "hi"}])

    def test_key_never_in_responses(self):
        app, _ = make({"ANTHROPIC_API_KEY": KEY})
        c = app.test_client()
        for url in ("/api/health", "/api/profile", "/", "/script.js", "/api/visitors"):
            r = c.get(url)
            self.assertNotIn(KEY.encode(), r.data, url)
            self.assertNotIn(KEY, str(dict(r.headers)), url)
            r.close()


class Cors(Base):
    env = {"ALLOWED_ORIGINS": "https://amritansh.example"}

    def test_allowed_origin(self):
        r = self.c.get("/api/health", headers={"Origin": "https://amritansh.example"})
        self.assertEqual(r.headers["Access-Control-Allow-Origin"], "https://amritansh.example")
        r = self.c.options("/api/visitors", headers={"Origin": "https://amritansh.example"})
        self.assertEqual(r.status_code, 204)

    def test_other_origin_blocked(self):
        r = self.c.get("/api/health", headers={"Origin": "https://evil.example"})
        self.assertNotIn("Access-Control-Allow-Origin", r.headers)
        for url, body in (("/api/visitors", {"name": "x"}), ("/api/visit", {}), ("/api/contact", {})):
            r = self.post(url, body, headers={"Origin": "https://evil.example"})
            self.assertEqual(r.status_code, 403, url)
        self.assertEqual(self.c.options("/api/chat", headers={"Origin": "https://evil.example"}).status_code, 403)
        self.assertEqual(self.c.get("/api/visitors").json["signed"], 0)

    def test_same_site_post_ok(self):
        r = self.post("/api/visitors", {"name": "x"}, headers={"Origin": "http://localhost"})
        self.assertEqual(r.status_code, 201)


class Notifications(unittest.TestCase):
    def build(self, env=None):
        sent = []
        app, cfg = make(env, None)
        app = backend.create_app(cfg, notify_fn=lambda title, text: sent.append((title, text)))
        return app.test_client(), sent

    def test_visit_alert_is_throttled(self):
        c, sent = self.build({"NOTIFY_VISIT_GAP_MIN": "10"})
        for _ in range(3):
            c.post("/api/visit")
        self.assertEqual(len(sent), 1)
        self.assertEqual(sent[0][0], "Website opened")
        self.assertIn("Visits today: 1", sent[0][1])

    def test_visit_alert_can_be_switched_off(self):
        c, sent = self.build({"NOTIFY_VISITS": "0"})
        c.post("/api/visit")
        c.post("/api/visitors", json={"name": "Riya", "city": "Delhi", "message": "hi"})
        self.assertEqual([t for t, _ in sent], ["Visitor book signed"])
        self.assertEqual(sent[0][1], "Riya from Delhi: hi")

    def test_contact_alert_has_no_email_address(self):
        c, sent = self.build()
        c.post("/api/contact", json={"name": "Riya", "email": "riya@example.com", "message": "Need a video editor"})
        title, text = sent[-1]
        self.assertEqual(title, "New contact message")
        self.assertIn("Riya: Need a video editor", text)
        self.assertNotIn("riya@example.com", text)

    def test_no_alert_for_rejected_or_bot_entries(self):
        c, sent = self.build({"NOTIFY_VISITS": "0"})
        c.post("/api/visitors", json={"name": ""})
        c.post("/api/visitors", json={"name": "bot", "website": "x"})
        c.post("/api/contact", json={"name": "bot", "email": "a@b.co", "message": "hello", "website": "x"})
        self.assertEqual(sent, [])

    def test_health_reports_alerts(self):
        c, _ = self.build()
        self.assertTrue(c.get("/api/health").json["notifications"])
        app, _ = make()
        self.assertFalse(app.test_client().get("/api/health").json["notifications"])

    def test_ntfy_request(self):
        cfg = backend.Config({"NTFY_TOPIC": "secret-topic-123"})
        notify = backend.make_notifier(cfg)
        done = []
        class Res:
            def close(s): done.append(1)
        with mock.patch.object(backend.urlrequest, "urlopen", return_value=Res()) as m, \
             mock.patch.object(backend.threading, "Thread", side_effect=lambda target, args, daemon: mock.Mock(start=lambda: target(*args))):
            notify("Website opened", "Someone opened your website.")
        req = m.call_args[0][0]
        self.assertEqual(req.full_url, "https://ntfy.sh/secret-topic-123")
        self.assertEqual(req.data, b"Someone opened your website.")
        self.assertEqual(req.get_header("Title"), "Website opened")

    def test_failures_never_raise(self):
        notify = backend.make_notifier(backend.Config({"NTFY_TOPIC": "t"}))
        with mock.patch.object(backend.urlrequest, "urlopen", side_effect=OSError("down")), \
             mock.patch.object(backend.threading, "Thread", side_effect=lambda target, args, daemon: mock.Mock(start=lambda: target(*args))):
            notify("a", "b")

    def test_not_configured_is_none(self):
        self.assertIsNone(backend.make_notifier(backend.Config({})))
        self.assertIsNone(backend.make_notifier(backend.Config({"SMTP_HOST": "smtp.example.com"})))  # no recipient


class Dotenv(unittest.TestCase):
    def test_load(self):
        import os
        tmp = Path(tempfile.mkdtemp()) / ".env"
        tmp.write_text('# c\nFOO_TEST_X="abc"\nEMPTY=\nBAD LINE\n', encoding="utf-8")
        os.environ.pop("FOO_TEST_X", None)
        backend.load_dotenv(tmp)
        self.assertEqual(os.environ["FOO_TEST_X"], "abc")
        os.environ.pop("FOO_TEST_X")


if __name__ == "__main__":
    unittest.main()
