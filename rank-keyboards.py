"""Refresh Tagon Shop candidates using the published Danawa keyboard list."""
import json
from datetime import datetime, timezone
from pathlib import Path
import re
from urllib.parse import urljoin, urlparse, parse_qs

import requests
from bs4 import BeautifulSoup
from sentence_transformers import SentenceTransformer

SOURCE = "https://prod.danawa.com/list/?cate=112782"
MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

def fetch_candidates():
    response = requests.get(SOURCE, timeout=25)
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")
    candidates = {}
    for title in soup.select('[data-testid="ProductListTitle"]'):
        badge = title.select_one("[aria-label]")
        rank = re.fullmatch(r"인기순위\s*(\d+)위", badge.get("aria-label", "")) if badge else None
        anchor = title.find("a", href=True)
        specs = title.find_next_sibling(attrs={"data-testid": "ProductListSpecs"})
        if not (rank and anchor and specs):
            continue
        spec = " ".join(specs.stripped_strings)
        if "기계식" not in spec or re.search(r"키보드\s*\+\s*마우스", spec):
            continue
        url = urljoin(SOURCE, anchor["href"])
        parsed = urlparse(url)
        code = parse_qs(parsed.query).get("pcode", [""])[0]
        if parsed.scheme != "https" or parsed.netloc != "prod.danawa.com" or parsed.path != "/info/" or not code.isdigit():
            continue
        row = dict(title=anchor.get_text(" ", strip=True), url=url, position=int(rank[1]), spec=spec[:500])
        if code not in candidates or row["position"] < candidates[code]["position"]:
            candidates[code] = row
    if len(candidates) < 6:
        raise ValueError("다나와 기계식 키보드 여섯 개의 순위를 확인할 수 없습니다.")
    return sorted(candidates.values(), key=lambda row: row["position"])

def main():
    rows = fetch_candidates()
    model = SentenceTransformer(MODEL, device="cpu")
    query = "다양한 스위치를 교체하며 타건감을 비교하고 타건 소리를 테스트할 수 있는 기계식 키보드"
    vectors = model.encode([query] + [r["title"] + " " + r["spec"] for r in rows], normalize_embeddings=True)
    for row, vector in zip(rows, vectors[1:]):
        popularity = 1 / (1 + (row["position"] - 1) / 8)
        similarity = (float(vectors[0] @ vector) + 1) / 2
        row["score"] = popularity * .8 + similarity * .2
    picks = sorted(rows, key=lambda row: (-row["score"], row["position"]))[:6]
    for row in picks:
        row["reason"] = f"다나와 인기 {row['position']}위 · " + " ".join(row.pop("spec").split()[:16]).rstrip(" /")
        row.pop("score")
    report = dict(checkedAt=datetime.now(timezone.utc).isoformat(), source=SOURCE, method="다나와 인기 순위 80% · AI가 평가한 타건 테스트 적합도 20%", rows=picks)
    Path("shop-top-three.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
