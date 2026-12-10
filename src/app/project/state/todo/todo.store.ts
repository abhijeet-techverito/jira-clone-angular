import { JTodo } from '@trungk18/interface/todo';
import { Store, StoreConfig } from '@datorama/akita';
import { Injectable } from '@angular/core';

export interface TodoState {
  todos: JTodo[];
}

export function createInitialTodoState(): TodoState {
  return {
    todos: []
  };
}

@Injectable({
  providedIn: 'root'
})
@StoreConfig({
  name: 'todo'
})
export class TodoStore extends Store<TodoState> {
  constructor() {
    super(createInitialTodoState());
  }
}
