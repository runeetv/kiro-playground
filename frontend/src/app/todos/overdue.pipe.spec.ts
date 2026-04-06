import * as fc from 'fast-check';
import { OverduePipe } from './overdue.pipe';
import { TodoItem } from './todo.service';

// Feature: todo-app, Property 7: Overdue detection is correct for all (dueDate, status) combinations

describe('OverduePipe', () => {
  const pipe = new OverduePipe();

  function makeItem(dueDate: string | undefined, status: TodoItem['status']): TodoItem {
    return { id: '1', title: 'Test', status, dueDate, createdAt: new Date().toISOString() };
  }

  it('returns false when no dueDate', () => {
    expect(pipe.transform(makeItem(undefined, 'Pending'))).toBe(false);
  });

  it('returns false when status is Completed regardless of dueDate', () => {
    const pastDate = new Date(Date.now() - 86400000 * 2).toISOString().substring(0, 10);
    expect(pipe.transform(makeItem(pastDate, 'Completed'))).toBe(false);
  });

  it('returns true for past due date with non-Completed status', () => {
    const pastDate = new Date(Date.now() - 86400000 * 2).toISOString().substring(0, 10);
    expect(pipe.transform(makeItem(pastDate, 'Pending'))).toBe(true);
    expect(pipe.transform(makeItem(pastDate, 'InProgress'))).toBe(true);
  });

  it('returns false for future due date', () => {
    const futureDate = new Date(Date.now() + 86400000 * 2).toISOString().substring(0, 10);
    expect(pipe.transform(makeItem(futureDate, 'Pending'))).toBe(false);
  });

  /**
   * Validates: Requirements 4.4
   * Property 7: Overdue detection is correct for all (dueDate, status) combinations
   */
  it('property: overdue iff dueDate < today AND status !== Completed', () => {
    // Feature: todo-app, Property 7: Overdue detection is correct for all (dueDate, status) combinations
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const statusArb = fc.constantFrom<TodoItem['status']>('Pending', 'InProgress', 'Completed');
    const dueDateArb = fc.date({
      min: new Date(today.getTime() - 365 * 86400000),
      max: new Date(today.getTime() + 365 * 86400000)
    }).map(d => d.toISOString().substring(0, 10));

    fc.assert(
      fc.property(dueDateArb, statusArb, (dueDate, status) => {
        const item = makeItem(dueDate, status);
        const result = pipe.transform(item);
        const due = new Date(dueDate);
        due.setHours(0, 0, 0, 0);
        const expectedOverdue = due < today && status !== 'Completed';
        return result === expectedOverdue;
      }),
      { numRuns: 100 }
    );
  });
});
