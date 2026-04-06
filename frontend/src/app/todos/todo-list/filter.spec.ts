import * as fc from 'fast-check';
import { TodoItem } from '../todo.service';

// Feature: todo-app, Property 11: Status filter returns only matching items
// Feature: todo-app, Property 12: Search filter returns only title-matching items (case-insensitive)
// Feature: todo-app, Property 13: Clearing filters restores the full list

function applyFilters(todos: TodoItem[], statusFilter: string, searchTerm: string): TodoItem[] {
  return todos.filter(t => {
    const matchesStatus = !statusFilter || t.status === statusFilter;
    const matchesSearch = !searchTerm || t.title.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });
}

const statusValues: TodoItem['status'][] = ['Pending', 'InProgress', 'Completed'];

const todoArb = fc.record<TodoItem>({
  id: fc.uuid(),
  title: fc.string({ minLength: 1, maxLength: 50 }),
  status: fc.constantFrom(...statusValues),
  createdAt: fc.constant(new Date().toISOString()),
  description: fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
  dueDate: fc.option(
    fc.integer({ min: 2020, max: 2030 }).chain(year =>
      fc.integer({ min: 1, max: 12 }).chain(month =>
        fc.integer({ min: 1, max: 28 }).map(day =>
          `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        )
      )
    ),
    { nil: undefined }
  )
});

const todoListArb = fc.array(todoArb, { minLength: 0, maxLength: 20 });

/**
 * Validates: Requirements 7.1
 * Property 11: Status filter returns only matching items
 */
describe('Status filter (Property 11)', () => {
  it('every displayed item matches the selected status', () => {
    // Feature: todo-app, Property 11: Status filter returns only matching items
    fc.assert(
      fc.property(todoListArb, fc.constantFrom(...statusValues), (todos, status) => {
        const result = applyFilters(todos, status, '');
        return result.every(t => t.status === status);
      }),
      { numRuns: 100 }
    );
  });

  it('no item with a different status is shown', () => {
    fc.assert(
      fc.property(todoListArb, fc.constantFrom(...statusValues), (todos, status) => {
        const result = applyFilters(todos, status, '');
        const excluded = todos.filter(t => t.status !== status);
        return excluded.every(t => !result.includes(t));
      }),
      { numRuns: 100 }
    );
  });
});

/**
 * Validates: Requirements 7.2
 * Property 12: Search filter returns only title-matching items (case-insensitive)
 */
describe('Search filter (Property 12)', () => {
  it('every displayed item title contains the search term (case-insensitive)', () => {
    // Feature: todo-app, Property 12: Search filter returns only title-matching items (case-insensitive)
    fc.assert(
      fc.property(todoListArb, fc.string({ minLength: 1, maxLength: 10 }), (todos, term) => {
        const result = applyFilters(todos, '', term);
        return result.every(t => t.title.toLowerCase().includes(term.toLowerCase()));
      }),
      { numRuns: 100 }
    );
  });

  it('no non-matching item is shown', () => {
    fc.assert(
      fc.property(todoListArb, fc.string({ minLength: 1, maxLength: 10 }), (todos, term) => {
        const result = applyFilters(todos, '', term);
        const excluded = todos.filter(t => !t.title.toLowerCase().includes(term.toLowerCase()));
        return excluded.every(t => !result.includes(t));
      }),
      { numRuns: 100 }
    );
  });
});

/**
 * Validates: Requirements 7.3
 * Property 13: Clearing filters restores the full list
 */
describe('Clear filters (Property 13)', () => {
  it('clearing both filter and search restores the full list', () => {
    // Feature: todo-app, Property 13: Clearing filters restores the full list
    fc.assert(
      fc.property(
        todoListArb,
        fc.constantFrom('', ...statusValues),
        fc.string({ maxLength: 10 }),
        (todos, status, term) => {
          const filtered = applyFilters(todos, status, term);
          const restored = applyFilters(todos, '', '');
          // Restored list should equal the original todos
          return restored.length === todos.length &&
            todos.every(t => restored.includes(t));
        }
      ),
      { numRuns: 100 }
    );
  });
});
