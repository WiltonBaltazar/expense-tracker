<?php

namespace Tests\Feature;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use Tests\TestCase;

class ExcelExportTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-20 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2025-11-01']);
        $this->user->incomes()->create(['source' => 'salario', 'amount' => 10000, 'frequency' => 'mensal', 'received_at' => '2026-05-01']);
        $this->user->incomes()->create(['source' => 'salario', 'amount' => 9000, 'frequency' => 'mensal', 'received_at' => '2025-12-01']);
        $this->user->savingsTransfers()->create(['amount' => 500, 'transferred_at' => '2026-05-02']);
        $this->expense(1000, 'Aluguel', 'necessidades', '2026-04-01', 'mensal');
        $this->expense(250.5, 'Lazer', 'desejos', '2026-05-03', null, '=1+1');
    }

    private function expense(float $amount, string $category, string $bucket, string $date, ?string $frequency = null, string $description = 'Gasto'): void
    {
        $this->user->expenses()->create([
            'description' => $description, 'amount' => $amount, 'category' => $category, 'bucket' => $bucket,
            'spent_at' => $date, 'is_recurring' => $frequency !== null, 'frequency' => $frequency,
        ]);
    }

    private function open(string $url): Spreadsheet
    {
        $path = tempnam(sys_get_temp_dir(), 'xlsx');
        file_put_contents($path, $this->actingAs($this->user)->get($url)->assertOk()->streamedContent());

        try {
            return IOFactory::load($path);
        } finally {
            unlink($path);
        }
    }

    private function row(Worksheet $sheet, string $label): int
    {
        foreach ($sheet->getColumnIterator('A', 'A')->current()->getCellIterator() as $cell) {
            if ($cell->getRow() > 12 && $cell->getValue() === $label) {
                return $cell->getRow();
            }
        }

        $this->fail("Row {$label} not found");
    }

    public function test_year_totals_are_formulas_that_match_the_app(): void
    {
        $sheet = $this->open('/anual/2026/excel')->getSheetByName('Ano 2026');
        $expenses = $this->row($sheet, 'Total de gastos');

        $this->assertStringStartsWith('=', $sheet->getCell("N{$expenses}")->getValue());
        $this->assertEquals(2250.5, $sheet->getCell("N{$expenses}")->getCalculatedValue());
        $this->assertEquals(1250.5, $sheet->getCell("F{$expenses}")->getCalculatedValue());
        $this->assertNull($sheet->getCell("G{$expenses}")->getValue());
        $this->assertEquals(7249.5, $sheet->getCell('N'.$this->row($sheet, 'Sobra depois da poupança'))->getCalculatedValue());

        // 50/30/20 of 10.000 received
        $this->assertEquals([10000, 2000, 250.5, 500, 7749.5], array_map(fn ($r) => $sheet->getCell("B{$r}")->getCalculatedValue(), range(5, 9)));
        $this->assertEquals(-3000, $sheet->getCell('E6')->getCalculatedValue());
        $this->assertSame('Abaixo do plano', $sheet->getCell('F8')->getCalculatedValue());

        // Stored results let previews that do not calculate still show totals
        $this->assertEquals(2250.5, $sheet->getCell("N{$expenses}")->getOldCalculatedValue());
    }

    public function test_user_text_never_becomes_a_formula(): void
    {
        $cell = $this->open('/anual/2026/excel')->getSheetByName('Despesas')->getCell('B3');

        $this->assertSame('=1+1', $cell->getValue());
        $this->assertFalse($cell->isFormula());
    }

    public function test_full_export_covers_every_year_and_only_the_users_records(): void
    {
        $other = User::factory()->create();
        $other->incomes()->create(['source' => 'salario', 'amount' => 777, 'frequency' => 'mensal', 'received_at' => '2026-05-01']);

        $book = $this->open('/ajustes/dados/excel');

        $this->assertSame(['Ano 2026', 'Ano 2025', 'Rendimentos', 'Despesas', 'Poupança'], $book->getSheetNames());
        $this->assertSame(3, $book->getSheetByName('Rendimentos')->getHighestRow());
        $this->assertSame(2, $this->open('/anual/2026/excel')->getSheetByName('Rendimentos')->getHighestRow());
    }

    public function test_unknown_years_guests_and_empty_accounts(): void
    {
        $this->get('/anual/2026/excel')->assertRedirect('/login');
        $this->actingAs($this->user)->get('/anual/2019/excel')->assertNotFound();
        $this->user = User::factory()->create();
        $this->assertSame(['Ano 2026'], $this->open('/ajustes/dados/excel')->getSheetNames());
    }
}
