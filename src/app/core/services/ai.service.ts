import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { IssuePriority, IssueStatusDisplay, IssueType, JIssue } from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { Observable, throwError } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiIssueSuggestion {
  title: string;
  description: string;
  type: IssueType;
  priority: IssuePriority;
  assigneeIds: string[];
}

interface AiCompletionRequest {
  model: string;
  messages: AiChatMessage[];
  temperature: number;
  response_format?: {
    type: 'json_object';
  };
}

interface AiCompletionResponse {
  choices: {
    message: {
      role: string;
      content: string;
    };
  }[];
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private readonly endpoint = 'https://api.openai.com/v1/chat/completions';

  constructor(private _http: HttpClient) {}

  generateIssueDraft(prompt: string, users: JUser[]): Observable<AiIssueSuggestion> {
    const system = [
      'You help a team write Jira issues.',
      'Given a rough idea, write a clear issue.',
      'Respond with a single JSON object using exactly these keys:',
      '"title" (string), "description" (string with simple HTML),',
      `"type" (one of ${Object.values(IssueType).join(', ')}),`,
      `"priority" (one of ${Object.values(IssuePriority).join(', ')}),`,
      `"assigneeIds" (array of user ids chosen from ${this.describeUsers(users)}).`
    ].join(' ');
    const messages: AiChatMessage[] = [
      { role: 'system', content: `${system} Reply with json only.` },
      { role: 'user', content: prompt }
    ];
    return this.completeJson(messages).pipe(
      map((content) => this.parseIssueSuggestion(content, this.issueDefaults()))
    );
  }

  suggestIssueFields(issue: JIssue, users: JUser[]): Observable<AiIssueSuggestion> {
    const system = [
      'You are a Jira triage assistant.',
      'Given an issue title and description, suggest the best type, priority and assignees.',
      'Respond with a single JSON object using exactly these keys:',
      '"title" (unchanged string), "description" (unchanged string),',
      `"type" (one of ${Object.values(IssueType).join(', ')}),`,
      `"priority" (one of ${Object.values(IssuePriority).join(', ')}),`,
      `"assigneeIds" (array of user ids chosen from ${this.describeUsers(users)}).`
    ].join(' ');
    const messages: AiChatMessage[] = [
      { role: 'system', content: `${system} Reply with json only.` },
      {
        role: 'user',
        content: `Title: ${issue.title}\nDescription: ${this.stripHtml(issue.description)}`
      }
    ];
    const defaults: AiIssueSuggestion = {
      title: issue.title,
      description: issue.description,
      type: issue.type ?? IssueType.TASK,
      priority: issue.priority ?? IssuePriority.MEDIUM,
      assigneeIds: issue.userIds ?? []
    };
    return this.completeJson(messages).pipe(map((content) => this.parseIssueSuggestion(content, defaults)));
  }

  summarizeIssue(issue: JIssue): Observable<string> {
    const messages: AiChatMessage[] = [
      {
        role: 'system',
        content:
          'You summarize Jira issues for busy teammates. Reply with 2 or 3 short sentences in plain text, no markdown.'
      },
      {
        role: 'user',
        content: [
          `Title: ${issue.title}`,
          `Type: ${issue.type}`,
          `Status: ${IssueStatusDisplay[issue.status] ?? issue.status}`,
          `Priority: ${issue.priority}`,
          `Description: ${this.stripHtml(issue.description)}`
        ].join('\n')
      }
    ];
    return this.complete(messages);
  }

  suggestComment(issue: JIssue): Observable<string> {
    const messages: AiChatMessage[] = [
      {
        role: 'system',
        content:
          'You draft a helpful, friendly comment on a Jira issue. Reply with the comment text only, no markdown.'
      },
      {
        role: 'user',
        content: [
          `Title: ${issue.title}`,
          `Status: ${issue.status}`,
          `Description: ${this.stripHtml(issue.description)}`
        ].join('\n')
      }
    ];
    return this.complete(messages);
  }

  askAboutIssues(question: string, issues: JIssue[]): Observable<string> {
    const context = issues
      .slice(0, 25)
      .map((issue) => `- [${issue.status}] (${issue.priority}) ${issue.title}`)
      .join('\n');
    const messages: AiChatMessage[] = [
      {
        role: 'system',
        content:
          'You are an assistant inside a Jira board. Answer questions about the issues below. Be concise and use plain text.'
      },
      {
        role: 'user',
        content: `Issues:\n${context || 'No issues.'}\n\nQuestion: ${question}`
      }
    ];
    return this.complete(messages);
  }

  private completeJson(messages: AiChatMessage[]): Observable<string> {
    return this.complete(messages, true);
  }

  private complete(messages: AiChatMessage[], json = false): Observable<string> {
    if (!environment.openAiApiKey) {
      return throwError(
        () => new Error('Missing OpenAI API key. Add openAiApiKey to your environment file.')
      );
    }
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${environment.openAiApiKey}`
    });
    const body: AiCompletionRequest = {
      model: environment.openAiModel,
      messages,
      temperature: 0.3
    };
    if (json) {
      body.response_format = { type: 'json_object' };
    }
    return this._http
      .post<AiCompletionResponse>(this.endpoint, body, { headers })
      .pipe(map((response) => response.choices?.[0]?.message?.content?.trim() ?? ''));
  }

  private parseIssueSuggestion(raw: string, fallback: AiIssueSuggestion): AiIssueSuggestion {
    const data = this.safeJson<Partial<AiIssueSuggestion>>(raw);
    const type =
      data.type && Object.values(IssueType).includes(data.type as IssueType)
        ? (data.type as IssueType)
        : fallback.type;
    const priority =
      data.priority && Object.values(IssuePriority).includes(data.priority as IssuePriority)
        ? (data.priority as IssuePriority)
        : fallback.priority;
    return {
      title: typeof data.title === 'string' && data.title.trim() ? data.title : fallback.title,
      description: typeof data.description === 'string' ? data.description : fallback.description,
      type,
      priority,
      assigneeIds: Array.isArray(data.assigneeIds)
        ? data.assigneeIds.filter((id): id is string => typeof id === 'string')
        : fallback.assigneeIds
    };
  }

  private safeJson<T>(raw: string): Partial<T> {
    try {
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      const json = start >= 0 && end >= start ? raw.slice(start, end + 1) : raw;
      return JSON.parse(json) as Partial<T>;
    } catch {
      return {};
    }
  }

  private issueDefaults(): AiIssueSuggestion {
    return {
      title: '',
      description: '',
      type: IssueType.TASK,
      priority: IssuePriority.MEDIUM,
      assigneeIds: []
    };
  }

  private describeUsers(users: JUser[]): string {
    return users.map((user) => `${user.id} (${user.name})`).join(', ') || 'none';
  }

  private stripHtml(value: string): string {
    return (value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}
