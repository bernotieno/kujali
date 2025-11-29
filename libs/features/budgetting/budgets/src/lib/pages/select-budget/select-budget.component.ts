import {
  Component,
  ChangeDetectionStrategy,
  inject,
  computed,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';

import { Logger } from '@iote/bricks-angular';

import {
  Budget,
  BudgetRecord,
  BudgetStatus,
  OrgBudgetsOverview,
} from '@app/model/finance/planning/budgets';

import {
  BudgetsStore,
  OrgBudgetsStore,
} from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';

/**
 * SelectBudgetPageComponent - Parent Container Component
 *
 * Refactored to use Angular Signals for reactive state management.
 * Demonstrates the shift from imperative (Observable + async pipe) to
 * declarative (Signals + computed) programming style.
 */
@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: [
    './select-budget.component.scss',
    '../../components/budget-view-styles.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectBudgetPageComponent {
  // Inject dependencies using inject() function (modern Angular DI pattern)
  private _orgBudgets$$ = inject(OrgBudgetsStore);
  private _budgets$$ = inject(BudgetsStore);
  private _dialog = inject(MatDialog);
  private _logger = inject(Logger);

  // UI state for filter visibility
  showFilter = signal(false);

  /**
   * Convert RxJS observables to signals using toSignal()
   * This allows reactive streams to integrate with the signals system
   */

  // Signal containing the organization's budget overview
  overview = toSignal(this._orgBudgets$$.get(), {
    initialValue: null as OrgBudgetsOverview | null,
  });

  // Signal containing shared budgets
  sharedBudgets = toSignal(this._budgets$$.get(), {
    initialValue: [] as any[],
  });

  // Signal containing all budgets (for direct access if needed)
  budgets = toSignal(this._budgets$$.get(), {
    initialValue: [] as any[],
  });

  /**
   * Computed signal that combines overview and budgets
   * Replaces combineLatest + pipe(map) pattern
   *
   * Benefits of computed():
   * - Automatic dependency tracking
   * - Only recomputes when dependencies change
   * - Synchronous (no async pipe needed)
   * - Type-safe
   */
  allBudgets = computed(() => {
    const overview = this.overview();
    const budgets = this.budgets();

    // Handle loading state
    if (!overview || !budgets) {
      return { overview: [], budgets: [] };
    }

    // Transform data (same logic as before, but in computed())
    const flattenedOverview = __flatMap(overview);
    const flattenedBudgets = __flatMap(budgets);

    // Calculate end year for each budget
    const transformedBudgets = flattenedBudgets.map((budget: any) => {
      budget['endYear'] = budget.startYear + budget.duration - 1;
      return budget;
    });

    return {
      overview: flattenedOverview,
      budgets: transformedBudgets,
    };
  });

  /**
   * Apply filter to budget table
   * @param event - Input event from search box
   */
  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // Filter logic would go here (currently commented in original)
  }

  /**
   * Field-based filtering
   * @param value - Filter function
   */
  fieldsFilter(value: (invoice: any) => boolean) {
    // Filter logic (currently commented in original)
  }

  /**
   * Toggle filter section visibility
   * @param value - Show/hide filter
   */
  toogleFilter(value: boolean) {
    this.showFilter.set(value);
  }

  /**
   * Open dialog to create/edit budget
   * @param parent - Parent budget or false for new budget
   */
  openDialog(parent: Budget | false): void {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });

    dialog.afterClosed().subscribe(() => {
      // Dialog after action
    });
  }

  /**
   * Check if budget can be promoted to active status
   * @param record - Budget record to check
   * @returns True if can be activated
   *
   * @TODO - Review and fix
   */
  canPromote(record: BudgetRecord): boolean {
    return (record.budget as any).canBeActivated;
  }

  /**
   * Set budget as active (promote to InUse status)
   * @param record - Budget record to activate
   */
  setActive(record: BudgetRecord) {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active status
    toSave.status = BudgetStatus.InUse;

    (record as any).updating = true;

    // Fire update via store (still uses observable for async operation)
    this._budgets$$.update(toSave).subscribe(() => {
      (record as any).updating = false;
      this._logger.log(
        () =>
          `Updated Budget with id ${toSave.id}. Set as an active budget for this org.`
      );
    });
  }
}
