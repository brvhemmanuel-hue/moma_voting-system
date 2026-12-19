export interface Position {
  id: number;
  position_name: string;
  sort_order: number;
}

export interface Candidate {
  id: number;
  fullname: string;
  photo: string | null;
  position_id: number;
  manifesto: string | null;
}

export interface Passkey {
  id: number;
  code: string;
  batch_label: string;
  used: boolean;
  used_at: string | null;
  created_at: string;
}

export type VoteType = "standard" | "yes" | "no";

export interface CandidateResult {
  id: number;
  fullname: string;
  photo: string | null;
  vote_count: number;
  percent: number;
  is_leading: boolean;
}

export interface PositionResult {
  position: Position;
  isUnopposed: boolean;
  isTie: boolean;
  totalVotes: number;
  candidates: CandidateResult[];
  // Only populated when isUnopposed is true
  yesCount?: number;
  noCount?: number;
  yesPercent?: number;
  noPercent?: number;
  isElected?: boolean;
}
