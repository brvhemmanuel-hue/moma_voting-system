import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { requireStudent } from "@/lib/auth";

interface IncomingVote {
  position_id: number;
  candidate_id: number;
  vote_type: "standard" | "yes" | "no";
}

export async function POST(request: NextRequest) {
  const guard = await requireStudent();
  if (guard instanceof NextResponse) return guard;

  const body = await request.json().catch(() => null);
  const votes: IncomingVote[] = Array.isArray(body?.votes) ? body.votes : [];

  if (votes.length === 0) {
    return NextResponse.json({ error: "No votes were submitted." }, { status: 400 });
  }

  // Validate the ballot covers every position exactly once, every candidate
  // really belongs to the claimed position, and the vote type matches whether
  // the position is contested (standard) or unopposed (yes/no).
  const positions = (await sql`SELECT id FROM positions`) as { id: number }[];
  const positionIds = new Set(positions.map((p) => p.id));

  const candidates = (await sql`SELECT id, position_id FROM candidates`) as { id: number; position_id: number }[];
  const candidateById = new Map(candidates.map((c) => [c.id, c]));
  const candidateCountByPosition = new Map<number, number>();
  for (const c of candidates) {
    candidateCountByPosition.set(c.position_id, (candidateCountByPosition.get(c.position_id) ?? 0) + 1);
  }

  if (votes.length !== positionIds.size) {
    return NextResponse.json(
      { error: "Please make a selection for every position before submitting." },
      { status: 400 }
    );
  }

  const seenPositions = new Set<number>();
  for (const vote of votes) {
    if (!positionIds.has(vote.position_id)) {
      return NextResponse.json({ error: "Invalid position in submission." }, { status: 400 });
    }
    if (seenPositions.has(vote.position_id)) {
      return NextResponse.json({ error: "Duplicate position in submission." }, { status: 400 });
    }
    seenPositions.add(vote.position_id);

    const candidate = candidateById.get(vote.candidate_id);
    if (!candidate || candidate.position_id !== vote.position_id) {
      return NextResponse.json({ error: "Invalid candidate selection." }, { status: 400 });
    }

    const isUnopposed = (candidateCountByPosition.get(vote.position_id) ?? 0) === 1;
    if (isUnopposed && vote.vote_type !== "yes" && vote.vote_type !== "no") {
      return NextResponse.json({ error: "Please choose YES or NO for unopposed positions." }, { status: 400 });
    }
    if (!isUnopposed && vote.vote_type !== "standard") {
      return NextResponse.json({ error: "Invalid vote type for a contested position." }, { status: 400 });
    }
  }

  const candidateIds = votes.map((v) => v.candidate_id);
  const positionIdList = votes.map((v) => v.position_id);
  const voteTypes = votes.map((v) => v.vote_type);

  try {
    // ONE atomic statement:
    //  1. "claim" the pass key (flip used=false -> true). Only one request can
    //     ever win this, even if the same key is submitted twice at once.
    //  2. insert the ballot rows ONLY if the claim succeeded.
    // The votes carry no reference to the pass key, so ballots stay anonymous.
    const inserted = (await sql`
      WITH claimed AS (
        UPDATE passkeys
        SET used = true, used_at = now()
        WHERE id = ${guard.passkeyId} AND used = false
        RETURNING id
      )
      INSERT INTO votes (candidate_id, position_id, vote_type)
      SELECT v.candidate_id, v.position_id, v.vote_type
      FROM claimed
      CROSS JOIN unnest(${candidateIds}::int[], ${positionIdList}::int[], ${voteTypes}::text[])
        AS v(candidate_id, position_id, vote_type)
      RETURNING id
    `) as { id: string }[];

    if (inserted.length === 0) {
      return NextResponse.json(
        { error: "This pass key has already been used or is no longer valid." },
        { status: 403 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Failed to record your vote. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
