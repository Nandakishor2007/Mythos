#!/usr/bin/env python3
import json
import os
import subprocess
import time
import urllib.parse
import urllib.request

ASSETS_DIR = "/home/ghss-edamuri/Downloads/mythos-india/public/assets"
HEADERS = {"User-Agent": "MythosIndiaCulturalArchive/2.0 (https://mythosindia.local; cultural-edu)"}

# Remove wrong Tokyo image if present
bad = os.path.join(ASSETS_DIR, "nalukettu-rain.jpg")
if os.path.exists(bad):
    os.remove(bad)

queries = {
    "nalukettu-rain.jpg": (["Padmanabhapuram Palace wooden", "Ettukettu Kerala architecture", "Kerala traditional wooden house"], ["padmanabhapuram", "kerala", "nalukettu", "ettukettu", "palace", "travancore"]),
    "mayong-brahmaputra.jpg": (["Brahmaputra river Assam mist", "Majuli Brahmaputra Assam"], ["brahmaputra", "assam", "majuli", "guwahati", "river"]),
    "vetala-banyan.jpg": (["Ujjain Mahakaleshwar temple", "Banyan tree temple India"], ["ujjain", "mahakal", "banyan", "temple", "india"]),
    "mithila-hermitage.jpg": (["Janaki Mandir Mithila", "Ancient stone temple forest India"], ["janaki", "mithila", "temple", "forest", "india"]),
    "vindhya-yaksha.jpg": (["Yaksha Didarganj sculpture", "Ellora Kailasa temple carving"], ["yaksha", "yakshi", "ellora", "kailasa", "sculpture"]),
    "nilavilakku-lamp.jpg": (["Nilavilakku Kerala lamp", "Kerala brass oil lamp"], ["nilavilakku", "vilakku", "kerala", "lamp"]),
    "kerala-monsoon-forest.jpg": (["Silent Valley Kerala forest", "Wayanad forest mist Kerala"], ["silent valley", "wayanad", "kerala", "forest", "munnar", "ghats"]),
}

def fetch_one(out_name, terms, keywords):
    dst = os.path.join(ASSETS_DIR, out_name)
    if os.path.exists(dst) and os.path.getsize(dst) > 20000:
        print(f"Keep existing {out_name}")
        return True
    for term in terms:
        time.sleep(2.2)
        url = (
            "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
            f"&gsrnamespace=6&gsrsearch={urllib.parse.quote(term)}&gsrlimit=10"
            "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1440&format=json"
        )
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            print(f"API error for {term}: {e}")
            time.sleep(4)
            continue

        pages = data.get("query", {}).get("pages", {})
        candidates = []
        for p in pages.values():
            title = p.get("title", "")
            t_low = title.lower()
            if not any(k in t_low for k in keywords):
                continue
            infos = p.get("imageinfo", [])
            if not infos:
                continue
            info = infos[0]
            mime = info.get("mime", "")
            w = info.get("width", 0)
            h = info.get("height", 0)
            thumb = info.get("thumburl") or info.get("url")
            if mime in ("image/jpeg", "image/png", "image/webp") and w >= 700 and h >= 450 and thumb:
                score = (1 if w >= h else 0) * 10000 + min(w, 2400)
                candidates.append((score, thumb, title))
        candidates.sort(reverse=True)
        for _, img_url, title in candidates[:3]:
            time.sleep(1.5)
            tmp_path = dst + ".tmp"
            try:
                ireq = urllib.request.Request(img_url, headers=HEADERS)
                with urllib.request.urlopen(ireq, timeout=20) as r, open(tmp_path, "wb") as f:
                    f.write(r.read())
                subprocess.run(
                    ["ffmpeg", "-y", "-i", tmp_path, "-vf", "scale='min(1440,iw)':-2", "-q:v", "4", dst],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    check=True,
                )
                os.remove(tmp_path)
                print(f"Downloaded {out_name} from {title} ({os.path.getsize(dst)//1024} KB)")
                return True
            except Exception as e:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
                print(f"Download failed for {img_url}: {e}")
    print(f"MISSING: {out_name}")
    return False

for name, (terms, kw) in queries.items():
    fetch_one(name, terms, kw)
