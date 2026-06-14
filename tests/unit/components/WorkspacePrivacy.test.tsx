import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { PARSE_PRIVACY_NOTICE, ENRICHMENT_DATA_NOTICE } from "@/lib/copy/privacy";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/(app)/workspace/actions", () => ({
  deleteOfferAction: vi.fn(),
  generateTeaserReportAction: vi.fn(),
  promoteAcceptedOfferAction: vi.fn(),
  reorderOfferAction: vi.fn(),
  saveCounterofferAction: vi.fn(),
  saveNegotiationScriptAction: vi.fn(),
  saveOfferAction: vi.fn(),
  savePriorityWeightsAction: vi.fn(),
  completeWorkspaceAction: vi.fn(),
  generateFullReportAction: vi.fn(),
  generateAiExportAction: vi.fn(),
  generateNegotiationScriptAction: vi.fn(),
  createCheckoutSessionAction: vi.fn(),
}));

import { WorkspaceDashboard } from "@/components/workspace/WorkspaceDashboard";

const baseProps = {
  workspace: {
    id: "ws-1",
    name: "Test",
    priorityWeights: { compensation: 1, location: 1, growth: 1, family: 1, worklife: 1 },
    inputVersion: 1,
    status: "active",
    currentOfferId: null,
    completedAt: null,
  },
  offers: [],
  offerMathById: {},
  reportRuns: [],
  entitlement: { active: false, reportsRemaining: 0, expiresAt: null, pass: null },
  latestFullReportId: null,
  activeFullReport: null,
  latestTeaserSnapshot: null,
  latestNegotiation: null,
  latestNegotiationRunId: null,
  showStaleBanner: false,
  userEmail: "test@test.com",
};

describe("WorkspaceDashboard privacy", () => {
  it("shows parse privacy notice when add form is open", () => {
    render(<WorkspaceDashboard {...baseProps} />);
    expect(screen.getByText(PARSE_PRIVACY_NOTICE.title)).toBeInTheDocument();
  });

  it("shows enrichment data notice near full report", () => {
    render(<WorkspaceDashboard {...baseProps} />);
    expect(screen.getByText(ENRICHMENT_DATA_NOTICE)).toBeInTheDocument();
  });
});
