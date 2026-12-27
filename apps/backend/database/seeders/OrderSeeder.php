<?php

namespace Database\Seeders;

use App\Enums\OrderStatus;
use App\Models\Book;
use App\Models\BorrowOrder;
use App\Models\User;
use Illuminate\Database\Seeder;

class OrderSeeder extends Seeder
{
    public function run(): void
    {
        $books = Book::orderBy('id')->take(3)->get();

        if (BorrowOrder::exists() || $books->isEmpty()) {
            return;
        }

        $borrowers = collect([
            '0911111111' => 'أحمد الخطيب',
            '0922222222' => 'سارة حسن',
            '0933333333' => 'Omar Ali',
        ])->map(fn($name, $phone) => User::firstOrCreate(
            ['phone' => $phone],
            ['name' => $name, 'password' => 'password123'],
        ))->values();

        // status, payment, method, created days ago, return in days
        $rows = [
            ['pending', 'unpaid', 'cash', 0, 14],
            ['pending', 'unpaid', 'card', 1, 10],
            ['sent', 'unpaid', 'cash', 5, 7],
            ['sent', 'paid', 'card', 20, -3],
            ['received', 'paid', 'cash', 12, 5],
            ['received', 'unpaid', 'cash', 30, -10],
        ];

        foreach ($rows as $i => [$status, $payment, $method, $ago, $due]) {
            $order = $borrowers[$i % 3]->borrowOrders()->create([
                'status' => $status,
                'payment_status' => $payment,
                'payment_method' => $method,
                'delivery_address' => 'دمشق، المزة',
            ]);
            $order->created_at = now()->subDays($ago);
            $order->save();

            $count = [3, 1, 2, 2, 3, 1][$i];

            foreach ($books->take($count) as $j => $book) {
                $item = $order->items()->make([
                    'book_id' => $book->id,
                    'quantity' => $j === 0 ? 2 : 1,
                    'return_date' => today()->addDays($due + $j * 3),
                ]);
                $item->unit_price = $book->price;
                $item->save();

                if ($order->status !== OrderStatus::Pending && $book->available_quantity >= $item->quantity) {
                    $book->decrement('available_quantity', $item->quantity);
                }
            }
        }
    }
}
