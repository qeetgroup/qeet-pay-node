import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The kind of card being issued. */
export type CardType = "EXPENSE" | "WALLET";

/** A card summary. */
export interface CardSummary {
  id: string;
  holderRef: string;
  type: string;
  maskedPan: string;
  currency: string;
  balanceMinor: number;
  status: string;
  createdAt: string;
  closedAt: string | null;
}

/** One transaction on a card. */
export interface CardTransaction {
  type: string;
  amountMinor: number;
  ledgerEntryId: string | null;
  description: string | null;
  createdAt: string;
}

/** A card with its transaction history. */
export interface Card {
  card: CardSummary;
  transactions: CardTransaction[];
}

/** The body of `cards.issue`. All fields are required. */
export interface IssueCardInput {
  holderRef: string;
  type: CardType;
  currency: string;
}

/** The body of `cards.spend`. `amountMinor` is required. */
export interface CardSpendInput {
  amountMinor: number;
  description?: string;
}

/** Virtual / expense / wallet cards: issue, load, spend, freeze, close. */
export class CardsService {
  constructor(private readonly t: Transport) {}

  /** Issues a new card (HTTP 201). */
  issue(input: IssueCardInput, opts?: RequestOpts): Promise<Card> {
    required("holderRef", input.holderRef);
    requiredValue("type", input.type);
    required("currency", input.currency);
    return this.t.post<Card>("/v1/cards", input, opts);
  }

  /** Lists every card. */
  list(opts?: RequestOpts): Promise<CardSummary[]> {
    return this.t.get<CardSummary[]>("/v1/cards", opts);
  }

  /** Fetches a card (with transactions) by ID. */
  get(cardId: string, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    return this.t.get<Card>(`/v1/cards/${encodeURIComponent(cardId)}`, opts);
  }

  /** Loads funds onto a card. */
  load(cardId: string, amountMinor: number, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    requiredValue("amountMinor", amountMinor);
    return this.t.post<Card>(`/v1/cards/${encodeURIComponent(cardId)}/load`, { amountMinor }, opts);
  }

  /** Records a spend against a card. */
  spend(cardId: string, input: CardSpendInput, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<Card>(`/v1/cards/${encodeURIComponent(cardId)}/spend`, input, opts);
  }

  /** Freezes a card (blocks spend). */
  freeze(cardId: string, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    return this.t.post<Card>(`/v1/cards/${encodeURIComponent(cardId)}/freeze`, undefined, opts);
  }

  /** Unfreezes a card. */
  unfreeze(cardId: string, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    return this.t.post<Card>(`/v1/cards/${encodeURIComponent(cardId)}/unfreeze`, undefined, opts);
  }

  /** Closes a card permanently. */
  close(cardId: string, opts?: RequestOpts): Promise<Card> {
    required("cardId", cardId);
    return this.t.post<Card>(`/v1/cards/${encodeURIComponent(cardId)}/close`, undefined, opts);
  }
}
