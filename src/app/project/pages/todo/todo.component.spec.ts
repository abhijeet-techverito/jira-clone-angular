import { TodoComponent } from './todo.component';
import { TodoQuery } from '@trungk18/project/state/todo/todo.query';
import { TodoService } from '@trungk18/project/state/todo/todo.service';
import { TodoStore } from '@trungk18/project/state/todo/todo.store';

describe('TodoComponent', () => {
  let store: TodoStore;
  let component: TodoComponent;

  beforeEach(() => {
    store = new TodoStore();
    component = new TodoComponent(new TodoQuery(store), new TodoService(store));
  });

  it('should add a todo when title is provided', () => {
    component.titleControl.setValue('Buy milk');

    component.addTodo();

    expect(store.getValue().todos.length).toEqual(1);
    expect(store.getValue().todos[0].title).toEqual('Buy milk');
    expect(component.titleControl.value).toEqual('');
  });

  it('should ignore an empty title', () => {
    component.titleControl.setValue('   ');

    component.addTodo();

    expect(store.getValue().todos.length).toEqual(0);
  });
});
