import { fetchWhatsAppPreview } from "../src/lib/whatsappPreview.js";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed." });
  }

  try {
    const requestUrl = new URL(request.url, `https://${request.headers.host || "links.ymrglobal.org"}`);
    const preview = await fetchWhatsAppPreview(requestUrl.searchParams.get("url") || "");
    // Invite metadata is shared across visitors and changes rarely. Cache at the
    // Vercel edge for a week so normal page views do not reinvoke this function.
    response.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000");
    return response.status(200).json(preview);
  } catch (error) {
    response.setHeader("Cache-Control", "no-store");
    const message = error.message || "Unable to read WhatsApp invite preview.";
    const status = message.startsWith("Only public") || message.startsWith("Enter a valid") ? 400 : 502;
    return response.status(status).json({ error: message });
  }
}
