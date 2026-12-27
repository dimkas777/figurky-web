"""Vyrenderuje ukážkové figúrky do public/figurky. Spustenie: npm run dev, potom python3 tools/render.py"""
import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
draft = "--draft" in sys.argv
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page()
    pg.on("console", lambda m: print("console:", m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: print("err:", e))
    pg.goto("http://localhost:5173/tools/render.html")
    pg.wait_for_function("window.ready", timeout=60000)
    names = pg.evaluate("names")
    ims = []
    for n in names:
        w, h = (900, 1000) if n == "svadba" else (800, 1000)
        if draft: w, h = w // 2, h // 2
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("([n,w,h])=>shot(n,w,h)", [n, w, h]).split(",")[1]))).convert("RGBA")
        ims.append(im)
        if not draft: im.save(f"public/figurky/{n}.webp", quality=88, method=5)
    if draft:
        W = sum(i.width for i in ims[:5]); sheet = Image.new("RGBA", (W, 1000), "#F3F4F1"); x = y = 0
        for i, im in enumerate(ims):
            if i == 5: x, y = 0, 500
            sheet.alpha_composite(im, (x, y)); x += im.width
        sheet.convert("RGB").save("/tmp/sheet.png")
    else:
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("shot('kresba',800,1000,-0.32,false,0.52)").split(",")[1]))).convert("RGBA")
        im.save("public/figurky/tlac.webp", quality=88)
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("shot('hero',800,1000,-0.32,true)").split(",")[1]))).convert("RGBA")
        im = im.crop((0, 0, 800, 890)); im.crop(im.getchannel("A").point(lambda a: 255 if a > 200 else 0).getbbox()).save("public/figurky/mierka.webp", quality=88)
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate("shot('hero',2400,3000,-0.32)").split(",")[1]))).convert("RGBA")
        bg = Image.new("RGBA", im.size, "#F2C9CF"); bg.alpha_composite(im); bg.convert("RGB").crop((560, 640, 1960, 1540)).save("public/figurky/detail.webp", quality=84)
        im = Image.open("public/figurky/hero.webp").convert("RGBA"); bg = Image.new("RGBA", (1200, 630), "#F2C9CF"); im = im.resize((560, 700)); bg.alpha_composite(im, (600, 0), (0, 0, 560, 630)); bg.convert("RGB").save("public/og.jpg", quality=86)
    b.close()
