import { protectMutation } from "@/features/pilot/firebase-protection";
import { readBoundedJson, protectionResponse } from "@/features/pilot/security-module";
import { isSameOrigin } from "@/features/pilot/request-origin";
import { getVerifiedResident, hasPilotAccess } from "@/features/auth/session";
import { getEngagementModule } from "@/features/reports/firebase-engagement-store";
import { getPublicPilotConfiguration } from "@/features/admin/firebase-administration-store";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  if (
    !isSameOrigin(request) ||
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return Response.json(
      { error: "Invalid request." },
      { status: 403, headers },
    );
  try {
    const resident = await getVerifiedResident();
    if (!resident)
      return Response.json(
        { error: "Authentication required." },
        { status: 401, headers },
      );
    if (!(await hasPilotAccess(resident)))
      return Response.json(
        { error: "Pilot approval required." },
        { status: 403, headers },
      );
    const input = await readBoundedJson(request) as { category?: unknown; latitude?: unknown; longitude?: unknown } | null;
    const configuration = await getPublicPilotConfiguration();
    if (
      !input ||
      typeof input.category !== "string" ||
      !configuration.categories.some(
        (category) => category.active && category.id === input.category,
      ) ||
      typeof input.latitude !== "number" ||
      typeof input.longitude !== "number" ||
      !Number.isFinite(input.latitude) ||
      !Number.isFinite(input.longitude) ||
      Math.abs(input.latitude) > 90 ||
      Math.abs(input.longitude) > 180
    )
      return Response.json(
        { error: "Choose valid coordinates and a category." },
        { status: 422, headers },
      );
    await protectMutation(resident.uid, "suggestions");
    const suggestions = await getEngagementModule().suggestDuplicates({ category: input.category, latitude: input.latitude, longitude: input.longitude });
    return Response.json({ suggestions }, { headers });
  } catch (error) {
    const failure = protectionResponse(error);
    if (failure) return failure;
    return Response.json(
      { error: "Duplicate checking is unavailable. Retry later." },
      { status: error instanceof SyntaxError ? 400 : 503, headers },
    );
  }
}
