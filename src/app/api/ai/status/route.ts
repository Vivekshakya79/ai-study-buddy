import { getActiveProvider, getDefaultModel, isProviderConfigured } from "@/lib/ai/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * AI configuration status.
 *
 * Never exposes API keys or secrets — only whether the active provider is
 * configured and which model would be used.
 */
export async function GET() {
  const provider = getActiveProvider();
  return Response.json({
    provider,
    model: getDefaultModel(provider),
    configured: isProviderConfigured(provider),
    streaming: true,
  });
}