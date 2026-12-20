import { Type, type FunctionDeclaration } from '@google/genai';
import {
  addAgendaEvent,
  addChecklistItem,
  addDocNote,
  deleteAgendaEvent,
  deleteChecklistItem,
  deleteDocNote,
  rememberNote,
  toggleChecklistItem,
  updateDocNote,
  updateSettings
} from './data';
import { THEMES, getTheme, type ThemeDefinition } from './themes';
import type { AppData, ChecklistItem, DocNote } from './types';

export const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'list_checklist',
    description: 'List the tasks on the local checklist.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'add_checklist_item',
    description:
      'Add a task to the local daily checklist. Always set tag accurately based on what the user says: "work" for work/office/project items, "errands" for shopping/chores/outside errands, or "today" for today/general/unspecified items.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short task title in English.' },
        tag: {
          type: Type.STRING,
          enum: ['today', 'work', 'errands'],
          description:
            'Category tag: pass "work" for work items, "errands" for errand items, or "today" for today items. Defaults to "today" only if the user did not specify a category.'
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
    description:
      'Delete a task from the checklist. Matches the closest title. Always confirm the exact matched title with the user before passing confirmed=true.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        confirmed: {
          type: Type.BOOLEAN,
          description: 'Set true only after the user explicitly confirms deleting this exact task.'
        }
      },
      required: ['title']
    }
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
    description:
      'Delete an agenda event by title (closest match). Always confirm the exact matched title with the user before passing confirmed=true.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        confirmed: {
          type: Type.BOOLEAN,
          description: 'Set true only after the user explicitly confirms deleting this exact event.'
        }
      },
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
  },
  {
    name: 'get_logs',
    description:
      'Read the user\'s daily logs/notes. Optionally pass date (YYYY-MM-DD) to filter to a specific day; omit to get recent logs.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        date: { type: Type.STRING, description: 'Optional YYYY-MM-DD date filter' }
      }
    }
  },
  {
    name: 'add_log_entry',
    description:
      'Add a new daily log entry. Optionally pass date (YYYY-MM-DD); defaults to today.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        content: { type: Type.STRING },
        date: { type: Type.STRING, description: 'Optional YYYY-MM-DD date (defaults to today)' }
      },
      required: ['content']
    }
  },
  {
    name: 'list_notes',
    description:
      'List all saved notes on the Notes page (separate from daily logs). Returns title, content, and updatedAt.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'create_note',
    description: 'Create a new note on the Notes page (separate from daily logs).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Note title.' },
        content: { type: Type.STRING, description: 'Note body content.' }
      },
      required: ['title']
    }
  },
  {
    name: 'update_note',
    description:
      'Update an existing note on the Notes page. Matches the closest title (case-insensitive). Provide newTitle and/or content to update.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Current title of the note to update.' },
        newTitle: { type: Type.STRING, description: 'Optional new title.' },
        content: { type: Type.STRING, description: 'Optional new body content.' }
      },
      required: ['title']
    }
  },
  {
    name: 'delete_note',
    description:
      'Delete a single note from the Notes page by title (closest match). Always confirm the exact matched title with the user before passing confirmed=true.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Title of the note to delete.' },
        confirmed: {
          type: Type.BOOLEAN,
          description: 'Set true only after the user explicitly confirms deleting this exact note.'
        }
      },
      required: ['title']
    }
  },
  {
    name: 'list_themes',
    description:
      'List all available ATOM app themes (id, code, name, light/dark scheme, subtitle) and indicate which theme is currently active.',
    parameters: { type: Type.OBJECT, properties: {} }
  },
  {
    name: 'switch_theme',
    description:
      'Switch the ATOM app theme. Matches by id, code, or closest name. Always state the exact matched theme name (and light/dark mode) and get explicit user confirmation before passing confirmed=true.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: {
          type: Type.STRING,
          description: 'Theme id, code (e.g. "15"), or name (e.g. "Kyoto", "E-Ink Paper", "Orbital Glass").'
        },
        confirmed: {
          type: Type.BOOLEAN,
          description: 'Set true only after the user explicitly confirms switching to this exact theme.'
        }
      },
      required: ['theme']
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

function findDocNote(items: DocNote[], query: string): DocNote | undefined {
  const needle = query.trim().toLowerCase();
  if (!needle) return undefined;
  return (
    items.find((item) => item.title.toLowerCase() === needle) ??
    items.find((item) => item.title.toLowerCase().includes(needle)) ??
    items.find((item) => needle.includes(item.title.toLowerCase()))
  );
}

function findTheme(query: string): ThemeDefinition | undefined {
  const needle = query.trim().toLowerCase();
  if (!needle) return undefined;
  return (
    THEMES.find((t) => t.id.toLowerCase() === needle) ??
    THEMES.find((t) => t.code === needle || t.code === needle.padStart(2, '0')) ??
    THEMES.find((t) => t.name.toLowerCase() === needle) ??
    THEMES.find((t) => t.name.toLowerCase().includes(needle) || needle.includes(t.id.toLowerCase())) ??
    THEMES.find((t) => needle.includes(t.name.toLowerCase()))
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
      if (args.confirmed !== true) {
        return {
          data,
          response: {
            needsConfirmation: true,
            matchedTitle: item.title,
            message: `Confirm with the user that they want to delete task "${item.title}" before calling again with confirmed=true.`
          }
        };
      }
      return { data: deleteChecklistItem(data, item.id), response: { deleted: item.title } };
    }
    case 'clear_completed_tasks': {
      return {
        data,
        response: { error: 'Bulk clearing tasks or logs is disabled to preserve history.' }
      };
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
      if (args.confirmed !== true) {
        return {
          data,
          response: {
            needsConfirmation: true,
            matchedTitle: event.title,
            message: `Confirm with the user that they want to delete event "${event.title}" before calling again with confirmed=true.`
          }
        };
      }
      return { data: deleteAgendaEvent(data, event.id), response: { deleted: event.title } };
    }
    case 'remember_fact': {
      const fact = textArg(args, 'fact');
      if (!fact) return { data, response: { error: 'fact is required' } };
      return { data: rememberNote(data, fact), response: { remembered: fact } };
    }
    case 'get_logs': {
      const dateFilter = textArg(args, 'date');
      const toYmd = (iso: string) => {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const entries = (
        dateFilter
          ? data.notes.filter((n) => toYmd(n.createdAt) === dateFilter)
          : data.notes.slice(-20)
      ).map((n) => ({
        id: n.id,
        content: n.text,
        date: toYmd(n.createdAt),
        createdAt: n.createdAt
      }));
      return {
        data,
        response: {
          date: dateFilter || 'recent',
          count: entries.length,
          entries
        }
      };
    }
    case 'add_log_entry': {
      const content = textArg(args, 'content');
      const date = textArg(args, 'date') || undefined;
      if (!content) return { data, response: { error: 'content is required' } };
      return {
        data: rememberNote(data, content, date),
        response: { added: content, date: date ?? 'today' }
      };
    }
    case 'list_notes': {
      const notes = (data.docNotes ?? []).map((n) => ({
        id: n.id,
        title: n.title,
        content: n.content,
        updatedAt: n.updatedAt
      }));
      return {
        data,
        response: {
          count: notes.length,
          notes
        }
      };
    }
    case 'create_note': {
      const title = textArg(args, 'title');
      const content = typeof args.content === 'string' ? args.content.trim() : '';
      if (!title) return { data, response: { error: 'title is required' } };
      const { data: next, note } = addDocNote(data, title, content);
      return {
        data: next,
        response: {
          created: true,
          id: note.id,
          title: note.title
        }
      };
    }
    case 'update_note': {
      const query = textArg(args, 'title');
      const notes = data.docNotes ?? [];
      const match = findDocNote(notes, query);
      if (!match) {
        return {
          data,
          response: {
            error: `No note matched "${query}".`,
            availableNotes: notes.map((n) => n.title)
          }
        };
      }
      const nextTitle = textArg(args, 'newTitle') || match.title;
      const nextContent = typeof args.content === 'string' ? args.content : match.content;
      return {
        data: updateDocNote(data, match.id, nextTitle, nextContent),
        response: {
          updated: true,
          previousTitle: match.title,
          title: nextTitle
        }
      };
    }
    case 'delete_note': {
      const query = textArg(args, 'title');
      const notes = data.docNotes ?? [];
      const match = findDocNote(notes, query);
      if (!match) {
        return {
          data,
          response: {
            error: `No note matched "${query}".`,
            availableNotes: notes.map((n) => n.title)
          }
        };
      }
      if (args.confirmed !== true) {
        return {
          data,
          response: {
            needsConfirmation: true,
            matchedTitle: match.title,
            message: `Confirm with the user that they want to delete note "${match.title}" before calling delete_note again with confirmed=true.`
          }
        };
      }
      return {
        data: deleteDocNote(data, match.id),
        response: { deleted: match.title }
      };
    }
    case 'list_themes': {
      const active = getTheme(data.settings.themeId);
      return {
        data,
        response: {
          currentThemeId: active.id,
          currentThemeName: active.name,
          currentScheme: active.scheme,
          themes: THEMES.map((t) => ({
            id: t.id,
            code: t.code,
            name: t.name,
            scheme: t.scheme,
            subtitle: t.subtitle,
            active: t.id === active.id
          }))
        }
      };
    }
    case 'switch_theme': {
      const query = textArg(args, 'theme');
      const match = findTheme(query);
      if (!match) {
        return {
          data,
          response: {
            error: `No theme matched "${query}".`,
            availableThemes: THEMES.map((t) => ({
              id: t.id,
              code: t.code,
              name: t.name,
              scheme: t.scheme
            }))
          }
        };
      }
      const current = getTheme(data.settings.themeId);
      if (match.id === current.id) {
        return {
          data,
          response: {
            switched: false,
            alreadyActive: true,
            themeId: current.id,
            name: current.name,
            scheme: current.scheme,
            message: `Already using "${current.name}" (${current.scheme}).`
          }
        };
      }
      if (args.confirmed !== true) {
        return {
          data,
          response: {
            needsConfirmation: true,
            currentTheme: { id: current.id, name: current.name, scheme: current.scheme },
            matchedTheme: { id: match.id, name: match.name, scheme: match.scheme },
            message: `Confirm with the user that they want to switch from "${current.name}" (${current.scheme}) to "${match.name}" (${match.scheme}) before calling switch_theme again with confirmed=true.`
          }
        };
      }
      return {
        data: updateSettings(data, { themeId: match.id }),
        response: {
          switched: true,
          themeId: match.id,
          name: match.name,
          scheme: match.scheme
        }
      };
    }
    default:
      return { data, response: { error: `Unknown tool: ${name}` } };
  }
}
