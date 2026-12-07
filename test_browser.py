"""Avviare prima npm start. Dipendenze e comandi nel README."""
import asyncio
import os
from playwright.async_api import async_playwright, expect

async def test():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or None,
            args=["--enable-unsafe-swiftshader"])
        pages = [await browser.new_page(viewport={"width":w,"height":h})
                 for w,h in [(760,380),(820,400),(680,360)]]
        left,center,right=pages
        url=os.getenv("URL","http://127.0.0.1:2567")
        for p in pages:
            await p.goto(url)
        await left.locator("#devices").fill("3")
        await left.get_by_text("Crea stanza").click()
        await expect(left.locator("#code")).to_have_text(__import__("re").compile("[A-F0-9]{8}"))
        code=await left.locator("#code").inner_text()
        for p in pages[1:]:
            await p.get_by_placeholder("Codice stanza").fill(code)
            await p.get_by_text("Entra",exact=True).click()
        for p,name in zip(pages,["Sinistra","Centro","Destra"]):
            await p.get_by_role("button",name=name,exact=True).click()
            await p.get_by_text("Conferma calibrazione").click()
        await expect(center.locator("#count")).to_contain_text("3/3")
        print("OK: tre posti e calibrazioni",flush=True)
        await center.get_by_text("Avvia",exact=True).click()
        for p in pages:
            await expect(p.locator("#arena")).to_have_attribute("data-ball","true",timeout=15000)
            await expect(p.locator("canvas")).to_be_visible()
        print("OK: pallina nelle tre camere da sinistra a destra",flush=True)
        await center.locator("#controls select").select_option("Hockey")
        await center.locator("#start").click()
        for p in [left,right]:
            await p.mouse.move(150,170)
            await p.mouse.down()
            await p.mouse.move(150,35,steps=3)
            await p.mouse.up()
        await expect(center.locator("#arena")).to_have_attribute("data-bats",__import__("re").compile(r"^(?:4[2-9]),(?:4[2-9])$"))
        await expect(center.locator("#status")).to_contain_text("Vince",timeout=45000)
        await center.get_by_text("Rivincita").click()
        await expect(left.locator("#status")).to_contain_text("0 – 0")
        print("OK: trascinamento, vittoria e rivincita",flush=True)
        await center.locator("#controls select").select_option("Flipper")
        await center.locator("#start").click()
        await left.locator("#arena").click(position={"x":90,"y":150})
        await expect(right.locator("#status")).to_contain_text("1 passaggio",timeout=15000)
        await center.locator("#start").click()
        await expect(right.locator("#status")).to_contain_text("0 passaggi")
        await left.close()
        await expect(center.locator("#count")).to_contain_text("2/3",timeout=20000)
        await browser.close()
        print("OK: tap, passaggio, ripartenza e pausa all’uscita",flush=True)

asyncio.run(test())
