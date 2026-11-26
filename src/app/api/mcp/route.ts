import { NextRequest, NextResponse } from "next/server";
import { executeMcpToolInternal, OPENAI_TOOLS_DEFINITIONS, runWithWorkspace } from "@/lib/mcp-executor";
import { isMcpToolAllowedForRole } from "@/lib/auth-policy";

// Convert OpenAI tool definitions to MCP Tools format
const MCP_TOOLS = OPENAI_TOOLS_DEFINITIONS.map((t) => ({
  name: t.function.name,
  description: t.function.description,
  inputSchema: t.function.parameters,
}));

// GET: MCP Discovery & Metadata
export async function GET() {
  return NextResponse.json({
    jsonrpc: "2.0",
    name: "asia-plastik-finance-mcp",
    version: "2.0.0",
    description: "Model Context Protocol (MCP) Server for Asia Plastik Financial System",
    status: "active",
    capabilities: {
      tools: {
        list: true,
        call: true,
      },
    },
    toolsCount: MCP_TOOLS.length,
    tools: MCP_TOOLS.map((t) => ({ name: t.name, description: t.description })),
  });
}

// POST: MCP JSON-RPC 2.0 Handler
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { id = 1, method, params } = body;

    // Handle initialize (MCP standard handshake)
    if (method === "initialize") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: params?.protocolVersion || "2024-11-05",
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: {
            name: "asia-plastik-finance-mcp",
            version: "2.0.0",
          },
        },
      });
    }

    // Handle notifications/initialized
    if (method === "notifications/initialized") {
      return new NextResponse(null, { status: 204 });
    }

    // Handle ping
    if (method === "ping") {
      return NextResponse.json({ jsonrpc: "2.0", id, result: {} });
    }

    // Handle server/discover probe
    if (method === "server/discover") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          name: "asia-plastik-finance-mcp",
          version: "2.0.0",
          tools: MCP_TOOLS,
        },
      });
    }

    // Handle tools/list
    if (method === "tools/list" || method === "list_tools") {
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          tools: MCP_TOOLS,
        },
      });
    }

    // Handle tools/call
    if (method === "tools/call" || method === "call_tool") {
      const toolName = params?.name;
      const args = params?.arguments || {};
      const callerRole = (req.headers.get("x-user-role") || "").trim();

      if (callerRole) {
        const policy = isMcpToolAllowedForRole(callerRole, toolName);
        if (!policy.allowed) {
          return NextResponse.json(
            {
              jsonrpc: "2.0",
              id,
              error: {
                code: -32003,
                message: policy.reason || `Akses tool '${toolName}' ditolak untuk role '${callerRole}'.`,
              },
            },
            { status: 403 }
          );
        }
      }

      try {
        const wsId = req.headers.get("x-workspace-id") || args?.workspaceId || "default";
        const result = await runWithWorkspace(wsId, () => executeMcpToolInternal(toolName, args));
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: typeof result === "string" ? result : JSON.stringify(result, null, 2),
              },
            ],
          },
        });
      } catch (err: any) {
        return NextResponse.json({
          jsonrpc: "2.0",
          id,
          error: {
            code: -32601,
            message: err.message || `Tool '${toolName}' gagal dieksekusi.`,
          },
        });
      }
    }

    // Default error for unsupported methods
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      error: {
        code: -32600,
        message: "Invalid Request: Hanya method 'tools/list' dan 'tools/call' yang didukung.",
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: error?.message || "Internal server error in MCP handler",
        },
      },
      { status: 500 }
    );
  }
}
