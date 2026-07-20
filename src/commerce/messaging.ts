import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/index.js";
import { required, requiredValue } from "../utils/validation.js";

/** The channel a message is dispatched over. */
export type MessageChannel = "WHATSAPP" | "SMS" | "EMAIL";

/** A message template (keyed by `templateKey` + `channel`). */
export interface MessageTemplate {
  id: string;
  templateKey: string;
  channel: string;
  body: string;
  active: boolean;
  createdAt: string;
}

/** A dispatched message and its delivery state. */
export interface Dispatch {
  id: string;
  templateKey: string;
  channel: string;
  recipient: string;
  renderedBody: string;
  status: string;
  providerRef: string | null;
  relatedRef: string | null;
  failureReason: string | null;
  createdAt: string;
  sentAt: string | null;
}

/** The body of `messaging.upsertTemplate`. All fields are required. */
export interface UpsertTemplateInput {
  templateKey: string;
  channel: MessageChannel;
  /** The template body, with `{{variable}}` placeholders. */
  body: string;
}

/** The body of `messaging.dispatch`. `templateKey`, `channel`, and `recipient` are required. */
export interface DispatchInput {
  templateKey: string;
  channel: MessageChannel;
  recipient: string;
  /** Values merged into the template's placeholders. */
  variables?: Record<string, string>;
  relatedRef?: string;
}

/** A WhatsApp Pay collection request sent to a payer. All money fields are integer minor units. */
export interface WhatsAppPayCollection {
  id: string;
  payerPhone: string | null;
  payerVpa: string | null;
  amountMinor: number;
  currency: string;
  status: string;
  description: string | null;
  providerRef: string | null;
  ledgerEntryId: string | null;
  relatedRef: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

/** The body of `messaging.whatsapp.createPay`. `amountMinor` is required; supply `payerPhone` and/or `payerVpa`. */
export interface CreateWhatsAppPayInput {
  payerPhone?: string;
  payerVpa?: string;
  amountMinor: number;
  currency?: string;
  description?: string;
  relatedRef?: string;
}

/** The body of `messaging.whatsapp.confirmPay`. */
export interface ConfirmWhatsAppPayInput {
  providerRef?: string;
  /** Whether the collection succeeded (default true). */
  success?: boolean;
}

/** The auto-reply dispatched in response to an inbound WhatsApp message. */
export interface WhatsAppReply {
  dispatchId: string;
  channel: string;
  recipient: string;
  body: string;
  status: string;
}

/** The body of `messaging.whatsapp.inbound` — an unwrapped inbound WhatsApp message. `from` and `messageId` are required. */
export interface InboundMessageInput {
  from: string;
  text?: string;
  messageId: string;
}

/** The result of processing an inbound WhatsApp message (parsed command + any reply). */
export interface InboundResult {
  messageId: string;
  from: string;
  command: string | null;
  processed: boolean;
  reply: WhatsAppReply | null;
}

/** A recorded inbound WhatsApp message. */
export interface InboundMessage {
  id: string;
  messageId: string;
  from: string;
  body: string | null;
  command: string | null;
  receivedAt: string;
}

/** WhatsApp-native payment collection and inbound-message (conversational) handling. */
export class WhatsAppService {
  constructor(private readonly t: Transport) {}

  /** Lists every WhatsApp Pay collection. */
  listPay(opts?: RequestOpts): Promise<WhatsAppPayCollection[]> {
    return this.t.get<WhatsAppPayCollection[]>("/v1/messaging/whatsapp/pay", opts);
  }

  /** Sends a WhatsApp Pay collection request to a payer (HTTP 201). */
  createPay(input: CreateWhatsAppPayInput, opts?: RequestOpts): Promise<WhatsAppPayCollection> {
    requiredValue("amountMinor", input.amountMinor);
    return this.t.post<WhatsAppPayCollection>("/v1/messaging/whatsapp/pay", input, opts);
  }

  /** Confirms (or fails) a WhatsApp Pay collection, posting to the ledger on success. */
  confirmPay(id: string, input: ConfirmWhatsAppPayInput = {}, opts?: RequestOpts): Promise<WhatsAppPayCollection> {
    required("id", id);
    return this.t.post<WhatsAppPayCollection>(`/v1/messaging/whatsapp/pay/${encodeURIComponent(id)}/confirm`, input, opts);
  }

  /** Lists recorded inbound WhatsApp messages. */
  listInbound(opts?: RequestOpts): Promise<InboundMessage[]> {
    return this.t.get<InboundMessage[]>("/v1/messaging/whatsapp/inbound", opts);
  }

  /** Ingests an inbound WhatsApp message, parsing any command and dispatching a reply. */
  inbound(input: InboundMessageInput, opts?: RequestOpts): Promise<InboundResult> {
    required("from", input.from);
    required("messageId", input.messageId);
    return this.t.post<InboundResult>("/v1/messaging/whatsapp/inbound", input, opts);
  }
}

/** WhatsApp-native (plus SMS/email) templated dispatch, emitted to the outbox for Qeet Notify. WhatsApp Pay + inbound handling live under `messaging.whatsapp`. */
export class MessagingService {
  /** WhatsApp Pay collections and inbound (conversational) message handling. */
  readonly whatsapp: WhatsAppService;

  constructor(private readonly t: Transport) {
    this.whatsapp = new WhatsAppService(t);
  }

  /** Creates or updates a template (upsert, keyed by templateKey + channel). */
  upsertTemplate(input: UpsertTemplateInput, opts?: RequestOpts): Promise<MessageTemplate> {
    required("templateKey", input.templateKey);
    requiredValue("channel", input.channel);
    required("body", input.body);
    return this.t.put<MessageTemplate>("/v1/messaging/templates", input, opts);
  }

  /** Lists every template. */
  listTemplates(opts?: RequestOpts): Promise<MessageTemplate[]> {
    return this.t.get<MessageTemplate[]>("/v1/messaging/templates", opts);
  }

  /** Renders a template and dispatches it to a recipient (HTTP 201). */
  dispatch(input: DispatchInput, opts?: RequestOpts): Promise<Dispatch> {
    required("templateKey", input.templateKey);
    requiredValue("channel", input.channel);
    required("recipient", input.recipient);
    return this.t.post<Dispatch>("/v1/messaging/dispatch", input, opts);
  }

  /** Lists every dispatch. */
  listDispatches(opts?: RequestOpts): Promise<Dispatch[]> {
    return this.t.get<Dispatch[]>("/v1/messaging/dispatches", opts);
  }

  /** Fetches a dispatch by ID. */
  getDispatch(dispatchId: string, opts?: RequestOpts): Promise<Dispatch> {
    required("dispatchId", dispatchId);
    return this.t.get<Dispatch>(`/v1/messaging/dispatches/${encodeURIComponent(dispatchId)}`, opts);
  }

  /** Marks a dispatch delivered, recording the provider's reference. */
  markDelivered(dispatchId: string, providerRef: string, opts?: RequestOpts): Promise<Dispatch> {
    required("dispatchId", dispatchId);
    required("providerRef", providerRef);
    return this.t.post<Dispatch>(`/v1/messaging/dispatches/${encodeURIComponent(dispatchId)}/delivered`, { providerRef }, opts);
  }

  /** Marks a dispatch failed, recording the reason. */
  markFailed(dispatchId: string, reason: string, opts?: RequestOpts): Promise<Dispatch> {
    required("dispatchId", dispatchId);
    required("reason", reason);
    return this.t.post<Dispatch>(`/v1/messaging/dispatches/${encodeURIComponent(dispatchId)}/failed`, { reason }, opts);
  }
}
