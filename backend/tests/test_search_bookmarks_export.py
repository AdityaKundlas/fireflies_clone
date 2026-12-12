"""Integration tests for FTS5 global search, bookmarks, and Markdown/TXT exports."""

from app.services import search_service
from seeds.seed import seed_database


def test_global_search_fts5_sync_and_sanitization(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    # Normal FTS5 query against realistic sprint dialogue
    resp = client.get("/api/v1/search?q=idempotency")
    assert resp.status_code == 200
    data = resp.json()
    assert data["engine"] == "fts5"
    assert data["total"] >= 1
    assert any("idempotency" in r["text"] for r in data["results"])

    # Malformed FTS syntax must never crash
    for weird in ('"unclosed', "AND OR NOT", "p99***", "foo-bar (baz)", "   "):
        r = client.get("/api/v1/search", params={"q": weird})
        assert r.status_code == 200

    # FTS5 reflects transcript text edit immediately
    m1_id = data["results"][0]["meeting_id"]
    seg_id = data["results"][0]["segment_id"]
    patch_resp = client.patch(
        f"/api/v1/meetings/{m1_id}/transcript/{seg_id}",
        json={"text": "Updated dialogue mentioning QuantumIndex."},
    )
    assert patch_resp.status_code == 200

    updated_search = client.get("/api/v1/search?q=QuantumIndex").json()
    assert updated_search["total"] == 1
    assert updated_search["results"][0]["segment_id"] == seg_id

    # Parameterized LIKE fallback test
    with Session() as db:
        like_res = search_service.search_transcripts(
            db, query="QuantumIndex", force_like=True
        )
        assert like_res.engine == "like"
        assert like_res.total == 1


def test_bookmarks_crud_and_duplicate_guard(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    meetings = client.get("/api/v1/meetings?limit=2").json()["items"]
    m1_id, m2_id = meetings[0]["id"], meetings[1]["id"]
    m1_segs = client.get(f"/api/v1/meetings/{m1_id}/transcript").json()["segments"]
    m2_segs = client.get(f"/api/v1/meetings/{m2_id}/transcript").json()["segments"]

    # Pick a segment without a seeded bookmark
    existing = client.get(f"/api/v1/meetings/{m1_id}/bookmarks").json()
    existing_seg_ids = {b["segment_id"] for b in existing}
    target_seg = next(s for s in m1_segs if s["id"] not in existing_seg_ids)

    # Create bookmark
    create_resp = client.post(
        f"/api/v1/meetings/{m1_id}/bookmarks",
        json={"segment_id": target_seg["id"], "note": "Important architecture note"},
    )
    assert create_resp.status_code == 201
    bm_id = create_resp.json()["id"]
    assert create_resp.json()["start_ms"] == target_seg["start_ms"]

    # Duplicate bookmark rejected with 409
    dup_resp = client.post(
        f"/api/v1/meetings/{m1_id}/bookmarks",
        json={"segment_id": target_seg["id"]},
    )
    assert dup_resp.status_code == 409

    # Cross-meeting segment rejected with 400
    cross_resp = client.post(
        f"/api/v1/meetings/{m1_id}/bookmarks",
        json={"segment_id": m2_segs[0]["id"]},
    )
    assert cross_resp.status_code == 400

    # Delete bookmark
    assert client.delete(f"/api/v1/bookmarks/{bm_id}").status_code == 204


def test_meeting_markdown_and_txt_export(db_and_client):
    Session, client = db_and_client
    with Session() as db:
        seed_database(db)

    m_id = client.get("/api/v1/meetings?q=Sprint").json()["items"][0]["id"]

    md_resp = client.get(f"/api/v1/meetings/{m_id}/export?format=md")
    assert md_resp.status_code == 200
    assert "text/markdown" in md_resp.headers["content-type"]
    assert ".md" in md_resp.headers["content-disposition"]
    assert "# Engineering Sprint Planning" in md_resp.text
    assert "## Transcript" in md_resp.text

    txt_resp = client.get(f"/api/v1/meetings/{m_id}/export?format=txt")
    assert txt_resp.status_code == 200
    assert "text/plain" in txt_resp.headers["content-type"]
    assert ".txt" in txt_resp.headers["content-disposition"]
    assert "TRANSCRIPT" in txt_resp.text
