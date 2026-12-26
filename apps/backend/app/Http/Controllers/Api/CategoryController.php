<?php

namespace App\Http\Controllers\Api;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCategoryRequest;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CategoryController extends Controller
{
    // عرض كل التصنيفات + البحث عن تصنيف محدد (?search=...)
    public function index(Request $request): JsonResponse
    {
        $search = $request->query('search');

        $categories = Category::query()
            ->with('translations')
            ->when($search, function ($query, $search) {
                $query->whereHas('translations', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%");
                });
            })
            ->get();

        return response()->json([
            'data' => $categories,
        ]);
    }

    // إضافة تصنيف جديد بترجمتيه عربي وإنجليزي (لصاحب المكتبة فقط)
    public function store(StoreCategoryRequest $request): JsonResponse
    {
        if ($request->user()->role !== UserRole::Owner) {
            return response()->json([
                'message' => 'Forbidden. Only the library owner can add categories.',
            ], 403);
        }

        $data = $request->validated();

        $category = DB::transaction(function () use ($data) {
            $category = Category::create();

            foreach ($data['translations'] as $locale => $translation) {
                $category->translations()->create([
                    'locale' => $locale,
                    'name' => $translation['name'],
                ]);
            }

            return $category->load('translations');
        });

        return response()->json([
            'message' => 'Category created successfully',
            'data' => $category,
        ], 201);
    }
}
