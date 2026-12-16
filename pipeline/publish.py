"""Commit web/data/ and push it, so Vercel redeploys the site. The last step of the weekly job.

    python -m pipeline.publish

Only web/data/ is ever committed: other changes in the folder, staged or not, stay as they are.
It doesn't push if that would also publish commits you haven't pushed yourself.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = "web/data"
BRANCH = "main"


def git(*args):
    run = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", timeout=180)
    if run.returncode:
        raise RuntimeError(f"git {args[0]} failed: {run.stderr.strip() or run.stdout.strip()}")
    return run.stdout.strip()


def main():
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    if branch != BRANCH:
        return f"Not published: the folder is on branch {branch}, not {BRANCH}."
    git("fetch", "origin", BRANCH)
    if int(git("rev-list", "--count", f"HEAD..origin/{BRANCH}")):
        return "Not published: GitHub has newer commits. Run git pull, then python -m pipeline.publish"

    if git("status", "--porcelain", "--", DATA):
        event = json.loads((ROOT / DATA / "predictions.json").read_text(encoding="utf-8"))["event"]
        git("add", "--", DATA)
        git("commit", "-m", f"Update predictions: {event}", "--", DATA)

    ahead = git("rev-list", f"origin/{BRANCH}..HEAD").split()
    if not ahead:
        return "Nothing new to publish."
    files = {f for commit in ahead for f in git("show", "--name-only", "--format=", commit).splitlines()}
    if any(not f.startswith(DATA + "/") for f in files):
        return "Committed but not pushed: you have other commits waiting. It goes out with your next git push."
    git("push", "origin", f"HEAD:{BRANCH}")
    return f"Published {len(ahead)} commit(s)."


if __name__ == "__main__":
    try:
        print(main())
    except (RuntimeError, subprocess.TimeoutExpired) as e:
        sys.exit(f"Not published: {e}")
