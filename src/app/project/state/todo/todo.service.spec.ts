import { TodoQuery } from './todo.query';
import { TodoService } from './todo.service';
import { TodoStore } from './todo.store';

describe('TodoService', () => {
  let store: TodoStore;
  let query: TodoQuery;
  let service: TodoService;

  beforeEach(() => {
    store = new TodoStore();
    query = new TodoQuery(store);
    service = new TodoService(store);
  });

  it('should add a todo', () => {
    service.addTodo('Write tests');

    expect(query.getValue().todos.length).toEqual(1);
    expect(query.getValue().todos[0].title).toEqual('Write tests');
    expect(query.getValue().todos[0].completed).toBeFalsy();
  });

  it('should toggle a todo completion', () => {
    service.addTodo('Write tests');
    const id = query.getValue().todos[0].id;

    service.toggleTodo(id);

    expect(query.getValue().todos[0].completed).toBeTruthy();
  });

  it('should remove a todo', () => {
    service.addTodo('Write tests');
    const id = query.getValue().todos[0].id;

    service.removeTodo(id);

    expect(query.getValue().todos.length).toEqual(0);
  });

  it('should clear completed todos only', () => {
    service.addTodo('Keep me');
    service.addTodo('Clear me');
    const clearId = query.getValue().todos[1].id;
    service.toggleTodo(clearId);

    service.clearCompleted();

    expect(query.getValue().todos.length).toEqual(1);
    expect(query.getValue().todos[0].title).toEqual('Keep me');
  });
});
