import type { Command } from '../simulation/commands.ts';
import type { LayoutSnapshot, ReportSnapshot, Snapshot } from '../simulation/snapshot.ts';
import type { NewPark } from '../simulation/state.ts';
import type { ThoughtCount } from '../simulation/visitors/thoughts.ts';

export type MessageToWorker =
  | { readonly type: 'new'; readonly id: string; readonly park: NewPark }
  /** `from` names an earlier save of the same park to go back to. */
  | { readonly type: 'load'; readonly id: string; readonly from?: string | undefined }
  | { readonly type: 'command'; readonly command: Command; readonly reference: number }
  /** Asks for more about one Visitor in every snapshot, or about nobody. */
  | { readonly type: 'watch'; readonly visitor: number | null }
  | { readonly type: 'save'; readonly reference: number };

export type MessageToPage =
  | { readonly type: 'snapshot'; readonly snapshot: Snapshot }
  | { readonly type: 'layout'; readonly layout: LayoutSnapshot }
  | {
      readonly type: 'report';
      readonly report: ReportSnapshot;
      readonly thoughts: readonly ThoughtCount[];
    }
  /** Answers one command. `refusal` is missing if it worked. */
  | { readonly type: 'answer'; readonly reference: number; readonly refusal: string | undefined }
  /** Answers one request to save, or reports an autosave, which has no reference. */
  | {
      readonly type: 'saved';
      readonly reference: number | undefined;
      readonly savedAt: number;
      readonly problem: string | undefined;
    }
  | { readonly type: 'failed'; readonly reason: string };
