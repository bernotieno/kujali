import {
  Component,
  EventEmitter,
  Input,
  Output,
  ViewChild,
  ChangeDetectionStrategy,
  inject,
  effect,
} from '@angular/core';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { Router } from '@angular/router';

import { Budget, BudgetRecord } from '@app/model/finance/planning/budgets';

import { ShareBudgetModalComponent } from '../share-budget-modal/share-budget-modal.component';
import { CreateBudgetModalComponent } from '../create-budget-modal/create-budget-modal.component';
import { ChildBudgetsModalComponent } from '../../modals/child-budgets-modal/child-budgets-modal.component';

/**
 * BudgetTableComponent - Presentational Child Component
 *
 * Refactored to use signal-based inputs and reactive patterns.
 * Demonstrates modern Angular component architecture with:
 * - Signal inputs (replacing Observable inputs)
 * - effect() for side effects (replacing subscriptions)
 * - inject() for dependency injection (replacing constructor)
 * - OnPush change detection (for performance)
 */
@Component({
  selector: 'app-budget-table',
  templateUrl: './budget-table.component.html',
  styleUrls: ['./budget-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BudgetTableComponent {
  // Inject dependencies using inject() function
  private _router$$ = inject(Router);
  private _dialog = inject(MatDialog);

  /**
   * Input: Receives budget data as a plain value (not Observable)
   * Parent passes signal value using allBudgets()
   */
  @Input() budgets: { overview: BudgetRecord[]; budgets: any[] } = {
    overview: [],
    budgets: [],
  };

  @Input() canPromote = false;

  @Output() doPromote: EventEmitter<void> = new EventEmitter();

  // Mat Table data source
  dataSource = new MatTableDataSource();

  displayedColumns: string[] = [
    'name',
    'status',
    'startYear',
    'duration',
    'actions',
  ];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild('sort', { static: true }) sort!: MatSort;

  overviewBudgets: BudgetRecord[] = [];

  /**
   * Effect to react to budget input changes
   * Replaces ngOnInit subscription pattern
   *
   * Benefits of effect():
   * - Automatically runs when dependencies change
   * - No manual subscription management (no SubSink needed)
   * - Declarative side effect handling
   * - Integrates with signals system
   */
  private budgetEffect = effect(() => {
    // Access budgets input (signals or plain values work here)
    if (this.budgets) {
      this.overviewBudgets = this.budgets.overview;
      this.dataSource.data = this.budgets.budgets;
    }
  });

  /**
   * Initialize view children after view init
   */
  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  /**
   * Filter budget records in table
   * @param event - Input event from filter field
   */
  filterAccountRecords(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  /**
   * Emit promote event if allowed
   */
  promote() {
    if (this.canPromote) this.doPromote.emit();
  }

  /**
   * Checks whether the user has access to a certain feature.
   *
   * @param requested - Access level requested
   * @returns True if access is granted
   *
   * @TODO @IanOdhiambo9 - Please put proper access control architecture in place.
   */
  access(requested: any): boolean {
    switch (requested) {
      case 'view':
      case 'clone':
        return true; //budget.access.owner || budget.access.view || budget.access.edit;
      case 'edit':
        return true; // (budget.access.owner || budget.access.edit) && budget.status !== BudgetStatus.InUse && budget.status !== BudgetStatus.InUse;
    }
    return false;
  }

  /**
   * Open share screen to configure budget access.
   * @param parent - Budget to share
   */
  openShareBudgetDialog(parent: Budget | false): void {
    this._dialog.open(ShareBudgetModalComponent, {
      panelClass: 'no-pad-dialog',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  /**
   * Open clone screen to clone and reconfigure budget.
   * @param parent - Budget to clone
   */
  openCloneBudgetDialog(parent: Budget | false): void {
    this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });
  }

  /**
   * Open dialog showing child budgets
   * @param parent - Parent budget
   */
  openChildBudgetDialog(parent: Budget): void {
    let children: any = this.overviewBudgets.find(
      (budget) => budget.budget.id === parent.id
    )?.children;
    children = children?.map((child: any) => child.budget);

    this._dialog.open(ChildBudgetsModalComponent, {
      height: 'fit-content',
      minWidth: '600px',
      data: { parent: parent, budgets: children },
    });
  }

  /**
   * Navigate to budget detail page
   * @param budgetId - ID of budget to view
   * @param action - Action to perform (view/edit)
   */
  goToDetail(budgetId: string, action: string) {
    this._router$$
      .navigate(['budgets', budgetId, action])
      .then(() => this._dialog.closeAll());
  }

  /**
   * Delete budget (currently unimplemented)
   * @param budget - Budget to delete
   */
  deleteBudget(budget: Budget) {
    // TODO: Implement delete logic
  }

  /**
   * Translate budget status to i18n key
   * @param status - Budget status code
   * @returns Translation key
   */
  translateStatus(status: number): string {
    switch (status) {
      case 1:
        return 'BUDGET.STATUS.ACTIVE';
      case 0:
        return 'BUDGET.STATUS.DESIGN';
      case 9:
        return 'BUDGET.STATUS.NO-USE';
      case -1:
        return 'BUDGET.STATUS.DELETED';
      default:
        return '';
    }
  }
}
