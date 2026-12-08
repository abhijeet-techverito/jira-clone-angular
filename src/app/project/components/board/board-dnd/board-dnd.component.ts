import { Component } from '@angular/core';
import { UntilDestroy } from '@ngneat/until-destroy';
import {
  IssueGroup,
  IssuePriority,
  IssueStatus,
  IssueStatusDisplay,
  IssueType,
  JIssue,
  UNASSIGNED_GROUP_KEY
} from '@trungk18/interface/issue';
import { JUser } from '@trungk18/interface/user';
import { ProjectQuery } from '@trungk18/project/state/project/project.query';
import { AuthQuery } from '@trungk18/project/auth/auth.query';
import { FilterQuery } from '@trungk18/project/state/filter/filter.query';
import { GroupBy } from '@trungk18/project/state/filter/filter.store';
import { BoardDndListComponent } from '../board-dnd-list/board-dnd-list.component';
import { AsyncPipe } from '@angular/common';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
@UntilDestroy()
@Component({
    selector: 'board-dnd',
    templateUrl: './board-dnd.component.html',
    styleUrls: ['./board-dnd.component.scss'],
    imports: [CdkDropListGroup, BoardDndListComponent, AsyncPipe]
})
export class BoardDndComponent {
  groups$: Observable<IssueGroup[]>;

  constructor(
    public projectQuery: ProjectQuery,
    public authQuery: AuthQuery,
    public filterQuery: FilterQuery
  ) {
    this.groups$ = combineLatest([this.filterQuery.groupBy$, this.projectQuery.users$]).pipe(
      map(([groupBy, users]) => this.buildGroups(groupBy, users))
    );
  }

  private buildGroups(groupBy: GroupBy, users: JUser[]): IssueGroup[] {
    switch (groupBy) {
      case GroupBy.PRIORITY:
        return (Object.values(IssuePriority) as IssuePriority[]).map((priority) =>
          this.createGroup(priority, priority, groupBy)
        );
      case GroupBy.TYPE:
        return (Object.values(IssueType) as IssueType[]).map((type) =>
          this.createGroup(type, type, groupBy)
        );
      case GroupBy.ASSIGNEE:
        return [
          ...users.map((user) => this.createGroup(user.id, user.name, groupBy)),
          this.createGroup(UNASSIGNED_GROUP_KEY, 'Unassigned', groupBy)
        ];
      case GroupBy.STATUS:
      default:
        return (Object.values(IssueStatus) as IssueStatus[]).map((status) =>
          this.createGroup(status, IssueStatusDisplay[status], groupBy)
        );
    }
  }

  private createGroup(key: string, label: string, groupBy: GroupBy): IssueGroup {
    return {
      key,
      label,
      issues$: this.projectQuery.issues$.pipe(
        map((issues) => issues.filter((issue) => this.issueBelongsToGroup(issue, groupBy, key)))
      )
    };
  }

  private issueBelongsToGroup(issue: JIssue, groupBy: GroupBy, key: string): boolean {
    switch (groupBy) {
      case GroupBy.PRIORITY:
        return issue.priority === key;
      case GroupBy.TYPE:
        return issue.type === key;
      case GroupBy.ASSIGNEE:
        return key === UNASSIGNED_GROUP_KEY
          ? !issue.userIds?.length
          : !!issue.userIds?.includes(key);
      case GroupBy.STATUS:
      default:
        return issue.status === key;
    }
  }
}
