import { Type, type FunctionDeclaration } from '@google/genai';
import {
  addAgendaEvent,
  addChecklistItem,
  clearCompletedChecklist,
  deleteAgendaEvent,
  deleteChecklistItem,
  rememberNote,
  toggleChecklistItem
} from './data';
import type { AppData, ChecklistItem } from './types';

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'list_checklist',
    description: 'List the tasks on the local checklist.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'add_checklist_item',
    description: 'Add a task to the local daily checklist.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short task title.' },
        tag: {
          type: Type.STRING,
          enum: ['today', 'work', 'errands'],
          description: 'Optional category. Defaults to today.'
        }
      },
      required: ['title']
    }
  },
  {
    name: 'complete_checklist_item',
    description:
      'Mark a checklist task done or not done. Matches the closest title, case-insensitive.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Task title to match.' },
        completed: {
          type: Type.BOOLEAN,
          description: 'True to complete, false to reopen. Defaults to true.'
        }
      },
      required: ['title']
    }
  },
  {
    name: 'delete_checklist_item',
    description: 'Delete a task from the checklist. Matches the closest title.',
    parameters: {
      type: Type.OBJECT,
      properties: { title: { type: Type.STRING } },
      required: ['title']
    }
  },
  {
    name: 'clear_completed_tasks',
    description: 'Remove every completed task from the checklist.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'list_agenda',
    description: 'List upcoming agenda events on the local calendar.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'add_agenda_event',
    description:
      'Add an event to the local agenda. Resolve relative times against the current date/time in the system prompt.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        startIso: {
          type: Type.STRING,
          description: 'Event start as an ISO 8601 timestamp (e.g. 2026-12-09T15:00:00).'
        },
        durationMinutes: { type: Type.NUMBER, description: 'Length in minutes. Defaults to 60.' },
        location: { type: Type.STRING }
      },
      required: ['title', 'startIso']
    }
  },
  {
    name: 'delete_agenda_event',
    description: 'Delete an agenda event by title (closest match).',
    parameters: {
      type: Type.OBJECT,
      properties: { title: { type: Type.STRING } },
      required: ['title']
    }
  },
  {
    name: 'remember_fact',
    description:
      'Store a durable fact or preference about the user in local notes (e.g. "prefers morning workouts").',
    parameters: {
      type: Type.OBJECT,
      properties: { fact: { type: Type.STRING } },
      required: ['fact']
    }
  }
];

export interface ToolExecution {
  data: AppData;
  response: Record<string, unknown>;
}

function textArg(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  return typeof value === 'string' ? value.trim() : '';
}

function findTask(items: ChecklistItem[], query: string): ChecklistItem | undefined {
  const needle = query.trim().toLowerCase();
  if (!needle) return undefined;
  return (
    items.find((item) => item.title.toLowerCase() === needle) ??
    items.find((item) => item.title.toLowerCase().includes(needle)) ??
    items.find((item) => needle.includes(item.title.toLowerCase()))
  );
}

/**
 * Executes one Gemini function call against local data and returns the JSON
 * response plus the updated data. Pure apart from `new Date()`.
 */
export function runTool(name: string, args: Record<string, unknown>, data: AppData): ToolExecution {
  switch (name) {
    case 'list_checklist': {
      return {
        data,
        response: {
          open: data.checklist.filter((item) => !item.completed).length,
          items: data.checklist.map((item) => ({
            title: item.title,
            tag: item.tag,
            completed: item.completed
          }))
        }
      };
    }
    case 'add_checklist_item': {
      const title = textArg(args, 'title');
      if (!title) return { data, response: { error: 'title is required' } };
      const tag = textArg(args, 'tag') as 'today' | 'work' | 'errands';
      const next = addChecklistItem(data, title, tag || 'today');
      return {
        data: next,
        response: {
          added: title,
          open: next.checklist.filter((item) => !item.completed).length
        }
      };
    }
    case 'complete_checklist_item': {
      const title = textArg(args, 'title');
      const item = findTask(data.checklist, title);
      if (!item) {
        return {
          data,
          response: {
            error: `No task matched "${title}".`,
            openTasks: data.checklist.filter((entry) => !entry.completed).map((entry) => entry.title)
          }
        };
      }
      const completed = args.completed === undefined ? true : Boolean(args.completed);
      return {
        data: toggleChecklistItem(data, item.id, completed),
        response: { task: item.title, completed }
      };
    }
    case 'delete_checklist_item': {
      const title = textArg(args, 'title');
      const item = findTask(data.checklist, title);
      if (!item) {
        return { data, response: { error: `No task matched "${title}".` } };
      }
      return { data: deleteChecklistItem(data, item.id), response: { deleted: item.title } };
    }
    case 'clear_completed_tasks': {
      const removed = data.checklist.filter((item) => item.completed).length;
      return { data: clearCompletedChecklist(data), response: { removed } };
    }
    case 'list_agenda': {
      const now = Date.now();
      const events = data.agenda
        .filter((event) => new Date(event.startIso).getTime() >= now)
        .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime())
        .slice(0, 15)
        .map((event) => ({
          title: event.title,
          startIso: event.startIso,
          durationMinutes: event.durationMinutes,
          location: event.location
        }));
      return { data, response: { events } };
    }
    case 'add_agenda_event': {
      const title = textArg(args, 'title');
      const startIso = textArg(args, 'startIso');
      const start = new Date(startIso);
      if (!title) return { data, response: { error: 'title is required' } };
      if (!startIso || Number.isNaN(start.getTime())) {
        return {
          data,
          response: { error: 'startIso must be a valid ISO 8601 timestamp.' }
        };
      }
      const duration = Number(args.durationMinutes);
      const next = addAgendaEvent(
        data,
        title,
        start.toISOString(),
        Number.isFinite(duration) ? duration : 60,
        textArg(args, 'location') || undefined
      );
      return {
        data: next,
        response: { added: title, startIso: start.toISOString() }
      };
    }
    case 'delete_agenda_event': {
      const title = textArg(args, 'title').toLowerCase();
      const event = data.agenda.find((entry) => entry.title.toLowerCase() === title)
        ?? data.agenda.find((entry) => entry.title.toLowerCase().includes(title));
      if (!event) return { data, response: { error: `No event matched "${title}".` } };
      return { data: deleteAgendaEvent(data, event.id), response: { deleted: event.title } };
    }
    case 'remember_fact': {
      const fact = textArg(args, 'fact');
      if (!fact) return { data, response: { error: 'fact is required' } };
      return { data: rememberNote(data, fact), response: { remembered: fact } };
    }
    default:
      return { data, response: { error: `Unknown tool: ${name}` } };
  }
}
