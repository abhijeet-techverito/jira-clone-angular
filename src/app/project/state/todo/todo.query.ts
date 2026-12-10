import { Injectable } from '@angular/core';
import { Query } from '@datorama/akita';
import { TodoState, TodoStore } from './todo.store';

@Injectable({
  providedIn: 'root'
})
export class TodoQuery extends Query<TodoState> {
  todos$ = this.select('todos');
  remaining$ = this.select(({ todos }) => todos.filter((x) => !x.completed).length);
  completed$ = this.select(({ todos }) => todos.filter((x) => x.completed).length);

  constructor(protected store: TodoStore) {
    super(store);
  }
}
