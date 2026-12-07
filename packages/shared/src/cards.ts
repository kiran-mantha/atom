export type ConnectorId =
  | 'system'
  | 'checklist'
  | 'logs'
  | 'calendar'
  | 'gmail'
  | 'job_tracker';

export interface ChecklistItem {
  id: string;
  title: string;
  tag: 'today' | 'errands' | 'work' | string;
  priority: number;
  completed: boolean;
  dueDate?: string;
  position: number;
  updatedAt: string;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  startIso: string;
  endIso: string;
  location?: string;
  description?: string;
  attendees?: string[];
  conflict?: boolean;
}

export interface EmailSummaryItem {
  threadId: string;
  sender: string;
  subject: string;
  snippet: string;
  timestamp: string;
  hasAppointmentHint?: boolean;
  extractedTime?: string;
}

export interface JobApplicationItem {
  id: string;
  company: string;
  role: string;
  stage: 'applied' | 'oa' | 'interview' | 'offer' | 'rejected';
  nextActionDate?: string;
  notes?: string;
}

export interface ImprovementIdeaItem {
  id: string;
  title: string;
  category: 'connector' | 'ux' | 'automation' | 'reliability';
  rationale: string;
  status: 'proposed' | 'accepted' | 'dismissed' | 'implemented';
  votes: number;
  createdAt: string;
}

export interface LogEntryItem {
  id: string;
  entryDate: string; // YYYY-MM-DD
  content: string;
  source: 'manual' | 'voice' | 'chat';
  createdAt: string;
}

export interface ConnectorStatus {
  id: ConnectorId;
  name: string;
  description: string;
  optional: boolean;
  enabled: boolean;
  healthy: boolean;
  reason?: string;
  tools: string[];
}

export type UiCard =
  | {
      cardId: string;
      connectorId: 'checklist';
      type: 'ChecklistCard';
      title: string;
      items: ChecklistItem[];
    }
  | {
      cardId: string;
      connectorId: 'system';
      type: 'SystemCapabilitiesCard';
      title: string;
      connectors: ConnectorStatus[];
      recentErrorsCount: number;
      runtimeInfo: {
        model: string;
        voiceActive: boolean;
        dbPath: string;
      };
    }
  | {
      cardId: string;
      connectorId: 'system';
      type: 'ImprovementIdeasCard';
      title: string;
      ideas: ImprovementIdeaItem[];
    }
  | {
      cardId: string;
      connectorId: 'calendar';
      type: 'CalendarCard';
      title: string;
      events: CalendarEventItem[];
    }
  | {
      cardId: string;
      connectorId: 'gmail';
      type: 'EmailListCard';
      title: string;
      emails: EmailSummaryItem[];
    }
  | {
      cardId: string;
      connectorId: 'job_tracker';
      type: 'JobPipelineCard';
      title: string;
      applications: JobApplicationItem[];
    }
  | {
      cardId: string;
      connectorId: 'logs';
      type: 'LogsCard';
      title: string;
      entries: LogEntryItem[];
      availableDates: string[];
    };

export interface CardLayout {
  cardId: string;
  cardType: UiCard['type'];
  connectorId: ConnectorId;
  zone: 'left_rail' | 'canvas';
  x: number;
  y: number;
  width: number;
  height: number;
  isCollapsed: boolean;
  zIndex: number;
}
