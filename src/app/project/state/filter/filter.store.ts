import { Injectable } from '@angular/core';
import { Store, StoreConfig } from '@datorama/akita';

export enum GroupBy {
  STATUS = 'status',
  PRIORITY = 'priority',
  TYPE = 'type',
  ASSIGNEE = 'assignee'
}

export interface FilterState {
  searchTerm: string;
  userIds: string[];
  onlyMyIssue: boolean;
  ignoreResolved: boolean;
  groupBy: GroupBy;
}

export function createInitialFilterState(): FilterState {
  return {
    searchTerm: '',
    userIds: [],
    onlyMyIssue: false,
    ignoreResolved: false,
    groupBy: GroupBy.STATUS
  };
}

@Injectable({
  providedIn: 'root'
})
@StoreConfig({
  name: 'filter'
})
export class FilterStore extends Store<FilterState> {
  constructor() {
    super(createInitialFilterState());
  }
}
