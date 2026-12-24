<?php

namespace App\Http\Controllers;

use App\Services\AnnualSummaryService;
use App\Services\ExcelExportService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExcelExportController extends Controller
{
    public function __construct(
        private ExcelExportService $export,
        private AnnualSummaryService $annual
    ) {}

    public function year(Request $request, int $year): StreamedResponse
    {
        abort_unless($year >= $this->annual->firstYear($request->user()) && $year <= Carbon::now()->year, 404);

        return $this->download($this->export->forYear($request->user(), $year), "fintrack-{$year}.xlsx");
    }

    public function everything(Request $request): StreamedResponse
    {
        return $this->download($this->export->everything($request->user()), 'fintrack-todos-os-dados.xlsx');
    }

    private function download(Spreadsheet $book, string $name): StreamedResponse
    {
        return response()->streamDownload(
            fn () => (new Xlsx($book))->save('php://output'),
            $name,
            ['Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Cache-Control' => 'no-store']
        );
    }
}
