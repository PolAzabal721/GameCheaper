from playwright.sync_api import sync_playwright
import glob, os
ficha = sorted(glob.glob("_site/nl/juego/*/index.html"))
ficha = "/" + os.path.dirname(ficha[0]).replace("_site/", "") + "/" if ficha else "/nl/"
for f in glob.glob("_site/nl/juego/elden-ring*/index.html")[:1]: ficha = "/" + os.path.dirname(f).replace("_site/", "") + "/"
PAGS = [("nl-portada", "/nl/", None), ("nl-menu", "/nl/", "menu"), ("nl-ficha", ficha, None), ("nl-chollos", "/nl/chollos/", None), ("es-menu", "/", "menu")]
with sync_playwright() as p:
    b = p.chromium.launch()
    for nom, w, h in (("escritorio", 1280, 800), ("movil", 390, 844)):
        for i, (n, ruta, menu) in enumerate(PAGS, 1):
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2, locale="nl-NL", timezone_id="Europe/Amsterdam")
            pg.add_init_script("try{localStorage.setItem('pillao-consentimiento',JSON.stringify({pref:false,t:Date.now()}));sessionStorage.setItem('pillao-gta','1')}catch(e){}")
            pg.goto("http://localhost:8000" + ruta); pg.wait_for_timeout(4000)
            pg.add_style_tag(content="[class*=cookies],.reg-aviso{display:none!important}")
            if menu:
                try: pg.click("#reg-btn"); pg.wait_for_timeout(600)
                except Exception as e: print("menu", e)
            pg.screenshot(path=f"cap-{i:02d}-{n}-{nom}.png"); pg.close()
    b.close()
