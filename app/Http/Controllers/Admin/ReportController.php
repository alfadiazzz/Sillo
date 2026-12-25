<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Reports\ProfitReport;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    private const ZONE = 'Asia/Jakarta';

    public function index(Request $request, ProfitReport $report): Response
    {
        [$from, $to] = $this->period($request);

        return Inertia::render('admin/laporan', [
            'rows' => $report->rows($from, $to),
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
        ]);
    }

    public function csv(Request $request, ProfitReport $report): StreamedResponse
    {
        [$from, $to] = $this->period($request);
        $rows = $report->rows($from, $to);

        return response()->streamDownload(function () use ($rows) {
            $file = fopen('php://output', 'w') ?: throw new \RuntimeException('CSV gagal dibuat.');
            fwrite($file, "\u{FEFF}"); // Tanpa BOM, Excel salah membaca huruf beraksen.
            $put = fn (array $cells) => fputcsv($file, $cells, ';', escape: '');
            $put(['Parfum', 'Decant terjual', 'Penjualan', 'Modal', 'Biaya pembayaran', 'Untung']);

            foreach ($rows as $row) {
                $put([self::safe($row['name']), $row['sold'], $row['sales'], $row['cost'], $row['fee'], $row['profit']]);
            }
        }, "laporan-sillo-{$from->toDateString()}-{$to->toDateString()}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Teks yang diawali tanda ini dijalankan Excel sebagai rumus. */
    public static function safe(string $text): string
    {
        return preg_match('/^[=+\-@\t\r]/', $text) ? "'{$text}" : $text;
    }

    /** @return array{CarbonImmutable, CarbonImmutable} hari menurut WIB, bawaannya bulan ini */
    private function period(Request $request): array
    {
        $data = $request->validate([
            'dari' => ['nullable', 'date_format:Y-m-d'],
            'sampai' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:dari'],
        ]);
        $today = CarbonImmutable::now(self::ZONE);
        $from = isset($data['dari']) ? CarbonImmutable::parse($data['dari'], self::ZONE) : $today->startOfMonth();
        $to = isset($data['sampai']) ? CarbonImmutable::parse($data['sampai'], self::ZONE) : $today->max($from);

        return [$from->startOfDay(), $to->endOfDay()];
    }
}
