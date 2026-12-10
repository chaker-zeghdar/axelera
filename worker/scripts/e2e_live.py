"""Usage (on a machine with the worker's .env, worker running):
    SUPABASE_PUBLISHABLE_KEY=... WORKER_URL=http://127.0.0.1:8000 uv run python -m scripts.e2e_live photo.jpg

Live end-to-end check of the worker, the way the dashboard uses it. Creates a throw-away user,
runs a photo search, stores, suppliers and details, then deletes the user."""
import hashlib
import os
import secrets
import sys
import time
import httpx
sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[1]))
from app.config import get_settings
s = get_settings()
URL, SVC = s.supabase_url, s.supabase_service_role_key.get_secret_value()
PUB = os.environ["SUPABASE_PUBLISHABLE_KEY"]  # the dashboard's public key
W, SECRET = os.environ.get("WORKER_URL", "http://127.0.0.1:8000"), s.worker_shared_secret.get_secret_value()
photo = open(sys.argv[1], "rb").read()
h = hashlib.sha256(photo).hexdigest()
admin = {"apikey": SVC, "Authorization": f"Bearer {SVC}"}
c = httpx.Client(timeout=320)
email, pw = f"e2e-{secrets.token_hex(4)}@axelera.test", secrets.token_urlsafe(16)
u = c.post(f"{URL}/auth/v1/admin/users", headers=admin, json={"email": email, "password": pw, "email_confirm": True}).json()
uid = u["id"]
try:
    tok = c.post(f"{URL}/auth/v1/token?grant_type=password", headers={"apikey": PUB},
                 json={"email": email, "password": pw}).json()["access_token"]
    user = {"apikey": PUB, "Authorization": f"Bearer {tok}"}
    w = {"Authorization": f"Bearer {tok}", "X-Worker-Secret": SECRET}
    path = f"{uid}/{h}.jpg"
    r = c.post(f"{URL}/storage/v1/object/search-uploads/{path}", headers={**user, "Content-Type": "image/jpeg"}, content=photo)
    print("upload (as the user, RLS):", r.status_code)

    def new_search():
        r = c.post(f"{URL}/rest/v1/searches", headers={**user, "Prefer": "return=representation"},
                   json={"user_id": uid, "image_hash": h, "image_path": path, "source_filter": "all"})
        return r.json()[0]["id"]

    def wait(sid):
        for _ in range(60):
            row = c.get(f"{URL}/rest/v1/searches?id=eq.{sid}&select=status,error", headers=user).json()[0]
            if row["status"] in ("done", "failed"):
                return row
            time.sleep(1)
        return row

    sid = new_search()
    t0 = time.time(); r = c.post(f"{W}/search", headers=w, json={"search_id": sid})
    print("POST /search:", r.status_code, r.json(), f"({(time.time()-t0)*1000:.0f} ms)")
    row = wait(sid); print("status:", row, f"after {time.time()-t0:.1f}s")
    res = c.get(f"{URL}/rest/v1/search_results?search_id=eq.{sid}&select=rank,score,item:items(source,author,text)&order=rank&limit=6",
                headers=user).json()
    for x in res:
        print(f"  #{x['rank']} {x['score']:.3f} {x['item']['source']:<6} {(x['item']['author'] or '')[:22]:<22} {(x['item']['text'] or '')[:50]!r}")

    sid2 = new_search(); t0 = time.time(); c.post(f"{W}/search", headers=w, json={"search_id": sid2})
    print("same photo again:", wait(sid2)["status"], f"in {time.time()-t0:.1f}s")

    t0 = time.time(); r = c.post(f"{W}/stores", headers=w, json={"search_id": sid, "country": "dz"})
    st = r.json(); print(f"POST /stores dz: {r.status_code}, {len(st) if isinstance(st, list) else st} rows in {time.time()-t0:.1f}s")
    for x in (st if isinstance(st, list) else [])[:4]:
        print(f"  {x['shop'][:20]:<20} {x['price_text'] or '-':<12} {(x['title'] or '')[:50]!r}")

    t0 = time.time(); r = c.post(f"{W}/suppliers", headers=w, json={"search_id": sid, "sites": ["1688", "alibaba", "aliexpress"]})
    of = r.json(); print(f"POST /suppliers: {r.status_code} in {time.time()-t0:.0f}s")
    if isinstance(of, list):
        for site in ("1688", "alibaba", "aliexpress"):
            rows = [o for o in of if o["site"] == site]
            print(f"  {site:<10} {len(rows):>2} offers, first: ${rows[0]['price_usd']} {(rows[0]['title'] or '')[:45]!r}" if rows else f"  {site}: none")
        first = next((o for o in of if o["site"] == "1688"), of[0] if of else None)
        if first:
            t0 = time.time(); r = c.post(f"{W}/supplier-details", headers=w, json={"product_url": first["product_url"]})
            d = r.json(); print(f"POST /supplier-details: {r.status_code} in {time.time()-t0:.0f}s:",
                                 {k: d.get(k) for k in ("title", "moq", "unit", "price_tiers")} if r.status_code == 200 else d)
    else:
        print(" ", of)
    t0 = time.time(); r = c.post(f"{W}/suppliers", headers=w, json={"search_id": sid, "sites": ["1688", "alibaba", "aliexpress"]})
    print(f"suppliers again (cache): {r.status_code} {len(r.json())} rows in {time.time()-t0:.1f}s")
    use = c.get(f"{URL}/rest/v1/api_usage?user_id=eq.{uid}&select=provider,action,cost_usd", headers=admin).json()
    print("api_usage:", [(u['provider'], u['action'], float(u['cost_usd'])) for u in use], "total $%.4f" % sum(float(u['cost_usd']) for u in use))
    other = c.post(f"{W}/stores", headers={"Authorization": "Bearer nonsense", "X-Worker-Secret": SECRET}, json={"search_id": sid, "country": "dz"})
    print("bad token:", other.status_code, other.json())
finally:
    c.delete(f"{URL}/storage/v1/object/search-uploads/{uid}/{h}.jpg", headers=admin)
    print("cleanup: delete user", c.delete(f"{URL}/auth/v1/admin/users/{uid}", headers=admin).status_code)
