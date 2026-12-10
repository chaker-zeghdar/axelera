"""Live check through the public website: signs in a throw-away user with a Supabase session
cookie, calls https://axelera.online/api/worker/*, then deletes the user.
    uv run python scripts/e2e_site.py <file with NEXT_PUBLIC_SUPABASE_ANON_KEY=...> photo.jpg
"""
import base64, hashlib, json, re, secrets, sys, time
import httpx
sys.path.insert(0, ".")
from app.config import get_settings
s = get_settings(); URL, SVC = s.supabase_url, s.supabase_service_role_key.get_secret_value()
desk = dict(l.split("=", 1) for l in open(sys.argv[1]).read().splitlines() if "=" in l)
PUB = desk["NEXT_PUBLIC_SUPABASE_ANON_KEY"].strip()
ref = re.match(r"https://([a-z0-9]+)\.", URL).group(1)
SITE = "https://axelera.online"
admin = {"apikey": SVC, "Authorization": f"Bearer {SVC}"}
photo = open(sys.argv[2], "rb").read(); h = hashlib.sha256(photo).hexdigest()
c = httpx.Client(timeout=120)
email, pw = f"e2e-{secrets.token_hex(4)}@axelera.test", secrets.token_urlsafe(16)
uid = c.post(f"{URL}/auth/v1/admin/users", headers=admin, json={"email": email, "password": pw, "email_confirm": True}).json()["id"]
try:
    session = c.post(f"{URL}/auth/v1/token?grant_type=password", headers={"apikey": PUB}, json={"email": email, "password": pw}).json()
    user = {"apikey": PUB, "Authorization": f"Bearer {session['access_token']}"}
    # @supabase/ssr cookie: "base64-" + base64url(JSON session), split in chunks of 3180
    val = "base64-" + base64.urlsafe_b64encode(json.dumps(session).encode()).decode().rstrip("=")
    name = f"sb-{ref}-auth-token"
    chunks = [val[i:i + 3180] for i in range(0, len(val), 3180)]
    cookies = {name: val} if len(chunks) == 1 else {f"{name}.{i}": ch for i, ch in enumerate(chunks)}
    site = httpx.Client(timeout=120, cookies=cookies, follow_redirects=False)
    r = site.get(f"{SITE}/app"); print("GET /app signed in:", r.status_code, r.headers.get("location", ""))
    path = f"{uid}/{h}.jpg"
    print("upload:", c.post(f"{URL}/storage/v1/object/search-uploads/{path}", headers={**user, "Content-Type": "image/jpeg"}, content=photo).status_code)
    sid = c.post(f"{URL}/rest/v1/searches", headers={**user, "Prefer": "return=representation"},
                 json={"user_id": uid, "image_hash": h, "image_path": path, "source_filter": "all"}).json()[0]["id"]
    t0 = time.time(); r = site.post(f"{SITE}/api/worker/search", json={"search_id": sid})
    print("site /api/worker/search:", r.status_code, r.text[:100])
    for _ in range(30):
        st = c.get(f"{URL}/rest/v1/searches?id=eq.{sid}&select=status,error", headers=user).json()[0]
        if st["status"] in ("done", "failed"): break
        time.sleep(1)
    n = len(c.get(f"{URL}/rest/v1/search_results?search_id=eq.{sid}&select=rank", headers=user).json())
    print("search:", st, f"{n} results after {time.time()-t0:.1f}s")
    r = site.post(f"{SITE}/api/worker/stores", json={"search_id": sid, "country": "dz"}); print("site /stores:", r.status_code, len(r.json()) if r.status_code == 200 else r.text[:120])
    r = site.post(f"{SITE}/api/worker/suppliers", json={"search_id": sid, "sites": ["1688", "alibaba", "aliexpress"]}); print("site /suppliers:", r.status_code, len(r.json()) if r.status_code == 200 else r.text[:120])
    r = httpx.post(f"{SITE}/api/worker/search", json={"search_id": sid}); print("signed out:", r.status_code, r.text[:90])
    r = site.get(f"{SITE}/app/search/{sid}"); print("GET /app/search/<id> page:", r.status_code)
finally:
    c.delete(f"{URL}/storage/v1/object/search-uploads/{uid}/{h}.jpg", headers=admin)
    print("cleanup: delete test user", c.delete(f"{URL}/auth/v1/admin/users/{uid}", headers=admin).status_code)
