import type { Transport } from "@/transport/index.js";
import { AgenticMandatesService } from "./mandates.js";
import { AgenticMcpService } from "./mcp.js";

export { AgenticMandatesService } from "./mandates.js";
export type {
  AgenticMandate,
  MandateUse,
  MandateDetail,
  IssueMandateInput,
  AuthorizeInput,
  AuthorizationDecision,
} from "./mandates.js";

export { AgenticMcpService } from "./mcp.js";
export type { McpTool, McpManifest } from "./mcp.js";

/**
 * The agentic-commerce namespace, grouping every agent-facing resource under
 * `client.agentic`: `client.agentic.mandates` (scoped agent payment authority)
 * and `client.agentic.mcp` (the MCP tool manifest).
 */
export class AgenticResource {
  readonly mandates: AgenticMandatesService;
  readonly mcp: AgenticMcpService;

  constructor(t: Transport) {
    this.mandates = new AgenticMandatesService(t);
    this.mcp = new AgenticMcpService(t);
  }
}
