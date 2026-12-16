import forecastFactors from "@/data/yks-forecast-factors.json";
import { searchProgramGroup, searchPrograms } from "@/lib/yok-api-data";
import { forecastRank2027 } from "@/lib/yks-forecast";
import { codeOf, num, pick, scoreTypeOf } from "@/lib/program-utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const validProgram = (value) => value && typeof value === "object" && !Array.isArray(value);
const FORECAST_FIELD = /^(?:yil|kilavuzKodu|kilavuz_kodu|puanTuru|puan_turu|birimGrupId|birim_grup_id|minBasariSirasi|min_basari_sirasi|basariSirasi\d*|basari_sirasi_?\d*|rank_?\d*|kontenjan(?:Obs)?_?\d*|quota_?\d*|gkY?\d*|obkY?\d*|yerlesen_?\d*|yerlesenSayisi_?\d*|placed_?\d*|toplamdaTercihEdenAdaySayisi|toplamTercihEdenAdaySayisi|tercihEdenAdaySayisi|toplamTercihSayisi|tercihSayisi|birKontenjanaTalipOlanAdaySayisi|kontenjanBasinaTercihEden|tercihEdilmeYogunlugu|preferenceIntensity|sektorelPopulariteEndeksi|populariteEndeksi|sectorPopularityIndex)$/;

function sanitizedFallback(value) {
  if (!validProgram(value)) return null;
  const program = Object.fromEntries(
    Object.entries(value).filter(
      ([key, fieldValue]) =>
        FORECAST_FIELD.test(key)
        && (typeof fieldValue === "string" || typeof fieldValue === "number"),
    ),
  );
  program._forecastDataSource = "displayed-yok-record";
  return program;
}

export async function POST(request) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ message: "Geçerli bir JSON gövdesi gönderilmelidir." }, { status: 400 });
  }

  let fallbackProgram = sanitizedFallback(payload?.program);
  const requestedCode = String(payload?.kilavuzKodu || codeOf(fallbackProgram) || "").trim();
  if (!/^\d{5,15}$/.test(requestedCode)) {
    return Response.json({ message: "Geçerli bir YÖK program kodu gönderilmelidir." }, { status: 400 });
  }
  if (fallbackProgram && codeOf(fallbackProgram) !== requestedCode) fallbackProgram = null;

  let program = fallbackProgram;
  let peers = [];
  try {
    const live = await searchPrograms({
      filters: { kilavuzKodu: requestedCode },
      page: 0,
      size: 1,
    });
    const liveProgram = live.content?.[0];
    if (liveProgram && codeOf(liveProgram) === requestedCode) program = liveProgram;

    const groupId = num(pick(program, "birimGrupId", "birim_grup_id"));
    if (groupId) {
      const peerData = await searchProgramGroup({
        scoreType: scoreTypeOf(program),
        groupId,
        limit: 500,
      });
      peers = Array.isArray(peerData.content) ? peerData.content : [];
    }
  } catch {
    // The button still produces the closest estimate from the already displayed YÖK record.
  }

  if (!program) {
    return Response.json({ message: "Program verisi okunamadı." }, { status: 422 });
  }

  return Response.json(forecastRank2027(program, peers, forecastFactors), {
    headers: { "Cache-Control": "no-store" },
  });
}
