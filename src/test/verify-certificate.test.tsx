import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUseParams, mockVerifyCertificate } = vi.hoisted(() => ({
  mockUseParams: vi.fn<() => { token: string }>(),
  mockVerifyCertificate: vi.fn(),
}));

vi.mock("@tanstack/react-router", async () => {
  const actual = await vi.importActual<typeof import("@tanstack/react-router")>(
    "@tanstack/react-router",
  );
  return {
    ...actual,
    createFileRoute: () => (options: Record<string, unknown>) => ({
      ...options,
      options,
      useParams: mockUseParams,
    }),
  };
});

vi.mock("@/lib/students-data", () => ({
  verifyCertificate: mockVerifyCertificate,
}));

import { Route } from "@/routes/verify.$token";

const VALID_TOKEN = "3f2b6c1e-8a4d-4e7b-9c21-5d6f7a8b9c0d";
const component = Route.options.component;
if (!component) throw new Error("Verify route component is missing");
const VerifyPage: NonNullable<typeof component> = component;

function renderVerify(token: string) {
  mockUseParams.mockReturnValue({ token });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <VerifyPage />
    </QueryClientProvider>,
  );
}

describe("QR certificate verification page", () => {
  beforeEach(() => {
    mockUseParams.mockReset();
    mockVerifyCertificate.mockReset();
  });

  it("fetches the certificate record and displays the verified official school record badge", async () => {
    mockVerifyCertificate.mockResolvedValueOnce({
      kind: "bonafide",
      school_name: "जिल्हा परिषद प्राथमिक शाळा",
      gr_no: 125,
      full_name: "राहुल सुरेश पाटील",
      apaar_id: "123456789012",
      dob: "2014-05-10",
      class_name: "५ वी",
      issue_date: "2026-12-20",
    });

    renderVerify(VALID_TOKEN);

    await waitFor(() => {
      expect(screen.getByTestId("verified-badge")).toHaveTextContent(
        "Verified Official School Record / अधिकृत शाळा नोंद",
      );
    });
    expect(mockVerifyCertificate).toHaveBeenCalledWith(VALID_TOKEN);
    expect(screen.getByText("बोनाफाईड प्रमाणपत्र")).toBeInTheDocument();
    expect(screen.getByText("राहुल सुरेश पाटील")).toBeInTheDocument();
    expect(screen.getByText("125")).toBeInTheDocument();
    expect(screen.getByText("123456789012")).toBeInTheDocument();
    expect(screen.getByText("10/05/2014")).toBeInTheDocument();
    expect(screen.getByText("5 वी")).toBeInTheDocument();
    expect(screen.getByText("20/12/2026")).toBeInTheDocument();
    expect(screen.getByText(VALID_TOKEN)).toBeInTheDocument();
  });

  it("shows not found when no certificate matches the token", async () => {
    mockVerifyCertificate.mockResolvedValueOnce(null);

    renderVerify(VALID_TOKEN);

    await waitFor(() => {
      expect(screen.getByText("हे प्रमाणपत्र शाळेच्या नोंदीत सापडले नाही")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("verified-badge")).not.toBeInTheDocument();
  });

  it("rejects malformed tokens without querying the database", () => {
    renderVerify("not-a-valid-token");

    expect(mockVerifyCertificate).not.toHaveBeenCalled();
    expect(screen.getByText("हे प्रमाणपत्र शाळेच्या नोंदीत सापडले नाही")).toBeInTheDocument();
    expect(screen.queryByTestId("verified-badge")).not.toBeInTheDocument();
  });

  it("shows an error alert and retry button when verification fails", async () => {
    mockVerifyCertificate.mockRejectedValue(new Error("network error"));

    renderVerify(VALID_TOKEN);

    await waitFor(
      () => {
        expect(screen.getByRole("alert")).toHaveTextContent("पडताळणी करता आली नाही.");
      },
      { timeout: 4000 },
    );
    expect(screen.getByRole("button", { name: "पुन्हा तपासा" })).toBeInTheDocument();
    expect(screen.queryByTestId("verified-badge")).not.toBeInTheDocument();
    expect(
      screen.queryByText("हे प्रमाणपत्र शाळेच्या नोंदीत सापडले नाही"),
    ).not.toBeInTheDocument();
  });
});
