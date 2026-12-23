<?php

namespace Database\Seeders;

use App\Models\Book;
use App\Models\Category;
use Illuminate\Database\Seeder;

class BookSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $books = [
            [
                'category' => 'Fiction',
                'available_quantity' => 5,
                'price' => '45.00',
                'translations' => [
                    'en' => [
                        'title' => 'The Alchemist',
                        'author_name' => 'Paulo Coelho',
                        'description' => 'A shepherd boy travels in search of treasure and discovers his personal legend.',
                    ],
                    'ar' => [
                        'title' => 'الخيميائي',
                        'author_name' => 'باولو كويلو',
                        'description' => 'رحلة صبي راعٍ بحثًا عن الكنز، يكتشف خلالها أسطورته الشخصية.',
                    ],
                ],
            ],
            [
                'category' => 'Science',
                'available_quantity' => 3,
                'price' => '60.00',
                'translations' => [
                    'en' => [
                        'title' => 'A Brief History of Time',
                        'author_name' => 'Stephen Hawking',
                        'description' => 'An exploration of cosmology, time, and the origins of the universe.',
                    ],
                    'ar' => [
                        'title' => 'تاريخ موجز للزمن',
                        'author_name' => 'ستيفن هوكينج',
                        'description' => 'استكشاف لعلم الكون والزمن وأصل الكون.',
                    ],
                ],
            ],
            [
                'category' => 'History',
                'available_quantity' => 4,
                'price' => '75.00',
                'translations' => [
                    'en' => [
                        'title' => 'Sapiens: A Brief History of Humankind',
                        'author_name' => 'Yuval Noah Harari',
                        'description' => 'A survey of how Homo sapiens came to dominate the planet.',
                    ],
                    'ar' => [
                        'title' => 'العاقل: تاريخ مختصر للجنس البشري',
                        'author_name' => 'يوفال نوح هراري',
                        'description' => 'عرض لتاريخ سيطرة الإنسان العاقل على الكوكب.',
                    ],
                ],
            ],
        ];

        foreach ($books as $data) {
            $category = Category::query()
                ->whereHas('translations', fn ($query) => $query
                    ->where('locale', 'en')
                    ->where('name', $data['category']))
                ->firstOrFail();

            $book = Book::query()
                ->whereHas('translations', fn ($query) => $query
                    ->where('locale', 'en')
                    ->where('title', $data['translations']['en']['title']))
                ->first();

            if ($book === null) {
                $book = new Book;
            }

            $book->fill([
                'category_id' => $category->id,
                'available_quantity' => $data['available_quantity'],
                'price' => $data['price'],
            ]);
            $book->save();

            foreach ($data['translations'] as $locale => $translation) {
                $book->translations()->updateOrCreate(
                    ['locale' => $locale],
                    $translation,
                );
            }
        }
    }
}
