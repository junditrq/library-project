<?php

namespace App\Http\Controllers\Api;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Http\Controllers\Controller;
use App\Models\Book;
use App\Models\BorrowOrderItem;
use App\Models\CartItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use App\Http\Resources\CartItemResource;
use App\Http\Resources\OrderResource;

class CartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = $request->user()
            ->cartItems()
            ->with(['book.translations', 'book.category.translations'])
            ->latest()
            ->get();

        $totalPrice = $items->sum(
            fn(CartItem $item) => $item->quantity * (float) $item->book->price
        );

        return response()->json([
            'data' => [
                'items' => CartItemResource::collection($items),
                'items_count' => $items->sum('quantity'),
                'total_price' => number_format($totalPrice, 2, '.', ''),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'book_id' => ['required', 'integer', Rule::exists('books', 'id')],
            'quantity' => ['sometimes', 'integer', 'min:1'],
            'return_date' => ['nullable', 'date', 'after:today'],
        ]);

        $book = Book::findOrFail($validated['book_id']);
        $quantityToAdd = $validated['quantity'] ?? 1;

        $existingItem = $request->user()
            ->cartItems()
            ->where('book_id', $book->id)
            ->first();

        $newQuantity = ($existingItem ? $existingItem->quantity : 0) + $quantityToAdd;

        if ($book->available_quantity < $newQuantity) {
            throw ValidationException::withMessages([
                'quantity' => [
                    "Not enough stock for book ID {$book->id}. Available: {$book->available_quantity}.",
                ],
            ]);
        }

        if ($existingItem) {
            $existingItem->quantity = $newQuantity;
            if (array_key_exists('return_date', $validated)) {
                $existingItem->return_date = $validated['return_date'];
            }
            $existingItem->save();
            $cartItem = $existingItem;
        } else {
            $cartItem = $request->user()->cartItems()->create([
                'book_id' => $book->id,
                'quantity' => $newQuantity,
                'return_date' => $validated['return_date'] ?? null,
            ]);
        }

        return response()->json([
            'message' => 'Book added to cart successfully',
            'data' => CartItemResource::make($cartItem->load(['book.translations'])),
        ], $existingItem ? 200 : 201);
    }

    public function update(Request $request, Book $book): JsonResponse
    {
        $cartItem = $request->user()
            ->cartItems()
            ->where('book_id', $book->id)
            ->first();

        if (! $cartItem) {
            return response()->json([
                'message' => 'Book is not in your cart.',
            ], 404);
        }

        $validated = $request->validate([
            'quantity' => ['sometimes', 'integer', 'min:1'],
            'return_date' => ['sometimes', 'nullable', 'date', 'after:today'],
        ]);

        if (isset($validated['quantity']) && $book->available_quantity < $validated['quantity']) {
            throw ValidationException::withMessages([
                'quantity' => [
                    "Not enough stock for book ID {$book->id}. Available: {$book->available_quantity}.",
                ],
            ]);
        }

        $cartItem->update($validated);

        return response()->json([
            'message' => 'Cart item updated successfully',
            'data' => CartItemResource::make($cartItem->fresh(['book.translations'])),
        ]);
    }

    public function destroy(Request $request, Book $book): JsonResponse
    {
        $deleted = $request->user()
            ->cartItems()
            ->where('book_id', $book->id)
            ->delete();

        if (! $deleted) {
            return response()->json([
                'message' => 'Book is not in your cart.',
            ], 404);
        }

        return response()->json([
            'message' => 'Book removed from cart successfully',
        ]);
    }

    public function clear(Request $request): JsonResponse
    {
        $request->user()->cartItems()->delete();

        return response()->json([
            'message' => 'Cart cleared successfully',
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'delivery_address' => ['required', 'string'],
            'payment_method' => ['required', Rule::enum(PaymentMethod::class)],
        ]);

        $order = DB::transaction(function () use ($request, $validated) {
            $cartItems = $request->user()
                ->cartItems()
                ->with('book')
                ->get();

            if ($cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => ['Your cart is empty.'],
                ]);
            }

            foreach ($cartItems as $cartItem) {
                if (! $cartItem->return_date || ! $cartItem->return_date->isAfter(today())) {
                    throw ValidationException::withMessages([
                        'return_date' => [
                            "Please set a valid future return date for book ID {$cartItem->book_id}.",
                        ],
                    ]);
                }

                if ($cartItem->book->available_quantity < $cartItem->quantity) {
                    throw ValidationException::withMessages([
                        'quantity' => [
                            "Not enough stock for book ID {$cartItem->book_id}. Available: {$cartItem->book->available_quantity}.",
                        ],
                    ]);
                }
            }

            $order = $request->user()->borrowOrders()->create([
                'status' => OrderStatus::Pending,
                'payment_status' => PaymentStatus::Unpaid,
                'delivery_address' => $validated['delivery_address'],
                'payment_method' => $validated['payment_method'],
            ]);

            foreach ($cartItems as $cartItem) {
                $orderItem = new BorrowOrderItem([
                    'book_id' => $cartItem->book_id,
                    'quantity' => $cartItem->quantity,
                    'return_date' => $cartItem->return_date->toDateString(),
                ]);
                $orderItem->unit_price = $cartItem->book->price;
                $order->items()->save($orderItem);
            }

            $request->user()->cartItems()->delete();

            return $order->load(['borrower', 'items.book.translations']);
        });

        return response()->json([
            'message' => 'Order created from cart successfully',
            'data' => OrderResource::make($order),
        ], 201);
    }
}
