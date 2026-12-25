# Derived from Sunroom v0.2.4 (MIT). Only the visual theme is loaded.
import base64
import json
import time
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent


def theme_assets():
    photos = [
        "data:image/png;base64," + base64.b64encode((here / f"art{n}.png").read_bytes()).decode("ascii")
        for n in (1, 7)
    ]
    return dict(photos=photos, css=(here / "mabel.css").read_text("utf-8-sig"))


def accepted(url):
    u = urlsplit(url)
    return u.scheme == "app" and u.netloc == "-" and u.path not in ("/application-network", "/browser")


class Rooms:
    def __init__(self, p):

        self.p = p
        self.seen = {}
        self.saw_theme_page = False
        self.startup_pages = []
        self.refresh_pages_at = 0
        script = (here / "mabel.js").read_text("utf-8-sig").strip()
        self.code = (
            script.replace("__RIG__", (here / "rig.js").read_text("utf-8-sig"))
            + "("
            + json.dumps(theme_assets())
            + ")"
        )

    def evaluate(self, session, context, expr, *, stage=None):
        v = self.p.call(
            "Runtime.evaluate",
            dict(expression=expr, contextId=context, awaitPromise=True, returnByValue=True),
            session,
            stage=stage,
        )
        if "exceptionDetails" in v:
            raise RuntimeError(v["exceptionDetails"].get("text", "Renderer error"))
        return v["result"].get("value")

    def tick(self, target_infos=None):
        # During startup keep checking the verified frame while its document becomes ready.
        # Refresh promptly if its session is lost, and periodically if another window replaces it.
        starting = self.p.reply_deadline is not None
        if (
            target_infos is None
            and starting
            and self.startup_pages
            and time.monotonic() < self.refresh_pages_at
            and all(page["targetId"] in self.seen for page in self.startup_pages)
        ):
            pages = self.startup_pages
        else:
            if target_infos is None:
                target_infos = self.p.call("Target.getTargets")["targetInfos"]
            pages = [i for i in target_infos if i["type"] == "page" and accepted(i["url"])]
            if starting:
                self.startup_pages = pages
                self.saw_theme_page |= bool(pages)
                self.refresh_pages_at = time.monotonic() + 3
        targets = {i["targetId"]: i for i in pages}
        for key in list(self.seen):
            if key not in targets:
                self.seen.pop(key)
        statuses = []
        for key, t in targets.items():
            if key not in self.seen:
                session = self.p.call("Target.attachToTarget", dict(targetId=key, flatten=True))[
                    "sessionId"
                ]
                self.seen[key] = session
            session = self.seen[key]
            frame = self.p.call("Page.getFrameTree", {}, session)["frameTree"]["frame"]
            if not accepted(frame["url"]):
                continue
            ctx = self.p.call(
                "Page.createIsolatedWorld",
                dict(frameId=frame["id"], worldName="Sunroom.Appearance.v2"),
                session,
            )["executionContextId"]
            state_call = "state()"
            result = self.evaluate(
                session,
                ctx,
                f"location.protocol==='app:'&&location.host==='-'&&document.head&&document.body ? globalThis.sunroom?.{state_call}||'load' : 'pending'",
                stage="读取主题状态",
            )
            if result == "load":
                self.evaluate(session, ctx, self.code, stage="加载主题")
                result = {"css": True}
            statuses.append(result)
        return statuses
