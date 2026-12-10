import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { UntypedFormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Observable } from 'rxjs';
import { JTodo } from '@trungk18/interface/todo';
import { TodoQuery } from '@trungk18/project/state/todo/todo.query';
import { TodoService } from '@trungk18/project/state/todo/todo.service';
import { BreadcrumbsComponent } from '../../../jira-control/breadcrumbs/breadcrumbs.component';
import { ButtonComponent } from '../../../jira-control/button/button.component';

@Component({
    selector: 'todo-page',
    templateUrl: './todo.component.html',
    styleUrls: ['./todo.component.scss'],
    imports: [BreadcrumbsComponent, ButtonComponent, ReactiveFormsModule, AsyncPipe]
})
export class TodoComponent {
  breadcrumbs: string[] = ['Projects', 'Angular Jira Clone', 'Todo'];

  titleControl: UntypedFormControl;
  todos$: Observable<JTodo[]>;
  remaining$: Observable<number>;

  constructor(private _todoQuery: TodoQuery, private _todoService: TodoService) {
    this.titleControl = new UntypedFormControl('', Validators.required);
    this.todos$ = this._todoQuery.todos$;
    this.remaining$ = this._todoQuery.remaining$;
  }

  addTodo() {
    const title = `${this.titleControl.value ?? ''}`.trim();
    if (!title) {
      return;
    }
    this._todoService.addTodo(title);
    this.titleControl.reset('');
  }

  toggleTodo(id: string) {
    this._todoService.toggleTodo(id);
  }

  removeTodo(id: string) {
    this._todoService.removeTodo(id);
  }

  clearCompleted() {
    this._todoService.clearCompleted();
  }
}
