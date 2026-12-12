/** Tests der Live-Hinweise: nur wirklich neue Vorgänge werden gemeldet (DEF-024). */
import { describe, expect, it } from "vitest";

import { findNewActivity } from "@/components/live/LiveAlerts";
import type { ActivityItem } from "@/lib/types";

const item = (kind: ActivityItem["kind"], id: number, timestamp: string): ActivityItem => ({
  kind,
  id,
  title: `${kind} ${id}`,
  status: "offen",
  timestamp,
});

describe("findNewActivity", () => {
  it("meldet beim ersten Laden nichts (FE-UT-LIVE-01)", () => {
    const { fresh } = findNewActivity([item("conversation", 1, "2026-12-12T10:00:00")], null);
    expect(fresh).toEqual([]);
  });

  it("meldet einen später eingegangenen Vorgang (FE-UT-LIVE-02)", () => {
    const first = findNewActivity([item("conversation", 5, "2026-12-12T10:00:00")], null);
    const next = item("callback", 9, "2026-12-12T10:05:00");
    const { fresh } = findNewActivity([next, item("conversation", 5, "2026-12-12T10:00:00")], first.state);
    expect(fresh).toEqual([next]);
  });

  it("meldet keinen alten Vorgang, der nach dem Löschen in die Liste nachrutscht (FE-UT-LIVE-03, DEF-024)", () => {
    const first = findNewActivity(
      [item("appointment", 20, "2026-12-12T09:00:00"), item("conversation", 12, "2026-12-11T15:00:00")],
      null,
    );
    // Terminanfrage 20 wurde gelöscht; Gespräch 3 vom 08.12. rückt in die Liste nach
    const { fresh, state } = findNewActivity(
      [item("conversation", 12, "2026-12-11T15:00:00"), item("conversation", 3, "2026-12-08T11:00:00")],
      first.state,
    );
    expect(fresh).toEqual([]);
    // … und wird auch später nicht gemeldet
    expect(findNewActivity([item("conversation", 3, "2026-12-08T11:00:00")], state).fresh).toEqual([]);
  });

  it("meldet jeden neuen Vorgang nur einmal (FE-UT-LIVE-04)", () => {
    const first = findNewActivity([], null);
    const neu = item("appointment", 30, "2026-12-12T11:00:00");
    const second = findNewActivity([neu], first.state);
    expect(second.fresh).toEqual([neu]);
    expect(findNewActivity([neu], second.state).fresh).toEqual([]);
  });
});
