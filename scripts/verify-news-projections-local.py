"""Exercise published news summaries against the local Astro dev server."""

import http.cookiejar
import json
import os
import re
import urllib.error
import urllib.parse
import urllib.request
import uuid
import xml.etree.ElementTree as ET


BASE = "http://127.0.0.1:4321"
CONTENT = "/_emdash/api/content/news"
TAG = "projection-" + uuid.uuid4().hex[:8]
COOKIE_JAR = http.cookiejar.CookieJar()
AUTH = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(COOKIE_JAR))
CREATED = []


def request(path, body=None, method=None, authenticated=False, edit_mode=False):
    headers = {
        "Origin": BASE,
        "X-EmDash-Request": "1",
        "Content-Type": "application/json",
    }
    if edit_mode:
        cookies = [f"{cookie.name}={cookie.value}" for cookie in COOKIE_JAR if authenticated]
        headers["Cookie"] = "; ".join([*cookies, "emdash-edit-mode=true"])
    req = urllib.request.Request(
        BASE + path, data=json.dumps(body).encode() if body is not None else None,
        headers=headers, method=method,
    )
    try:
        res = (AUTH.open if authenticated else urllib.request.urlopen)(req, timeout=40)
    except urllib.error.HTTPError as error:
        res = error
    with res:
        return res.status, res.headers, res.read().decode()


def write(path, body=None, method="POST"):
    status, _, encoded = request(path, body, method, authenticated=True)
    assert status in (200, 201), (path, status, encoded[:250])
    return json.loads(encoded)["data"]


def article(label):
    return {
        "title": f"{TAG} {label}",
        "description": f"Summary for {label}",
        "content": [{
            "_type": "block", "_key": "p1", "style": "normal", "markDefs": [],
            "children": [{"_type": "span", "_key": "s1", "text": f"{TAG} full text", "marks": []}],
        }],
        "category": "路线动态",
        "verification_status": "公司一手信息",
        "native_reviewed": True,
    }


def create(label, locale="zh"):
    slug = f"{TAG}-tir-{label}"
    item = write(CONTENT, {"slug": slug, "locale": locale, "status": "draft", "data": article(label)})["item"]
    path = f"{CONTENT}/{item['id']}"
    CREATED.append(path)
    return path, slug


def assert_page(path, present=(), absent=(), **mode):
    status, headers, body = request(path, **mode)
    assert status == 200, (path, status, body[:200])
    for value in present:
        assert value in body, (path, "missing", value)
    for value in absent:
        assert value not in body, (path, "unexpected", value)
    return headers, body


setup_token = os.getenv("HPF_CMS_SETUP_TOKEN")
setup = "/_emdash/api/setup/dev-bypass"
if setup_token:
    setup += "?" + urllib.parse.urlencode({"setup_token": setup_token})
assert request(setup, authenticated=True)[0] == 200
try:
    current, current_slug = create("current")
    related, related_slug = create("related")
    scheduled, scheduled_slug = create("scheduled")
    removed, removed_slug = create("removed")
    english, english_slug = create("english", "en")
    _, draft_slug = create("draft")

    same_date = {"publishedAt": "2026-01-01T00:00:00Z"}
    for path in (current, related, removed, english):
        write(f"{path}/publish", same_date)
    write(f"{scheduled}/schedule", {"scheduledAt": "2099-01-01T00:00:00.000Z"})
    write(removed, method="DELETE")
    CREATED.remove(removed)
    write(related, {"data": article("working")}, "PUT")

    missing = [english_slug, scheduled_slug, removed_slug, draft_slug, f"{TAG} working"]
    detail = f"/zh/news/{current_slug}/"
    _, public_article = assert_page(detail, [related_slug, f"{TAG} related", f"{TAG} full text"], missing)
    related_links = re.findall(r'class="related-card[^"]*"[^>]+href="/zh/news/([^"/]+)/"', public_article)
    assert related_slug in related_links and current_slug not in related_links, related_links

    for mode in ({"edit_mode": True}, {"authenticated": True}):
        assert_page(detail, [f"{TAG} related"], missing, **mode)
    assert_page(detail + "?_preview=invalid", [f"{TAG} related"], missing)
    edit_headers, _ = assert_page(
        detail, [f"{TAG} working"], [f"{TAG} related"], authenticated=True, edit_mode=True,
    )
    assert "no-store" in edit_headers["Cache-Control"]

    preview = write(f"{related}/preview-url", {})["url"]
    preview_url = urllib.parse.urlsplit(preview)
    preview_headers, _ = assert_page(
        f"{preview_url.path}?{preview_url.query}", [f"{TAG} working"], [f"{TAG} related"],
    )
    assert "no-store" in preview_headers["Cache-Control"]

    for mode in ({}, {"authenticated": True, "edit_mode": True}):
        _, rss = assert_page("/zh/rss.xml", [current_slug, related_slug, f"{TAG} related"], missing, **mode)
        relative_order = [
            item.findtext("title") for item in ET.fromstring(rss).findall("./channel/item")
            if (item.findtext("title") or "").startswith(TAG)
        ]
        assert relative_order == [f"{TAG} related", f"{TAG} current"], relative_order
        assert_page("/llms.txt", [related_slug, english_slug, f"{TAG} related"], missing[1:], **mode)
    assert_page("/rss.xml", [english_slug], [related_slug])

    write(f"{related}/unpublish", {})
    assert_page(detail, absent=[related_slug, *missing])
    assert_page("/zh/rss.xml", absent=[related_slug, *missing])
    assert_page("/llms.txt", absent=[related_slug, *missing[1:]])
finally:
    for path in CREATED:
        status, _, _ = request(path, method="DELETE", authenticated=True)
        assert status in (200, 404), (path, status)

print("通过相关推荐、RSS 和 llms 发布状态、语言、排序、匿名、登录编辑与授权预览回归。")
