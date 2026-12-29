<?php

namespace App\Services;

use App\Models\User;
use App\Support\FinanceCatalog;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Shared\Date;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

/** Builds workbooks whose totals are live formulas, plus one sheet per kind of record. */
class ExcelExportService
{
    private const MONEY = '#,##0.00;[Red]-#,##0.00;"–"';

    private const FREQUENCIES = [
        'semanal' => 'Semanal', 'quinzenal' => 'Quinzenal', 'mensal' => 'Mensal', 'bimestral' => 'Bimestral',
        'trimestral' => 'Trimestral', 'semestral' => 'Semestral', 'anual' => 'Anual', 'unico' => 'Único',
    ];

    private const PAYMENTS = ['dinheiro' => 'Dinheiro', 'mpesa' => 'M-Pesa', 'emola' => 'e-Mola', 'mkesh' => 'mKesh', 'banco' => 'Banco'];

    private const BUCKETS = ['necessidades' => 'Necessidades', 'desejos' => 'Desejos'];

    public function __construct(
        private AnnualSummaryService $annual
    ) {}

    public function forYear(User $user, int $year): Spreadsheet
    {
        return $this->build($user, [$year], $year);
    }

    public function everything(User $user): Spreadsheet
    {
        return $this->build($user, range(Carbon::now()->year, $this->annual->firstYear($user)), null);
    }

    /** @param  list<int>  $years */
    private function build(User $user, array $years, ?int $onlyYear): Spreadsheet
    {
        $user->loadMissing(['incomes', 'expenses', 'goals', 'budgetLimits', 'savingsTransfers', 'goalTransfers.goal', 'debts.payments', 'loans.repayments', 'incomePlans', 'setting']);

        $book = new Spreadsheet;
        $book->removeSheetByIndex(0);
        $book->getDefaultStyle()->getFont()->setName('Calibri')->setSize(11);

        foreach ($years as $year) {
            $this->yearSheet($book, $user, $year);
        }

        $this->recordSheets($book, $user, $onlyYear);
        $book->setActiveSheetIndex(0);

        return $book;
    }

    private function yearSheet(Spreadsheet $book, User $user, int $year): void
    {
        $summary = $this->annual->forYear($user, $year);
        $sheet = $book->createSheet()->setTitle("Ano {$year}");
        $elapsed = array_keys(array_filter($summary['months'], fn ($m) => ! $m['is_future']));

        $sheet->setCellValue('A1', "Orçamento {$year}")->getStyle('A1')->getFont()->setBold(true)->setSize(16);
        $sheet->setCellValue('A2', 'Valores em MT. Meses futuros ficam em branco.')->getStyle('A2')->getFont()->getColor()->setRGB('595959');

        // Monthly table first, so the summary above can point at its rows
        $row = 12;
        $this->header($sheet, $row, ['', ...array_map(fn ($m) => ucfirst($m['label']), $summary['months']), 'Total']);
        $sheet->getStyle("B{$row}:N{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
        $headerRow = $row++;

        $line = function (string $label, array $values, bool $bold = false) use ($sheet, &$row, $elapsed): int {
            $this->text($sheet, "A{$row}", $label);
            foreach ($elapsed as $i) {
                $sheet->setCellValue($this->monthColumn($i).$row, $values[$i]);
            }
            $sheet->setCellValue("N{$row}", "=SUM(B{$row}:M{$row})");
            if (! $bold) {
                $sheet->getStyle("A{$row}")->getAlignment()->setIndent(1);
            }

            return $row++;
        };

        /** @param callable(string): string $formula receives the column letter */
        $total = function (string $label, callable $formula) use ($sheet, &$row, $elapsed): int {
            $this->text($sheet, "A{$row}", $label);
            foreach ($elapsed as $i) {
                $column = $this->monthColumn($i);
                $sheet->setCellValue($column.$row, $formula($column));
            }
            $sheet->setCellValue("N{$row}", $formula('N'));
            $style = $sheet->getStyle("A{$row}:N{$row}");
            $style->getFont()->setBold(true);
            $style->getBorders()->getTop()->setBorderStyle(Border::BORDER_THIN)->getColor()->setRGB('A6A6A6');

            return $row++;
        };

        $section = function (string $label, array $rows) use ($sheet, &$row, $line, $total): int {
            $this->text($sheet, "A{$row}", $label);
            $sheet->getStyle("A{$row}")->getFont()->setBold(true)->getColor()->setRGB('006B47');
            $first = ++$row;
            foreach ($rows as $item) {
                $line($item['label'], $item['values']);
            }
            $last = $row - 1;
            $totalRow = $total("Total {$label}", fn ($c) => $last >= $first ? "=SUM({$c}{$first}:{$c}{$last})" : '=0');
            $row++;

            return $totalRow;
        };

        $zeros = array_fill(0, 12, 0);
        $income = $section('Rendimento', $summary['income']['rows']);
        $groups = array_map(fn ($group) => $section($group['label'], $group['rows']), $summary['groups']);
        $expenses = $total('Total de gastos', fn ($c) => $groups === [] ? '=0' : '='.implode('+', array_map(fn ($r) => $c.$r, $groups)));
        $needs = $line('dos quais Necessidades', $summary['buckets']['necessidades']['values'] ?? $zeros);
        $wants = $line('dos quais Desejos', $summary['buckets']['desejos']['values'] ?? $zeros);
        $row++;
        $balance = $total('Rendimento menos gastos', fn ($c) => "={$c}{$income}-{$c}{$expenses}");
        $savings = $line('Guardado na poupança', $summary['savings']['values'], true);
        $left = $total('Sobra depois da poupança', fn ($c) => "={$c}{$balance}-{$c}{$savings}");
        $row++;

        // Each month opens with what the previous one left; the year shows its first opening and its last closing
        $opening = $row;
        $closing = $row + 2;
        $line('Veio do mês anterior', [$summary['carried'], ...array_map(fn ($i) => '='.$this->monthColumn($i - 1).$closing, range(1, 11))]);
        $sheet->setCellValue("N{$opening}", "=B{$opening}");
        $lent = $line('Emprestado a outros, menos devolvido', $summary['lent']['values']);
        $total('Dinheiro na carteira', fn ($c) => "={$c}{$opening}+{$c}{$left}-{$c}{$lent}");

        $this->planSummary($sheet, $user, compact('income', 'needs', 'wants', 'savings', 'balance'));

        $sheet->getStyle('B13:N'.($row - 1))->getNumberFormat()->setFormatCode(self::MONEY);
        $sheet->getStyle("N{$headerRow}:N".($row - 1))->getFont()->setBold(true);
        $sheet->getColumnDimension('A')->setWidth(38);
        foreach (range('B', 'N') as $column) {
            $sheet->getColumnDimension($column)->setWidth(14);
        }
        $sheet->freezePane('B1');
        $this->printSetup($sheet);
    }

    /** The year against the user's own split; percentages stay editable in the file. */
    private function planSummary(Worksheet $sheet, User $user, array $rows): void
    {
        $this->header($sheet, 4, ['Resumo', 'Valor', 'Plano (%)', 'Plano (MT)', 'Diferença', 'Situação']);

        $sheet->getStyle('B4:E4')->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

        $sheet->setCellValue('A5', 'Rendimento')->setCellValue('B5', "=N{$rows['income']}");
        $plan = [
            6 => ['Necessidades', $rows['needs'], $user->setting?->needs_pct ?? 50],
            7 => ['Desejos', $rows['wants'], $user->setting?->wants_pct ?? 30],
            8 => ['Poupança', $rows['savings'], $user->setting?->savings_pct ?? 20],
        ];

        foreach ($plan as $row => [$label, $source, $pct]) {
            $sheet->setCellValue("A{$row}", $label)
                ->setCellValue("B{$row}", "=N{$source}")
                ->setCellValue("C{$row}", (float) $pct / 100)
                ->setCellValue("D{$row}", "=B5*C{$row}")
                ->setCellValue("E{$row}", "=B{$row}-D{$row}")
                // Going over is bad for spending and good for saving
                ->setCellValue("F{$row}", $row === 8
                    ? "=IF(E{$row}<0,\"Abaixo do plano\",\"Plano cumprido\")"
                    : "=IF(E{$row}>0,\"Acima do plano\",\"Dentro do plano\")");
        }

        $sheet->setCellValue('A9', 'Rendimento menos gastos')->setCellValue('B9', "=N{$rows['balance']}");
        $sheet->getStyle('A9:F9')->getFont()->setBold(true);
        $sheet->getStyle('B5:B9')->getNumberFormat()->setFormatCode(self::MONEY);
        $sheet->getStyle('D5:D8')->getNumberFormat()->setFormatCode(self::MONEY);
        $sheet->getStyle('E5:E8')->getNumberFormat()->setFormatCode('+#,##0.00;-#,##0.00;0.00');
        $sheet->getStyle('C6:C8')->getNumberFormat()->setFormatCode('0.##%');
    }

    private function recordSheets(Spreadsheet $book, User $user, ?int $year): void
    {
        $in = fn (?Carbon $date) => $year === null || $date?->year === $year;

        $this->table($book, 'Rendimentos', [
            'Data' => 'date', 'Fonte' => 'text', 'Descrição' => 'text', 'Valor' => 'money',
            'Frequência' => 'text', 'Pagamento' => 'text', 'Notas' => 'text',
        ], $user->incomes->filter(fn ($i) => $in($i->received_at))->sortBy('received_at')->map(fn ($i) => [
            $i->received_at, FinanceCatalog::sourceLabel($i->source), $i->description, $i->amount,
            self::FREQUENCIES[$i->frequency] ?? $i->frequency, $this->payment($i->payment_method), $i->notes,
        ]));

        $groups = FinanceCatalog::groups();
        $this->table($book, 'Despesas', [
            'Data' => 'date', 'Descrição' => 'text', 'Grupo' => 'text', 'Categoria' => 'text', 'Tipo' => 'text',
            'Valor' => 'money', 'Repete' => 'text', 'Último mês' => 'date', 'Custo no mês' => 'money', 'Pagamento' => 'text', 'Notas' => 'text',
        ], $user->expenses
            // A bill that started earlier and still repeats belongs to this year too
            ->filter(fn ($e) => $in($e->spent_at) || ($e->is_recurring && $e->spent_at->year < $year && ($e->ends_on === null || $e->ends_on->year >= $year)))
            ->sortBy('spent_at')
            ->map(fn ($e) => [
                $e->spent_at, $e->description, $groups[FinanceCatalog::groupOf($e->category)], FinanceCatalog::categoryLabel($e->category),
                self::BUCKETS[$e->bucket] ?? $e->bucket, $e->amount,
                $e->is_recurring ? (self::FREQUENCIES[$e->frequency] ?? $e->frequency) : 'Não',
                $e->ends_on, $e->amountInMonth(), $this->payment($e->payment_method), $e->notes,
            ]));

        $deposits = $user->savingsTransfers->map(fn ($t) => [$t->transferred_at, 'Depósito na poupança', null, $t->amount, $t->note]);
        $moves = $user->goalTransfers->map(fn ($t) => [
            $t->transferred_at, $t->type === 'to_goal' ? 'Da poupança para a meta' : 'Da meta para a poupança', $t->goal?->name, $t->amount, $t->note,
        ]);
        $this->table($book, 'Poupança', [
            'Data' => 'date', 'Movimento' => 'text', 'Meta' => 'text', 'Valor' => 'money', 'Nota' => 'text',
        ], collect($deposits)->concat($moves)->filter(fn ($r) => $in($r[0]))->sortBy(fn ($r) => $r[0]));

        $this->table($book, 'Metas', [
            'Meta' => 'text', 'Valor alvo' => 'money', 'Valor atual' => 'money', 'Prazo' => 'date', 'Concluída' => 'text',
        ], $user->goals->map(fn ($g) => [$g->name, $g->target_amount, $g->current_amount, $g->deadline, $g->completed ? 'Sim' : 'Não']));

        $this->table($book, 'Dívidas', [
            'Dívida' => 'text', 'Total' => 'money', 'Pago' => 'money', 'Falta' => 'money', 'Por mês' => 'money',
        ], $user->debts->map(fn ($d) => [$d->name, $d->total_amount, $d->paidAmount(), $d->remainingAmount(), $d->monthly_payment]));

        $this->table($book, 'Empréstimos', [
            'Emprestado a' => 'text', 'Data' => 'date', 'Valor' => 'money', 'Devolvido' => 'money', 'Falta' => 'money', 'Prazo' => 'date',
        ], $user->loans->map(fn ($l) => [$l->name, $l->lent_at, $l->amount, $l->repaidAmount(), $l->remainingAmount(), $l->due_at]));

        $this->table($book, 'Limites', ['Categoria' => 'text', 'Limite mensal' => 'money'],
            $user->budgetLimits->map(fn ($l) => [FinanceCatalog::categoryLabel($l->category), $l->monthly_limit]));

        $this->table($book, 'Planos', [
            'Plano' => 'text', 'Valor' => 'money', 'Primeiro mês' => 'date', 'Meses' => 'text', 'Por mês' => 'money',
            'Necessidades' => 'text', 'Desejos' => 'text', 'Poupança' => 'text', 'Outro rendimento por mês' => 'money',
        ], $user->incomePlans->filter(fn ($p) => $in($p->start_month))->map(fn ($p) => [
            $p->name, $p->amount, $p->start_month, $p->months, $p->amount / $p->months,
            (100 - $p->wants_pct - $p->savings_pct).'%', "{$p->wants_pct}%", "{$p->savings_pct}%", $p->other_income,
        ]));
    }

    /** @param  array<string, 'text'|'money'|'date'>  $columns */
    private function table(Spreadsheet $book, string $title, array $columns, Collection $rows): void
    {
        if ($rows->isEmpty()) {
            return;
        }

        $sheet = $book->createSheet()->setTitle($title);
        $this->header($sheet, 1, array_keys($columns));
        $types = array_values($columns);

        foreach ($rows->values() as $r => $values) {
            foreach ($values as $c => $value) {
                if ($value === null || $value === '') {
                    continue;
                }

                $cell = Coordinate::stringFromColumnIndex($c + 1).($r + 2);
                match ($types[$c]) {
                    'text' => $this->text($sheet, $cell, (string) $value),
                    'money' => $sheet->setCellValue($cell, (float) $value),
                    'date' => $sheet->setCellValue($cell, Date::PHPToExcel($value->format('Y-m-d'))),
                };
            }
        }

        $lastRow = $rows->count() + 1;
        foreach ($types as $c => $type) {
            $column = Coordinate::stringFromColumnIndex($c + 1);
            $sheet->getColumnDimension($column)->setWidth($type === 'text' ? 24 : 15);
            if ($type !== 'text') {
                $sheet->getStyle("{$column}2:{$column}{$lastRow}")->getNumberFormat()->setFormatCode($type === 'money' ? self::MONEY : 'dd/mm/yyyy');
            }
        }

        $sheet->setAutoFilter($sheet->calculateWorksheetDimension());
        $sheet->freezePane('A2');
        $this->printSetup($sheet);
    }

    private function header(Worksheet $sheet, int $row, array $labels): void
    {
        foreach ($labels as $i => $label) {
            $this->text($sheet, Coordinate::stringFromColumnIndex($i + 1).$row, $label);
        }

        $style = $sheet->getStyle("A{$row}:".Coordinate::stringFromColumnIndex(count($labels)).$row);
        $style->getFont()->setBold(true)->getColor()->setRGB('FFFFFF');
        $style->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setRGB('006B47');
        $style->getAlignment()->setVertical(Alignment::VERTICAL_CENTER);
        $sheet->getRowDimension($row)->setRowHeight(20);
    }

    /** User text is always stored as text, so "=..." can never run as a formula. */
    private function text(Worksheet $sheet, string $cell, string $value): void
    {
        $sheet->setCellValueExplicit($cell, $value, DataType::TYPE_STRING);
    }

    private function payment(?string $method): ?string
    {
        return self::PAYMENTS[$method] ?? $method;
    }

    private function monthColumn(int $index): string
    {
        return Coordinate::stringFromColumnIndex($index + 2);
    }

    private function printSetup(Worksheet $sheet): void
    {
        $sheet->getPageSetup()->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToWidth(1)->setFitToHeight(0);
    }
}
