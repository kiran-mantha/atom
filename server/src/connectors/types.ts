import type { FunctionDeclaration } from '@google/genai';
import type {
  ConnectorId,
  PendingProposal,
  UiCard,
  UiContext
} from '@atom/shared';

export interface ToolExecutionContext {
  correlationId: string;
  uiContext: UiContext;
}

export type ToolExecutionResult =
  | {
      status: 'OK';
      data: unknown;
      cards?: UiCard[];
    }
  | {
      status: 'PENDING_APPROVAL';
      proposal: PendingProposal;
      cards?: UiCard[];
    }
  | {
      status: 'ERROR';
      message: string;
      recoverable: boolean;
    };

export interface AtomConnector {
  readonly id: ConnectorId;
  readonly name: string;
  readonly description: string;
  readonly optional: boolean;

  isEnabled(): boolean;
  getDisabledReason(): string | undefined;
  getToolDeclarations(): FunctionDeclaration[];
  getDefaultCard(): Promise<UiCard | null> | UiCard | null;

  executeTool(
    toolName: string,
    args: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult>;

  executeApprovedProposal?(
    toolName: string,
    payload: Record<string, unknown>,
    ctx: ToolExecutionContext
  ): Promise<ToolExecutionResult>;
}
