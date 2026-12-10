import { Injectable } from '@angular/core';
import { JTodo } from '@trungk18/interface/todo';
import { DateUtil } from '@trungk18/project/utils/date';
import { TodoStore } from './todo.store';

@Injectable({
  providedIn: 'root'
})
export class TodoService {
  private nextId = 1;

  constructor(private _store: TodoStore) {}

  addTodo(title: string) {
    const todo: JTodo = {
      id: `${this.nextId++}`,
      title,
      completed: false,
      createdAt: DateUtil.getNow()
    };
    this._store.update((state) => ({
      ...state,
      todos: [...state.todos, todo]
    }));
  }

  toggleTodo(id: string) {
    this._store.update((state) => ({
      ...state,
      todos: state.todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    }));
  }

  removeTodo(id: string) {
    this._store.update((state) => ({
      ...state,
      todos: state.todos.filter((todo) => todo.id !== id)
    }));
  }

  clearCompleted() {
    this._store.update((state) => ({
      ...state,
      todos: state.todos.filter((todo) => !todo.completed)
    }));
  }
}
