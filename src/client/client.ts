import { Transport } from "../transport/http.js";
import type { QeetPayConfig } from "./config.js";

import { PaymentsService, PaymentLinksService, OrchestrationService } from "../payments/index.js";
import { PayoutsService, PayoutBatchesService } from "../payouts/index.js";
import { PlansService, SubscriptionsService, InvoicesService, BillingService, MandatesService, DunningService } from "../billing/index.js";
import { GstResource } from "../gst/index.js";
import { ItcService, TdsService } from "../tax/index.js";
import { LedgerService, SettlementsService, RevRecService } from "../ledger/index.js";
import { LendingService, BnplService, CardsService, InsuranceService, EscrowService } from "../credit/index.js";
import { VirtualAccountsService, CrossBorderService, MarketplaceService, MessagingService, EsgService } from "../commerce/index.js";
import { AnalyticsService, KybService, WebhooksService, MerchantsService } from "../operations/index.js";
import { KycService } from "../kyc/index.js";
import { AmlService } from "../aml/index.js";
import { FraudService } from "../fraud/index.js";
import { AiService } from "../ai/index.js";
import { AgenticResource } from "../agentic/index.js";
import { CopilotService } from "../copilot/index.js";
import { TreasuryService } from "../treasury/index.js";
import { PayrollService } from "../payroll/index.js";
import { OfflineResource } from "../offline/index.js";
import { OndcService } from "../ondc/index.js";
import { AccountingService } from "../accounting/index.js";

/**
 * The Qeet Pay API client. Construct once with `new QeetPay(config)` and reuse
 * it; it is safe for concurrent use. Every resource sits directly on the
 * instance as a property — one property access away: `client.payments`,
 * `client.payouts`, `client.gst.invoices`.
 */
export class QeetPay {
  private readonly transport: Transport;

  // Payments — acceptance, links, and smart provider orchestration.
  readonly payments: PaymentsService;
  readonly paymentLinks: PaymentLinksService;
  readonly orchestration: OrchestrationService;

  // Payouts — single disbursements and bulk batches (maker-checker).
  readonly payouts: PayoutsService;
  readonly payoutBatches: PayoutBatchesService;

  // Billing — plans, subscriptions, invoices, usage, mandates, dunning.
  readonly plans: PlansService;
  readonly subscriptions: SubscriptionsService;
  readonly invoices: InvoicesService;
  readonly billing: BillingService;
  readonly mandates: MandatesService;
  readonly dunning: DunningService;

  // GST & tax — invoices/notes/e-invoice/returns, plus ITC and TDS/TCS.
  readonly gst: GstResource;
  readonly itc: ItcService;
  readonly tds: TdsService;

  // Ledger & treasury — double-entry ledger, settlements + reconciliation, revenue recognition.
  readonly ledger: LedgerService;
  readonly settlements: SettlementsService;
  readonly revrec: RevRecService;

  // Credit & embedded finance — lending, BNPL, cards, insurance, escrow.
  readonly lending: LendingService;
  readonly bnpl: BnplService;
  readonly cards: CardsService;
  readonly insurance: InsuranceService;
  readonly escrow: EscrowService;

  // Commerce — virtual accounts, cross-border, marketplace splits, messaging, ESG.
  readonly virtualAccounts: VirtualAccountsService;
  readonly crossborder: CrossBorderService;
  readonly marketplace: MarketplaceService;
  readonly messaging: MessagingService;
  readonly esg: EsgService;

  // Operations — analytics, KYB, webhooks, merchant onboarding + identity.
  readonly analytics: AnalyticsService;
  readonly kyb: KybService;
  readonly webhooks: WebhooksService;
  readonly merchants: MerchantsService;

  // Compliance & risk — customer KYC, AML/CFT, fraud decisions.
  readonly kyc: KycService;
  readonly aml: AmlService;
  readonly fraud: FraudService;

  // AI & agentic — the AI gateway, agent mandates + MCP, and the finance copilot.
  readonly ai: AiService;
  readonly agentic: AgenticResource;
  readonly copilot: CopilotService;

  // Treasury & payroll — cash sweeps + idle-cash advice, bulk salary runs.
  readonly treasury: TreasuryService;
  readonly payroll: PayrollService;

  // Rails & networks — offline/assisted payments, ONDC, accounting exports.
  readonly offline: OfflineResource;
  readonly ondc: OndcService;
  readonly accounting: AccountingService;

  constructor(config: QeetPayConfig) {
    const t = new Transport({
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      maxRetries: config.maxRetries,
      headers: config.headers,
      userAgent: config.userAgent,
      logger: config.logger,
      fetch: config.fetch,
    });
    this.transport = t;

    this.payments = new PaymentsService(t);
    this.paymentLinks = new PaymentLinksService(t);
    this.orchestration = new OrchestrationService(t);

    this.payouts = new PayoutsService(t);
    this.payoutBatches = new PayoutBatchesService(t);

    this.plans = new PlansService(t);
    this.subscriptions = new SubscriptionsService(t);
    this.invoices = new InvoicesService(t);
    this.billing = new BillingService(t);
    this.mandates = new MandatesService(t);
    this.dunning = new DunningService(t);

    this.gst = new GstResource(t);
    this.itc = new ItcService(t);
    this.tds = new TdsService(t);

    this.ledger = new LedgerService(t);
    this.settlements = new SettlementsService(t);
    this.revrec = new RevRecService(t);

    this.lending = new LendingService(t);
    this.bnpl = new BnplService(t);
    this.cards = new CardsService(t);
    this.insurance = new InsuranceService(t);
    this.escrow = new EscrowService(t);

    this.virtualAccounts = new VirtualAccountsService(t);
    this.crossborder = new CrossBorderService(t);
    this.marketplace = new MarketplaceService(t);
    this.messaging = new MessagingService(t);
    this.esg = new EsgService(t);

    this.analytics = new AnalyticsService(t);
    this.kyb = new KybService(t);
    this.webhooks = new WebhooksService(t);
    this.merchants = new MerchantsService(t);

    this.kyc = new KycService(t);
    this.aml = new AmlService(t);
    this.fraud = new FraudService(t);

    this.ai = new AiService(t);
    this.agentic = new AgenticResource(t);
    this.copilot = new CopilotService(t);

    this.treasury = new TreasuryService(t);
    this.payroll = new PayrollService(t);

    this.offline = new OfflineResource(t);
    this.ondc = new OndcService(t);
    this.accounting = new AccountingService(t);
  }

  /** The configured base URL. */
  getBaseUrl(): string {
    return this.transport.getBaseUrl();
  }
}
