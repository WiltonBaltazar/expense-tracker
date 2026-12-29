<?php

namespace App\Http\Controllers;

use App\Services\MissingIncomeService;
use Illuminate\Http\Request;

class MissingIncomeController extends Controller
{
    private const GROUP = ['source' => 'required|string|max:255', 'frequency' => 'required|string|max:20'];

    public function __construct(
        private MissingIncomeService $missing
    ) {}

    public function store(Request $request)
    {
        $data = $request->validate([
            ...self::GROUP,
            'entries' => 'present|array|max:600',
            'entries.*.income_id' => 'required|integer',
            'entries.*.month' => 'required|date_format:Y-m',
            'entries.*.amount' => 'required|numeric|min:0.01|max:999999999',
        ], [
            'entries.*.amount.required' => 'Escreva quanto recebeu, ou desmarque o mês.',
            'entries.*.amount.min' => 'O valor tem de ser maior do que zero.',
        ]);

        $this->missing->register($request->user(), $data['source'], $data['frequency'], $data['entries']);

        return redirect()->back()->with('success', $data['entries'] === [] ? 'Certo, estes meses ficam sem este rendimento.' : 'Rendimentos registados. A carteira foi atualizada.');
    }

    public function stop(Request $request)
    {
        $data = $request->validate(self::GROUP);

        $this->missing->stop($request->user(), $data['source'], $data['frequency']);

        return redirect()->back()->with('success', 'Este rendimento deixou de contar para os próximos meses.');
    }
}
