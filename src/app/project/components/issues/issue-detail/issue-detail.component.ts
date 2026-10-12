import { Component, Input, OnInit, Output, EventEmitter } from '@angular/core';
import { JIssue } from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { AiService } from '@trungk18/core/services/ai.service';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { NzModalService } from 'ng-zorro-antd/modal';
import { IssueDeleteModalComponent } from '../issue-delete-modal/issue-delete-modal.component';
import { DeleteIssueModel } from '@trungk18/interface/ui-model/delete-issue-model';
import { IssueLoaderComponent } from '../issue-loader/issue-loader.component';
import { IssuePriorityComponent } from '../issue-priority/issue-priority.component';
import { IssueAssigneesComponent } from '../issue-assignees/issue-assignees.component';
import { IssueReporterComponent } from '../issue-reporter/issue-reporter.component';
import { IssueStatusComponent } from '../issue-status/issue-status.component';
import { IssueCommentsComponent } from '../issue-comments/issue-comments.component';
import { IssueDescriptionComponent } from '../issue-description/issue-description.component';
import { IssueTitleComponent } from '../issue-title/issue-title.component';
import { ButtonComponent } from '../../../../jira-control/button/button.component';
import { IssueTypeComponent } from '../issue-type/issue-type.component';
import { AsyncPipe, DatePipe } from '@angular/common';

@Component({
    selector: 'issue-detail',
    templateUrl: './issue-detail.component.html',
    styleUrls: ['./issue-detail.component.scss'],
    imports: [IssueTypeComponent, ButtonComponent, IssueTitleComponent, IssueDescriptionComponent, IssueCommentsComponent, IssueStatusComponent, IssueReporterComponent, IssueAssigneesComponent, IssuePriorityComponent, IssueLoaderComponent, AsyncPipe, DatePipe]
})
@UntilDestroy()
export class IssueDetailComponent implements OnInit {
  @Input() issue: JIssue;
  @Input() isShowFullScreenButton: boolean;
  @Input() isShowCloseButton: boolean;
  @Output() onClosed = new EventEmitter();
  @Output() onOpenIssue = new EventEmitter<string>();
  @Output() onDelete = new EventEmitter<DeleteIssueModel>();
  users: JUser[] = [];
  aiSummary = '';
  aiError = '';
  isSummarizing = false;
  isSuggesting = false;

  constructor(
    public projectQuery: ProjectQuery,
    private _modalService: NzModalService,
    private _aiService: AiService,
    private _projectService: ProjectService) {}

  ngOnInit(): void {
    this.projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.users = users;
    });
  }

  summarizeWithAI() {
    if (!this.issue || this.isSummarizing) {
      return;
    }
    this.isSummarizing = true;
    this.aiError = '';
    this._aiService.summarizeIssue(this.issue).subscribe({
      next: (summary) => {
        this.aiSummary = summary;
        this.isSummarizing = false;
      },
      error: (error: Error) => {
        this.isSummarizing = false;
        this.aiError = error.message;
      }
    });
  }

  suggestFieldsWithAI() {
    if (!this.issue || this.isSuggesting) {
      return;
    }
    this.isSuggesting = true;
    this.aiError = '';
    this._aiService.suggestIssueFields(this.issue, this.users).subscribe({
      next: (suggestion) => {
        this._projectService.updateIssue({
          ...this.issue,
          type: suggestion.type,
          priority: suggestion.priority,
          userIds: suggestion.assigneeIds.length ? suggestion.assigneeIds : this.issue.userIds
        });
        this.isSuggesting = false;
      },
      error: (error: Error) => {
        this.isSuggesting = false;
        this.aiError = error.message;
      }
    });
  }

  openDeleteIssueModal() {
    this._modalService.create({
      nzContent: IssueDeleteModalComponent,
      nzClosable: false,
      nzFooter: null,
      nzStyle: {
        top: '140px'
      },
      nzData: {
        issueId: this.issue.id,
        onDelete: this.onDelete
      }
    });
  }

  closeModal() {
    this.onClosed.emit();
  }

  openIssuePage() {
    this.onOpenIssue.emit(this.issue.id);
  }
}
