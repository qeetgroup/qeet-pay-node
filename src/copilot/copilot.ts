import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";
import { required } from "@/utils/validation.js";

/** A structured figure cited in a copilot answer. */
export interface CopilotFigure {
  key: string;
  label: string;
  /** The figure's value — a number, string, or minor-unit amount depending on `unit`. */
  value: unknown;
  unit: string | null;
}

/** A grounded answer from the finance copilot. */
export interface CopilotAnswer {
  conversationId: string;
  messageId: string;
  surface: string;
  question: string;
  answer: string;
  figures: CopilotFigure[];
  citations: string[];
  confidence: number;
  fellBack: boolean;
  requiresHumanReview: boolean;
  aiDecisionId: string | null;
  model: string;
}

/** The body of a copilot ask. `question` is required; pass `conversationId` to continue a thread. */
export interface AskInput {
  conversationId?: string;
  question: string;
}

/** One turn in a copilot conversation. */
export interface CopilotMessage {
  id: string;
  role: string;
  content: string;
  /** Any figures for the turn, as a raw JSON string. */
  figuresJson: string | null;
  confidence: number | null;
  fellBack: boolean;
  aiDecisionId: string | null;
  createdAt: string;
}

/** A copilot conversation, list view. */
export interface ConversationSummary {
  id: string;
  surface: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

/** A copilot conversation with its full message history. */
export interface Conversation {
  id: string;
  surface: string;
  title: string | null;
  messages: CopilotMessage[];
}

/**
 * The finance copilot — a grounded, auditable natural-language interface over
 * the merchant's own data, with a general surface plus treasury- and
 * reconciliation-specialised surfaces, and persistent conversations.
 */
export class CopilotService {
  constructor(private readonly t: Transport) {}

  /** Asks the general finance copilot. */
  query(input: AskInput, opts?: RequestOpts): Promise<CopilotAnswer> {
    required("question", input.question);
    return this.t.post<CopilotAnswer>("/v1/copilot/query", input, opts);
  }

  /** Asks the treasury-specialised copilot surface. */
  treasuryAsk(input: AskInput, opts?: RequestOpts): Promise<CopilotAnswer> {
    required("question", input.question);
    return this.t.post<CopilotAnswer>("/v1/copilot/treasury/ask", input, opts);
  }

  /** Asks the reconciliation-specialised copilot surface. */
  reconciliationAsk(input: AskInput, opts?: RequestOpts): Promise<CopilotAnswer> {
    required("question", input.question);
    return this.t.post<CopilotAnswer>("/v1/copilot/reconciliation/ask", input, opts);
  }

  /** Lists every copilot conversation. */
  listConversations(opts?: RequestOpts): Promise<ConversationSummary[]> {
    return this.t.get<ConversationSummary[]>("/v1/copilot/conversations", opts);
  }

  /** Fetches a conversation (with its messages) by ID. */
  getConversation(conversationId: string, opts?: RequestOpts): Promise<Conversation> {
    required("conversationId", conversationId);
    return this.t.get<Conversation>(`/v1/copilot/conversations/${encodeURIComponent(conversationId)}`, opts);
  }
}
