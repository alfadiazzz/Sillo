<?php

namespace App\Http\Controllers\Shop;

use App\Enums\DecantSize;
use App\Enums\TagType;
use App\Http\Controllers\Controller;
use App\Http\Resources\Shop\PerfumeCard;
use App\Models\Perfume;
use App\Models\Tag;
use App\Services\Stock\StockService;
use App\Support\ScentQuiz;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Inertia\Inertia;
use Inertia\Response;

class QuizController extends Controller
{
    /** Jawaban lama ikut di alamat saat pembeli menekan "Ubah jawaban". */
    public function show(Request $request): Response
    {
        $scents = Tag::query()
            ->where('type', TagType::Scent)
            ->whereHas('perfumes', fn ($perfumes) => $perfumes->where('is_visible', true))
            ->orderBy('id')
            ->get();

        return Inertia::render('kuis', [
            'options' => ScentQuiz::options($scents->toBase()),
            'answers' => Validator::make($request->query(), ScentQuiz::rules())->valid(),
            'step' => min(4, max(0, $request->integer('langkah'))),
        ]);
    }

    public function result(Request $request, StockService $stock): Response|RedirectResponse
    {
        $validator = Validator::make($request->query(), ScentQuiz::rules());

        if ($validator->fails()) {
            return to_route('quiz.show');
        }

        $perfumes = Perfume::query()->where('is_visible', true)->with(['prices', 'tags'])->get();
        $available = $stock->availability($perfumes->modelKeys());
        $small = DecantSize::Ml2->value;

        return Inertia::render('kuis-hasil', [
            'results' => array_map(function (array $match) use ($available, $small) {
                $perfume = $match['perfume'];

                return [
                    ...PerfumeCard::make($perfume, $available[$perfume->id]),
                    'reason' => $match['reason'],
                    'price5' => $perfume->prices->firstWhere('size', DecantSize::Ml5->value)?->price,
                    'price2' => $available[$perfume->id][$small] > 0
                        ? $perfume->prices->firstWhere('size', $small)?->price
                        : null,
                ];
            }, ScentQuiz::from($validator->validated())->match($perfumes->toBase(), $available)),
            'answers' => $validator->validated(),
        ]);
    }
}
