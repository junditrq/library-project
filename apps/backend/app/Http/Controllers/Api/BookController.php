<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreBookRequest;
use App\Models\Book;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BookController extends Controller
{
    // عرض الكتب + فلترة حسب التصنيف أو التوفر + البحث (بالعنوان أو المؤلف أو اسم التصنيف)
    public function index(Request $request): JsonResponse
    {
        $categoryId = $request->query('category_id');
        $search = $request->query('search');
        $onlyAvailable = $request->boolean('available');

        $books = Book::query()
            ->with(['translations', 'category.translations'])
            ->when($categoryId, fn($query) => $query->where('category_id', $categoryId))
            ->when($onlyAvailable, fn($query) => $query->where('available_quantity', '>', 0))
            ->when($search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->whereHas('translations', function ($t) use ($search) {
                        $t->where('title', 'like', "%{$search}%")
                            ->orWhere('author_name', 'like', "%{$search}%");
                    })->orWhereHas('category.translations', function ($c) use ($search) {
                        $c->where('name', 'like', "%{$search}%");
                    });
                });
            })
            ->get();

        return response()->json([
            'data' => $books,
        ]);
    }

    // عرض تفاصيل كتاب محدد بالـ id
    public function show(Book $book): JsonResponse
    {
        $book->load(['translations', 'category.translations']);

        return response()->json([
            'data' => $book,
        ]);
    }

    // إضافة كتاب جديد بترجمتيه عربي وإنجليزي (لصاحب المكتبة فقط)
    public function store(StoreBookRequest $request): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can add books.',
            ], 403);
        }

        $data = $request->validated();

        $book = DB::transaction(function () use ($data) {
            $book = Book::create([
                'category_id' => $data['category_id'],
                'available_quantity' => $data['available_quantity'],
                'price' => $data['price'],
            ]);

            foreach ($data['translations'] as $locale => $translation) {
                $book->translations()->create([
                    'locale' => $locale,
                    'title' => $translation['title'],
                    'author_name' => $translation['author_name'],
                    'description' => $translation['description'] ?? null,
                ]);
            }

            return $book->load(['translations', 'category.translations']);
        });

        return response()->json([
            'message' => 'Book created successfully',
            'data' => $book,
        ], 201);
    }
}
