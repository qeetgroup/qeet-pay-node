import type { RequestOpts } from "@/client/options.js";
import type { Transport } from "@/transport/index.js";

/** One tool advertised by the Qeet Pay MCP server. */
export interface McpTool {
  name: string;
  description: string | null;
  requiredScope: string | null;
  /** JSON Schema describing the tool's input. */
  inputSchema: Record<string, unknown>;
}

/** The Model Context Protocol manifest — the tools an AI agent may call. */
export interface McpManifest {
  protocolVersion: string;
  server: string;
  version: string;
  description: string | null;
  tools: McpTool[];
}

/** The MCP surface — the tool manifest an AI agent discovers Qeet Pay through. */
export class AgenticMcpService {
  constructor(private readonly t: Transport) {}

  /** Reads the MCP tool manifest. */
  manifest(opts?: RequestOpts): Promise<McpManifest> {
    return this.t.get<McpManifest>("/v1/agentic/mcp/manifest", opts);
  }
}
