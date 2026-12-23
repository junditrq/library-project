<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            [
                'en' => ['name' => 'Fiction'],
                'ar' => ['name' => 'الروايات'],
            ],
            [
                'en' => ['name' => 'Science'],
                'ar' => ['name' => 'العلوم'],
            ],
            [
                'en' => ['name' => 'History'],
                'ar' => ['name' => 'التاريخ'],
            ],
        ];

        foreach ($categories as $translations) {
            $category = Category::query()
                ->whereHas('translations', fn ($query) => $query
                    ->where('locale', 'en')
                    ->where('name', $translations['en']['name']))
                ->first();

            if ($category === null) {
                $category = new Category;
                $category->save();
            }

            foreach ($translations as $locale => $translation) {
                $category->translations()->updateOrCreate(
                    ['locale' => $locale],
                    ['name' => $translation['name']],
                );
            }
        }
    }
}
