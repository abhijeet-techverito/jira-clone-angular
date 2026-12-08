import { CdkDragDrop, moveItemInArray, transferArrayItem, CdkDropList, CdkDrag } from '@angular/cdk/drag-drop';
import { Component, Input, OnInit, ViewEncapsulation } from '@angular/core';
import {
  IssueGroup,
  IssuePriority,
  IssueStatus,
  IssueType,
  JIssue,
  UNASSIGNED_GROUP_KEY
} from '@trungk18/interface/issue';
import { FilterState, GroupBy } from '@trungk18/project/state/filter/filter.store';
import { ProjectService } from '@trungk18/project/state/project/project.service';
import { combineLatest } from 'rxjs';
import { untilDestroyed, UntilDestroy } from '@ngneat/until-destroy';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import * as dateFns from 'date-fns';
import { IssueUtil } from '@trungk18/project/utils/issue';
import { IssueCardComponent } from '../../issues/issue-card/issue-card.component';


@Component({
    // eslint-disable-next-line @angular-eslint/component-selector
    selector: '[board-dnd-list]',
    templateUrl: './board-dnd-list.component.html',
    styleUrls: ['./board-dnd-list.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [CdkDropList, IssueCardComponent, CdkDrag]
})
@UntilDestroy()
export class BoardDndListComponent implements OnInit {
  @Input() group: IssueGroup;
  @Input() groupBy: GroupBy;
  @Input() currentUserId: string;

  issues: JIssue[] = [];

  get issuesCount(): number {
    return this.issues.length;
  }

  constructor(private _projectService: ProjectService, private _filterQuery: FilterQuery) {}

  ngOnInit(): void {
    combineLatest([this.group.issues$, this._filterQuery.all$])
      .pipe(untilDestroyed(this))
      .subscribe(([issues, filter]) => {
        this.issues = this.filterIssues(issues, filter);
      });
  }

  drop(event: CdkDragDrop<JIssue[]>) {
    const newIssue: JIssue = { ...event.item.data };
    const newIssues = [...event.container.data];
    if (event.previousContainer === event.container) {
      moveItemInArray(newIssues, event.previousIndex, event.currentIndex);
      this.updateListPosition(newIssues);
    } else {
      transferArrayItem(
        event.previousContainer.data,
        newIssues,
        event.previousIndex,
        event.currentIndex
      );
      this.updateListPosition(newIssues);
      this.applyGrouping(newIssue, event.container.id);
      this._projectService.updateIssue(newIssue);
    }
  }

  filterIssues(issues: JIssue[], filter: FilterState): JIssue[] {
    const { onlyMyIssue, ignoreResolved, searchTerm, userIds } = filter;
    return issues.filter((issue) => {
      const isMatchTerm = searchTerm ? IssueUtil.searchString(issue.title, searchTerm) : true;

      const isIncludeUsers = userIds.length
        ? issue.userIds.some((userId) => userIds.includes(userId))
        : true;

      const isMyIssue = onlyMyIssue
        ? this.currentUserId && issue.userIds.includes(this.currentUserId)
        : true;

      const isIgnoreResolved = ignoreResolved ? issue.status !== IssueStatus.DONE : true;

      return isMatchTerm && isIncludeUsers && isMyIssue && isIgnoreResolved;
    });
  }

  isDateWithinThreeDaysFromNow(date: string) {
    const now = new Date();
    const inputDate = new Date(date);
    return dateFns.isAfter(inputDate, dateFns.subDays(now, 3));
  }

  private applyGrouping(issue: JIssue, groupKey: string) {
    switch (this.groupBy) {
      case GroupBy.PRIORITY:
        issue.priority = groupKey as IssuePriority;
        break;
      case GroupBy.TYPE:
        issue.type = groupKey as IssueType;
        break;
      case GroupBy.ASSIGNEE:
        issue.userIds = groupKey === UNASSIGNED_GROUP_KEY ? [] : [groupKey];
        break;
      case GroupBy.STATUS:
      default:
        issue.status = groupKey as IssueStatus;
        break;
    }
  }

  private updateListPosition(newList: JIssue[]) {
    newList.forEach((issue, idx) => {
      const newIssueWithNewPosition = { ...issue, listPosition: idx + 1 };
      this._projectService.updateIssue(newIssueWithNewPosition);
    });
  }
}
