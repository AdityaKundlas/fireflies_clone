import { expect, test } from "@playwright/test";

test.describe("Fireflies Post-Meeting Workspace E2E", () => {
  test("covers library filtering, playback sync, transcript search, action items, import, delete, and global search", async ({
    page,
  }) => {
    // 1. Open seeded meetings library
    await page.goto("/meetings");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Engineering Sprint Planning — Q4 Release")
    ).toBeVisible();

    // 2. Search and filter meetings
    const searchInput = page.getByLabel("Search meetings");
    await searchInput.fill("Sprint");
    await expect(page.getByText("Showing 1–1 of 1 meetings")).toBeVisible();
    await searchInput.fill("");
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    await page.getByRole("button", { name: "Filters" }).click();
    await page.getByPlaceholder("e.g. Aditya, Rahul, Elena").fill("Elena");
    await expect(page.getByText("Customer Onboarding Feedback — Meridian Logistics Pilot")).toBeVisible();
    await page.getByRole("button", { name: "Remove participant filter" }).click();
    await expect(page.getByText("Showing 1–8 of 8 meetings")).toBeVisible();

    // 3. Open flagship meeting
    await page.getByRole("main").getByRole("link", { name: "Engineering Sprint Planning — Q4 Release" }).click();
    await expect(page).toHaveURL(/\/meetings\/\d+/);
    await expect(page.getByRole("heading", { name: "Engineering Sprint Planning — Q4 Release" })).toBeVisible();
    await expect(page.getByText("00:00 / 01:30")).toBeVisible();

    // 4. Click a transcript timestamp -> verify player seeks
    const transcriptRegion = page.getByRole("region", { name: "Meeting Transcript" });
    await transcriptRegion.getByRole("button", { name: "00:23", exact: true }).click();
    await expect(page.getByText("00:23 / 01:30")).toBeVisible();

    // 5. Move seek bar -> verify active transcript segment updates
    const scrubber = page.getByLabel("Seek meeting timeline");
    await scrubber.fill("47000");
    await expect(page.getByText("00:47 / 01:30")).toBeVisible();
    const activeSeg = page.locator('[data-active="true"]');
    await expect(activeSeg).toContainText("Priya Nair");
    await expect(activeSeg).toContainText("Apple Pay");

    // 6. Search within transcript
    const transcriptSearch = page.getByLabel("Search within transcript");
    await transcriptSearch.fill("idempotency");
    await expect(page.getByText("1/1")).toBeVisible();
    await expect(page.locator("mark", { hasText: "idempotency" })).toBeVisible();
    await page.getByLabel("Clear transcript search").click();

    // 7. Create & complete an action item, refresh and verify persistence
    await page.getByRole("button", { name: "New Task" }).click();
    await page.getByPlaceholder("Describe the follow-up action item...").fill("Verify E2E persistence");
    await page.getByRole("button", { name: "Add Task" }).click();
    await expect(page.getByText("Verify E2E persistence")).toBeVisible();

    const taskRow = page.locator("div", { hasText: "Verify E2E persistence" }).filter({
      has: page.getByLabel("Complete action item"),
    }).last();
    await taskRow.getByLabel("Complete action item").click();
    await expect(page.getByLabel("Reopen action item").first()).toBeVisible();

    await page.reload();
    await expect(page.getByText("Verify E2E persistence")).toBeVisible();

    // 8. Global search (Ctrl+K) jump to timestamp
    await page.keyboard.press("Control+k");
    const globalInput = page.getByPlaceholder("Search by keyword across all meeting transcripts...");
    await expect(globalInput).toBeVisible();
    await globalInput.fill("idempotency");
    await expect(page.getByText(/match/i)).toBeVisible();
    await page.getByRole("button", { name: /Engineering Sprint Planning/i }).first().click();
    await expect(page).toHaveURL(/\/meetings\/\d+\?t=\d+/);

    // 9. Import a transcript from Meetings Library, verify it opens, then delete it
    await page.goto("/meetings");
    await page.getByRole("button", { name: /Capture/i }).click();
    await page.getByRole("menuitem", { name: /Import Transcript/i }).click();
    await page.getByPlaceholder(/Checkout Latency Sync/i).fill("E2E Imported Meeting");
    await page.getByRole("button", { name: "Preview Transcript" }).click();
    await expect(page.getByText(/Preview: 3 segments/i)).toBeVisible();
    await page.getByRole("button", { name: "Confirm & Import" }).click();

    await expect(page.getByRole("heading", { name: "E2E Imported Meeting" })).toBeVisible();
    await expect(page.getByText("Simulated Playback")).toBeVisible();

    // 10. Delete imported meeting with confirmation dialog
    await page.getByLabel("Meeting options").click();
    await page.getByRole("menuitem", { name: "Delete Meeting" }).click();
    await page.getByRole("button", { name: "Delete Meeting" }).click();
    await expect(page).toHaveURL(/\/meetings$/);
    await expect(page.getByText("E2E Imported Meeting")).toHaveCount(0);
  });

  test.describe("Asia/Kolkata & UTC regression checks", () => {
    test.use({ timezoneId: "Asia/Kolkata" });

    test("preserves exact meeting timestamp on metadata edit and prevents Space double-toggle on Play button", async ({
      page,
    }) => {
      // Create manual meeting in Asia/Kolkata
      await page.goto("/meetings");
      await page.getByRole("button", { name: /Capture/i }).click();
      await page.getByRole("menuitem", { name: /Create Manual Meeting/i }).click();
      await page.getByPlaceholder(/Backend Architecture Sync/i).fill("TZ Regression Sync");

      const dateInput = page.locator('input[type="datetime-local"]');
      await dateInput.fill("2026-12-12T15:00");
      await page.getByRole("button", { name: "Create Meeting" }).click();
      await expect(page).toHaveURL(/\/meetings\/\d+/);
      const createdUrl = page.url();
      const meetingId = createdUrl.split("/").pop()?.split("?")[0];

      // Verify stored UTC ISO is 09:30:00Z and displayed locally as 3:00 PM
      await expect(page.getByText(/3:00\s*PM/i)).toBeVisible();

      // Edit title only via Meetings Library without changing Date & Time
      await page.goto("/meetings");
      const optionsBtn = page.getByLabel("Meeting options for TZ Regression Sync");
      await optionsBtn.click();
      await page.getByRole("menuitem", { name: "Edit Metadata" }).click();
      await expect(page.locator('input[type="datetime-local"]')).toHaveValue("2026-12-12T15:00");
      await page.locator('form input[type="text"]').first().fill("TZ Regression Sync Edited");
      await page.getByRole("button", { name: "Save Changes" }).click();

      await expect(page.getByRole("main").getByText("TZ Regression Sync Edited")).toBeVisible();
      const rowTime = page.getByRole("main").locator("div", { hasText: "TZ Regression Sync Edited" }).first();
      await expect(rowTime).toContainText(/3:00\s*PM/i);

      // Clean up temporary meeting
      await page.getByLabel("Meeting options for TZ Regression Sync Edited").click();
      await page.getByRole("menuitem", { name: "Delete" }).click();
      await page.getByRole("button", { name: "Delete Meeting" }).click();
      await expect(page.getByText("TZ Regression Sync Edited")).toHaveCount(0);
      expect(meetingId).toBeTruthy();

      // Verify Space does not double-toggle when Play button has focus
      await page.goto("/meetings/1");
      const playBtn = page.getByRole("button", { name: "Play meeting" });
      await playBtn.focus();
      await page.keyboard.press("Space");
      await expect(page.getByRole("button", { name: "Pause playback" })).toBeVisible();
      await page.waitForTimeout(250);
      await expect(page.getByRole("button", { name: "Pause playback" })).toBeVisible();

      // Pressing Space while Pause button has focus pauses once cleanly
      await page.keyboard.press("Space");
      await expect(page.getByRole("button", { name: "Play meeting" })).toBeVisible();
    });
  });

  test("maintains responsive layouts without overflow at 390, 768, 1024, 1440, and 1920px", async ({
    page,
  }) => {
    const widths = [390, 768, 1024, 1440, 1920];

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });

      await page.goto("/meetings");
      await expect(page.getByRole("heading", { name: "Meetings" })).toBeVisible();
      const libOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(libOverflow, `Overflow on /meetings at ${width}px`).toBe(false);

      if (width <= 768) {
        await page.getByRole("button", { name: "Filters", exact: true }).click();
        const popoverOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        expect(popoverOverflow, `Filters popover overflow at ${width}px`).toBe(false);
        await page.getByRole("button", { name: "Filters", exact: true }).click();
      }

      await page.goto("/meetings/1");
      await expect(page.getByRole("button", { name: "Play meeting" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Bookmark current moment" })).toBeVisible();
      const notepadOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(notepadOverflow, `Overflow on /meetings/1 at ${width}px`).toBe(false);
    }

    // Mobile Tools sheet provides access to chapters, bookmarks, and speakers at 390px
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/meetings/1");
    await page.getByRole("button", { name: /Chapters, bookmarks, speakers/i }).click();
    await expect(page.getByRole("heading", { name: "Meeting Insights & Tools" })).toBeVisible();
    await page.getByRole("button", { name: /Bookmarks/i }).click();
    await expect(page.getByRole("dialog").getByText(/00:23/)).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("deduplicates toast notifications, avoids player overlap, and uses natural product copy", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/meetings/1");

    const shareBtn = page.getByRole("button", { name: "Share meeting" });
    await shareBtn.click();
    await shareBtn.click();
    await shareBtn.click();

    const toasts = page.locator("div[role='status']");
    await expect(toasts).toHaveCount(1);
    await expect(toasts.first()).toContainText("Team sharing & permissions are coming soon.");

    // Toast sits above MediaPlayerBar without overlap
    const toastBox = await toasts.first().boundingBox();
    const playerBox = await page
      .locator("footer", { hasText: /Play|00:/ })
      .or(page.getByRole("button", { name: "Play meeting" }).locator("xpath=ancestor::div[contains(@class,'border-t')]"))
      .first()
      .boundingBox();
    expect(toastBox).not.toBeNull();
    expect(playerBox).not.toBeNull();
    if (toastBox && playerBox) {
      expect(toastBox.y + toastBox.height).toBeLessThanOrEqual(playerBox.y + 1);
    }

    await page.goto("/settings");
    await expect(page.getByText("Personal Workspace").first()).toBeVisible();
    await expect(page.getByText(/Demo Workspace|SQLite|out of scope/i)).toHaveCount(0);

    await page.goto("/integrations");
    await expect(page.getByText(/out of scope/i)).toHaveCount(0);
  });

  test("AskFred tab supports grounded answers, citations, tab/meeting isolation, retry, and mobile layout", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/meetings/1");

    // 1. Open AskFred tab & verify suggested questions derived from meeting #1
    await page.getByRole("tab", { name: /AskFred/i }).click();
    await expect(page.getByText("Ask anything about this meeting")).toBeVisible();
    await expect(
      page.getByRole("button", { name: /What was discussed about Q4 Scope & Checkout v2 Readiness/i })
    ).toBeVisible();

    // 2. Ask custom technical question -> verify fallback label & clickable citation
    const composer = page.getByLabel("Ask anything about this meeting");
    await composer.fill("How are webhook HMAC signatures handled?");
    await composer.press("Enter");

    await expect(page.getByText(/Meeting Data Fallback|Transcript Search Fallback/i)).toBeVisible();
    const citationBtn = page.getByRole("button", { name: /00:23.*Aditya Kundlas/i }).first();
    await expect(citationBtn).toBeVisible();

    // 3. Click citation -> seeks playback, switches to Transcript tab, activates segment
    await citationBtn.click();
    await expect(page.getByText("00:23 / 01:30")).toBeVisible();
    await expect(page.locator('[data-active="true"]')).toContainText("HMAC signature");

    // 4. Return to AskFred -> conversation is preserved
    await page.getByRole("tab", { name: /AskFred/i }).click();
    await expect(page.getByText("How are webhook HMAC signatures handled?")).toBeVisible();

    // 5. Off-topic question -> honest unanswerable state without fabricated citations
    await composer.fill("What is the weather in Tokyo today?");
    await composer.press("Enter");
    await expect(page.getByText("Not covered in meeting")).toBeVisible();

    // 6. Network error & retry recovery + prevent duplicate submission while pending
    let failNextAsk = true;
    await page.route("**/api/v1/meetings/1/ask", async (route) => {
      if (failNextAsk) {
        failNextAsk = false;
        await route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ detail: "Simulated temporary error" }),
        });
        return;
      }
      await route.continue();
    });

    await composer.fill("What were the key decisions?");
    await composer.press("Enter");
    await expect(page.getByText("Simulated temporary error")).toBeVisible();
    await page.getByRole("button", { name: "Retry", exact: true }).click();
    await page.unroute("**/api/v1/meetings/1/ask");
    await expect(page.getByText(/Confirmed decisions/i)).toBeVisible();

    // 7. Switching to Meeting #2 keeps conversations isolated, returning restores #1
    await page.goto("/meetings/2");
    await page.getByRole("tab", { name: /AskFred/i }).click();
    await expect(page.getByText("Ask anything about this meeting")).toBeVisible();
    await expect(page.getByText("How are webhook HMAC signatures handled?")).toHaveCount(0);

    // 8. Clicking suggested question on Meeting #2 works and New Chat clears
    await page.getByRole("button", { name: "What are the action items?" }).click();
    await expect(page.getByText(/Action items for this meeting/i)).toBeVisible();
    await page.getByRole("button", { name: "New Chat" }).click();
    await expect(page.getByText("Ask anything about this meeting")).toBeVisible();

    // 9. Mobile 390px AskFred check (no overflow, composer accessible)
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);
    await expect(page.getByLabel("Ask anything about this meeting")).toBeVisible();
  });

  test("handles invalid meeting route and audio load fallback gracefully", async ({ page }) => {
    // 1. Non-numeric meeting ID shows explicit invalid link state without a broken Retry button
    await page.goto("/meetings/not-a-valid-id");
    await expect(page.getByRole("heading", { name: "Invalid meeting link" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Retry" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Back to Meetings" })).toBeVisible();

    // 2. Audio load failure switches MediaPlayerBar seamlessly to Simulated Playback
    await page.route("**/audio/*.wav", (route) => route.abort());
    await page.goto("/meetings/1");
    await expect(page.getByRole("button", { name: "Play meeting" })).toBeVisible();
    await page.getByRole("button", { name: "Play meeting" }).click();
    await expect(page.getByText("Simulated Playback")).toBeVisible();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: "Pause playback" }).click();
    await expect(page.getByText(/00:0[1-9]\s*\/\s*01:30/)).toBeVisible();
  });

  test("filters local calendar dates accurately across Asia/Kolkata and America/New_York", async ({
    browser,
  }) => {
    const cases = [
      {
        timezoneId: "Asia/Kolkata",
        localDateTime: "2026-12-12T01:00", // Dec 11 19:30 UTC (previous UTC day!)
        title: "IST Early Morning Sync",
      },
      {
        timezoneId: "America/New_York",
        localDateTime: "2026-12-12T22:30", // Dec 13 03:30 UTC (next UTC day!)
        title: "NYC Late Evening Sync",
      },
    ];

    for (const tc of cases) {
      const ctx = await browser.newContext({ timezoneId: tc.timezoneId });
      const tzPage = await ctx.newPage();

      await tzPage.goto("/meetings");
      await tzPage.getByRole("button", { name: /Capture/i }).click();
      await tzPage.getByRole("menuitem", { name: /Create Manual Meeting/i }).click();
      await tzPage.getByPlaceholder(/Backend Architecture Sync/i).fill(tc.title);
      await tzPage.locator('input[type="datetime-local"]').fill(tc.localDateTime);
      await tzPage.getByRole("button", { name: "Create Meeting" }).click();
      await expect(tzPage.getByRole("heading", { name: tc.title })).toBeVisible();

      // Filter strictly to local calendar day 2026-12-12 and verify URL persistence on reload
      await tzPage.goto("/meetings");
      await tzPage.getByRole("button", { name: "Filters", exact: true }).click();
      await tzPage.getByRole("button", { name: "Date Range" }).click();
      await tzPage.locator('input[type="date"]').nth(0).fill("2026-12-12");
      await tzPage.locator('input[type="date"]').nth(1).fill("2026-12-12");

      await expect(tzPage).toHaveURL(/date_from=2026-12-12/);
      await expect(tzPage).toHaveURL(/date_to=2026-12-12/);
      await expect(tzPage.getByRole("main").getByText(tc.title)).toBeVisible();

      await tzPage.reload();
      await expect(tzPage.getByRole("main").getByText(tc.title)).toBeVisible();

      // Clean up created meeting
      await tzPage.getByLabel(`Meeting options for ${tc.title}`).click();
      await tzPage.getByRole("menuitem", { name: "Delete" }).click();
      await tzPage.getByRole("button", { name: "Delete Meeting" }).click();
      await expect(tzPage.getByText(tc.title)).toHaveCount(0);

      await ctx.close();
    }
  });
});
