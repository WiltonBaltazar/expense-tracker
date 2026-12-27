<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\ExcelExportService;
use App\Services\SpendingInsightsService;
use App\Services\WalletService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class WalletTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-05-20 10:00:00');
        $this->user = User::factory()->create(['subscribed_at' => '2025-11-01']);
    }

    private function income(float $amount, string $date, string $frequency = 'unico'): void
    {
        $this->user->incomes()->create(['source' => 'outro', 'amount' => $amount, 'frequency' => $frequency, 'received_at' => $date]);
    }

    private function expense(float $amount, string $date, ?string $frequency = null): void
    {
        $this->user->expenses()->create([
            'description' => 'Gasto', 'amount' => $amount, 'category' => 'Mercado', 'bucket' => 'necessidades',
            'spent_at' => $date, 'is_recurring' => $frequency !== null, 'frequency' => $frequency,
        ]);
    }

    private function wallet(string $month): array
    {
        return app(WalletService::class)->forMonth($this->user, Carbon::parse($month));
    }

    public function test_unused_money_accumulates_and_grows_with_new_income(): void
    {
        $this->income(10000, '2026-01-31');
        $this->expense(4000, '2026-01-31');
        $this->user->savingsTransfers()->create(['amount' => 1000, 'transferred_at' => '2026-02-01']);
        $this->income(2000, '2026-03-15');

        $this->assertSame([0.0, 6000.0], [$this->wallet('2026-01-10')['carried'], $this->wallet('2026-01-10')['balance']]);
        $this->assertSame([6000.0, 5000.0], [$this->wallet('2026-02-10')['carried'], $this->wallet('2026-02-10')['balance']]);
        $this->assertSame([5000.0, 7000.0], [$this->wallet('2026-03-10')['carried'], $this->wallet('2026-03-10')['balance']]);

        $this->actingAs($this->user)->get('/rendas?month=2026-05')->assertInertia(fn (Assert $page) => $page
            ->where('monthTotal', 0)->where('wallet.carried', 7000)->where('wallet.balance', 7000));
    }

    public function test_recurring_bills_and_overspending_are_carried(): void
    {
        $this->income(1000, '2026-01-01');
        $this->expense(300, '2026-01-31', 'mensal');
        $this->expense(100, '2026-01-05', 'trimestral');
        $this->expense(10, '2026-04-01', 'semanal');

        $this->assertSame(600.0, $this->wallet('2026-02-01')['carried']);
        $this->assertSame(0.0, $this->wallet('2026-04-01')['carried']);
        // April: 300 monthly, 100 quarterly, 4 x 10 weekly
        $this->assertSame(-440.0, $this->wallet('2026-05-01')['carried']);
    }

    public function test_every_month_opens_with_the_previous_balance(): void
    {
        $this->income(5000, '2025-11-10');
        $this->expense(700, '2025-12-31', 'bimestral');
        $loan = $this->user->loans()->create(['name' => 'Ana', 'amount' => 900, 'lent_at' => '2026-01-31']);
        $loan->repayments()->create(['amount' => 400, 'received_at' => '2026-03-01']);

        for ($month = Carbon::parse('2025-11-01'); $month->lt('2026-05-01'); $month->addMonth()) {
            $this->assertSame($this->wallet($month)['balance'], $this->wallet($month->copy()->addMonth())['carried'], $month->format('Y-m'));
        }
    }

    public function test_lending_is_not_spending_and_repayment_is_not_income(): void
    {
        $this->income(5000, '2026-05-01');
        $this->actingAs($this->user)->post('/emprestimos', ['name' => 'Ana', 'amount' => 3000, 'lent_at' => '2026-05-02', 'due_at' => ''])->assertSessionHasNoErrors();
        $loan = $this->user->loans()->sole();
        $this->post("/emprestimos/{$loan->id}/devolucoes", ['amount' => 1000, 'received_at' => '2026-05-10'])->assertSessionHasNoErrors();

        $this->get('/dividas')->assertInertia(fn (Assert $page) => $page
            ->where('loans.0.remaining', 2000)
            ->where('month.income', 5000)->where('month.spent', 0)->where('month.balance', 3000));

        $this->delete("/emprestimos/{$loan->id}/devolucoes/{$loan->repayments()->sole()->id}");
        $this->assertSame(2000.0, $this->wallet('2026-05-01')['balance']);
        $this->delete("/emprestimos/{$loan->id}");
        $this->assertSame(5000.0, $this->wallet('2026-05-01')['balance']);
    }

    public function test_loan_limits(): void
    {
        $this->actingAs($this->user)->post('/emprestimos', ['name' => 'Ana', 'amount' => 100, 'lent_at' => '2026-06-02'])->assertSessionHasErrors('lent_at');
        $this->post('/emprestimos', ['name' => 'Ana', 'amount' => 100, 'lent_at' => '2026-05-02', 'due_at' => '2026-05-01'])->assertSessionHasErrors('due_at');

        $loan = $this->user->loans()->create(['name' => 'Ana', 'amount' => 100, 'lent_at' => '2026-05-02']);
        $url = "/emprestimos/{$loan->id}";
        $this->post("{$url}/devolucoes", ['amount' => 100.01, 'received_at' => '2026-05-10'])->assertSessionHasErrors('amount');
        $this->post("{$url}/devolucoes", ['amount' => 10, 'received_at' => '2026-05-01'])->assertSessionHasErrors('received_at');
        $this->post("{$url}/devolucoes", ['amount' => 60, 'received_at' => '2026-05-10'])->assertSessionHasNoErrors();
        $this->put($url, ['name' => 'Ana', 'amount' => 50, 'lent_at' => '2026-05-02'])->assertSessionHasErrors('amount');
        $this->put($url, ['name' => 'Ana', 'amount' => 80, 'lent_at' => '2026-05-11'])->assertSessionHasErrors('lent_at');
        $this->put($url, ['name' => 'Ana M', 'amount' => 80, 'lent_at' => '2026-05-03'])->assertSessionHasNoErrors();
        $this->post("{$url}/devolucoes", ['amount' => 20, 'received_at' => '2026-05-10'])->assertSessionHas('success', 'Devolução registrada. Este empréstimo está pago.');
    }

    public function test_other_users_loans_are_out_of_reach(): void
    {
        $loan = $this->user->loans()->create(['name' => 'Ana', 'amount' => 100, 'lent_at' => '2026-05-02']);
        $repayment = $loan->repayments()->create(['amount' => 10, 'received_at' => '2026-05-03']);
        $other = User::factory()->create();
        $own = $other->loans()->create(['name' => 'Rui', 'amount' => 100, 'lent_at' => '2026-05-02']);

        $this->actingAs($other)->put("/emprestimos/{$loan->id}", ['name' => 'x', 'amount' => 100, 'lent_at' => '2026-05-02'])->assertForbidden();
        $this->delete("/emprestimos/{$loan->id}")->assertForbidden();
        $this->post("/emprestimos/{$loan->id}/devolucoes", ['amount' => 1, 'received_at' => '2026-05-10'])->assertForbidden();
        $this->delete("/emprestimos/{$loan->id}/devolucoes/{$repayment->id}")->assertForbidden();
        $this->delete("/emprestimos/{$own->id}/devolucoes/{$repayment->id}")->assertNotFound();
        $this->assertSame(0.0, app(WalletService::class)->forMonth($other, Carbon::now())['repaid']);
    }

    public function test_insights_know_the_money_from_earlier_months(): void
    {
        $this->income(9000, '2026-04-01');
        $insights = fn () => app(SpendingInsightsService::class)->forMonth($this->user->fresh(), Carbon::now());

        $this->assertSame('Tem 9.000 MT na carteira', $insights()['verdict']['title']);
        $this->assertSame([], $insights()['actions']);

        $this->income(1000, '2026-05-01');
        $this->expense(3000, '2026-05-05');
        $this->assertSame('warn', $insights()['verdict']['tone']);
        $this->assertStringContainsString('saiu do que sobrou', $insights()['verdict']['detail']);
    }

    public function test_year_and_excel_show_the_same_wallet(): void
    {
        $this->income(5000, '2025-12-01');
        $this->income(1000, '2026-02-01');
        $this->expense(200, '2026-01-10', 'mensal');
        $loan = $this->user->loans()->create(['name' => 'Ana', 'amount' => 500, 'lent_at' => '2026-03-01']);
        $loan->repayments()->create(['amount' => 100, 'received_at' => '2026-04-01']);

        $this->actingAs($this->user)->get('/anual')->assertInertia(fn (Assert $page) => $page
            ->where('summary.carried', 5000)
            ->where('summary.wallet.values', [4800, 5600, 4900, 4800, 4600, 0, 0, 0, 0, 0, 0, 0])
            ->where('summary.wallet.total', 4600)
            ->where('summary.lent.total', 400));
        $this->assertSame(4600.0, $this->wallet('2026-05-01')['balance']);

        $book = app(ExcelExportService::class)->forYear($this->user->fresh(), 2026);
        $sheet = $book->getSheetByName('Ano 2026');
        $row = collect(range(13, $sheet->getHighestRow()))->first(fn ($r) => $sheet->getCell("A{$r}")->getValue() === 'Dinheiro na carteira');
        $this->assertEquals([4800, 4900, 4600, 4600], array_map(fn ($c) => $sheet->getCell($c.$row)->getCalculatedValue(), ['B', 'D', 'F', 'N']));
        $this->assertNotNull($book->getSheetByName('Empréstimos'));
    }

    public function test_reset_erases_loans(): void
    {
        $this->user->loans()->create(['name' => 'Ana', 'amount' => 100, 'lent_at' => '2026-05-02'])->repayments()->create(['amount' => 10, 'received_at' => '2026-05-03']);
        $this->actingAs($this->user)->delete('/ajustes/dados', ['password' => 'password'])->assertSessionHasNoErrors();
        $this->assertSame(0, $this->user->loans()->count());
        $this->assertDatabaseCount('loan_repayments', 0);
    }
}
