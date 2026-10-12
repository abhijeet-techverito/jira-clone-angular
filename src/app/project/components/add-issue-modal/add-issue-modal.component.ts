import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, ReactiveFormsModule } from '@angular/forms';
import { IssueType, JIssue, IssueStatus, IssuePriority } from '@trungk18/interface/issue';
import { quillConfiguration } from '@trungk18/project/config/editor';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { AiService } from '@trungk18/core/services/ai.service';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { untilDestroyed, UntilDestroy } from '@ngneat/until-destroy';
import { Observable } from 'rxjs';
import { JUser } from '@trungk18/interface/user';
import { tap } from 'rxjs/operators';
import { NoWhitespaceValidator } from '@trungk18/core/validators/no-whitespace.validator';
import { DateUtil } from '@trungk18/project/utils/date';
import { AsyncPipe } from '@angular/common';
import { IssueAssigneesSelectComponent } from './issue-assignees-select/issue-assignees-select.component';
import { IssueReporterSelectComponent } from './issue-reporter-select/issue-reporter-select.component';
import { QuillEditorComponent } from 'ngx-quill';
import { AutofocusDirective } from '../../../core/directives/autofocus.directive';
import { IssuePrioritySelectComponent } from './issue-priority-select/issue-priority-select.component';
import { IssueTypeSelectComponent } from './issue-type-select/issue-type-select.component';
import { ButtonComponent } from '../../../jira-control/button/button.component';

@Component({
    selector: 'add-issue-modal',
    templateUrl: './add-issue-modal.component.html',
    styleUrls: ['./add-issue-modal.component.scss'],
    imports: [ButtonComponent, ReactiveFormsModule, IssueTypeSelectComponent, IssuePrioritySelectComponent, AutofocusDirective, QuillEditorComponent, IssueReporterSelectComponent, IssueAssigneesSelectComponent, AsyncPipe]
})
@UntilDestroy()
export class AddIssueModalComponent implements OnInit {
  reporterUsers$: Observable<JUser[]>;
  assignees$: Observable<JUser[]>;
  issueForm: UntypedFormGroup;
  editorOptions = quillConfiguration;
  aiPromptControl = new UntypedFormControl('');
  users: JUser[] = [];
  isGenerating = false;
  aiError = '';

  get f() {
    return this.issueForm?.controls;
  }

  constructor(
    private _fb: UntypedFormBuilder,
    private _modalRef: NzModalRef,
    private _projectService: ProjectService,
    private _projectQuery: ProjectQuery,
    private _aiService: AiService) {}

  ngOnInit(): void {
    this.initForm();
    this.reporterUsers$ = this._projectQuery.users$.pipe(
      untilDestroyed(this),
      tap((users) => {
        const [user] = users;
        if (user) {
          this.f.reporterId.patchValue(user.id);
        }
      })
    );

    this.assignees$ = this._projectQuery.users$;
    this._projectQuery.users$.pipe(untilDestroyed(this)).subscribe((users) => {
      this.users = users;
    });
  }

  generateWithAI() {
    const prompt = (this.aiPromptControl.value ?? '').trim();
    if (!prompt || this.isGenerating) {
      return;
    }
    this.isGenerating = true;
    this.aiError = '';
    this._aiService.generateIssueDraft(prompt, this.users).subscribe({
      next: (draft) => {
        this.issueForm.patchValue({
          title: draft.title,
          description: draft.description,
          type: draft.type,
          priority: draft.priority,
          userIds: draft.assigneeIds
        });
        this.isGenerating = false;
      },
      error: (error: Error) => {
        this.isGenerating = false;
        this.aiError = error.message;
      }
    });
  }

  initForm() {
    this.issueForm = this._fb.group({
      type: [IssueType.TASK],
      priority: [IssuePriority.MEDIUM],
      title: ['', NoWhitespaceValidator()],
      description: [''],
      reporterId: [''],
      userIds: [[]]
    });
  }

  submitForm() {
    if (this.issueForm.invalid) {
      return;
    }
    const now = DateUtil.getNow();
    const issue: JIssue = {
      ...this.issueForm.getRawValue(),
      id: IssueUtil.getRandomId(),
      status: IssueStatus.BACKLOG,
      createdAt: now,
      updatedAt: now
    };

    this._projectService.updateIssue(issue);
    this.closeModal();
  }

  cancel() {
    this.closeModal();
  }

  closeModal() {
    this._modalRef.close();
  }
}
