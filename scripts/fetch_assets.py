#!/usr/bin/env python3
import json
import os
import subprocess
import urllib.parse
import urllib.request

ASSETS_DIR = "/home/ghss-edamuri/Downloads/mythos-india/public/assets"
BRAIN_DIR = "/home/ghss-edamuri/.gemini/antigravity/brain/3a72fb97-3215-4799-803e-eeeca2f52d12"
os.makedirs(ASSETS_DIR, exist_ok=True)

# 1. Copy & optimize generated AI artworks
generated_map = {
    "hero_temple_forest_1795770472124.jpg": "hero-temple-forest.jpg",
    "neeli_portrait_1795770474434.jpg": "neeli-portrait.jpg",
    "neeli_forest_bg_1795770474958.jpg": "neeli-forest-bg.jpg",
    "kathanar_portrait_1795770479757.jpg": "kathanar-portrait.jpg",
    "kadamattom_church_bg_1795770480770.jpg": "kadamattom-church-bg.jpg",
    "theyyam_art_final_1795770535221.jpg": "theyyam-art.jpg",
    "theyyam_art_v2_1795770504248.jpg": "theyyam-gallery.jpg",
    "odiyan_of_palakkad_1795770542486.jpg": "odiyan.jpg",
    "kuttichathan_vishnumaya_kerala_1795770544910.jpg": "chathan.jpg",
    "marutha_kerala_folklore_1795770546158.jpg": "marutha.jpg",
    "gandharvan_night_blooming_pala_1795770548934.jpg": "gandharvan.jpg",
    "sarpa_kavu_naga_shrine_1795770551542.jpg": "naga-kavu.jpg",
}

for src_name, dst_name in generated_map.items():
    src = os.path.join(BRAIN_DIR, src_name)
    dst = os.path.join(ASSETS_DIR, dst_name)
    if os.path.exists(src):
        subprocess.run(
            ["ffmpeg", "-y", "-i", src, "-vf", "scale='min(1440,iw)':-2", "-q:v", "4", dst],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        print(f"Optimized {dst_name} ({os.path.getsize(dst)//1024} KB)")

# 2. Fetch real high-res photographs from Wikimedia Commons
queries = {
    "nalukettu-rain.jpg": ["Nalukettu Kerala traditional architecture", "Padmanabhapuram Palace wooden architecture"],
    "panthirukulam-river.jpg": ["Bharathapuzha river Kerala mist", "Thrithala Shiva Temple Kerala"],
    "bhangarh-fort.jpg": ["Bhangarh Fort Rajasthan ruins", "Bhangarh Fort"],
    "mayong-brahmaputra.jpg": ["Brahmaputra river mist Assam sunset", "Pobitora Assam river mist"],
    "bhoota-kola.jpg": ["Bhoota Kola Mangalore", "Theyyam Kerala fire"],
    "pabuji-marwar.jpg": ["Pabuji ki Phad", "Jaisalmer Thar desert sunset dunes"],
    "himalayan-deodar.jpg": ["Deodar forest Himachal Pradesh mist", "Hidimba Devi Temple Manali"],
    "kashi-manikarnika.jpg": ["Manikarnika Ghat Varanasi night", "Varanasi ghats evening aarti"],
    "mahabalipuram-shore.jpg": ["Shore Temple Mahabalipuram twilight", "Shore Temple Mahabalipuram"],
    "vetala-banyan.jpg": ["Ancient banyan tree India temple", "Ujjain Mahakal ancient temple"],
    "mithila-hermitage.jpg": ["Ancient stone temple forest India mist", "Sitamarhi Mithila temple"],
    "vindhya-yaksha.jpg": ["Yaksha sculpture India stone", "Ellora caves ancient stone carving"],
    "nilavilakku-lamp.jpg": ["Nilavilakku traditional brass oil lamp Kerala", "Kerala oil lamp temple"],
    "kerala-monsoon-forest.jpg": ["Silent Valley Kerala misty forest", "Wayanad misty forest Kerala"],
}

HEADERS = {"User-Agent": "MythosIndiaProject/2.0 (educational cultural archive)"}

def fetch_wikimedia_image(search_terms, out_name):
    dst = os.path.join(ASSETS_DIR, out_name)
    if os.path.exists(dst) and os.path.getsize(dst) > 20000:
        print(f"Already exists: {out_name}")
        return True
    for term in search_terms:
        url = (
            "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
            f"&gsrnamespace=6&gsrsearch={urllib.parse.quote(term)}&gsrlimit=8"
            "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1440&format=json"
        )
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            print(f"API error for {term}: {e}")
            continue
        pages = data.get("query", {}).get("pages", {})
        candidates = []
        for p in pages.values():
            infos = p.get("imageinfo", [])
            if not infos:
                continue
            info = infos[0]
            mime = info.get("mime", "")
            w = info.get("width", 0)
            h = info.get("height", 0)
            thumb = info.get("thumburl") or info.get("url")
            if mime in ("image/jpeg", "image/png", "image/webp") and w >= 800 and h >= 500 and thumb:
                # Prefer landscape for scenes
                score = (1 if w >= h else 0) * 10000 + min(w, 2400)
                candidates.append((score, thumb, p.get("title", "")))
        candidates.sort(reverse=True)
        for _, img_url, title in candidates[:3]:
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
    print(f"WARNING: Could not fetch {out_name}")
    return False

for out_name, terms in queries.items():
    fetch_wikimedia_image(terms, out_name)
