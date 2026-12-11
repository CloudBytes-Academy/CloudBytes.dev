---
title: "Test first-visit overlays with Python and Playwright"
description: "A reproducible Python Playwright lab shows how a saved dismissal can hide a blocked action, and how to test fresh and returning browser states at narrow and desktop widths."
pubDate: "2026-12-11"
category: "Snippets"
categorySlug: "snippets"
slug: "test-first-visit-overlay-with-python-playwright"
tags:
    - "python"
    - "playwright"
    - "browser-testing"
    - "web-development"
author: "Zuch Huang"
authorSlug: "zuch-huang"
---

A button can occupy space in the DOM and still be impossible to click. For example, a fixed welcome notice can sit on top of a fixed action button on a narrow screen. After someone dismisses the notice, the same screen looks fine. If a developer repeatedly uses a browser where the dismissal is already saved, the bug can slip through a release check.

In this tutorial we'll create a tiny HTML page and run five independent tests using Python and Playwright. The page is deliberately fictional. It does not collect consent, submit a form to a live service, or create a booking. Our goal is to distinguish a screenshot, a layout box, the element actually receiving a click, and the user-visible result of the action.

## 1. Set up the Python environment

Install Google Chrome if you don't already have it. The examples use Python 3.11 and Playwright 1.65.2.

Create a clean directory and a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install playwright==1.65.2
```

On Windows, activate the environment with `.venv\Scripts\Activate.ps1` in PowerShell instead. The script uses the installed Chrome channel, so it does not need Playwright's separate Chromium download. To use Playwright's own Chromium, run `python -m playwright install chromium` and remove the `channel="chrome"` argument.

## 2. Decide what to test

The fixture has a fixed action button labelled "Request a time" and a non-modal welcome notice with a Dismiss button. On a desktop viewport the notice and action occupy different corners. On a narrow viewport the original version makes them overlap. Dismissing the notice writes a marker to localStorage.

The desired behavior for this particular notice is that the main action remains usable even while the notice is open. That is not a rule for every overlay: a modal dialog may intentionally make the background unavailable. Make the expected behavior explicit before writing the assertion.

We'll run these cases in separate browser contexts:

| Case | Viewport (CSS pixels) | Notice state at startup |
| --- | --- | --- |
| Original, fresh desktop | 1440 × 900 | Visible |
| Original, fresh narrow | 390 × 844 | Visible |
| Original, returning narrow | 390 × 844 | Previously dismissed |
| Corrected, fresh narrow | 390 × 844 | Visible |
| Corrected, returning narrow | 390 × 844 | Previously dismissed |

A new tab in an existing browser context is not a fresh visit. Same-origin tabs share localStorage. Playwright's `browser.new_context()` gives each case independent browsing state, and the test seeds just one synthetic key when it needs the returning-user scenario.

## 3. Create and run the test

Save the following complete script as `overlay_test.py`. It uses Playwright's request routing to serve the HTML at a reserved, non-resolving fixture origin. There is no local web server, external network request, account, or actual submission. The browser performs real layout, JavaScript execution, hit testing, and clicks.

```python
import json
import os
from pathlib import Path

from playwright.sync_api import TimeoutError, sync_playwright

ORIGIN = "https://first-visit-overlay-fixture.invalid"
HTML = """<!doctype html><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Workshop fixture</title>
<style>
  * { box-sizing: border-box }
  body { margin: 0; font: 16px/1.5 system-ui; background: #f7f8fb; color: #172033 }
  main { padding: 24px; max-width: 760px; margin: auto }
  button { font: inherit; border: 0; border-radius: 6px; padding: 12px 18px }
  #primary { position: fixed; bottom: 24px; left: 24px; right: 24px;
             height: 52px; background: #174be8; color: white; z-index: 1 }
  #notice { position: fixed; bottom: 0; left: 0; right: 0;
            background: white; border-top: 2px solid #a1aabd; padding: 14px; z-index: 2 }
  #notice p { margin: 0 0 10px }
  #ack { background: #e6ecff; color: #173788 }
  #notice[hidden] { display: none }
  @media(min-width: 780px) {
    #primary { left: auto; width: 250px }
    #notice { max-width: 360px; left: 16px; right: auto; bottom: 16px;
              border: 1px solid #a1aabd; border-radius: 8px }
  }
  __FIX_CSS__
</style>
<main><h1>Book a workshop</h1><p>Choose a workshop time. This synthetic
  example has no real booking or network action.</p><div id="result" role="status"></div></main>
<button id="primary">Request a time</button>
<section id="notice" aria-label="Welcome information">
  <p>Welcome! Read this introduction and dismiss it if you want to
    continue. This example records dismissal only.</p>
  <button id="ack">Dismiss</button>
</section>
<script>
const primary = document.querySelector('#primary');
const notice = document.querySelector('#notice');
if (localStorage.getItem('notice-dismissed') === 'yes') notice.hidden = true;
document.querySelector('#ack').addEventListener('click', () => {
  notice.hidden = true;
  localStorage.setItem('notice-dismissed', 'yes');
});
primary.addEventListener('click', () => {
  document.querySelector('#result').textContent = 'Synthetic request received';
});
__FIX_JS__
</script>
"""

FIX_CSS = """@media(max-width: 779px) {
  body:has(#notice:not([hidden])) #primary {
    bottom: calc(var(--notice-height, 0px) + 12px);
  }
}"""
FIX_JS = """const size = () => document.body.style.setProperty(
  '--notice-height', notice.getBoundingClientRect().height + 'px');
new ResizeObserver(size).observe(notice);
size();"""

CASES = [
    ("desktop fresh original", 1440, 900, False, False),
    ("narrow fresh original", 390, 844, False, False),
    ("narrow returning original", 390, 844, True, False),
    ("narrow fresh corrected", 390, 844, False, True),
    ("narrow returning corrected", 390, 844, True, True),
]


def run_case(browser, name, width, height, seeded, fixed, output):
    context = browser.new_context(viewport={"width": width, "height": height})
    try:
        body = HTML.replace("__FIX_CSS__", FIX_CSS if fixed else "")
        body = body.replace("__FIX_JS__", FIX_JS if fixed else "")

        def fulfill(route):
            content = "<!doctype html><title>seed</title>" if route.request.url.endswith("/seed") else body
            route.fulfill(content_type="text/html", body=content)

        context.route(ORIGIN + "/**", fulfill)
        page = context.new_page()
        if seeded:
            page.goto(ORIGIN + "/seed")
            page.evaluate("localStorage.setItem('notice-dismissed', 'yes')")
        page.goto(ORIGIN + "/workshop")
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        hit = page.evaluate("""() => {
          const button = document.querySelector('#primary');
          const notice = document.querySelector('#notice');
          const r = button.getBoundingClientRect();
          const x = r.x + r.width / 2, y = r.y + r.height / 2;
          const top = document.elementFromPoint(x, y);
          return {
            layoutBox: r.width > 0 && r.height > 0,
            topElement: top?.id || top?.tagName,
            noticeVisible: !notice.hidden,
            noticeHeight: notice.getBoundingClientRect().height,
            dismissal: localStorage.getItem('notice-dismissed')
          };
        }""")
        clicked = True
        try:
            page.locator("#primary").click(timeout=10000)
        except TimeoutError:
            clicked = False
        receipt = page.locator("#result").inner_text()
        page.screenshot(path=output / (name.replace(" ", "-") + ".png"))

        after_dismiss = None
        if name == "narrow fresh original":
            page.locator("#ack").click()
            page.locator("#primary").click()
            after_dismiss = {
                "receipt": page.locator("#result").inner_text(),
                "marker": page.evaluate("localStorage.getItem('notice-dismissed')"),
            }
        return dict(name=name, width=width, height=height, seeded=seeded,
                    fixed=fixed, hit=hit, clicked=clicked, receipt=receipt,
                    afterDismiss=after_dismiss)
    finally:
        context.close()


def main():
    output = Path(os.getenv("OUTPUT_DIR", "overlay-results"))
    output.mkdir(parents=True, exist_ok=True)
    endpoint = os.getenv("CDP_URL")
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp(endpoint, timeout=20000) if endpoint else p.chromium.launch(channel="chrome")
        try:
            rows = [run_case(browser, *case, output) for case in CASES]
            print(json.dumps({"browser": browser.version, "cases": rows}, indent=2))
            broken = rows[1]
            assert broken["hit"]["layoutBox"] and broken["hit"]["topElement"] != "primary"
            assert not broken["clicked"] and broken["receipt"] == ""
            assert broken["afterDismiss"] == {"receipt": "Synthetic request received", "marker": "yes"}
            for row in (rows[0], *rows[2:]):
                assert row["hit"]["topElement"] == "primary"
                assert row["clicked"] and row["receipt"] == "Synthetic request received"
        finally:
            browser.close()


if __name__ == "__main__":
    try:
        main()
    except Exception:
        if os.getenv("CDP_URL"):
            raise SystemExit("Remote test failed; endpoint withheld.")
        raise
```

Run the script:

```bash
python overlay_test.py
```

The output is JSON in the terminal and five PNG screenshots in the `overlay-results` directory. Use a different output directory by setting the `OUTPUT_DIR` environment variable.

## 4. Understand the measurements

There are three checks in each case:

1. **The layout box.** The dimensions returned by `getBoundingClientRect()` tell us whether the button occupies an area on screen. They do not tell us whether another element is painted above it.
2. **The topmost element.** `document.elementFromPoint(x, y)` identifies the element at the button's center. In the broken narrow case, that is the notice, not the primary button. This is useful diagnostic evidence, not a comprehensive hit-target test.
3. **The normal click and receipt.** Playwright waits for the button to receive events before clicking. The intentionally obstructed case times out and the receipt stays empty. In the working cases, the click changes the status text to `Synthetic request received`.

Don't use `force=True` to make this test pass. That would remove an important actionability check precisely when we need to discover why a real pointer action doesn't reach the button.

A timeout alone is not proof of an overlay. Our initial separate-browser run with a two-second action timeout did not meet the assertions; the final script allows ten seconds and prints the individual geometry, click and receipt results before asserting. We use the hit test and receipt together to identify the deliberately blocked case, not the elapsed time.

The two animation frames before hit testing allow this controlled fixture's initial layout and ResizeObserver update to settle. This is not a generic waiting strategy for a production page. Prefer explicit assertions about the app's expected ready state and the action's result rather than fixed sleeps.

## 5. Read the result

On December 11, 2026, the five cases produced the following result in local Chrome 158.0.8127.108 and in a separate Chrome 158.0.8127.88 instance with outbound connections blocked. Both used Python Playwright 1.65.2.

| Case | Layout box exists | Element at center | Receipt after normal click |
| --- | --- | --- | --- |
| Desktop fresh original | Yes | primary | Synthetic request received |
| Narrow fresh original | Yes | notice | None (click timed out) |
| Narrow returning original | Yes | primary | Synthetic request received |
| Narrow fresh corrected | Yes | primary | Synthetic request received |
| Narrow returning corrected | Yes | primary | Synthetic request received |

In both original narrow runs, the button geometry exists. The difference is the stored dismissal: the fresh run has no marker, while the returning run begins with `yes`. On the fresh original page, dismissing the notice explicitly and clicking again produces the expected receipt and saves the marker.

Open `narrow-fresh-original.png` and `narrow-fresh-corrected.png` side by side. The first shows the notice at the bottom with the primary button obscured. The corrected screenshot shows both the notice and the main action. These are images of the actual rendered fixture, not mockups of a live customer page.

## 6. Fix the layout without hiding the notice

The corrected version changes the layout only while the notice is visible and the viewport is narrow. A ResizeObserver measures the notice's current height and writes it to a CSS custom property. The action moves above that height plus a 12-pixel gap. When the notice is dismissed, the normal button position applies again.

For a real application, you could often avoid this measurement entirely by making the notice and action part of the same normal-flow or sticky layout. If you use the example's dynamic measurement, test short viewport heights, larger text, translated messages, keyboard focus, and scrolling. In particular, the five cases above do not establish accessibility or behavior on actual mobile hardware. A 390px viewport on desktop Chrome is not equivalent to an iPhone or Android device.

## 7. Make the browser state part of a release check

A useful QA note should include more than the page URL and the browser version. Include whether the notice has been dismissed, the viewport, the last action and the expected outcome.

For a public staging page you own, have a second reviewer open it as a new visitor *before* choosing anything, then perform the main task and check its result. Compare a returning visit after dismissal. Don't clear someone else's everyday browser data or write synthetic markers into a production user's profile.

The fixture runs locally by default. The optional `CDP_URL` branch attaches to an existing, explicitly authorized Chromium browser using Playwright's CDP API. Set that environment variable only through a private environment or secret store; the endpoint provides browser control. The remote test creates and closes its own contexts, and the external browser's owner remains responsible for its lifetime. In the separate run, outbound networking was disabled, the synthetic page responses came from Playwright, and the temporary browser was deleted afterward. This does not require an external service to reproduce locally.

For manual verification, a no-install hosted desktop like the [browser-in-browser page of Cloudbrowser](https://cloudbrowser.tv/browser-in-browser) is one optional way for a second reviewer to open a separate Chrome environment on an authorized public staging page. It is not a mobile-device emulator and is not needed to run the fixture above.

The primary lesson is to treat history as a test parameter. A screenshot taken after a welcome notice disappears, or a passing test against a reused profile, doesn't prove the first visit worked.

## References

- [Browser context isolation in Playwright for Python](https://playwright.dev/python/docs/browser-contexts)
- [Playwright actionability checks for Python](https://playwright.dev/python/docs/actionability)
- [Document.elementFromPoint() on MDN](https://developer.mozilla.org/en-US/docs/Web/API/Document/elementFromPoint)
- [ResizeObserver on MDN](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)

**Disclosure:** I work on Cloudbrowser, which provided the separate disposable Chrome environment. This tutorial and its test were prepared with AI assistance and checked against actual browser execution. It is a synthetic QA exercise, not a customer case or a provider comparison.
